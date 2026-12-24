// Tests for scripts/link-check.mjs: every relative link in a tracked markdown file names a tracked file, and every #anchor matches a heading
// slug of the file it points into (GitHub's slug rule, Thai safe). External links are front-door-links' job and are not read here.
// Each fixture is one file set; the first tests run the pure checker, the last runs the real CLI in a throwaway git repository.
// Run: node --test scripts/link-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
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

test('RED: a destination with balanced parentheses resolves to the file it names', () => {
  const r = checkLinks([{ path: 'README.md', text: '[x](docs/a(b).md)\n' }, { path: 'docs/a(b).md', text: '# A\n' }], ['README.md', 'docs/a(b).md']);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('RED: a heading with emphasis slugs as GitHub renders it, and literal underscores stay', () => {
  const r = checkLinks([{ path: 'README.md', text: '# _Install_\n# install_steps\n[a](#install)\n[b](#install_steps)\n' }]);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('RED: the third of three identical headings takes install-2, not a repeat of install-1', () => {
  const text = '# Install\n# Install-1\n# Install\n[x](#install-2)\n';
  assert.equal(checkLinks([{ path: 'README.md', text }]).findings.length, 0, 'install-2 must resolve');
});

test('RED: a double-backtick code span hides the link inside it, as CommonMark does', () => {
  const r = checkLinks([{ path: 'README.md', text: '``[example](missing.md)``\n' }]);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('RED: a code span opens at the first backtick of its run, so a link after a two-backtick run is still read', () => {
  const r = checkLinks([{ path: 'README.md', text: '``[bad](missing.md)`\n' }], ['README.md']);
  assert.equal(r.findings.length, 1, JSON.stringify(r.findings));
  assert.match(r.findings[0].reason, /missing\.md/);
});

test('RED: a backslash escape of ASCII punctuation in a destination is resolved before the lookup', () => {
  const r = checkLinks([{ path: 'README.md', text: '[x](a\\_b.md)\n' }], ['README.md', 'a_b.md']);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('a backslash before a letter stays in the destination, as CommonMark keeps it', () => {
  const r = checkLinks([{ path: 'README.md', text: '[x](a\\b.md)\n' }], ['README.md', 'a\\b.md']);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('RED: an image nested inside a linked image is checked, not hidden by the outer link', () => {
  const r = checkLinks([{ path: 'README.md', text: '[![logo](missing.png)](README.md)\n' }], ['README.md']);
  assert.equal(r.findings.length, 1, JSON.stringify(r.findings));
  assert.match(r.findings[0].reason, /missing\.png/);
});

test('RED: a query on a local image is not part of the file name', () => {
  const r = checkLinks([{ path: 'README.md', text: '![logo](logo.png?raw=true)\n' }], ['README.md', 'logo.png']);
  assert.equal(r.findings.length, 0, JSON.stringify(r.findings));
});

test('RED (CLI): one unreadable tracked markdown file is its own FAIL line, and the rest are still checked', () => {
  const dir = mkdtempSync(join(tmpdir(), 'linkcheck-gone-'));
  try {
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir };
    writeFileSync(join(dir, 'README.md'), '[bad](missing.md)\n');
    writeFileSync(join(dir, 'gone.md'), '# gone\n');
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
    rmSync(join(dir, 'gone.md'));
    const run = spawnSync(process.execPath, ['--max-old-space-size=512', CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    assert.equal(run.status, 1, run.stdout + run.stderr);
    assert.match(run.stdout, /FAIL gone\.md: /, 'the unreadable file is named');
    assert.match(run.stdout, /FAIL README\.md:1: missing\.md: no tracked file/, 'the other file is still checked');
    assert.match(run.stdout, /2 broken/, 'the summary counts the read failure');
    assert.doesNotMatch(run.stderr, /at .*link-check/, 'no raw stack trace');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('RED: every child process this test file spawns carries its own heap cap', () => {
  const src = readFileSync(fileURLToPath(import.meta.url), 'utf8');
  const spawns = src.split('\n').filter(l => /spawnSync\(process\.execPath/.test(l));
  assert.ok(spawns.length >= 2, 'the file spawns the CLI twice at least');
  for (const line of spawns) assert.match(line, /--max-old-space-size=\d+/, line.trim());
});

// An incident card is English, a --- line, then Thai; list lines pair in order. A bold label that opens an item ("**Clock:**", "**Tell** (") is not a mark.
function cardMarkProblems(card, text) {
  const lines = text.split(/\r?\n/);
  const rule = lines.indexOf('---');
  if (rule < 0 || rule !== lines.lastIndexOf('---')) return [`${card}:1: needs exactly one --- line between English and Thai`];
  const items = (from, to) => lines.slice(from, to).flatMap((l, i) => {
    const m = /^(\s*)(\d+\.|-) +(.*)$/.exec(l);
    if (!m) return [];
    const body = m[3].replace(/`[^`]*`/g, '').replace(/^\*\*[^*]+(?::\*\*|\*\*(?= \())/, '');
    return [{ line: from + i + 1, marker: (m[1] ? 'indented ' : '') + (m[2] === '-' ? 'dash' : 'number'), marks: body.match(/\*\*.+?\*\*/g)?.length ?? 0 }];
  });
  const en = items(0, rule), th = items(rule + 1);
  if (!en.length && !th.length) return [`${card}:1: no list line to pair`];
  const problems = [];
  for (let i = 0; i < Math.max(en.length, th.length); i++) {
    const e = en[i], t = th[i];
    if (!e || !t || e.marker !== t.marker) { problems.push(`${card}:${(e ?? t).line}: this list line has no pair on the other side`); break; }
    if (e.marks !== t.marks) problems.push(`${card}:${e.line}: ${e.marks} bold marks in English, ${t.marks} in Thai (line ${t.line})`);
  }
  for (const [name, side] of [['English', en], ['Thai', th]]) {
    let sum = 0;
    const over = side.find(x => (sum += x.marks) > 12);
    if (over) problems.push(`${card}:${over.line}: more than 12 bold marks in ${name}`);
  }
  return problems;
}

test('the nine incident cards carry their bold marks in the same places in English and Thai', t => {
  const dir = join(ROOT, 'governance', 'incident-cards');
  const read = f => readFileSync(join(dir, f), 'utf8');
  const cards = readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md').sort();
  assert.equal(cards.length, 9, 'nine cards: ' + cards.join(', '));
  assert.deepEqual(cards.flatMap(f => cardMarkProblems(f, read(f))), []);

  // The check fires: faults planted in memory on a real card. `add` puts `count` marks at the end of the nth list line of one side.
  const card = cards[2];
  const add = (text, side, nth, count) => {
    let past = 0, seen = 0;
    return text.split(/\r?\n/).map(l => {
      if (l === '---') { past = 1; seen = 0; return l; }
      return /^\s*(\d+\.|-) /.test(l) && past === side && seen++ === nth ? l + ' **x**'.repeat(count) : l;
    }).join('\n');
  };
  const fires = (fault, text, expected) => {
    const found = cardMarkProblems(card, text);
    t.diagnostic(`planted, ${fault}: ${found.join(' | ')}`);
    assert.equal(found.length, expected.length, fault + ': ' + found.join(' | '));
    expected.forEach((re, i) => assert.match(found[i], re, fault));
  };
  const real = read(card), uneven = /:\d+: \d+ bold marks in English, \d+ in Thai \(line \d+\)$/;
  fires('a mark on one side only', add(real, 0, 0, 1), [uneven]);
  fires('a mark on another line of the other side', add(add(real, 0, 0, 1), 1, 1, 1), [uneven, uneven]);
  fires('thirteen marks a side', add(add(real, 0, 0, 13), 1, 0, 13), [/more than 12 bold marks in English$/, /more than 12 bold marks in Thai$/]);
});

test('the CLI exits 1 and prints one FAIL line per broken link, and 0 on a clean tree', () => {
  const dir = mkdtempSync(join(tmpdir(), 'linkcheck-'));
  try {
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir };
    mkdirSync(join(dir, 'docs'), { recursive: true });
    writeFileSync(join(dir, 'README.md'), '# Top\n[bad](docs/missing.md)\n[ok](docs/a.md#ภาษาไทย-ok)\n');
    writeFileSync(join(dir, 'docs', 'a.md'), '## ภาษาไทย ok\n');
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
    const bad = spawnSync(process.execPath, ['--max-old-space-size=512', CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stdout, /FAIL README\.md:2: docs\/missing\.md: no tracked file/);
    assert.doesNotMatch(bad.stdout, /ภาษาไทย-ok/, 'the Thai anchor line is not a finding');
    writeFileSync(join(dir, 'README.md'), '# Top\n[ok](docs/a.md)\n');
    assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env, timeout: 60000 }).status, 0);
    const clean = spawnSync(process.execPath, ['--max-old-space-size=512', CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    assert.equal(clean.status, 0, clean.stdout + clean.stderr);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
