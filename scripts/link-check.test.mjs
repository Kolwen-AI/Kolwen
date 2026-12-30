// Tests for scripts/link-check.mjs: every relative link in a tracked markdown file names a tracked file, and every #anchor matches a heading
// slug of the file it points into (GitHub's slug rule, Thai safe). External links are front-door-links' job and are not read here.
// Each fixture is one file set; the first tests run the pure checker, the last runs the real CLI in a throwaway git repository.
// Run: node --test scripts/link-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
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

// An incident card is English, a --- line, then Thai; the non-empty lines of the two sides pair in order, and each pair holds the same number of bold
// marks, at most 10 a side. The draft line and a label that opens a list item ("**Clock:**", "**Tell** (") are not marks.
// Not held here: which word on a line is marked, and the capitals. Both are a reader's job.
function cardMarkProblems(card, text) {
  const lines = text.split(/\r?\n/);
  const rule = lines.indexOf('---');
  if (rule < 0 || rule !== lines.lastIndexOf('---')) return [`${card}:1: needs exactly one --- line between English and Thai`];
  const rows = (from, to) => lines.slice(from, to).flatMap((l, i) => {
    if (!l.trim()) return [];
    const m = /^(\s*)(\d+\.|-) +(.*)$/.exec(l);
    const kind = m ? (m[1] ? 'indented ' : '') + (m[2] === '-' ? 'dash' : 'number') : (/^#+/.exec(l)?.[0] ?? 'plain');
    const body = (m ? m[3].replace(/^\*\*(?:(?:Clock|นาฬิกา|Full plan|แผนฉบับเต็ม|(?:US|สหรัฐฯ) \([^)*]+\)):|Tell|แจ้งใคร)\*\*/, '') : l.replace(/^\*\*(Draft, |ฉบับร่าง )[^*]+\*\*/, '')).replace(/`[^`]*`/g, '');
    return [{ line: from + i + 1, kind, marks: body.match(/\*\*.+?\*\*/g)?.length ?? 0 }];
  });
  const en = rows(0, rule), th = rows(rule + 1);
  if (!en.length && !th.length) return [`${card}:1: no line to pair`];
  const problems = [];
  for (let i = 0; i < Math.max(en.length, th.length); i++) {
    const e = en[i], t = th[i];
    if (!e || !t || e.kind !== t.kind) { problems.push(`${card}:${(e ?? t).line}: this line has no pair on the other side`); break; }
    if (e.marks !== t.marks) problems.push(`${card}:${e.line}: ${e.marks} bold marks in English, ${t.marks} in Thai (line ${t.line})`);
  }
  for (const [name, side] of [['English', en], ['Thai', th]]) {
    let sum = 0;
    const over = side.find(x => (sum += x.marks) > 10);
    if (over) problems.push(`${card}:${over.line}: more than 10 bold marks in ${name}`);
  }
  return problems;
}

test('the ten incident cards carry the same number of bold marks on each line in English and Thai', t => {
  const dir = join(ROOT, 'governance', 'incident-cards');
  const read = f => readFileSync(join(dir, f), 'utf8');
  const cards = readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md').sort();
  assert.equal(cards.length, 10, 'ten cards: ' + cards.join(', '));
  assert.deepEqual(cards.flatMap(f => cardMarkProblems(f, read(f))), []);

  // The check fires: faults planted in memory on a real card. `add` puts `count` marks at the end of the nth list line of one side.
  const card = cards.find(f => f.startsWith('3-')); // by number: a card 10 sorts before card 2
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
  fires('eleven marks a side', add(add(real, 0, 0, 11), 1, 0, 11), [/more than 10 bold marks in English$/, /more than 10 bold marks in Thai$/]);
  let thai = false, done = false;
  const bare = real.split(/\r?\n/).map(l => {
    if (l === '---') thai = true;
    if (!thai || done || !l.includes('**') || /^(\s*(\d+\.|-) |#|\*\*ฉบับร่าง )/.test(l)) return l;
    done = true;
    return l.replaceAll('**', '');
  }).join('\n');
  fires('a plain line loses its Thai mark', bare, [uneven]);
  fires('a mark before a bracket on one side only', real.replace(/^1\. (\S+)/m, '1. **$1** (now)'), [uneven]);
});

// A side of a card must fit one A4 page: sides of this size were printed at 9 point with 10 mm margins and a 7 point line in the top margin of each
// page, and fit; it is an estimate, a print decides. The size of a side is its rows, plus half a row for each source line that is not empty (the gap
// under a line). Three English sides have a larger figure of their own: they were printed at that size and fit (the lowest line measured 807.1 points of 813.5). A row holds 133 signs in English and 107 in Thai, less two for each space of indent; the Thai marks above and below a letter take none.
const PRINTED_ENGLISH = { '2-our-own-breach.md': 62.5, '3-a-leaked-key.md': 64, '6-a-fake-call-or-message.md': 63.5 };
function cardRowProblems(card, text) {
  const sides = text.split(/^---\r?$/m);
  if (sides.length !== 2) return [`${card}: needs exactly two sides, found ${sides.length}`];
  const cells = s => [...s.replace(/\*\*|`/g, '').replace(/^#+ /, '')].filter(c => !/\p{Mn}/u.test(c)).length;
  return [['English', PRINTED_ENGLISH[card] ?? 62, 133], ['Thai', 63.5, 107]].flatMap(([name, most, wide], i) => {
    const rows = sides[i].split(/\r?\n/).filter(l => l.trim()).reduce((n, l) => n + 0.5 + Math.max(1, Math.ceil(cells(l.trim()) / (wide - l.match(/^\s*/)[0].length * 2))), 0);
    return rows > most ? [`${card}: the ${name} side is ${rows} rows of size, more than ${most}`] : [];
  });
}

test('each side of each incident card fits one page', () => {
  const dir = join(ROOT, 'governance', 'incident-cards');
  const cards = readdirSync(dir).filter(f => f.endsWith('.md') && f !== 'README.md').sort();
  assert.deepEqual(cards.flatMap(f => cardRowProblems(f, readFileSync(join(dir, f), 'utf8'))), []);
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

test('the CLI exits 1 and says why where git cannot list the files, and where the checker module does not load', () => {
  const dir = mkdtempSync(join(tmpdir(), 'linkcheck-blind-'));
  try {
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir, GIT_CEILING_DIRECTORIES: dirname(dir) };
    const go = cli => spawnSync(process.execPath, ['--max-old-space-size=512', cli], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    const noGit = go(CLI);
    assert.equal(noGit.status, 1, noGit.stdout + noGit.stderr);
    assert.match(noGit.stdout, /^FAIL git ls-files: the tracked-file inventory did not finish \(error\), so no link was checked$/m);
    mkdirSync(join(dir, 'scripts', 'lib'), { recursive: true });
    for (const f of ['link-check.mjs', 'lib/entry-guard.mjs']) writeFileSync(join(dir, 'scripts', f), readFileSync(join(ROOT, 'scripts', f)));
    writeFileSync(join(dir, 'scripts', 'lib', 'link-check.mjs'), 'export const = 1;\n');
    const noChecker = go(join(dir, 'scripts', 'link-check.mjs'));
    assert.equal(noChecker.status, 1, noChecker.stdout + noChecker.stderr);
    assert.equal(noChecker.stdout, 'FAIL link-check: the checker module did not load (error)\n');
    assert.equal(noChecker.stderr, '', 'one FAIL line, no stack trace');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('a link after a closed fence is read; a fence is closed only by its own character, at least as long, with nothing after it', () => {
  const F = '\x60\x60\x60', lines = text => checkLinks([{ path: 'README.md', text: text.join('\n') }]).findings.map(f => f.line);
  assert.deepEqual(lines([F, 'code', F, '[bad](missing.md)']), [4], 'closed by the same three backticks');
  assert.deepEqual(lines([F, 'code', F + '\x60', '[bad](missing.md)']), [4], 'closed by a longer run');
  assert.deepEqual(lines([F, '~~~', '[in](missing.md)', F]), [], 'tildes do not close backticks');
  assert.deepEqual(lines([F + '\x60', F, '[in](missing.md)', F + '\x60']), [], 'a shorter run does not close');
  assert.deepEqual(lines([F, F + ' js', '[in](missing.md)', F]), [], 'a run with words after it does not close');
});

test('a path or a fragment that is not valid percent-encoding is a finding, and a query alone names this file', () => {
  const reasons = text => checkLinks([{ path: 'README.md', text }]).findings.map(f => f.reason);
  assert.deepEqual(reasons('[a](%zz.md)\n'), ['the path is not valid percent-encoding']);
  assert.deepEqual(reasons('[a](README.md#%zz)\n'), ['the fragment is not valid percent-encoding']);
  assert.deepEqual(reasons('[a](?plain=1)\n'), []);
});

test('the CLI exits 1 where git lists no markdown file, and where a markdown file is not UTF-8 text', () => {
  const dir = mkdtempSync(join(tmpdir(), 'linkcheck-none-'));
  try {
    const env = { ...process.env, HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir };
    const git = (...args) => assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
    const go = () => spawnSync(process.execPath, ['--max-old-space-size=512', CLI], { cwd: dir, env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL' });
    git('init', '-q');
    const none = go();
    assert.equal(none.status, 1, none.stdout + none.stderr);
    assert.match(none.stdout, /^FAIL link-check: git lists no markdown file here/m);
    writeFileSync(join(dir, 'README.md'), Buffer.from('\ufeff[bad](missing.md)\n', 'utf16le'));
    git('add', '-A');
    const wide = go();
    assert.equal(wide.status, 1, wide.stdout + wide.stderr);
    assert.match(wide.stdout, /^FAIL README\.md: the file did not read \(utf-16\)/m);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// governance/continuity.md cites other files by a name in quotes, so a heading that is renamed there leaves a pointer to nothing.
test('each name in quotes that governance/continuity.md cites from a file stands in that file', () => {
  const plain = s => s.replace(/[*`]/g, '').replace(/\s+/g, ' ');
  const text = readFileSync(join(ROOT, 'governance/continuity.md'), 'utf8').replace(/\s*\n\s*/g, ' ');
  let cited = 0;
  for (const m of text.matchAll(/`([\w/-]+\.md)`((?:(?!`[\w/-]+\.md`)[^()]){0,160})/g)) {
    const file = [`governance/${m[1]}`, m[1], `docs/${m[1]}`].map(f => join(ROOT, f)).find(existsSync);
    assert.ok(file, m[1] + ' is not in the tree');
    const held = plain(readFileSync(file, 'utf8'));
    for (const name of [...m[2].matchAll(/"([^"]{4,80})"/g)].map(q => plain(q[1]).replace(/[,.]$/, '')).concat((/section (A\d+[a-z]?)\b/.exec(m[2]) ?? []).slice(1).map(a => a + '.'))) {
      cited++;
      assert.ok(held.includes(name), `${m[1]} holds no "${name}"`);
    }
  }
  assert.ok(cited >= 10, 'only ' + cited + ' cited names were read');
});

test('each place that gives the way back names the version, and then the command that sets the schedule again', () => {
  // every file of the two folders that gives the command, not a list of names
  const files = ['governance', 'docs'].flatMap(d => readdirSync(join(ROOT, d), { recursive: true }).filter(f => String(f).endsWith('.md')).map(f => join(d, String(f))));
  const giving = files.map(f => [f, readFileSync(join(ROOT, f), 'utf8').split('\n').filter(l => /`wrangler rollback/.test(l))]).filter(([, lines]) => lines.length > 0);
  // the two that must give it; any further file that gives it is read the same way
  for (const f of ['incident-response.md', join('incident-cards', '2-our-own-breach.md')]) assert.ok(giving.some(([g]) => g === join('governance', f)), f + ' gives no way back');
  for (const [f, lines] of giving) {
    for (const l of lines) {
      assert.doesNotMatch(l, /`wrangler rollback(?! <version-id>`)/, f + ': a rollback with no version');
      assert.ok(l.indexOf('`wrangler triggers deploy`') > l.indexOf('`wrangler rollback'), f + ': the schedule is not set again after the rollback');
    }
  }
});
