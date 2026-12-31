// The label script against a fetch of its own (no network), and the workflow that runs it, read from the file.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, LABEL } from './gate-files-label.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

// One run against a planted pull request: `pages` are the file pages, `after` the labels read back, `writeStatus` the write's answer,
// `changed` the number of changed files the pull request itself gives.
async function labelRun({ pages, after = [LABEL], writeStatus = 200, readStatus = 200, number = '7', changed = pages.flat().length }) {
  const requests = [], lines = [];
  const reply = (status, data) => new Response(JSON.stringify(data), { status });
  const fetch = async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    requests.push({ method: init.method, path: pathname, page: searchParams.get('page'), body: init.body });
    assert.ok(init.signal instanceof AbortSignal, 'every request carries a deadline');
    assert.equal(new URL(url).origin, 'https://api.github.com');
    assert.equal(init.headers.authorization, 'Bearer t');
    if (init.method === 'POST') return reply(writeStatus, after.map(name => ({ name })));
    if (pathname.endsWith('/files')) return reply(readStatus, pages[Number(searchParams.get('page')) - 1] ?? []);
    if (pathname === '/repos/o/r/pulls/7') return reply(200, { changed_files: changed });
    return reply(200, after.map(name => ({ name })));
  };
  const env = { GITHUB_TOKEN: 't', GITHUB_REPOSITORY: 'o/r', ...(number === null ? {} : { PR_NUMBER: number }) };
  const code = await run({ env, fetch, log: l => lines.push(l) });
  return { code, requests, writes: requests.filter(r => r.method === 'POST'), log: lines.join('\n') };
}
const file = (filename, previous_filename) => ({ filename, previous_filename });
const docs = n => Array.from({ length: n }, (_, i) => file(`docs/${i}.md`));

for (const path of ['.github/workflows/x.yml', '.githooks/pre-commit', 'scripts/x.mjs']) {
  test(`a change to ${path} is labelled, and a label missing on the read back ends 1`, async () => {
    const ok = await labelRun({ pages: [[file('docs/a.md'), file(path)]] });
    assert.equal(ok.code, 0, ok.log);
    assert.deepEqual(ok.writes.map(w => [w.path, JSON.parse(w.body)]), [['/repos/o/r/issues/7/labels', { labels: [LABEL] }]]);
    assert.equal(ok.requests.at(-1).method, 'GET', 'the labels are read back after the write');
    const lost = await labelRun({ pages: [[file(path)]], after: ['other'] });
    assert.equal(lost.code, 1, 'the write answered 200 and the label is not there');
  });
}

test('the second page of files is read', async () => {
  const r = await labelRun({ pages: [docs(100), [file('scripts/x.mjs')]] });
  assert.deepEqual([r.code, r.writes.length], [0, 1], r.log);
});

test('a rename out of a folder counts by its old name', async () => {
  const r = await labelRun({ pages: [[file('docs/x.mjs', 'scripts/x.mjs')]] });
  assert.deepEqual([r.code, r.writes.length], [0, 1], r.log);
});

test('scripts-old/x and docs/scripts/x do not count: exit 0, said, nothing written', async () => {
  const r = await labelRun({ pages: [[file('scripts-old/x'), file('docs/scripts/x'), file('.github-old/x')]] });
  assert.deepEqual([r.code, r.writes.length], [0, 0], r.log);
  assert.match(r.log, /no label/);
});

test('a file list that reaches 3,000 files counts as touching, and no further page is asked', async () => {
  const r = await labelRun({ pages: Array.from({ length: 30 }, () => docs(100)) });
  assert.deepEqual([r.code, r.writes.length, r.requests.filter(q => q.path.endsWith('/files')).length], [0, 1, 30], r.log);
});

test('a 403 on the write ends 1, even where the label is already there', async () => {
  const r = await labelRun({ pages: [[file('scripts/x')]], writeStatus: 403 });
  assert.equal(r.code, 1, r.log);
  assert.match(r.log, /answered 403/);
});

