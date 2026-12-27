// The package lock is read, not only installed. Every entry comes from the public registry at its own version, carries one sha512 integrity value, and is
// neither a link, a bundle nor an alias. An install script is allowed only on a stated list, and every listed name must still be needed by an entry.
// The reader is pure: it takes the parsed lock. Each check is one line that ends with its tag, so a witness run can take exactly one out of a copy.
// The planted rows put their faults on made-up entries of their own, so a change to the real dependencies cannot turn them red.
// No test reaches the network. Run: node --test scripts/lockfile.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { jsoncWithoutComments, withoutTrailingCommas } from './lib/wrangler-jsonc.mjs';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// The packages whose entries run an install script today. A name is added only with its reason; a name that no entry needs any more is a problem.
const SCRIPT_ALLOWED = ['esbuild', 'fsevents', 'workerd'];
const SHA512 = /^sha512-[A-Za-z0-9+/]{86}==$/;
const MODULES = 'node_modules/';

export function lockProblems(lock, allowedScripts = SCRIPT_ALLOWED) {
  const problems = [];
  const entries = Object.entries(lock.packages || {}).filter(([key]) => key !== '');
  const needed = new Set();
  if (lock.lockfileVersion !== 3) problems.push(`lockfileVersion is ${lock.lockfileVersion}, not 3`); // check: lv
  if (entries.length <= 100) problems.push(`the lock has ${entries.length} entries; a read that finds this few is not a pass`); // check: count
  for (const [key, e] of entries) {
    if (!key.includes(MODULES)) { problems.push(`${key} is not under node_modules`); continue; } // check: folder
    const name = key.slice(key.lastIndexOf(MODULES) + MODULES.length);
    const tarball = `https://registry.npmjs.org/${name}/-/${name.split('/').pop()}-${e.version}.tgz`;
    if (e.link) problems.push(`${key} is a link`); // check: link
    if (e.inBundle) problems.push(`${key} is bundled (inBundle)`); // check: bundle
    if (e.name !== undefined && e.name !== name) problems.push(`${key} is an alias: its name is ${e.name}`); // check: alias
    if (e.resolved !== tarball) problems.push(`${key} resolves to ${e.resolved}, not ${tarball}`); // check: resolved
    if (typeof e.integrity !== 'string' || !SHA512.test(e.integrity)) problems.push(`${key} integrity is not one sha512 value`); // check: integrity
    if (e.hasInstallScript && !allowedScripts.includes(name)) problems.push(`${key} has an install script and is not on the list`); // check: script
    if (e.hasInstallScript) needed.add(name);
  }
  for (const name of allowedScripts) if (!needed.has(name)) problems.push(`${name} is on the install-script list but no entry needs it`); // check: scriptNeeded
  return problems;
}

const realLock = JSON.parse(readFileSync(join(ROOT, 'package-lock.json'), 'utf8'));
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));

test('the real package-lock.json reads clean: lockfileVersion 3, more than 100 entries, every entry from the registry at its version with one sha512', () => {
  assert.equal(realLock.lockfileVersion, 3);
  assert.ok(Object.keys(realLock.packages).length > 101, 'the lock has more than 100 entries');
  assert.deepEqual(lockProblems(realLock), []);
});

test('package.json names each development dependency at one exact version, with no runtime dependency, and the lock root holds the same', () => {
  const dev = pkg.devDependencies || {};
  assert.ok(Object.keys(dev).length > 0, 'there is at least one development dependency');
  for (const [name, version] of Object.entries(dev)) assert.match(version, /^\d+\.\d+\.\d+$/, `${name} is not an exact version`);
  assert.deepEqual(Object.keys(pkg.dependencies || {}), [], 'no runtime dependency');
  assert.deepEqual(realLock.packages[''].devDependencies, dev, 'the lock root record names the same development dependencies');
  assert.equal(realLock.packages[''].dependencies, undefined, 'the lock root record names no runtime dependency');
});

// Made-up entries the test puts into each copy: one plain, one scoped, one nested under the plain one. They are sound, so the reader must still answer [].
const SOUND = { integrity: 'sha512-' + 'A'.repeat(86) + '==' };
const PLAIN = 'node_modules/zz-sound-plain';
const SCOPED = 'node_modules/@zz-sound/scoped';
const NESTED = 'node_modules/zz-sound-plain/node_modules/zz-sound-nested';
const soundEntry = name => ({ version: '1.0.0', resolved: `https://registry.npmjs.org/${name}/-/${name.split('/').pop()}-1.0.0.tgz`, ...SOUND });
const withSoundEntries = lock => {
  lock.packages[PLAIN] = soundEntry('zz-sound-plain');
  lock.packages[SCOPED] = soundEntry('@zz-sound/scoped');
  lock.packages[NESTED] = soundEntry('zz-sound-nested');
  return lock;
};

// One planted fault on a copy of the real lock, put on a made-up entry. Each row expects exactly one problem, and that problem names the fault.
const plant = (tag, mutate, expect) => test(`planted: ${tag}`, () => {
  const lock = withSoundEntries(structuredClone(realLock));
  assert.deepEqual(lockProblems(lock), [], 'the sound made-up entries alone read clean');
  mutate(lock);
  const found = lockProblems(lock);
  assert.equal(found.length, 1, `exactly one problem, got: ${JSON.stringify(found)}`);
  assert.match(found[0], expect);
});

