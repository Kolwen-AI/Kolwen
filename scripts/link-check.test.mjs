// Tests for scripts/link-check.mjs: every relative link in a tracked markdown file names a tracked file, and every #anchor matches a heading
// slug of the file it points into (GitHub's slug rule, Thai safe). External links are front-door-links' job and are not read here.
// Each fixture is one file set; the first tests run the pure checker, the last runs the real CLI in a throwaway git repository.
// Run: node --test scripts/link-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLinks, headingSlugs } from './lib/link-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CLI = join(ROOT, 'scripts', 'link-check.mjs');

test('a heading gets its GitHub slug: lower-case, punctuation out, spaces to hyphens, Thai letters and marks kept', () => {
  const slugs = headingSlugs('## สวัสดี ชาวโลก\n# Hello, World!\n');
  assert.ok(slugs.has('สวัสดี-ชาวโลก'), 'the Thai heading keeps its letters and vowel marks');
  assert.ok(slugs.has('hello-world'), 'the English heading drops the comma and the bang');
});

test('a repeated heading gets -1 and -2, as GitHub numbers duplicates', () => {
  const slugs = headingSlugs('# Install\n# Install\n# Install\n');
  assert.deepEqual([...slugs].sort(), ['install', 'install-1', 'install-2']);
});

test('RED: a relative file link to a file that is not tracked is a finding, with its file and line', () => {
  const r = checkLinks([{ path: 'README.md', text: 'intro\n[see](missing.md)\n' }]);
  assert.equal(r.findings.length, 1);
  assert.equal(r.findings[0].file, 'README.md');
  assert.equal(r.findings[0].line, 2);
  assert.match(r.findings[0].reason, /no tracked file/);
});

test('RED: an anchor that matches no heading slug of the file it points into is a finding', () => {
  const r = checkLinks([
    { path: 'README.md', text: '[x](docs.md#nope)\n' },
    { path: 'docs.md', text: '# Yes\n' },
  ]);
  assert.equal(r.findings.length, 1);
  assert.match(r.findings[0].reason, /no heading slug #nope/);
});

test('a Thai heading anchor resolves to the heading it names', () => {
  const r = checkLinks([
    { path: 'README.md', text: '[t](doc.md#สวัสดี-ชาวโลก)\n' },
    { path: 'doc.md', text: '## สวัสดี ชาวโลก\n' },
  ]);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('a same-file anchor is checked against this file', () => {
  assert.equal(checkLinks([{ path: 'README.md', text: '# Top\n[up](#top)\n' }]).findings.length, 0);
  assert.equal(checkLinks([{ path: 'README.md', text: '# Top\n[bad](#nope)\n' }]).findings.length, 1);
});

test('external links, mailto links, fenced code and inline code spans are not read', () => {
  const text = [
    '[e](https://x.example/)',
    '[m](mailto:a@b.example)',
    '```',
    '[no](missing.md)',
    '```',
    'inline `[no](missing.md)` here',
    '',
  ].join('\n');
  assert.equal(checkLinks([{ path: 'README.md', text }]).findings.length, 0);
});

test('an image or other non-markdown target must be tracked, and its #fragment is not checked', () => {
  const ok = checkLinks([{ path: 'README.md', text: '![logo](logo.png#x)\n' }], ['README.md', 'logo.png']);
  assert.equal(ok.findings.length, 0, JSON.stringify(ok.findings));
  const missing = checkLinks([{ path: 'README.md', text: '![logo](gone.png)\n' }], ['README.md']);
  assert.equal(missing.findings.length, 1);
});

test('a link that climbs out of the repository is a finding', () => {
  const r = checkLinks([{ path: 'docs/a.md', text: '[up](../../outside.md)\n' }]);
  assert.equal(r.findings.length, 1);
  assert.match(r.findings[0].reason, /leaves the repository/);
});

test('the CLI exits 1 and prints one FAIL line per broken link, and 0 on a clean tree', () => {
  const dir = mkdtempSync(join(tmpdir(), 'linkcheck-'));
  try {
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir };
    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'README.md'), '# Top\n[bad](docs/missing.md)\n[ok](docs/a.md#ภาษาไทย-ok)\n');
    writeFileSync(join(dir, 'docs', 'a.md'), '## ภาษาไทย ok\n');
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
    const bad = spawnSync(process.execPath, [CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stdout, /FAIL README\.md:2: docs\/missing\.md: no tracked file/);
    assert.doesNotMatch(bad.stdout, /ภาษาไทย-ok/, 'the Thai anchor line is not a finding');
    writeFileSync(join(dir, 'README.md'), '# Top\n[ok](docs/a.md)\n');
    assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env, timeout: 60000 }).status, 0);
    const clean = spawnSync(process.execPath, [CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
