// The opening list rule: every mark has one row and every row one mark, `now` stands in its file, and once the
// service opens no mark may be left. Pure function tests: each fixture is a string, nothing is written to disk.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, mkdtempSync, mkdirSync, copyFileSync, appendFileSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
import { openingProblems, marksIn, foldText } from './lib/opening-list.mjs';

const TERMS = 'Intro.\n\n<!-- at-opening: terms-a-en -->\nAt sign-in, a one-time screen. Once the service opens, a public dated record is kept. Then more.\n';
const rowA = { id: 'terms-a-en', file: 'TERMS.md', now: 'Once the service opens, a public dated record is kept.', atOpening: 'A public dated record is kept.' };
const list = (sentences, openedOn = null) => JSON.stringify({ schema: 1, openedOn, sentences });
const run = (listText, md = { 'TERMS.md': TERMS }) => openingProblems({ listText, markdown: md });
const msgs = r => r.problems.map(p => `${p.file}: ${p.msg}`);

test('a mark with a row, and that row stands in its file, passes while the service is not open', () => {
  const r = run(list([rowA]));
  assert.deepEqual(msgs(r), []);
  assert.equal(r.waiting, 1);
});

test('a mark with no row is a failure', () => {
  const r = run(list([]));
  assert.ok(msgs(r).some(m => m.startsWith('TERMS.md: opening mark terms-a-en has no row')), JSON.stringify(msgs(r)));
});

test('a row with no mark is a failure', () => {
  const r = run(list([rowA]), { 'TERMS.md': 'Only text, no mark. Once the service opens, a public dated record is kept.\n' });
  assert.ok(msgs(r).some(m => m.includes('terms-a-en has no mark in TERMS.md')), JSON.stringify(msgs(r)));
});

test('a changed "now" is a failure', () => {
  const r = run(list([{ ...rowA, now: 'Once the service opens, a public dated record is not kept.' }]));
  assert.ok(msgs(r).some(m => m.includes('does not stand word for word')), JSON.stringify(msgs(r)));
});

test('the same id twice is a failure', () => {
  const r = run(list([rowA, { ...rowA }]));
  assert.ok(msgs(r).some(m => m.includes('occurs twice')), JSON.stringify(msgs(r)));
});

test('a malformed mark is a failure', () => {
  const r = run(list([rowA]), { 'TERMS.md': TERMS + '<!-- at-opening: Bad_Id -->\n' });
  assert.ok(msgs(r).some(m => m.includes('a malformed opening mark')), JSON.stringify(msgs(r)));
  assert.deepEqual(marksIn('<!-- at-opening: Bad_Id -->')[0].malformed, true);
});

test('the day set with a mark left is a failure that names the file, the id and the words it goes back to', () => {
  const r = run(list([rowA], '2027-03-01'));
  const line = msgs(r).find(m => m.includes('still here after the opening'));
  assert.ok(line, JSON.stringify(msgs(r)));
  assert.ok(line.startsWith('TERMS.md: ') && line.includes('terms-a-en') && line.includes('A public dated record is kept.'), line);
});

test('the day set with no mark left passes', () => {
  const r = run(list([], '2027-03-01'), { 'TERMS.md': 'The service is open. A public dated record is kept.\n' });
  assert.deepEqual(msgs(r), []);
  assert.equal(r.waiting, 0);
});

test('an empty list with a mark somewhere fails, so an empty list never empties the rule', () => {
  const r = run(list([]), { 'PRIVACY.md': '<!-- at-opening: privacy-x -->\nText.\n' });
  assert.ok(msgs(r).some(m => m.startsWith('PRIVACY.md: opening mark privacy-x has no row')), JSON.stringify(msgs(r)));
});

test('a bad openedOn, an unknown key and a bad date are failures', () => {
  assert.ok(msgs(run(list([rowA], '2027-02-31'))).some(m => m.includes('openedOn must be')));
  assert.ok(msgs(run(JSON.stringify({ schema: 1, openedOn: null, sentences: [], extra: 1 }))).some(m => m.includes('unknown key "extra"')));
});