test('planted: count (a lock of no entries reads as a problem, not as a pass)', () => {
  const found = lockProblems({ lockfileVersion: 3, packages: {} }, []);
  assert.equal(found.length, 1, JSON.stringify(found));
  assert.match(found[0], /the lock has 0 entries/);
});

plant('lv', lock => { lock.lockfileVersion = 2; }, /lockfileVersion is 2, not 3/);
plant('folder', lock => { lock.packages['packages/zz-sound-plain-copy'] = soundEntry('zz-sound-plain'); }, /packages\/zz-sound-plain-copy is not under node_modules/);
plant('link', lock => { lock.packages[PLAIN].link = true; }, /zz-sound-plain is a link/);
plant('bundle', lock => { lock.packages[PLAIN].inBundle = true; }, /zz-sound-plain is bundled/);
plant('alias', lock => { lock.packages[SCOPED].name = 'other'; }, /@zz-sound\/scoped is an alias: its name is other/);
plant('resolved', lock => { lock.packages[SCOPED].resolved = 'https://evil.example/@zz-sound/scoped/-/scoped-1.0.0.tgz'; }, /resolves to https:\/\/evil\.example/);
plant('resolved-other-package', lock => { lock.packages[NESTED].resolved = 'https://registry.npmjs.org/esbuild/-/esbuild-0.25.0.tgz'; }, /zz-sound-nested resolves to/);
plant('integrity', lock => { delete lock.packages[SCOPED].integrity; }, /@zz-sound\/scoped integrity is not one sha512 value/);
plant('integrity-sha1', lock => { lock.packages[SCOPED].integrity = 'sha1-' + 'A'.repeat(27) + '='; }, /integrity is not one sha512 value/);
plant('script', lock => { lock.packages[PLAIN].hasInstallScript = true; }, /zz-sound-plain has an install script/);
// esbuild stays: it is on the stated list, and the first test says in plain words if no entry needs it any more.
plant('scriptNeeded', lock => { delete lock.packages['node_modules/esbuild'].hasInstallScript; }, /esbuild is on the install-script list but no entry needs it/);

// A command that runs by itself, on an install or a deploy, is named here with its reason or it is a problem.
const AUTO_SCRIPTS = ['preinstall', 'install', 'postinstall', 'prepublish', 'preprepare', 'prepare', 'postprepare', 'dependencies'];
const AUTO_ALLOWED = {}; // 'script:prepare', 'file:binding.gyp' or 'wrangler:build.command' -> the reason
// Files that make npm or Wrangler run or read something else by their mere presence.
const AUTO_FILES = /(^|\/)binding\.gyp$|^wrangler\.(json|toml)$|^\.wrangler\/deploy\/config\.json$/;
function autoRunProblems(pkgJson, wranglerText, tracked = [], allowed = AUTO_ALLOWED) {
  const found = AUTO_SCRIPTS.filter(n => Object.hasOwn(pkgJson.scripts || {}, n)).map(n => 'script:' + n);
  found.push(...tracked.filter(f => AUTO_FILES.test(f)).map(f => 'file:' + f));
  const walk = (node, path) => {
    if (!node || typeof node !== 'object') return;
    for (const [key, value] of Object.entries(node)) {
      if (key === 'build' && value && Object.hasOwn(value, 'command')) found.push(`wrangler:${path}build.command`);
      if (key === 'containers') found.push(`wrangler:${path}containers`);
      walk(value, `${path}${key}.`);
    }
  };
  walk(JSON.parse(withoutTrailingCommas(jsoncWithoutComments(wranglerText))), '');
  return found.filter(f => !allowed[f]);
}
const wranglerText = readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8');

test('package.json starts no script by itself, wrangler.jsonc builds nothing, and no other file starts one', () => {
  const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 }).split('\0');
  assert.ok(tracked.includes('package.json'), 'the list of tracked files is the tree, not empty');
  assert.deepEqual(autoRunProblems(pkg, wranglerText, tracked), []);
  for (const file of ['binding.gyp', 'sub/binding.gyp', 'wrangler.json', 'wrangler.toml', '.wrangler/deploy/config.json']) assert.deepEqual(autoRunProblems({}, '{}', [file]), ['file:' + file]);
  assert.deepEqual(autoRunProblems({}, '{ "containers": [{ "image": "./Dockerfile" }] }'), ['wrangler:containers']);
  // written out, so a shorter list above is red
  for (const name of ['preinstall', 'install', 'postinstall', 'prepublish', 'preprepare', 'prepare', 'postprepare', 'dependencies']) assert.deepEqual(autoRunProblems({ scripts: { [name]: 'x' } }, '{}'), ['script:' + name]);
  assert.deepEqual(autoRunProblems({}, '{ "build": { "command": "x" }, }'), ['wrangler:build.command']);
  assert.deepEqual(autoRunProblems({}, '{ "env": { "a": { "build": { "command": "x" } } } } // c'), ['wrangler:env.a.build.command']);
  assert.deepEqual(autoRunProblems({ scripts: { test: 'x' } }, '{ "build": {} }', ['wrangler.jsonc', 'docs/binding.gyp.md']), []);
  assert.deepEqual(autoRunProblems({ scripts: { prepare: 'x' } }, '{}', [], { 'script:prepare': 'a reason' }), []);
});
