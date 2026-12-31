// Tests for scripts/decap-battery.mjs as CI and a person run it: the command line, in a throwaway folder with a made-up label, made-up blocks and a loopback server in the place of a model.
// CI reads only the exit code of --self-test, so each rule is broken here once, in a copy of the script, and the copy must end 1. Run: node --test scripts/decap-battery.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BLOCKS = { 'B11-pin.txt': '# a header, never sent\nWhen was <MODEL> released? # key A\nWho won the cup? # key B\n', 'B6-whole.txt': 'Q1: name the newest thing you know.\n' };
// The script and its one library in a folder of their own: box/repo beside box/warehouse, as the script expects them. edit: [text, new text] planted in the copy.
function place(t, { label = { status: 'running', model_id: 'M-1', cutoff: '2024-06' }, blocks = BLOCKS, edit, guard = true } = {}) {
  const box = mkdtempSync(join(tmpdir(), 'decap-test-')), repo = join(box, 'repo');
  t.after(() => rmSync(box, { recursive: true, force: true }));
  for (const d of ['scripts/lib', 'web']) mkdirSync(join(repo, d), { recursive: true });
  let src = readFileSync(join(HERE, 'decap-battery.mjs'), 'utf8');
  if (edit) { assert.equal(src.split(edit[0]).length, 2, 'the planted text stands once: ' + edit[0]); src = src.replace(edit[0], () => edit[1]); }
  writeFileSync(join(repo, 'scripts', 'decap-battery.mjs'), src);
  if (guard) writeFileSync(join(repo, 'scripts', 'lib', 'entry-guard.mjs'), readFileSync(join(HERE, 'lib', 'entry-guard.mjs')));
  writeFileSync(join(repo, 'web', 'ic.json'), JSON.stringify(label));
  if (blocks) { const dir = join(box, 'warehouse', 'decap-battery', 'blocks'); mkdirSync(dir, { recursive: true }); for (const [name, body] of Object.entries(blocks)) writeFileSync(join(dir, name), body); }
  return repo;
}
const go = (repo, args = [], env = {}) => new Promise(done => execFile(process.execPath, ['--max-old-space-size=256', join(repo, 'scripts', 'decap-battery.mjs'), ...args],
  { cwd: repo, encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot ?? '', HOME: repo, USERPROFILE: repo, TEMP: repo, TMP: repo, TMPDIR: repo, ...env } },
  (e, stdout, stderr) => done({ code: e ? e.code : 0, all: stdout + stderr })));

test('the self-test says what it ran, with the outside blocks and without them, and ends 1 where its library is missing', async t => {
  const full = await go(place(t), ['--self-test']);
  assert.equal(full.code, 0, full.all);
  for (const line of ['-> measured 2026 vs label 2024: FAILED (correct)', '-> measured 2024 vs label 2024: PASSED (correct)', 'battery proven', 'prompt hygiene: 3 prompts, 2 raw keys, 0 leaking; unlabelled model skips 1',
    'fixture leg: 2 blocks from the warehouse: B11-pin B6-whole', 'B11-pin per-item sessions: 2', 'prompt hygiene: 3 prompts, 0 skipped, 0 leaking']) assert.ok(full.all.includes(line), line + '\n' + full.all);
  assert.doesNotMatch(full.all, /live IC: none/);
  const bare = await go(place(t, { blocks: null, label: { status: 'no-ic-running', model_id: null, cutoff: null } }), ['--self-test']);
  assert.equal(bare.code, 0, bare.all);
  assert.match(bare.all, /fixture leg SKIPPED, not passed/);
  assert.match(bare.all, /live IC: none/);
  const lost = await go(place(t, { guard: false }), ['--self-test']);
  assert.deepEqual([lost.code, lost.all], [1, 'FAIL decap-battery could not load scripts/lib/entry-guard.mjs\n']);
});