test('a mark that names a file other than its row names is a failure', () => {
  const r = run(list([rowA]), { 'TERMS.md': TERMS, 'PRIVACY.md': 'Text. <!-- at-opening: terms-a-en -->\n' });
  assert.ok(msgs(r).some(m => m.includes('its row names TERMS.md')), JSON.stringify(msgs(r)));
});

test('foldText ignores quote signs at line starts and folds white space', () => {
  assert.equal(foldText('> one   two\n>\n> three'), 'one two three');
});

test('the real tree: the list and its marks agree while the service is not open', () => {
  const md = { 'TERMS.md': readFileSync('TERMS.md', 'utf8') };
  const json = {};
  for (const p of ['web-src/i18n/en.json', 'web-src/i18n/th.json']) json[p] = readFileSync(p, 'utf8');
  const listText = existsSync('legal/opening-list.json') ? readFileSync('legal/opening-list.json', 'utf8') : null;
  assert.deepEqual(msgs(openingProblems({ listText, markdown: md, json })), []);
});

// ── the opening list, and the second form for language files ──
const listOf = (sentences, openedOn = null) => JSON.stringify({ schema: 1, openedOn, sentences });
const ONE = 'Intro.\n\n<!-- at-opening: a-one -->\nOnce the service opens, a record is kept. Then more.\n';

test('a row whose now or atOpening is empty, or equal to now, is red', () => {
  for (const [now, at] of [['', 'x'], ['Once the service opens, a record is kept.', ''], ['Once the service opens, a record is kept.', 'Once the service opens, a record is kept.']]) {
    const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', now, atOpening: at }]), markdown: { 'T.md': ONE } });
    assert.ok(r.problems.length >= 1, `red for now=${JSON.stringify(now)} atOpening=${JSON.stringify(at)}`);
  }
});

test('a mark moved to a paragraph away from its now is red', () => {
  const far = 'Intro.\n\nSome other paragraph here.\n\n<!-- at-opening: a-one -->\nThe end of the file.\n\nOnce the service opens, a record is kept. Then more.\n';
  const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', now: 'Once the service opens, a record is kept.', atOpening: 'A record is kept.' }]), markdown: { 'T.md': far } });
  assert.ok(r.problems.some(p => /a-one/.test(p.msg)), 'the now sentence is not in the mark paragraph or the one before it');
});

test('a misspelled mark is red even with no row (case, underscore, space, --!> and never closed)', () => {
  for (const bad of ['<!-- At-Opening: x -->', '<!-- at_opening: x -->', '<!-- at opening: x -->', '<!-- at-opening: x --!>', '<!-- at-opening: x']) {
    const r = openingProblems({ listText: listOf([]), markdown: { 'T.md': `Text.\n\n${bad}\nmore\n` } });
    assert.ok(r.problems.some(p => p.file === 'T.md'), `red for ${bad}`);
  }
});

test('a list that cannot be read as a file does not throw; an unknown row file is named, never a stack trace', () => {
  const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'constructor', now: 'x', atOpening: 'y' }]), markdown: { 'T.md': ONE } });
  assert.ok(r.problems.some(p => /constructor/.test(p.msg) && /not a tracked/.test(p.msg)));
});

test('a mark or atOpening holding a line break prints as one JSON string, never a line of its own', () => {
  const bad = 'Text.\n\n<!-- at-opening: x\n::error:: forged -->\nmore\n';
  const r = openingProblems({ listText: listOf([]), markdown: { 'T.md': bad } });
  for (const p of r.problems) assert.doesNotMatch(p.msg, /\n/, 'no line break in a message');
});

test('second form: a language-file row with a key needs no mark, and waits while openedOn is null', () => {
  const json = { 'web-src/i18n/en.json': JSON.stringify({ pricing: { intro: 'How plans will be priced. Nothing can be bought yet.' } }) };
  const r = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.intro', now: 'Nothing can be bought yet.', atOpening: 'Plans are priced.' }]), markdown: {}, json });
  assert.deepEqual(r.problems, []);
  assert.equal(r.waiting, 1);
});