test('a failed read ends 1, and so does a missing or malformed PR_NUMBER, before any request', async () => {
  const read = await labelRun({ pages: [[file('docs/a')]], readStatus: 500 });
  assert.equal(read.code, 1, read.log);
  for (const number of [null, '', '0', '-1', '1.5', '7/files', 'seven']) { // null: the variable is absent
    const r = await labelRun({ pages: [[file('scripts/x')]], number });
    assert.deepEqual([r.code, r.requests.length], [1, 0], `number ${JSON.stringify(number)}`);
  }
});

test('run as a program with nothing to read, it ends 1 and never quietly', () => {
  const env = { ...process.env, GITHUB_TOKEN: '', GITHUB_REPOSITORY: '', PR_NUMBER: '' };
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', join(ROOT, 'scripts/gate-files-label.mjs')], { env, encoding: 'utf8', timeout: 30000 });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /gate-files-label failed/);
});

test('the workflow: pull_request and no wider event, two permissions, pinned actions, no pull request text in a shell line', () => {
  const read = name => readFileSync(join(ROOT, '.github/workflows', name), 'utf8').replace(/\r\n/g, '\n');
  const code = read('gate-files-label.yml').split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
  assert.match(code, /^on:\n  pull_request:\n    branches: \[main\]\n    types: \[opened, synchronize, reopened\]\n\n/m, 'the one event');
  assert.deepEqual([...code.matchAll(/\bref:.*/g)].map(m => m[0].trim()), ['ref: ${{ github.event.pull_request.base.sha }}'], 'the one ref is the base commit');
  assert.doesNotMatch(code, /head\.|head_ref|\brepository:/, 'no other ref is checked out, and no branch name or head value is read into a line');
  const blocks = [...code.matchAll(/^( *)permissions:\n((?:\1 {2}.*\n)+)/gm)].map(m => m[2].trim().split('\n').map(l => l.trim()));
  assert.deepEqual(blocks, [['contents: read'], ['contents: read', 'pull-requests: write']]);
  assert.equal(code.match(/permissions:/g).length, 2);
  const uses = [...code.matchAll(/uses: (\S+)/g)].map(m => m[1]);
  assert.equal(uses.length, 2);
  for (const u of uses) {
    assert.match(u, /@[0-9a-f]{40}$/);
    assert.ok(read('ci.yml').includes(u), `${u} is the pin ci.yml uses`);
  }
  assert.match(code, /persist-credentials: false/);
  assert.doesNotMatch(code, /continue-on-error|^\s*(?:- )?if:/m, 'the job is never skipped and its failure is never hidden');
  assert.deepEqual([...code.matchAll(/\brun: (.*)$/gm)].map(m => m[1]), ['node scripts/gate-files-label.mjs']);
  assert.match(code, /^        env:\n          GITHUB_TOKEN: \$\{\{ github\.token \}\}\n          PR_NUMBER: \$\{\{ github\.event\.pull_request\.number \}\}\n        run: /m, 'the number comes from the workflow');
});

test('a file the checks run outside the three folders counts, one of each kind', async () => {
  for (const name of ['tools/x.ps1', 'worker/index.mjs', 'brand/make-brand.mjs', 'package.json', '.npmrc', 'npm/package.json', 'py/src/kolwen/__init__.py', 'package-lock.json', 'py/requirements-build.txt', 'py/pyproject.toml', 'npm/.npmrc', 'json.py', '.htmlvalidate.json', '.markdownlint-cli2.mjs']) {
    const r = await labelRun({ pages: [[file(name)]] });
    assert.deepEqual([r.code, r.writes.length], [0, 1], name + ': ' + r.log);
  }
});

test('a file that is only read does not count', async () => {
  const names = ['brand/kolwen-wordmark.png', 'brand/README.md', 'npm/README.md', 'py/README.md', 'docs/package.json', 'x/.npmrc', 'brand/old/x.mjs', 'web/index.html'];
  const r = await labelRun({ pages: [names.map(n => file(n))] });
  assert.deepEqual([r.code, r.writes.length], [0, 0], r.log);
});

