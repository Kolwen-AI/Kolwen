// Tests for ciwait.mjs (the judgment of a commit's check runs) and, at the end, for alerts-read.mjs. The hand-built lists are in the REST shape (name, status, conclusion); the recorded list is a
// real check-run list from this repository, reduced to the fields the judgment reads. No network: the wait itself runs in a child whose fetch, pause and clocks are stand-ins.
// Run: node --test tools/ciwait.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportRuns, judge } from './ciwait.mjs';
import { githubToken } from './github-token.mjs';

// The token helper: the process environment first, the Windows User environment on Windows, and a plain error naming the variable.
test('githubToken returns the process environment value without a shell', () => {
  const saved = process.env.GITHUB_TOKEN;
  try {
    process.env.GITHUB_TOKEN = 'stub-write-token';
    assert.equal(githubToken('GITHUB_TOKEN'), 'stub-write-token');
  } finally {
    if (saved === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = saved;
  }
});

test('githubToken refuses a value with a character that no token has, and prints none of it', () => {
  const saved = process.env.GITHUB_TOKEN;
  try {
    for (const bad of ['made-up\nvalue', 'made-up value', 'made-up\u0E01value']) {
      process.env.GITHUB_TOKEN = bad;
      assert.throws(() => githubToken('GITHUB_TOKEN'), e => /GITHUB_TOKEN holds a character that no token has/.test(e.message) && !/made|value/.test(e.message));
    }
    process.env.GITHUB_TOKEN = 'stub-write-token\n';
    assert.equal(githubToken('GITHUB_TOKEN'), 'stub-write-token');
  } finally {
    if (saved === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = saved;
  }
});

test('githubToken refuses any name other than the two house token names', () => {
  assert.throws(() => githubToken('PATH'), /unknown token name: PATH/);
  assert.throws(() => githubToken('GITHUB_READ_TOKEN'), /unknown token name: GITHUB_READ_TOKEN/);
  assert.throws(() => githubToken('GITHUB_READ_TOKEN; calc'), /unknown token name/);
});

const RECORDED = JSON.parse(readFileSync(new URL('./fixture-fbc1164-checkruns.json', import.meta.url), 'utf8')).check_runs;
const run = (name, conclusion = 'success', status = 'completed') => ({ name, status, conclusion, id: name.length });
const GREEN = [run('all-green'), run('surface (published claims)'), run('secret scan'), run('optional check', 'skipped'), run('neutral check', 'neutral')];
const RED_RUN = [run('all-green', 'success'), run('surface (published claims)', 'failure'), run('secret scan')];
const RED_GATE = [run('all-green', 'failure'), run('surface (published claims)')];
const OPEN = [run('all-green', 'success', 'in_progress'), run('surface (published claims)')];
const NO_GATE = [run('surface (published claims)')];

// The rule the old script applied: every run completed is "ALL COMPLETED" with exit 0, whatever the conclusions were.
const originalExit = runs => (runs.length && runs.every(r => r.status === 'completed') ? 0 : 3);

test('the original rule passes a list with a failing run as green (the defect the head found)', () => {
  assert.equal(originalExit(RED_RUN), 0);
});

test('a recorded list of this repository, every run completed, is passed by the original rule and is RED under the judgment', () => {
  assert.equal(originalExit(RECORDED), 0);
  const r = reportRuns(RECORDED);
  assert.equal(r.code, 1);
  assert.ok(r.lines.includes('RED: all-green failure'), r.lines.join('\n'));
  assert.ok(r.lines.includes('RED: rendered (320 px reflow, 200% text, CSP, reading theme, Thai glyphs, skip link, header, keys) failure'), r.lines.join('\n'));
});

test('a failing run is RED, is named with its conclusion, and the verdict exits 1', () => {
  const r = reportRuns(RED_RUN);
  assert.equal(r.code, 1);
  assert.ok(r.lines.includes('RED: surface (published claims) failure'), r.lines.join('\n'));
});

test('a failing all-green is RED and is named', () => {
  const r = reportRuns(RED_GATE);
  assert.equal(r.code, 1);
  assert.ok(r.lines.includes('RED: all-green failure'), r.lines.join('\n'));
});

test('a commit with no all-green check is RED: all-green missing', () => {
  const r = reportRuns(NO_GATE);
  assert.equal(r.code, 1);
  assert.ok(r.lines.includes('RED: all-green missing'), r.lines.join('\n'));
});

test('success, skipped and neutral are not failures: the list is GREEN and exits 0', () => {
  const r = reportRuns(GREEN);
  assert.equal(r.code, 0);
  assert.ok(r.lines.includes('GREEN: all-green success, no failing check'), r.lines.join('\n'));
});

test('a run still open is reported as open with exit 3', () => {
  const r = reportRuns(OPEN);
  assert.equal(r.code, 3);
  assert.ok(r.lines.includes('STILL WAITING 1 open (call again)'), r.lines.join('\n'));
});

test('cancelled, timed_out, action_required and startup_failure are each a failure', () => {
  for (const c of ['cancelled', 'timed_out', 'action_required', 'startup_failure']) {
    assert.equal(judge([run('all-green'), run('x', c)]).state, 'red', c);
  }
});

// The wait itself, run as a person runs it: the real script in a child, with a stand-in for GitHub's answer. A pause takes no time and moves the clock by its length; `wall` says what the
// wall clock does meanwhile. A wait that has lost its end is stopped at its 50th page with exit 99, so these tests fail with a message and never hang.
function runWait(answer, { limit = '90', status = 200, wall = 'runs' } = {}) {
  const standIn = `import { writeSync } from 'node:fs';
    let pages = 0, t = 0;
    const later = globalThis.setTimeout;
    globalThis.setTimeout = (f, ms, ...a) => later(() => { t += ms; f(...a); }, 0);
    performance.now = () => t;
    Date.now = () => (${JSON.stringify(wall)} === 'runs' ? t : -t);
    globalThis.fetch = async () => {
      if (++pages === 50) { writeSync(1, 'page 50 was asked for: the wait has lost its end'); process.exit(99); }
      return new Response(${JSON.stringify(typeof answer === 'string' ? answer : JSON.stringify(answer))}, { status: ${status} });
    };`;
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--import', 'data:text/javascript,' + encodeURIComponent(standIn), fileURLToPath(new URL('./ciwait.mjs', import.meta.url)), 'abc', limit],
    { encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL', env: { ...process.env, GITHUB_TOKEN: 'stub' } });
  return { code: r.status, out: r.stdout, all: r.stdout + r.stderr };
}
const page = (runs, total = runs.length) => ({ total_count: total, check_runs: runs });

test('the wait ends at its limit while a run stays open, also when the wall clock is set back meanwhile: STILL WAITING, exit 3', () => {
  for (const wall of ['runs', 'goes back']) {
    const r = runWait(page(OPEN), { wall });
    assert.equal(r.code, 3, `the wall clock ${wall}: ${r.all}`);
    assert.match(r.out, /^STILL WAITING 1 open \(call again\)$/m);
  }
});

test('a limit that is not a whole number of seconds is refused in words, exit 2, and is never a wait without an end', () => {
  for (const limit of ['5m', '-1', '1e3', '']) {
    const r = runWait(page(OPEN), { limit });
    assert.equal(r.code, 2, `${JSON.stringify(limit)}: ${r.all}`);
    assert.match(r.out, /^NOT READ: the time limit must be a whole number of seconds, got ".*"; no verdict$/m);
  }
});

test('an answer that is an error, is cut off or holds no list is NOT READ with its reason, exit 2: not "no check runs yet", and not the exit code of RED', () => {
  const cases = [[{ message: 'Bad credentials' }, 401, /HTTP 401 with no list of check runs: "Bad credentials"/], [{ message: 'Not Found' }, 404, /HTTP 404 .*"Not Found"/], ['{"total_', 200, /JSON/], ['null', 200, /HTTP 200 with no list/]];
  for (const [answer, status, words] of cases) {
    const r = runWait(answer, { status });
    assert.equal(r.code, 2, r.all);
    assert.match(r.out, /^NOT READ: .*; no verdict$/m);
    assert.match(r.out, words);
  }
});

test('a list that GitHub cut at one page is never judged: NOT READ with both counts, exit 2; an empty list is not green either', () => {
  const cut = runWait(page(GREEN, 101));
  assert.equal(cut.code, 2, cut.all);
  assert.match(cut.out, /^NOT READ: GitHub counts 101 check runs and its one page shows 5; no verdict$/m);
  const uncounted = runWait({ check_runs: GREEN });
  assert.equal(uncounted.code, 2, 'a list without its count cannot be called whole: ' + uncounted.all);
  for (const total of [null, false, '', 0, 4, '5']) {
    const r = runWait(page(GREEN, total));
    assert.equal(r.code, 2, 'a count of ' + JSON.stringify(total) + ' beside five runs: ' + r.all);
    assert.doesNotMatch(r.all, /GREEN/);
  }
  const none = runWait(page([]));
  assert.equal(none.code, 3, none.all);
  for (const r of [cut, uncounted, none]) assert.doesNotMatch(r.all, /GREEN/);
});

// alerts-read.mjs reads one page of each list as soon as it is loaded, so it runs in a child whose fetch is a stand-in that answers with `open` alerts, at most the page it was asked for.
test('alerts-read says so when a list fills its one page, and prints the plain number when it does not', () => {
  for (const [open, shown] of [[60, '50 or more \\(one page is read\\)'], [3, '3']]) {
    const standIn = `globalThis.fetch = async url => Response.json(Array.from({ length: Math.min(${open}, Number(new URL(url).searchParams.get('per_page'))) }, (_, i) => ({ number: i, security_advisory: { ghsa_id: 'made-up' } })));`;
    const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--import', 'data:text/javascript,' + encodeURIComponent(standIn), fileURLToPath(new URL('./alerts-read.mjs', import.meta.url))],
      { encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL', env: { ...process.env, GITHUB_READ_TOKEN_KOLWEN_AI: 'stub' } });
    assert.equal(r.status, 0, r.stderr);
    for (const kind of ['CodeQL', 'secret', 'Dependabot']) assert.match(r.stdout, new RegExp(`^${kind} open ${shown}( |$)`, 'm'), `${open} open alerts`);
  }
});

test('alerts-read says in a sentence which list GitHub refused, and ends red', () => {
  const standIn = `globalThis.fetch = async url => Response.json({ message: 'Resource not accessible' }, { status: 403 });`;
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--import', 'data:text/javascript,' + encodeURIComponent(standIn), fileURLToPath(new URL('./alerts-read.mjs', import.meta.url))],
    { encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL', env: { ...process.env, GITHUB_READ_TOKEN_KOLWEN_AI: 'stub' } });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  for (const kind of ['CodeQL', 'secret', 'Dependabot']) assert.match(r.stdout, new RegExp(`^${kind} open NOT READ: GitHub answered "Resource not accessible"$`, 'm'));
  assert.equal(r.stderr, '');
});

test('a wait started through a link of the folder judges too, and is never a silent exit 0', () => {
  const dir = mkdtempSync(join(tmpdir(), 'ciwait-link-'));
  try {
    symlinkSync(fileURLToPath(new URL('.', import.meta.url)), join(dir, 'tools'), 'junction');
    const r = spawnSync(process.execPath, ['--max-old-space-size=256', join(dir, 'tools', 'ciwait.mjs'), 'abc', 'soon'], { encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL' });
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stdout, /^NOT READ: the time limit must be a whole number of seconds/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a completed run with an outcome it does not know is red and named, never green', () => {
  for (const conclusion of ['stale', 'a word of tomorrow', null]) {
    const r = reportRuns([run('all-green'), run('rendered', conclusion)]);
    assert.deepEqual([r.code, r.lines], [1, ['RED: rendered ' + conclusion]]);
    assert.deepEqual(reportRuns([run('all-green', conclusion)]).lines, ['RED: all-green ' + conclusion], 'the gate itself, named once');
  }
  for (const conclusion of ['success', 'skipped', 'neutral']) assert.equal(reportRuns([run('all-green'), run('x', conclusion)]).code, 0, conclusion);
});
