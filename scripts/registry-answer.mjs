// Asks the public registry whether exactly the built files of one version stand there, before a Release is announced.
// Run by the last job of publish-npm.yml and publish-pypi.yml: node scripts/registry-answer.mjs <npm|pypi>, with TAG and SUMS
// (the build job's "sha256  ./name" lines) in the environment. It says yes only on the registry's own bytes or digests; silence,
// an answer it cannot read, or any difference is a refusal.
// node scripts/registry-answer.mjs standing, with TAG, asks once only whether a package tag's version stands there (create-release.yml).
import { createHash } from 'node:crypto';
import { isMainModule } from './lib/entry-guard.mjs';

const PACKAGE = 'kolwen';
const NPM_HOST = 'https://registry.npmjs.org';
const ASK_MS = 30_000; // one request
const TOTAL_MS = 600_000; // all asking and waiting together
const ASKS = 15;
const PAUSE_MS = 30_000;
const MAX_ANSWER = 1_000_000;
const MAX_TARBALL = 20_000_000;

// The reason goes into a log line the runner reads: a line end or another control sign from the registry is made a space.
const oneLine = text => text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ');
// "failed" is the list of files the refusal is about, each with its own reason; empty where no file list was read.
const refuse = (reason, failed = []) => ({ ok: false, reason: oneLine(reason), failed: failed.map(([file, why]) => [oneLine(file), oneLine(why)]) });
const pause = ms => new Promise(ok => setTimeout(ok, ms));

// "sha256  ./name" per line, as sha256sum prints it.
export function builtFiles(sums) {
  const files = new Map();
  for (const line of String(sums).split('\n').filter(l => l.trim())) {
    const m = /^([0-9a-f]{64}) [ *](?:\.\/)?([^/\s]+)\r?$/.exec(line);
    if (!m || files.has(m[2])) return null;
    files.set(m[2], m[1]);
  }
  return files.size ? files : null;
}

async function bytes(response, most) {
  const parts = [];
  let size = 0;
  for await (const part of response.body) {
    size += part.length;
    if (size > most) throw new Error(`the body is over ${most} bytes`);
    parts.push(part);
  }
  return Buffer.concat(parts);
}

// null when the registry does not have the address yet. "ms" is the time this one request is given.
async function get(url, most, fetchImpl, ms = ASK_MS, signal = t => AbortSignal.timeout(t)) {
  if (ms <= 0) throw new Error('the total time for asking is spent');
  const response = await fetchImpl(url, { redirect: 'error', signal: signal(ms) });
  if (response.status === 404) return null;
  if (response.status !== 200) throw new Error(`${url} answered ${response.status}`);
  return bytes(response, most);
}

// The files the registry holds for the version, name to digest; null when the version is not there yet.
async function held(registry, version, fetchImpl, left, signal) {
  const ask = (url, most) => get(url, most, fetchImpl, left(), signal);
  if (registry === 'pypi') {
    const body = await ask(`https://pypi.org/pypi/${PACKAGE}/${version}/json`, MAX_ANSWER);
    if (!body) return null;
    const { urls } = JSON.parse(body);
    if (!Array.isArray(urls) || !urls.every(u => typeof u?.filename === 'string' && typeof u?.digests?.sha256 === 'string')) throw new Error('the answer lists no files with digests');
    return new Map(urls.map(u => [u.filename, u.digests.sha256]));
  }
  const body = await ask(`${NPM_HOST}/${PACKAGE}/${version}`, MAX_ANSWER);
  if (!body) return null;
  const address = JSON.parse(body)?.dist?.tarball;
  const url = typeof address === 'string' ? new URL(address) : null;
  if (!url || url.origin !== NPM_HOST || url.username || url.password) throw new Error('the tarball address is not on the registry: ' + address);
  const tarball = await ask(url.href, MAX_TARBALL);
  if (!tarball) return null;
  return new Map([[url.pathname.split('/').pop(), createHash('sha256').update(tarball).digest('hex')]]);
}