test('with no token or no repository name it ends 1 before any request, and an answer 200 that is not a list ends 1', async () => {
  let asked = 0;
  const fetch = async () => { asked++; return new Response('"docs"', { status: 200 }); };
  const go = env => run({ env: { PR_NUMBER: '7', ...env }, fetch, log: () => {} });
  assert.deepEqual([await go({ GITHUB_REPOSITORY: 'o/r' }), await go({ GITHUB_TOKEN: 't' }), asked], [1, 1, 0]);
  assert.deepEqual([await go({ GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 't' }), asked], [1, 1]);
});

test('the label is written out here, not read from the script: "touches checks", and the log names the file that asked for it', async () => {
  const r = await labelRun({ pages: [[file('scripts/x.mjs')]], after: ['touches checks'] });
  assert.equal(r.code, 0, r.log);
  assert.deepEqual(JSON.parse(r.writes[0].body), { labels: ['touches checks'] });
  assert.match(r.log, /^a file of the checks: "scripts\/x\.mjs"$/m);
});

test('THREAT_MODEL.md names the files at the root that the label counts', () => {
  const row = readFileSync(join(ROOT, 'THREAT_MODEL.md'), 'utf8').match(/^\| Pull request label \|.*$/m)[0];
  for (const name of ['`.py` file', '`.htmlvalidate.*`', '`.markdownlint*`']) assert.ok(row.includes(name), 'the row does not name ' + name);
});

test('THREAT_MODEL.md counts every binding of wrangler.jsonc and every npm tool the lock pins', () => {
  const text = f => readFileSync(join(ROOT, f), 'utf8'), threat = text('THREAT_MODEL.md'), wrangler = text('wrangler.jsonc');
  const bindings = threat.match(/The Worker's bindings are ([\s\S]*?), with/)[1];
  // every name the file gives, whatever its letters; the one at the top level is the Worker's own
  const names = [...wrangler.matchAll(/^(\t*)(?:\{ )?"(name|binding)": "([^"]+)"/gm)].filter(([, tabs, key]) => !(tabs.length === 1 && key === 'name')).map(m => m[3]);
  assert.ok(names.length > 0, 'no binding read from wrangler.jsonc');
  for (const name of names) assert.ok(bindings.includes('`' + name + '`'), 'the binding ' + name + ' is not counted');
  const pins = threat.match(/^\| Build pins \|.*$/m)[0].split('|')[3].toLowerCase();
  for (const name of Object.keys(JSON.parse(text('package.json')).devDependencies)) assert.ok(pins.includes(name), 'Build pins: no ' + name);
});

test('the comment of the workflow sends a reader to the list of files instead of repeating a part of it', () => {
  const comment = readFileSync(join(ROOT, '.github/workflows/gate-files-label.yml'), 'utf8').split('\non:')[0];
  assert.match(comment, /FILES in scripts\/gate-files-label\.mjs/);
  assert.doesNotMatch(comment, /\.npmrc/, 'a part of the list stands here and falls behind the list');
});

test('a file list shorter than the number of changed files counts as touching, and says how much of it was read; with no such number the run ends 1', async () => {
  for (const [pages, changed] of [[[[]], 3], [[docs(60)], 120], [[docs(100)], 101]]) {
    const r = await labelRun({ pages, changed });
    assert.deepEqual([r.code, r.writes.length], [0, 1], r.log);
    assert.ok(r.log.includes(`the file list names ${pages[0].length} of ${changed} changed files and the rest was not looked at`), r.log);
  }
  for (const changed of [null, '3']) {
    const r = await labelRun({ pages: [docs(3)], changed });
    assert.deepEqual([r.code, r.writes.length], [1, 0], r.log);
    assert.match(r.log, /GET pulls\/7 did not answer with the number of changed files/);
  }
});
