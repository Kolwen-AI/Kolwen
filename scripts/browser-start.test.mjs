// Tests for the native start of the browser (scripts/lib/browser.mjs, startNative): a start that answers nothing while its child lives gets one more start on a fresh port, a child
// that exits is not retried, and the browser's own words reach a failed start's line in one line. An attempt ends at its deadline however slow the probe is, and no probe is ever given
// a negative timeout; a child that ignores its kill is killed again and its exit confirmed before the next start; a child that never exits fails the start. The children and the probe are
// fakes: no browser starts, nothing reaches the network. Every fake is bounded by the test's own timings, and no assertion reads the wall clock. The last tests are about the end of a run: they
// start launchBrowser in a child, on a stand-in program that behaves as badly as a browser can, with a limit from outside. Run: node --test scripts/browser-start.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { tmpdir } from 'node:os';
import { delimiter, join, win32 } from 'node:path';
import { lockPortOf, lockProfile, startNative } from './lib/browser.mjs';
import { serveWeb } from './lib/static-server.mjs';
import { scriptLines, startWslBrowser } from './lib/wsl-route.mjs';

const LF = String.fromCharCode(10), CR = String.fromCharCode(13), ESC = String.fromCharCode(27);
const BREAKS_AND_ESC = new RegExp('[' + CR + LF + ESC + ']');