export async function registryAnswer({ registry, version, sums }, { fetchImpl = fetch, sleep = pause, clock = Date.now, signal } = {}) {
  if (registry !== 'npm' && registry !== 'pypi') return refuse(`unknown registry '${registry}'`);
  if (!/^[0-9]+\.[0-9]+\.[0-9]+$/.test(version)) return refuse(`'${version}' is not an X.Y.Z version`);
  const built = builtFiles(sums);
  if (!built) return refuse('the list of built files cannot be read');
  const all = why => refuse(why, [...built.keys()].map(name => [name, why]));
  const end = clock() + TOTAL_MS;
  const left = () => Math.min(ASK_MS, end - clock());
  let there = null;
  for (let ask = 1; !there; ask++) {
    try { there = await held(registry, version, fetchImpl, left, signal); } catch (e) { return all(`the answer from ${registry} cannot be read: ${e.message}`); }
    if (!there) {
      if (ask >= ASKS || clock() + PAUSE_MS >= end) return all(`${PACKAGE} ${version} is not on ${registry} after ${ask} asks`);
      await sleep(PAUSE_MS);
    }
  }
  const failed = [];
  for (const [name, digest] of built) {
    if (!there.has(name)) failed.push([name, `the built file ${name} is missing on ${registry}`]);
    else if (there.get(name) !== digest) failed.push([name, `${name} on ${registry} has another digest than the built one`]);
  }
  for (const name of there.keys()) if (!built.has(name)) failed.push([name, `${registry} holds a file that was not built: ${name}`]);
  return failed.length ? refuse(failed[0][1], failed) : { ok: true, failed };
}

// The lines a run ends with: one per failed file, then how many failed. A refusal that names no file fails the tag itself.
export function report(answer, tag) {
  const failed = answer.ok ? [] : answer.failed.length ? answer.failed : [[oneLine(tag), answer.reason]];
  return [...failed.map(([file, why]) => `FAIL ${file}: ${why}`), `${failed.length} failed: the files of ${oneLine(tag)}.`];
}

// Does the version of a package tag stand on its registry? One ask: not there, and an answer that cannot be read, are both no.
export async function standsThere(tag, { fetchImpl = fetch } = {}) {
  const m = /^(npm|py)-v([0-9]+\.[0-9]+\.[0-9]+[0-9A-Za-z.-]*)$/.exec(tag);
  if (!m) return refuse(`'${tag}' is not an npm-v or py-v tag of a version`);
  const [, kind, version] = m, registry = kind === 'py' ? 'pypi' : 'npm';
  const url = registry === 'pypi' ? `https://pypi.org/pypi/${PACKAGE}/${version}/json` : `${NPM_HOST}/${PACKAGE}/${version}`;
  try {
    const body = await get(url, MAX_ANSWER, fetchImpl);
    if (!body) return refuse(`${PACKAGE} ${version} is not on ${registry}`);
    const answer = JSON.parse(body);
    const said = registry === 'pypi' ? answer?.info?.version : answer?.version;
    return said === version ? { ok: true } : refuse(`the answer from ${registry} does not name ${version}`);
  } catch (e) { return refuse(`the answer from ${registry} cannot be read: ${e.message}`); }
}

async function main() {
  const registry = process.argv[2];
  const tag = process.env.TAG ?? '';
  if (registry === 'standing') {
    const stands = await standsThere(tag);
    if (!stands.ok) { console.error(`::error::no Release is posted: ${stands.reason}`); process.exitCode = 1; }
    else console.log(`the version of ${tag} stands on its registry.`);
    for (const line of report(stands, tag)) console.log(line);
    return;
  }
  const answer = await registryAnswer({ registry, version: tag.replace(registry === 'npm' ? /^npm-v/ : /^py-v/, ''), sums: process.env.SUMS ?? '' });
  if (!answer.ok) { console.error(`::error::no Release is announced: ${answer.reason}`); process.exitCode = 1; }
  else console.log(`${registry} holds exactly the built files of ${tag}.`);
  for (const line of report(answer, tag)) console.log(line);
}

if (isMainModule(import.meta.url)) await main();
