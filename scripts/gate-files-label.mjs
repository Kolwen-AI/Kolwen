// Puts the label `touches checks` on a pull request that changes a file under .github/, .githooks/ or scripts/. The label tells a reviewer; it stops no merge.
// .github/workflows/gate-files-label.yml runs it on pull_request. It reads file names through GitHub's REST API. For a pull request from a fork the token is
// read-only, so the write is refused and the run ends 1.
// Reads GITHUB_TOKEN, GITHUB_REPOSITORY and GITHUB_EVENT_PATH. Exit 0: labelled and read back, or nothing to label. Exit 1: anything it could not do or confirm.
// It never takes a label away.
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LABEL = 'touches checks';
const FOLDERS = ['.github/', '.githooks/', 'scripts/'];
const PER_PAGE = 100;
const FILE_LIMIT = 3000; // the API lists no more files than this for one pull request
const DEADLINE_MS = 30_000;

export async function run({ env = process.env, fetch = globalThis.fetch, log = console.log } = {}) {
  try {
    const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, GITHUB_EVENT_PATH: eventFile } = env;
    if (!token || !repo || !eventFile) throw new Error('GITHUB_TOKEN, GITHUB_REPOSITORY and GITHUB_EVENT_PATH are all needed');
    const text = readFileSync(eventFile, 'utf8');
    const number = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)?.pull_request?.number; // a byte-order mark is not JSON
    if (!Number.isSafeInteger(number) || number < 1) throw new Error('the event file names no pull request number');

    const call = async (path, body) => {
      const method = body ? 'POST' : 'GET';
      const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
        method,
        headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'gate-files-label', 'x-github-api-version': '2022-11-28' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(DEADLINE_MS),
      });
      if (!res.ok) throw new Error(`${method} ${path} answered ${res.status}`);
      const list = await res.json();
      if (!Array.isArray(list)) throw new Error(`${method} ${path} did not answer with a list`);
      return list;
    };

    const files = [];
    for (let page = 1; files.length < FILE_LIMIT; page++) {
      const batch = await call(`pulls/${number}/files?per_page=${PER_PAGE}&page=${page}`);
      files.push(...batch);
      if (batch.length < PER_PAGE) break;
    }
    // A rename counts by its old and its new name. A list that stops at the limit may hide such a file, so it counts.
    const hit = files.flatMap(f => [f.filename, f.previous_filename]).find(p => typeof p === 'string' && FOLDERS.some(d => p.startsWith(d)));
    if (hit === undefined && files.length < FILE_LIMIT) {
      log(`no file under ${FOLDERS.join(' ')}: no label`);
      return 0;
    }
    log(hit === undefined ? `the file list stops at ${FILE_LIMIT} files, so it counts as touching` : `a file of the checks: ${JSON.stringify(hit)}`);
    await call(`issues/${number}/labels`, { labels: [LABEL] });
    const labels = await call(`issues/${number}/labels?per_page=${PER_PAGE}`);
    if (!labels.some(l => l.name === LABEL)) throw new Error(`the label ${JSON.stringify(LABEL)} is not on the pull request after the write`);
    log(`label ${JSON.stringify(LABEL)} is on pull request ${number}`);
    return 0;
  } catch (e) {
    log(`gate-files-label failed: ${JSON.stringify(String(e?.message))}`);
    return 1;
  }
}

if (process.argv[1] && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) process.exitCode = await run();