// Fake children and a fake probe. A spawn, a kill (with its signal, if any), and the exit of a child killed by `exitsOnKill(port, signal)` are logged in order; a killed child exits
// `exitDelayMs` after its kill (under the test's settleMs, so no forced kill follows). A child answers `exits(port)` by exiting on its own (not logged). `stderr` is a string written to
// every child, or a function of the port. `answers(port)` says whether the probe answers for that port.
function harness({ answers = () => false, exits = () => false, stderr = '', exitsOnKill = () => true, exitDelayMs = 10, stallMs = 0 } = {}) {
  const log = [];
  let ports = 40000;
  const words = typeof stderr === 'function' ? stderr : () => stderr;
  const spawnChild = port => {
    const child = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = signal => {
      log.push(`kill ${port}${signal ? ' ' + signal : ''}`);
      if (exitsOnKill(port, signal)) setTimeout(() => { log.push(`exit ${port}`); child.emit('exit', null); }, exitDelayMs);
    };
    log.push(`spawn ${port}`);
    // said the moment the start listens, not on a later turn of the loop, so no stall can lose them
    child.stderr.on('newListener', (event, listener) => { if (event === 'data' && words(port)) listener(words(port)); });
    // `stallMs` holds the thread once, right after the start's clock is read: a runner that stalls there ends the attempt before any queued callback runs
    if (stallMs) child.once('newListener', () => { const end = process.hrtime.bigint() + BigInt(stallMs) * 1000000n; while (process.hrtime.bigint() < end); });
    if (exits(port)) setImmediate(() => child.emit('exit', 1));
    return child;
  };
  const probeVersion = async port => (answers(port) ? { webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/browser/abc123` } : null);
  const freePort = async () => ++ports;
  return { log, opts: { spawnChild, probeVersion, freePort, profile: 'test-profile', tries: 3, stepMs: 1, settleMs: 50, forceMs: 50 } };
}

test('(a) a first start that answers nothing and stays alive is killed, and the second start on a fresh port answers: two spawns, the first killed and exited before the second', async () => {
  const h = harness({ answers: port => port === 40002 });
  const got = await startNative(h.opts);
  assert.equal(got.endpoint, 'ws://127.0.0.1:40002/devtools/browser/abc123');
  assert.deepEqual(h.log, ['spawn 40001', 'kill 40001', 'exit 40001', 'spawn 40002']);
});

test('(b) both starts answer nothing: it rejects with one line naming both starts, after exactly two spawns, never three', async () => {
  const h = harness();
  await assert.rejects(startNative(h.opts), err => {
    assert.match(err.message, /^the browser answered nothing on its DevTools port in \d+ s, on both of 2 starts/);
    assert.equal(err.message.split(LF).length, 1, 'one line: ' + JSON.stringify(err.message));
    assert.doesNotMatch(err.message, /the browser said/, 'nothing said, nothing added');
    return true;
  });
  assert.equal(h.log.filter(l => l.startsWith('spawn')).length, 2, 'exactly two spawns: ' + h.log.join(', '));
});

test('(c) a child that exits before it answers is not retried: one spawn, the in-use or exited message', async () => {
  const h = harness({ exits: port => port === 40001 });
  await assert.rejects(startNative(h.opts), err => {
    assert.match(err.message, /exited before it answered on its DevTools port/);
    return true;
  });
  assert.deepEqual(h.log, ['spawn 40001'], 'one spawn, no kill, no second start');
});

test('(d) the stderr tail reaches a failed start as one line with the browser\'s words, and no CR, LF or ESC is left in it', async () => {
  const h = harness({ stderr: 'line one' + CR + LF + 'FAIL forged' + ESC + '[0m', stallMs: 5 });
  await assert.rejects(startNative(h.opts), err => {
    assert.match(err.message, /\(the browser said: line one FAIL forged \[0m\)$/);
    assert.doesNotMatch(err.message, BREAKS_AND_ESC);
    assert.equal(err.message.split(LF).length, 1, 'one line');
    return true;
  });
  assert.equal(h.log.filter(l => l.startsWith('spawn')).length, 2, 'the words came from a start that answered nothing, both times');
});

test('(f) a probe that takes its whole timeout on every call ends each attempt by the deadline, not after tries probes; each timeout it is given is within the deadline', async () => {
  const h = harness();
  const given = [];
  // a controlled clock: each probe takes 5 ms of it, past the 3 ms deadline, so every attempt makes exactly one probe whatever the scheduler does
  const realNow = performance.now;
  let clock = 1000;
  performance.now = () => clock;
  const slowProbe = (port, timeoutMs) => { given.push(timeoutMs); clock += 5; return Promise.resolve(null); };
  try {
    await assert.rejects(startNative({ ...h.opts, probeVersion: slowProbe }));
  } finally {
    performance.now = realNow;
  }
  assert.equal(given.length, 2, 'one probe per attempt: the first probe uses up the 3 ms deadline, so tries (3 per attempt) is not reached: ' + given.length);
  assert.ok(given.every(t => t >= 0 && t <= 3), 'every timeout is between 0 and the 3 ms deadline: ' + JSON.stringify(given));
});

test('(g) the first start\'s words survive a second start that says nothing: the final line carries the first start\'s tail', async () => {
  const h = harness({ stderr: port => (port === 40001 ? 'first words' : ''), stallMs: 5 });
  await assert.rejects(startNative(h.opts), err => {
    assert.match(err.message, /\(the browser said: first words\)$/);
    return true;
  });
  assert.equal(h.log.filter(l => l.startsWith('spawn')).length, 2);
});

test('(h) a child that ignores its first kill is killed once more, exits, and only then the second start runs', async () => {
  const h = harness({ answers: port => port === 40002, exitsOnKill: (port, signal) => signal === 'SIGKILL' });
  const got = await startNative(h.opts);
  assert.equal(got.endpoint, 'ws://127.0.0.1:40002/devtools/browser/abc123');
  assert.deepEqual(h.log, ['spawn 40001', 'kill 40001', 'kill 40001 SIGKILL', 'exit 40001', 'spawn 40002']);
});

test('(i) a child that never exits, even to the forced kill, fails the start with its own line, and no second browser is spawned', async () => {
  const h = harness({ exitsOnKill: () => false });
  await assert.rejects(startNative(h.opts), err => {
    assert.match(err.message, /did not exit after a forced kill, so no second start was made on its profile/);
    assert.equal(err.message.split(LF).length, 1, 'one line: ' + JSON.stringify(err.message));
    return true;
  });
  assert.deepEqual(h.log, ['spawn 40001', 'kill 40001', 'kill 40001 SIGKILL'], 'one spawn, two kills, no second spawn');
});

test('(j) no probe is given a negative timeout, even when the clock moves past the deadline between the loop\'s check and the probe\'s argument', async () => {
  // a clock that moves 2 ms on every read: with a 3 ms deadline the second read of each iteration is already past it
  const h = harness();
  const given = [];
  const probe = async (port, timeoutMs) => { given.push(timeoutMs); await new Promise(r => setTimeout(r, Math.max(0, timeoutMs))); return null; };
  const realNow = performance.now;
  let clock = 1000;
  performance.now = () => (clock += 2);
  try {
    await assert.rejects(startNative({ ...h.opts, probeVersion: probe }));
  } finally {
    performance.now = realNow;
  }
  assert.ok(given.length > 0, 'the probe was called');
  assert.ok(given.every(t => t >= 0), 'no negative timeout: ' + JSON.stringify(given));
});

// Timing report (red first): each attempt is timed and the report lines and rows have a fixed form. The new exports are read through a dynamic import, so each test fails on its own.
test('each attempt is timed: the answered one says so, the given-up one says no, and both have an integer time', async () => {
  const { startTimings } = await import('./lib/browser.mjs');
  const h = harness({ answers: port => port === 40002 });
  const before = startTimings.length;
  await startNative(h.opts);
  const got = startTimings.slice(before);
  assert.equal(got.length, 2, 'one record per attempt');
  assert.deepEqual(got.map(r => [r.attempt, r.answered]), [[1, false], [2, true]]);
  for (const r of got) assert.ok(Number.isInteger(r.ms) && r.ms >= 0, 'an integer time in ms: ' + r.ms);
});

test('a start that answers nothing names each attempt\'s time in its error', async () => {
  const h = harness({ answers: () => false });
  await assert.rejects(startNative(h.opts), err => /attempt 1 \d+ ms, no answer/.test(err.message) && /attempt 2 \d+ ms, no answer/.test(err.message));
});

test('the browser-start line and the step summary row have the fixed form', async () => {
  const { startLine, startSummary } = await import('./lib/browser.mjs');
  const rec = { attempt: 2, ms: 1234, answered: true, kind: 'warm' };
  assert.equal(startLine(rec), 'browser-start: node=' + process.versions.node + ' attempt=2 ms=1234 answered=true kind=warm');
  const table = startSummary([rec]);
  assert.match(table, /^\| node \| attempt \| ms \| answered \| kind \|/m);
  assert.ok(table.startsWith('\n| node | attempt'), 'a blank line before the table, so it does not join a paragraph above it');
  assert.ok(table.includes('| ' + process.versions.node + ' | 2 | 1234 | true | warm |'), 'the row: ' + table);
});

// Start deadline (red first): the per-attempt deadline is a named constant above the measured cold starts. Probing its real wait would cost 15 to 30 seconds per test, so the constant is read directly.
test('the per-attempt start deadline is a named constant above the measured cold starts', async () => {
  const { START_ATTEMPT_MS } = await import('./lib/browser.mjs');
  assert.equal(typeof START_ATTEMPT_MS, 'number', 'the constant is exported');
  assert.ok(START_ATTEMPT_MS > 15000, 'above the old 15000 ms deadline that three cold starts exceeded');
  assert.ok(START_ATTEMPT_MS >= 2 * 14426, 'above the worst answered cold start and the 15000 ms that three starts exceeded');
});

// Finding A (red first): a port that cannot be chosen spawns nothing, so it leaves no attempt record.
test('a freePort that rejects leaves no attempt record and the start rejects', async () => {
  const { startTimings } = await import('./lib/browser.mjs');
  const h = harness({ answers: () => true });
  h.opts.freePort = async () => { throw Object.assign(new Error('too many open files'), { code: 'EMFILE' }); };
  const before = startTimings.length;
  await assert.rejects(startNative(h.opts), /too many open files/);
  assert.equal(startTimings.length, before, 'no record for an attempt that never spawned');
});

// Finding B (red first): an invalid WebSocket address rejects the start with the attempt times, and the record keeps its real time.
test('an invalid WebSocket address rejects with the attempt times, and the record keeps its time', async () => {
  const { startTimings } = await import('./lib/browser.mjs');
  const h = harness({});
  h.opts.probeVersion = async () => { await new Promise(r => setTimeout(r, 5)); return { webSocketDebuggerUrl: 'ws://192.0.2.9:1/devtools/browser/abc' }; };
  const before = startTimings.length;
  await assert.rejects(startNative(h.opts), err => /not ws:\/\/127\.0\.0\.1/.test(err.message) && /attempt 1 [1-9]\d* ms, no answer/.test(err.message));
  const rec = startTimings[before];
  assert.equal(rec.answered, false, 'the attempt did not answer');
  assert.ok(rec.ms > 0, 'the record holds its real time, not the default 0: ' + rec.ms);
});

test('an attempt ends at its deadline when the wall clock is set back an hour in the middle of it', async () => {
  const h = harness();
  const real = Date.now;
  let probes = 0;
  h.opts.probeVersion = async () => { if (++probes > 200) throw new Error('200 probes and still waiting: the deadline is gone'); return null; };
  Date.now = () => real() - (probes > 1 ? 3600000 : 0);
  try { await assert.rejects(startNative(h.opts), /answered nothing on its DevTools port/); } finally { Date.now = real; }
});

// A stand-in for the browser, for the tests of a run's end. It answers /json/version. `deaf`: it ignores SIGTERM. `bad-address`: the address it gives is refused, so the start fails while it lives.
// Otherwise it takes the DevTools connection and never answers it. It writes its process id beside itself. It ends by itself: 3 s after the
// process that started it is gone, or after 30 s.
const STAND_IN = `#!${process.execPath}
const says = process.env.STAND_IN, port = Number(process.argv.find(a => a.startsWith('--remote-debugging-port=')).split('=')[1]);
if (says.includes('deaf')) process.on('SIGTERM', () => {});
setTimeout(() => process.exit(), 30000);
const parent = process.ppid;
setInterval(() => { if (process.ppid !== parent) setTimeout(() => process.exit(), 3000); }, 100);
require('node:fs').writeFileSync(__filename + '.pid', String(process.pid));
const address = says.includes('bad-address') ? 'no address' : 'ws://127.0.0.1:' + port + '/devtools/browser/abc';
require('node:http').createServer((q, r) => r.end(JSON.stringify({ webSocketDebuggerUrl: address }))).on('upgrade', (q, sock) => sock.on('error', () => {})).listen(port, '127.0.0.1');
`;
const NATIVE_ONLY = { skip: process.platform === 'win32' && 'the native route is not used on Windows' };

// Launches the stand-in through launchBrowser in a child, as a check does, and lets the child end by itself: `ended` is false when the limit from outside had to stop it. The pauses of 100 ms
// between two looks at a child are cut to 20 ms. `before` is code the child runs first. `alive` says whether the stand-in was still running at the end. Nothing here stops it: it ends by itself.
function runToItsEnd(says, { lifetimeMs = 60000, commandTimeoutMs = 20000, before = '', limitMs = 15000 } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'browser-end-')), binary = join(dir, 'stand-in.cjs');
  writeFileSync(binary, STAND_IN, { mode: 0o755 });
  const program = `import { ChildProcess } from 'node:child_process';
    const later = globalThis.setTimeout;
    globalThis.setTimeout = (f, ms, ...a) => later(f, ms === 100 ? 20 : ms, ...a);
    ${before}
    const { launchBrowser } = await import(${JSON.stringify(new URL('./lib/browser.mjs', import.meta.url).href)});
    try { await (await launchBrowser({ binary: ${JSON.stringify(binary)}, lifetimeMs: ${lifetimeMs}, commandTimeoutMs: ${commandTimeoutMs}, ci: true })).close(); } catch (e) { console.log('the start failed: ' + e.message); }`;
  let pid = 0;
  try {
    const r = spawnSync(process.execPath, ['--max-old-space-size=512', '--input-type=module', '-e', program],
      { encoding: 'utf8', timeout: limitMs, killSignal: 'SIGKILL', env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=512', STAND_IN: says, KOLWEN_BROWSER_PROFILE: join(dir, 'profile') } });
    if (existsSync(binary + '.pid')) pid = Number(readFileSync(binary + '.pid', 'utf8'));
    const words = `${r.error ? `the run did not end by itself in ${limitMs} ms; ` : ''}stdout: ${r.stdout} stderr: ${r.stderr}`;
    return { ended: !r.error, code: r.status, out: r.stdout, err: r.stderr, alive: isAlive(pid), words };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
function isAlive(pid) { try { return pid > 0 && process.kill(pid, 0); } catch { return false; } }

test('a browser that ignores the polite signal is killed at the end of the run: none is left, and the run ends', NATIVE_ONLY, () => {
  const r = runToItsEnd('deaf bad-address');
  assert.match(r.out, /the start failed: the browser answered with the WebSocket address/, r.words);
  assert.equal(r.alive, false, 'the browser is still running after the cleanup: ' + r.words);
  assert.ok(r.ended, r.words);
  assert.equal(r.err, '', 'it is gone, so nothing is said');
});

test('a browser that ignores the polite signal is stopped at its lifetime limit, and the run says so', NATIVE_ONLY, () => {
  const r = runToItsEnd('deaf', { lifetimeMs: 1000 });
  assert.equal(r.alive, false, 'the browser is still running after its lifetime: ' + r.words);
  assert.ok(r.ended, r.words);
  assert.match(r.err, /^kolwen-browser: the browser was still running at its limit of 1000 ms and was killed$/m);
});

test('a browser that even the forced kill does not end is named, and the run ends without it', NATIVE_ONLY, () => {
  const r = runToItsEnd('deaf bad-address', { before: 'ChildProcess.prototype.kill = () => true;' });
  assert.ok(r.ended, r.words);
  assert.match(r.err, /^kolwen-browser: the browser \(process \d+\) did not exit after SIGKILL and is left running$/m);
});

test('a browser that even the forced kill does not end, with a DevTools connection that never opens, is named, and the run ends', NATIVE_ONLY, () => {
  const r = runToItsEnd('deaf silent', { commandTimeoutMs: 300, before: 'ChildProcess.prototype.kill = () => true;' });
  assert.ok(r.ended, r.words);
  assert.match(r.out, /^the start failed: the DevTools connection did not open in 300 ms$/m, r.words);
  assert.match(r.err, /^kolwen-browser: the browser \(process \d+\) did not exit after SIGKILL and is left running$/m);
});

test('a DevTools connection that never opens is refused by name after the time a command has, and the run ends', NATIVE_ONLY, () => {
  const r = runToItsEnd('silent', { commandTimeoutMs: 300 });
  assert.ok(r.ended, r.words);
  assert.match(r.out, /^the start failed: the DevTools connection did not open in 300 ms$/m, r.words);
  assert.equal(r.alive, false, 'the browser is still running: ' + r.words);
});

// What `promise` gives, or 'still waiting' after the time given, so a wait that has lost its end fails its test and never holds the file.
async function within(promise, ms = 2000) {
  let timer;
  try { return await Promise.race([promise, new Promise(ok => { timer = setTimeout(() => ok('still waiting'), ms); })]); } finally { clearTimeout(timer); }
}

test('the profile lock is given back while a program it has greeted stays connected', async () => {
  const profile = join(tmpdir(), 'browser-lock-of-a-test-' + process.pid);
  const release = await lockProfile(profile);
  const stranger = connect({ port: lockPortOf(profile), host: '127.0.0.1', allowHalfOpen: true });
  stranger.on('error', () => {});
  try {
    const greeting = await within(new Promise(ok => stranger.once('data', d => ok(String(d)))));
    assert.equal(greeting, 'kolwen-browser-profile-lock' + LF, 'the greeting still arrives whole');
    assert.equal(await within(release().then(() => 'given back')), 'given back');
  } finally { stranger.destroy(); }
});

test('the page server closes while a connection that has asked nothing, or half a request, is open', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'page-server-'));
  try {
    for (const said of ['', 'GET / HTTP/1.1' + CR + LF + 'Host: a']) {
      const served = await serveWeb(dir);
      const c = connect({ port: Number(new URL(served.origin).port), host: '127.0.0.1' });
      c.on('error', () => {});
      try {
        await new Promise(ok => c.once('connect', ok));
        if (said) await new Promise(ok => c.write(said, ok));
        await new Promise(ok => setTimeout(ok, 100)); // the server has taken the connection, and read what was said
        assert.equal(await within(served.close().then(() => 'closed')), 'closed', 'the connection said ' + JSON.stringify(said));
      } finally { c.destroy(); }
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The WSL route on a stand-in for wsl.exe: windir is a made-up name, so the program the route starts is a file name found on the PATH, and it runs on this system.
test('the last words of the WSL script are kept however much the browser printed before them, and what was left out is counted', { skip: process.platform === 'win32' && 'the stand-in is a script file, which Windows does not start' }, async () => {
  const dir = mkdtempSync(join(tmpdir(), 'wsl-words-'));
  try {
    writeFileSync(join(dir, win32.join('made-up', 'System32', 'wsl.exe')), `#!${process.execPath}
      console.log('kolwen-wsl: HINTING=none');
      for (let i = 0; i < 3000; i++) console.log('x'.repeat(99)); // more than one read of a pipe holds
      console.log('kolwen-wsl: LEFT /tmp/a-made-up-folder');`, { mode: 0o755 });
    const run = startWslBrowser({ distro: 'made-up', port: 1, lifetimeS: 5, scriptsDir: win32.join('C:', 'made-up'), env: { ...process.env, NODE_OPTIONS: '--max-old-space-size=512', windir: 'made-up', PATH: dir + delimiter + process.env.PATH } });
    try { assert.equal(await within(new Promise(ok => run.child.once('close', () => ok('ended'))), 10000), 'ended'); } finally { run.kill(); }
    assert.equal(run.spawnError(), null);
    const lines = scriptLines(run.output());
    assert.deepEqual([lines[0], lines.at(-1)], ['HINTING=none', 'LEFT /tmp/a-made-up-folder']);
    assert.match(lines[1], /^CUT 28\d{4} characters of output$/);
    assert.ok(run.output().length < 20100, 'what is kept is still bounded: ' + run.output().length);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