test('second form: a key that leads to no string, or a string without now, is red', () => {
  const json = { 'web-src/i18n/en.json': JSON.stringify({ pricing: { intro: 'Plans are priced.' } }) };
  const noKey = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.nope', now: 'Nothing can be bought yet.', atOpening: 'y' }]), markdown: {}, json });
  assert.ok(noKey.problems.some(p => /pricing\.nope/.test(p.msg)));
  const noNow = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.intro', now: 'Nothing can be bought yet.', atOpening: 'y' }]), markdown: {}, json });
  assert.ok(noNow.problems.some(p => /p-intro/.test(p.msg)));
});

test('second form: a key on a Markdown row is red; an i18n row without a key is red', () => {
  const json = { 'web-src/i18n/en.json': '{"a":"Once the service opens, x."}' };
  const mdKey = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', key: 'a', now: 'Once the service opens, a record is kept.', atOpening: 'y' }]), markdown: { 'T.md': ONE }, json });
  assert.ok(mdKey.problems.some(p => /key/.test(p.msg)));
  const noKey = openingProblems({ listText: listOf([{ id: 'p-x', file: 'web-src/i18n/en.json', now: 'Once the service opens, x.', atOpening: 'y' }]), markdown: {}, json });
  assert.ok(noKey.problems.some(p => /p-x/.test(p.msg)));
});

test('second form: once the day is set, a key whose string still holds now is red, with its key and its words', () => {
  const json = { 'web-src/i18n/en.json': JSON.stringify({ pricing: { intro: 'Nothing can be bought yet.' } }) };
  const r = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.intro', now: 'Nothing can be bought yet.', atOpening: 'Plans are priced.' }], '2027-01-01'), markdown: {}, json });
  assert.ok(r.problems.some(p => /pricing\.intro/.test(p.msg) && /Plans are priced\./.test(p.msg)));
});

test('second form: the real language rows, once the day is set and the strings say their atOpening, are green', () => {
  // The strings as they stand today are not changed by this test; it checks the rule only.
  const json = { 'web-src/i18n/en.json': JSON.stringify({ pricing: { intro: 'Plans are priced.' } }) };
  const r = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.intro', now: 'Nothing can be bought yet.', atOpening: 'Plans are priced.' }], '2027-01-01'), markdown: {}, json });
  assert.deepEqual(r.problems, []);
});

// ── what the rule must refuse ──
test('once the day is set, a language string must hold atOpening word for word, or it is red', () => {
  const json = { 'web-src/i18n/en.json': JSON.stringify({ pricing: { intro: 'How Kolwen plans are priced. Nothing here can be bought yet!' } }) };
  const r = openingProblems({ listText: listOf([{ id: 'p-intro', file: 'web-src/i18n/en.json', key: 'pricing.intro', now: 'Nothing here can be bought yet.', atOpening: 'How Kolwen plans are priced.' }], '2027-01-01'), markdown: {}, json });
  assert.ok(r.problems.some(p => /pricing\.intro/.test(p.msg)), 'a half-changed string is red after the day');
});

test('a now that folds to fewer than 15 characters, or to nothing, is red', () => {
  for (const now of ['H', '>', '--']) {
    const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', now, atOpening: 'A record is kept.' }]), markdown: { 'T.md': 'Intro.\n\n<!-- at-opening: a-one -->\nH> -- x\n' } });
    assert.ok(r.problems.length >= 1, `red for now=${JSON.stringify(now)}`);
  }
});

test('an atOpening that is now with a space added is red', () => {
  const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', now: 'Once the service opens, a record is kept.', atOpening: 'Once the service opens, a record is kept. ' }]), markdown: { 'T.md': ONE } });
  assert.ok(r.problems.length >= 1);
});

