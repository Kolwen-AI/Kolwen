// The package lock is read, not only installed. Every entry comes from the public registry at its own version, carries one sha512 integrity value, and is
// neither a link, a bundle nor an alias. An install script is allowed only on a stated list, and every listed name must still be needed by an entry.
// The reader is pure: it takes the parsed lock. Each check is one line that ends with its tag, so a witness run can take exactly one out of a copy.
// No test reaches the network. Run: node --test scripts/lockfile.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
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

// One planted fault on a deep copy of the real lock. Each row expects exactly one problem, and that problem names the fault.
const plant = (tag, mutate, expect) => test(`planted: ${tag}`, () => {
  const lock = structuredClone(realLock);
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
plant('link', lock => { lock.packages['node_modules/prompts'].link = true; }, /node_modules\/prompts is a link/);
plant('bundle', lock => { lock.packages['node_modules/prompts'].inBundle = true; }, /node_modules\/prompts is bundled/);
plant('alias', lock => { lock.packages['node_modules/@cloudflare/unenv-preset'].name = 'other'; }, /is an alias: its name is other/);
plant('resolved', lock => { lock.packages['node_modules/@cloudflare/unenv-preset'].resolved = 'https://evil.example/@cloudflare/unenv-preset/-/unenv-preset-2.16.2.tgz'; }, /resolves to https:\/\/evil\.example/);
plant('resolved-other-package', lock => { lock.packages['node_modules/prompts/node_modules/kleur'].resolved = 'https://registry.npmjs.org/esbuild/-/esbuild-0.25.0.tgz'; }, /node_modules\/prompts\/node_modules\/kleur resolves to/);
plant('integrity', lock => { delete lock.packages['node_modules/@cloudflare/kv-asset-handler'].integrity; }, /kv-asset-handler integrity is not one sha512 value/);
plant('integrity-sha1', lock => { lock.packages['node_modules/@cloudflare/kv-asset-handler'].integrity = 'sha1-' + 'A'.repeat(27) + '='; }, /integrity is not one sha512 value/);
plant('script', lock => { lock.packages['node_modules/prompts'].hasInstallScript = true; }, /node_modules\/prompts has an install script/);
plant('scriptNeeded', lock => { delete lock.packages['node_modules/esbuild'].hasInstallScript; }, /esbuild is on the install-script list but no entry needs it/);
