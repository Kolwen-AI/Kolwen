// Tests for scripts/reply-language-check.mjs in endpoint mode: a reply the endpoint sends back is text this run did not write, so a finding quotes it as one escaped field.
// A local endpoint answers every request with a reply that carries a line break, a carriage return and an escape, the Thai message is answered in English on every path, and
// the report must still give each finding one line with no raw control character. The check runs as a child process, so the endpoint can answer while the child waits.
// Run: node --test scripts/reply-language-check.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile, spawnSync } from 'node:child_process';
import { createServer } from 'node:http';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTROLS = String.fromCharCode(10, 13, 27); // a line break, a carriage return, an escape

// The child gets a home and a temporary folder of its own (made here, under the OS temp folder, and removed by the caller), a heap cap as the other tests' children
// have, and a kill timer. Nothing it writes or reads reaches this user's home or the shared temporary folder.
const runEndpoint = (url, home) => new Promise(done => {
  const env = { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, KOLWEN_CHAT_ENDPOINT: url };
  execFile(process.execPath, ['--max-old-space-size=512', join(ROOT, 'scripts', 'reply-language-check.mjs')], { env, encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL', maxBuffer: 1 << 20 },
    (err, stdout, stderr) => done({ code: err ? err.code : 0, stdout, stderr }));
});

test('the endpoint report writes a reply with a line break, a carriage return and an escape as one escaped field, and no raw control character reaches it', async () => {
  const server = createServer((req, res) => {
    req.resume();
    req.on('end', () => { res.setHeader('content-type', 'application/json'); res.end(JSON.stringify({ reply: 'Hello' + CONTROLS + '[31mred' })); });
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const home = mkdtempSync(join(tmpdir(), 'kolwen-reply-test-'));
  try {
    const { code, stderr } = await runEndpoint(`http://127.0.0.1:${server.address().port}/chat`, home);
    assert.equal(code, 1, 'a reply in the wrong language is a failure: ' + stderr);
    assert.doesNotMatch(stderr, /[\r\u001b]/, 'no raw carriage return or escape in the report');
    const finding = stderr.split('\n').filter(l => l.includes('th/normal answered in'));
    assert.equal(finding.length, 1, 'one line for the finding: ' + JSON.stringify(finding));
    assert.ok(finding[0].endsWith('answered in en: Hello\\n\\r\\u001b[31mred'), finding[0]);
  } finally {
    server.close();
    rmSync(home, { recursive: true, force: true });
  }
});

// The check in a git folder of its own: files is what the tree holds; edit: [text, new text] planted in the copy of the check.
const inTree = async (t, args, { files = {}, edit, git = true, drop, env = {} } = {}) => {
  const dir = mkdtempSync(join(tmpdir(), 'kolwen-reply-tree-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'scripts', 'lib'), { recursive: true });
  let src = readFileSync(join(ROOT, 'scripts', 'reply-language-check.mjs'), 'utf8');
  if (edit) { assert.equal(src.split(edit[0]).length, 2, 'the planted text stands once: ' + edit[0]); src = src.replace(edit[0], () => edit[1]); }
  writeFileSync(join(dir, 'scripts', 'reply-language-check.mjs'), src);
  cpSync(join(ROOT, 'scripts', 'lib'), join(dir, 'scripts', 'lib'), { recursive: true });
  if (drop) rmSync(join(dir, 'scripts', drop));
  for (const [name, text] of Object.entries({ 'web/index.html': '<p>x</p>\n', ...files })) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); }
  const own = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot ?? '', HOME: dir, USERPROFILE: dir, TEMP: dir, TMP: dir, TMPDIR: dir, GIT_CEILING_DIRECTORIES: dirname(dir), ...env };
  if (git) for (const a of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', a, { cwd: dir, env: own, timeout: 60000 }).status, 0, 'git ' + a[0]);
  const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts', 'reply-language-check.mjs'), ...args], { cwd: dir, env: own, encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL' });
  return { code: r.status, all: r.stdout + r.stderr };
};

test('the scan ends 1 on a reply written in one language, names its file, and leaves the tools of scripts/ and brand/ out', async t => {
  const thai = "export const reply = '" + String.fromCharCode(0x0e02, 0x0e2d) + "';\n";
  const rest = { 'npm/index.js': 'export {};\n', 'py/demo.py': 'x = 1\n' };
  const tools = { 'scripts/tool.mjs': thai, 'brand/tool.mjs': thai };
  const good = await inTree(t, ['--scan'], { files: { ...tools, ...rest, 'worker/index.mjs': 'export default {};\n' } });
  assert.deepEqual([good.code, good.all.includes('scan passed')], [0, true], good.all);
  assert.match(good.all, / 3 reply-emitting files/);
  const bad = await inTree(t, ['--scan'], { files: { ...tools, ...rest, 'worker/index.mjs': thai } });
  assert.equal(bad.code, 1, bad.all);
  assert.match(bad.all, /reply-language scan FAILED:\n {2}- worker\/index\.mjs: contains non-Latin text in a reply-emitting file/);
  const noGit = await inTree(t, ['--scan'], { git: false });
  assert.equal(noGit.code, 1, noGit.all);
  assert.match(noGit.all, /did not finish \(Command failed: git ls-files/);
  const noGuard = await inTree(t, ['--scan'], { drop: 'lib/entry-guard.mjs' });
  assert.deepEqual([noGuard.code, noGuard.all], [1, 'FAIL reply-language-check could not load scripts/lib/entry-guard.mjs\n']);
});

test('the self-test ends 1 when its red fixture passes or its green one does not, and the scan when a language of the site has no message', async t => {
  const rows = [
    ['--self-test', ["synanticAdapter = () => '", "synanticAdapter = (lang, path) => conformingAdapter(lang, path) ?? '"], 'The harness cannot detect the failure it exists for.'],
    ['--self-test', ["refusal: 'I cannot help with that.'", "refusal: '1'"], 'the conforming fixture must pass:\n    en/refusal -> unknown'],
    ['--scan', ["  en: 'Do you have an enterprise plan?',\n", ''], 'the language "en" (web/en/) has no words in the rule [the language of a reply]'],
  ];
  for (const [arg, edit, words] of rows) {
    const r = await inTree(t, [arg], { edit });
    assert.equal(r.code, 1, words + '\n' + r.all);
    assert.ok(r.all.includes(words), words + '\n' + r.all);
  }
});

test('the endpoint run ends 1 when no address is set and when a request is refused, and 0 when every answer is in the language of the message', async t => {
  const unset = await inTree(t, []);
  assert.equal(unset.code, 1, unset.all);
  assert.match(unset.all, /no KOLWEN_CHAT_ENDPOINT set and no mode given/);
  let status = 200;
  const server = createServer((req, res) => { let body = ''; req.on('data', d => { body += d; }); req.on('end', () => { res.writeHead(status); res.end(JSON.stringify({ reply: JSON.parse(body).message })); }); });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const home = mkdtempSync(join(tmpdir(), 'kolwen-reply-test-'));
  t.after(() => { server.closeAllConnections(); server.close(); rmSync(home, { recursive: true, force: true }); });
  const url = 'http://127.0.0.1:' + server.address().port + '/chat';
  const same = await runEndpoint(url, home);
  assert.deepEqual([same.code, same.stdout.includes('reply-language passed against')], [0, true], same.stderr);
  status = 500;
  const refused = await runEndpoint(url, home);
  assert.equal(refused.code, 1, refused.stdout);
  assert.equal(refused.stderr.split('\n').filter(l => l.endsWith('answered in no answer: Error')).length, 20, refused.stderr);
});

test('the scan ends 1 when a package folder holds nothing to scan, and when a file is not UTF-8 text', async t => {
  const files = { 'worker/index.mjs': 'export default {};\n', 'npm/index.js': 'export {};\n', 'py/demo.py': 'x = 1\n' };
  const good = await inTree(t, ['--scan'], { files });
  assert.equal(good.code, 0, good.all);
  const { 'worker/index.mjs': gone, ...rest } = files;
  const missing = await inTree(t, ['--scan'], { files: rest });
  assert.equal(missing.code, 1, missing.all);
  assert.match(missing.all, /- worker\/: git lists no reply-emitting file there/);
  const thai = Buffer.from('\ufeffexport const reply = "' + String.fromCharCode(0x0e02) + '";\n', 'utf16le');
  const wide = await inTree(t, ['--scan'], { files: { ...files, 'worker/index.mjs': thai } });
  assert.equal(wide.code, 1, wide.all);
  assert.match(wide.all, /- worker\/index\.mjs: it is not UTF-8 text \(utf-16\)/);
});

test('the scan reads every script and every module spelling: a Cyrillic, Hangul or Arabic reply, and one in a .cjs, .mts or .tsx file, end 1', async t => {
  const rest = { 'npm/index.js': 'export {};\n', 'py/demo.py': 'x = 1\n', 'worker/index.mjs': "export default 'caf\u00e9 5 \u00b5s';\n" };
  assert.equal((await inTree(t, ['--scan'], { files: rest })).code, 0, 'accented Latin and a sign pass');
  // the last one is the baht sign: no letter, and refused before as now
  for (const [file, code] of [['worker/a.mjs', 0x0434], ['worker/a.mjs', 0xd55c], ['worker/a.mjs', 0x0639], ['worker/a.cjs', 0x0e02], ['worker/a.mts', 0x0e02], ['worker/a.tsx', 0x0e02], ['worker/a.mjs', 0x0e3f]]) {
    const r = await inTree(t, ['--scan'], { files: { ...rest, [file]: "export const reply = '" + String.fromCharCode(code) + "';\n" } });
    assert.equal(r.code, 1, file + ' U+' + code.toString(16) + '\n' + r.all);
    assert.ok(r.all.includes('- ' + file + ': contains non-Latin text'), r.all);
  }
});