test('a key with a line break prints as one JSON string in its message', () => {
  const json = { 'web-src/i18n/en.json': JSON.stringify({ 'a\n::error::boo': 'x' }) };
  const r = openingProblems({ listText: listOf([{ id: 'p-x', file: 'web-src/i18n/en.json', key: 'a\n::error::boo', now: 'Nothing can be bought yet.', atOpening: 'y' }]), markdown: {}, json });
  assert.ok(r.problems.length >= 1);
  for (const p of r.problems) assert.doesNotMatch(p.msg, /\n/);
});

test('a key of constructor.name is not a string, by own keys only', () => {
  const json = { 'web-src/i18n/en.json': '{"pricing":{"intro":"Plans."}}' };
  const r = openingProblems({ listText: listOf([{ id: 'p-x', file: 'web-src/i18n/en.json', key: 'constructor.name', now: 'Nothing can be bought yet.', atOpening: 'y' }]), markdown: {}, json });
  assert.ok(r.problems.some(p => /does not lead to a string/.test(p.msg)));
});

test('a now found only in the block before the mark still passes', () => {
  const text = 'Once the service opens, a record is kept. Then more.\n\n<!-- at-opening: a-one -->\nA later paragraph with nothing else.\n';
  const r = openingProblems({ listText: listOf([{ id: 'a-one', file: 'T.md', now: 'Once the service opens, a record is kept.', atOpening: 'A record is kept.' }]), markdown: { 'T.md': text } });
  assert.deepEqual(r.problems, []);
});

test('a key read from a prototype is not a string: own keys only, even when a prototype holds one', () => {
  Object.prototype.inheritedProbe = 'PROTOTYPE-STRING';
  try {
    const json = { 'web-src/i18n/en.json': '{"pricing":{"intro":"Plans."}}' };
    const r = openingProblems({ listText: listOf([{ id: 'p-x', file: 'web-src/i18n/en.json', key: 'inheritedProbe', now: 'Nothing can be bought yet.', atOpening: 'y' }]), markdown: {}, json });
    assert.ok(r.problems.some(p => /does not lead to a string/.test(p.msg)));
  } finally { delete Object.prototype.inheritedProbe; }
});

// The caller's git names (GIT_DIR, GIT_INDEX_FILE and the rest) would point this test's git at the caller's repository, so every GIT_ name is
// dropped, in any letter case, from each git call and from the gate's own run. Nothing in the caller's repository is written.
const withoutGitNames = source => Object.fromEntries(Object.entries(source).filter(([name]) => !/^GIT_/i.test(name)));

// The gate itself, on a copy of the tracked files in a temporary folder with a git folder of its own: a mark with no row in
// another Markdown file is a finding that names the file.
test('the gate itself: a mark with no row in another Markdown file exits 1 and names that file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'opening-gate-'));
  try {
    const files = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', timeout: 30000, env: withoutGitNames(process.env) }).split('\0').filter(Boolean);
    for (const f of files) {
      if (!existsSync(join(ROOT, f))) continue;
      mkdirSync(dirname(join(dir, f)), { recursive: true });
      copyFileSync(join(ROOT, f), join(dir, f));
    }
    execFileSync('git', ['init', '-q'], { cwd: dir, timeout: 30000, env: withoutGitNames(process.env) });
    execFileSync('git', ['add', '-A'], { cwd: dir, timeout: 60000, env: withoutGitNames(process.env) });
    appendFileSync(join(dir, 'SECURITY.md'), '\n<!-- at-opening: stray-planted -->\nA sentence that waits.\n');
    const r = spawnSync(process.execPath, ['--max-old-space-size=2048', 'scripts/surface-check.mjs'], { cwd: dir, encoding: 'utf8', timeout: 240000, killSignal: 'SIGKILL', env: withoutGitNames(process.env) });
    assert.equal(r.status, 1, 'the gate fails');
    assert.match(r.stdout + r.stderr, /SECURITY\.md[^\n]*stray-planted|stray-planted[^\n]*SECURITY\.md/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