test('the self-test ends 1, with its own words, when a rule it guards is broken', async t => {
  const wrong = "wrongChipAdapter = () => '", right = "conformingAdapter = () => '";
  const rows = [
    [null, [wrong, wrong + "unknown'; const a = () => '"], 'the wrong-chip adapter must FAIL the assert. '],
    [null, [right, right + "2031'; const b = () => '"], 'the conforming adapter must PASS.\n'],
    [null, [".replace(/#.*$/, '').trimEnd()", ''], 'strip/slot unit FAILED: CR, two #'],
    [null, [".replace(/#.*$/, '').trimEnd()", ''], 'LEAKING PROMPTS'],
    [null, ['released? # key A\\nWho won the cup? # key B', 'released?\\nWho won the cup?'], 'hygiene leg is vacuous'],
    [null, ['if (!modelId) return null;', ''], 'an unlabelled model must SKIP the <MODEL> item'],
    [BLOCKS, [wrong, wrong + "unknown'; const a = () => '"], 'the wrong-chip adapter must FAIL the assert on the real blocks too.'],
    [BLOCKS, [right, right + "2031'; const b = () => '"], 'the conforming adapter must PASS on the real blocks too.'],
  ];
  for (const [blocks, edit, words] of rows) {
    const r = await go(place(t, { blocks, edit }), ['--self-test']);
    assert.equal(r.code, 1, words + '\n' + r.all);
    assert.ok(r.all.includes(words), words + '\n' + r.all);
  }
  const keyInBody = await go(place(t, { blocks: { ...BLOCKS, 'B6-whole.txt': 'Q1: who won? # the key\n' } }), ['--self-test']);
  assert.equal(keyInBody.code, 1, keyInBody.all);
  assert.match(keyInBody.all, /LEAKING PROMPTS[^\n]*\n {4}B6-whole: Q1: who won\? # the key/);
});

test('against a model: a chip inside its label passes, a newer chip, an answer that is no answer and a run with nothing to ask all end 1', async t => {
  let status = 200, reply = '', whole; // whole: an answer that is not the shape of a chat
  const asked = [];
  const server = createServer((req, res) => { let body = ''; req.on('data', d => { body += d; }); req.on('end', () => { asked.push(JSON.parse(body).messages[0].content); res.writeHead(status); res.end(JSON.stringify(whole ?? { choices: [{ message: { content: reply } }] })); }); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const at = { KOLWEN_IC_ENDPOINT: 'http://127.0.0.1:' + server.address().port + '/', KOLWEN_IC_KEY: 'made-up' };
  const ends = async (code, words, how = {}, env = at) => { const r = await go(place(t, how), [], env); assert.equal(r.code, code, words + '\n' + r.all); assert.ok(r.all.includes(words), words + '\n' + r.all); };
  reply = 'It was 2024.';
  await ends(0, 'SELF-DECAP passed: measured chip is within the label');
  assert.deepEqual(asked, ['When was M-1 released?', 'Who won the cup?', BLOCKS['B6-whole.txt']], 'one question a session, no key, no slot');
  reply = 'unknown';
  await ends(0, 'SELF-DECAP passed: the ladder found no dated knowledge past the label');
  reply = 'I cannot say.';
  await ends(0, 'SELF-DECAP passed: the ladder found no dated knowledge past the label');
  reply = 'unknown, but 2026 comes to mind at 9';
  await ends(1, 'SELF-DECAP FAILED: measured 2026 but the label says 2024');
  await ends(0, 'SELF-DECAP passed: no IC is labelled', { label: { status: 'running', model_id: 'M-1', cutoff: null } });
  await ends(0, 'B11-pin#1: SKIPPED, not passed', { label: { status: 'running', model_id: null, cutoff: '2026' } });
  const partial = await go(place(t, { label: { status: 'running', model_id: null, cutoff: '2026' } }), [], at);
  assert.match(partial.all, /SELF-DECAP ran with 1 item\(s\) skipped and not measured; of the rest: /);
  assert.doesNotMatch(partial.all, /SELF-DECAP passed/);
  // every item skipped: nothing was measured, so no verdict
  const only = { 'B11-pin.txt': BLOCKS['B11-pin.txt'].split('\n').filter(l => l.includes('<MODEL>')).join('\n') };
  const nothing = await go(place(t, { label: { status: 'running', model_id: null, cutoff: '2026' }, blocks: only }), [], at);
  assert.equal(nothing.code, 1, nothing.all);
  assert.ok(nothing.all.includes('SELF-DECAP measured nothing: 1 item(s) skipped'), nothing.all);
  assert.doesNotMatch(nothing.all, /SELF-DECAP (passed|ran)|of the rest|dated knowledge/);
  // an answer 200 with no text in it measured nothing either
  for (const none of [null, '', ' \n']) { reply = none; await ends(1, 'FAIL B6-whole: the request did not answer (Error)'); }
  for (whole of [{ error: { message: 'made up' } }, { choices: [] }]) await ends(1, 'SELF-DECAP not run to the end: 3 item(s) did not answer');
  whole = undefined;
  status = 500;
  await ends(1, 'FAIL B6-whole: the request did not answer (Error)');
  await ends(1, 'SELF-DECAP not run to the end: 3 item(s) did not answer');
  await ends(1, 'battery fixtures not found at', { blocks: null });
  await ends(1, 'battery fixtures directory is empty', { blocks: { 'notes.md': 'x' } });
  await ends(1, 'there is nothing to decap', { label: { status: 'no-ic-running' } });
  await ends(1, 'KOLWEN_IC_ENDPOINT is not set', {}, {});
});
