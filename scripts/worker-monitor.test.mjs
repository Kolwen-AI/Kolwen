// Tests for worker/index.mjs: the health probes of the sitemap pages, the alert that composes from them, and the path that ships dark. Every fetch and the email
// binding are stubs: no test reaches the network or sends mail. Nothing here spawns a child process. Run: node --test scripts/worker-monitor.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import worker, { PATHS, buildState, composeAlert, monitor, probe, statusResponse } from '../worker/index.mjs';
import { jsoncWithoutComments } from './lib/wrangler-jsonc.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SECRET = 'SECRET-value-7f3a9c';
const HTML = { 'content-type': 'text/html; charset=utf-8' };

// Every path answers 200 HTML unless overridden: overrides maps a path to a Response, or to an Error that the stub throws.
const stubFetch = (overrides = {}) => async (url, init) => {
  const path = new URL(url).pathname;
  const answer = overrides[path];
  if (answer instanceof Error) throw answer;
  return answer ?? new Response('<!doctype html><title>page</title>', { status: 200, headers: HTML });
};
// time as a stand-in: a wait between two writes ends at once
const noWait = async () => {};
const mailbox = () => {
  const sent = [];
  return { sent, EMAIL: { send: async msg => { sent.push(msg); } } };
};
// Captures what the code logs, so a test can assert that nothing it logs holds an address.
const capture = async fn => {
  const logs = [], log = console.log;
  console.log = (...a) => logs.push(a.join(' '));
  try { await fn(); } finally { console.log = log; }
  return logs;
};
// Captures both streams: a failure the Worker logs at error level goes to console.error, an information line to console.log.
const captureBoth = async fn => {
  const logs = [], errors = [], log = console.log, error = console.error;
  console.log = (...a) => logs.push(a.join(' '));
  console.error = (...a) => errors.push(a.join(' '));
  try { await fn(); } finally { console.log = log; console.error = error; }
  return { logs, errors };
};

test('the probe list is the sitemap\'s own URLs', () => {
  const locs = [...readFileSync(join(ROOT, 'web', 'sitemap.xml'), 'utf8').matchAll(/<loc>https:\/\/kolwen\.com(\/[^<]*)<\/loc>/g)].map(m => m[1]);
  assert.deepEqual([...PATHS].sort(), [...locs].sort());
});

test('a run with every probe OK sends nothing', async () => {
  const box = mailbox();
  const out = await monitor({ ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch() });
  assert.equal(out.sent, false);
  assert.equal(box.sent.length, 0);
});

test('a failed probe sends one alert whose text holds the path and the status, and no body or header', async () => {
  const bad = new Response('secret body ' + SECRET, { status: 500, headers: { ...HTML, 'x-debug': SECRET } });
  const box = mailbox();
  const out = await monitor({ ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch({ '/pricing': bad }) });
  assert.equal(out.sent, true);
  assert.equal(box.sent.length, 1, 'one alert');
  const msg = box.sent[0];
  assert.equal(msg.to, 'owner@example.com');
  assert.match(msg.text, /\/pricing: HTTP 500/);
  assert.doesNotMatch(msg.text, new RegExp(SECRET));
  assert.doesNotMatch(msg.subject, new RegExp(SECRET));
});

test('ALERT_TO unset: the alert path is dark, nothing is sent, and no address reaches a log', async () => {
  const box = mailbox();
  let out;
  const logs = await capture(async () => {
    out = await monitor({ ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch({ '/': new Response('x', { status: 503 }) }) });
  });
  assert.equal(box.sent.length, 0, 'no send');
  assert.equal(out.dark, true);
  assert.equal(logs.filter(l => /alert path dark/.test(l)).length, 1, 'one dark line: ' + logs.join('\n'));
  assert.equal(logs.filter(l => l.startsWith('{"probe":')).length, PATHS.length, 'one probe line per path');
  assert.doesNotMatch(logs.join('\n'), /SECRET|body|header/i, 'a probe line holds no body or header');
  assert.doesNotMatch(logs.join('\n'), /@/, 'no address in any log');
});

test('a probe that times out counts as failed, and its request carries a timeout signal', async () => {
  const seen = [];
  const fetchImpl = async (url, init) => { seen.push(init.signal); if (new URL(url).pathname === '/terms') throw Object.assign(new Error('late'), { name: 'TimeoutError' }); return new Response('<p>ok</p>', { status: 200, headers: HTML }); };
  const r = await probe('/terms', fetchImpl);
  assert.equal(r.ok, false);
  assert.equal(r.error, 'timeout');
  assert.ok(seen.every(s => s instanceof AbortSignal), 'every probe passes an AbortSignal');
});

test('the composer never includes a value from a response header or body', async () => {
  const bad = new Response('body ' + SECRET, { status: 404, headers: { ...HTML, 'set-cookie': 'sid=' + SECRET, 'x-token': SECRET } });
  const results = await Promise.all(PATHS.map(p => probe(p, stubFetch({ '/refund': bad }))));
  const { subject, text } = composeAlert(results, new Date('2026-10-30T03:15:00Z'));
  assert.doesNotMatch(subject + text, new RegExp(SECRET));
  assert.match(text, /\/refund: HTTP 404/);
  assert.match(text, /2026-10-30T03:15:00\.000Z/, 'the time is UTC');
});

test('scheduled hands its monitor run to ctx.waitUntil, and the handed run fetches every probe path', async () => {
  const realFetch = globalThis.fetch;
  const asked = [];
  globalThis.fetch = async url => { asked.push(new URL(url).pathname); return new Response('', { status: 200, headers: HTML }); };
  try {
    let handed;
    worker.scheduled({}, {}, { waitUntil: p => { handed = p; } });
    assert.ok(handed instanceof Promise, 'the run is handed to ctx.waitUntil');
    await handed;
    assert.deepEqual(asked.sort(), [...PATHS].sort(), 'the handed run probed every path');
  } finally { globalThis.fetch = realFetch; }
});

test('the fetch handler hands every request to the assets binding unchanged', async () => {
  const req = new Request('https://kolwen.com/nope');
  const env = { ASSETS: { fetch: async r => (r === req ? new Response('404 page', { status: 404 }) : new Response('wrong request')) } };
  const res = await worker.fetch(req, env);
  assert.equal(res.status, 404);
  assert.equal(await res.text(), '404 page');
});

test('a page answered with an upper-case media type is a passing check: Text/HTML; charset=UTF-8 sends nothing', async () => {
  const box = mailbox();
  const upper = new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'Text/HTML; charset=UTF-8' } });
  const out = await monitor({ ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch({ '/': upper }) });
  assert.equal(out.sent, false);
  assert.equal(box.sent.length, 0);
});

test('a send that throws is caught, and its log line names the error class only, never its message', async () => {
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: { send: async () => { throw new Error('refused for owner@example.com ' + SECRET); } } };
  let out;
  const { logs, errors } = await captureBoth(async () => { out = await monitor(env, { fetchImpl: stubFetch({ '/': new Response('x', { status: 503 }) }) }); });
  assert.equal(out.sent, false);
  assert.ok(errors.includes('alert send failed: Error'), errors.join('\n'));
  assert.doesNotMatch(errors.join('\n'), new RegExp(SECRET + '|@'));
  assert.ok(!logs.some(l => l.startsWith('alert send failed')), 'a failure is not logged as information');
});

test('a failed status write is caught, logged at error level with the class only, and holds no address', async () => {
  const env = { STATUS: { get: async () => null, put: async () => { throw new Error('put refused for owner@example.com ' + SECRET); } } };
  const { logs, errors } = await captureBoth(async () => { await monitor(env, { fetchImpl: stubFetch(), sleep: noWait }); });
  assert.ok(errors.includes('state write failed: Error'), errors.join('\n'));
  assert.doesNotMatch(errors.join('\n'), new RegExp(SECRET + '|@'));
  assert.ok(!logs.some(l => l.startsWith('state write failed')), 'a failed write is not logged as information');
});

test('a failed status read is caught, logged at error level with the class only, and the run goes on', async () => {
  const env = { STATUS: { get: async () => { throw new Error('get refused for owner@example.com ' + SECRET); }, put: async () => {} } };
  const { errors } = await captureBoth(async () => { await monitor(env, { fetchImpl: stubFetch() }); });
  assert.ok(errors.includes('state read failed: Error'), errors.join('\n'));
  assert.doesNotMatch(errors.join('\n'), new RegExp(SECRET + '|@'));
});

// A visitor's request with an error-level line can be kept by the platform with that request's details; a warning is not one (wrangler.jsonc, "issues").
test("a failed status read on a visitor's request is logged below error level, with the class only", async () => {
  const env = { STATUS: { get: async () => { throw new Error('get refused for owner@example.com ' + SECRET); } } };
  const said = { warn: [], error: [] }, real = { warn: console.warn, error: console.error };
  for (const k of ['warn', 'error']) console[k] = line => said[k].push(line);
  try {
    for (const method of ['GET', 'HEAD']) assert.equal((await worker.fetch(new Request('https://kolwen.com/status.json', { method }), env)).status, 200);
  } finally { Object.assign(console, real); }
  assert.deepEqual(said, { warn: ['state read failed: Error', 'state read failed: Error'], error: [] });
});

test('the probe lines stay information lines, and a run with every probe OK logs no error', async () => {
  const env = { STATUS: { get: async () => null, put: async () => {} } };
  const { logs, errors } = await captureBoth(async () => { await monitor(env, { fetchImpl: stubFetch() }); });
  assert.ok(logs.some(l => l.includes('"probe"')), logs.join('\n'));
  assert.deepEqual(errors, []);
});

test('wrangler.jsonc turns Workers Issues on through its own file, and keeps invocation logs off', () => {
  const config = JSON.parse(jsoncWithoutComments(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')));
  assert.equal(config.observability.issues.enabled, true, 'observability.issues.enabled');
  assert.equal(config.observability.logs.invocation_logs, false, 'observability.logs.invocation_logs');
});

// A record that can be read but not written leaves the Worker with no memory of the send: it mails every failing run, as the privacy notice says, and never goes silent.
test('a record that can be read but not written: every failing run is mailed, and each run tries to store notified failing', async () => {
  const box = mailbox(), puts = [];
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL,
    STATUS: { get: async () => JSON.stringify({ notified: 'ok', probes: [] }), put: async (k, v) => { puts.push(JSON.parse(v)); throw new Error('put refused'); } } };
  const { errors } = await captureBoth(async () => {
    for (let i = 0; i < 3; i++) await monitor(env, { fetchImpl: stubFetch({ '/': new Response('x', { status: 503 }) }), sleep: noWait });
  });
  assert.equal(box.sent.length, 3, 'three failing runs, three mails');
  assert.equal(puts.length, 12, 'each run tries to store the state, four times');
  assert.ok(puts.every(s => s.notified === 'failing'), JSON.stringify(puts.map(s => s.notified)));
  assert.equal(errors.filter(l => l === 'state write failed: Error').length, 3, errors.join('\n'));
  assert.equal(errors.filter(l => l === 'state write given up after 4 tries').length, 3, errors.join('\n'));
});

// A recovery whose `ok` write fails leaves a stale `failing` marker that still reads. While writes keep failing, every OK run sends the recovery note again, and a new outage sends no failure mail, because the stored record says the owner was told of a failure.
test('a stale failing marker that cannot be overwritten: each OK run sends the recovery again, and a new outage is not mailed', async () => {
  const box = mailbox(), puts = [];
  let stored = null, writable = true;
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL,
    STATUS: { get: async () => stored, put: async (k, v) => { puts.push(JSON.parse(v).notified); if (!writable) throw new Error('put refused'); stored = v; } } };
  const down = () => stubFetch({ '/': new Response('x', { status: 503 }) });
  const { errors } = await captureBoth(async () => {
    await monitor(env, { fetchImpl: down(), sleep: noWait }); // writable: the failure is mailed and `failing` is stored
    writable = false;
    await monitor(env, { fetchImpl: stubFetch(), sleep: noWait }); // recovery sent, its `ok` cannot be stored
    await monitor(env, { fetchImpl: stubFetch(), sleep: noWait }); // the stored marker still says failing: recovery sent again
    await monitor(env, { fetchImpl: down(), sleep: noWait }); // a new outage: no change from the stored `failing`, no mail
    await monitor(env, { fetchImpl: down(), sleep: noWait });
  });
  assert.deepEqual(box.sent.map(m => m.subject), [
    `Kolwen: 1 of ${PATHS.length} page checks failed`,
    `Kolwen: all ${PATHS.length} page checks pass again`,
    `Kolwen: all ${PATHS.length} page checks pass again`,
  ]);
  assert.equal(JSON.parse(stored).notified, 'failing', 'the stale marker is what every later run reads');
  assert.deepEqual(puts, ['failing', ...Array(8).fill('ok'), ...Array(8).fill('failing')]);
  assert.equal(errors.filter(l => l === 'state write failed: Error').length, 4, errors.join('\n'));
});

// The compare is with the result the owner was last told of, not with the stored checks. A recovery whose send fails stores every check OK beside `notified: 'failing'`; once writes fail, a new outage is not mailed, though the stored checks all pass.
test('a failed recovery send, then writes failing: a new outage is not mailed though the stored checks all pass', async () => {
  const sent = [];
  let stored = null, writable = true, sendWorks = true;
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com',
    EMAIL: { send: async msg => { if (!sendWorks) throw new Error('send refused'); sent.push(msg); } },
    STATUS: { get: async () => stored, put: async (k, v) => { if (!writable) throw new Error('put refused'); stored = v; } } };
  const down = () => stubFetch({ '/': new Response('x', { status: 503 }) });
  await captureBoth(async () => {
    await monitor(env, { fetchImpl: down(), sleep: noWait }); // writable: the outage is mailed, `failing` stored
    sendWorks = false;
    await monitor(env, { fetchImpl: stubFetch(), sleep: noWait }); // the recovery send fails: every check OK is stored, `notified` stays failing
    sendWorks = true; writable = false;
    await monitor(env, { fetchImpl: down(), sleep: noWait }); // a new outage, writes failing: no mail
    await monitor(env, { fetchImpl: down(), sleep: noWait });
  });
  assert.deepEqual(sent.map(m => m.subject), [`Kolwen: 1 of ${PATHS.length} page checks failed`], 'the first outage only');
  const rec = JSON.parse(stored);
  assert.ok(rec.probes.every(p => p.ok), 'the stored checks all pass');
  assert.equal(rec.notified, 'failing', 'the stored record says the owner was told of a failure');
});

// The next tests hold the lines a wrong edit could change unseen: where a page is asked, what counts as passing, what a mail and a log line may say.
test('each page is asked at its own address on https://kolwen.com, a redirect is not followed, and the wait is ten seconds at most', async () => {
  const asked = [], waits = [], real = AbortSignal.timeout;
  AbortSignal.timeout = ms => { waits.push(ms); return real.call(AbortSignal, ms); };
  try { await monitor({}, { fetchImpl: async (url, init) => { asked.push([url, init.redirect]); return new Response('x', { headers: HTML }); } }); }
  finally { AbortSignal.timeout = real; }
  assert.deepEqual(asked, PATHS.map(path => ['https://kolwen.com' + path, 'manual']));
  assert.equal(waits.length, PATHS.length, 'one limit for each page');
  assert.ok(waits.every(ms => ms > 0 && ms <= 10_000), 'the limits, in ms: ' + waits.join(' '));
});

test('only a 200 with text/html passes: a redirect, a refusal and a page of another type fail, and the one mail names each with its reason', async () => {
  const box = mailbox();
  const answers = {
    '/pricing': new Response(null, { status: 302, headers: { ...HTML, location: 'https://example.com/' } }),
    '/terms': new Response('x', { status: 403, headers: HTML }),
    '/privacy': new Response('x', { status: 200, headers: { 'content-type': 'text/plain; charset=utf-8' } }),
    '/refund': new Response('x', { status: 200, headers: { 'content-type': 'text/html-sandboxed' } }),
    '/accessibility': new Response('x', { status: 206, headers: HTML }),
  };
  const out = await monitor({ ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch(answers) });
  assert.deepEqual(out.results.filter(r => !r.ok).map(r => r.path).sort(), Object.keys(answers).sort());
  assert.equal(box.sent.length, 1);
  assert.equal(box.sent[0].from, 'info@kolwen.com', 'the sender is the address the binding allows');
  assert.equal(box.sent[0].subject, `Kolwen: 5 of ${PATHS.length} page checks failed`);
  const lines = box.sent[0].text.split('\n').filter(l => l.startsWith('/')).map(l => l.replace(/, \d+ ms/, ''));
  assert.deepEqual(lines, ['/pricing: HTTP 302', '/terms: HTTP 403', '/privacy: HTTP 200, content type not text/html', '/refund: HTTP 200, content type not text/html', '/accessibility: HTTP 206']);
});

test('a page that gives no answer is named by the class of the failure, in the result, the log and the mail, and never by the error message', async () => {
  const box = mailbox();
  const late = Object.assign(new Error('late ' + SECRET), { name: 'TimeoutError' });
  let out;
  const { logs, errors } = await captureBoth(async () => {
    out = await monitor({ ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL }, { fetchImpl: stubFetch({ '/pricing': late, '/terms': new Error('refused ' + SECRET) }) });
  });
  assert.deepEqual(out.results.filter(r => !r.ok).map(r => [r.path, r.error]), [['/pricing', 'timeout'], ['/terms', 'network error']]);
  assert.deepEqual(logs.filter(l => l.startsWith('{')).map(l => JSON.parse(l)).filter(l => !l.ok).map(l => [l.probe, l.error]), [['/pricing', 'timeout'], ['/terms', 'network error']], 'the log lines');
  assert.match(box.sent[0].text, /^\/pricing: timeout, \d+ ms/m);
  assert.match(box.sent[0].text, /^\/terms: network error, \d+ ms/m);
  assert.doesNotMatch(box.sent[0].text + logs.join('\n') + errors.join('\n'), new RegExp(SECRET));
});

test('a run lets go of every answer body without reading it, and with no store and no address bound it logs nothing at error level', async () => {
  let let_go = 0, read = 0;
  const body = () => new ReadableStream({ pull() { read++; }, cancel() { let_go++; } }, { highWaterMark: 0 });
  const { errors } = await captureBoth(async () => { await monitor({}, { fetchImpl: async () => new Response(body(), { headers: HTML }) }); });
  assert.deepEqual([let_go, read], [PATHS.length, 0], 'bodies let go, bodies read');
  assert.deepEqual(errors, []);
});

const kvOf = () => { const s = { raw: null, puts: 0 }; s.get = async () => s.raw; s.put = async (k, v) => { s.raw = v; s.puts += 1; }; return s; };
const shown = async (env, at) => (await statusResponse(env, '', at)).json();
const AT = Date.parse('2026-12-27T10:00:00Z');
const MAX_AGE_MS = 45 * 60_000;

test('a stored result older than three runs, or from the future, is not shown as a result', async () => {
  const env = { STATUS: kvOf() };
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT });
  assert.equal((await shown(env, AT + MAX_AGE_MS)).probes.length, PATHS.length);
  for (const at of [AT + MAX_AGE_MS + 1, AT - 120_000]) assert.deepEqual(await shown(env, at), { checked: new Date(AT).toISOString(), stale: true, probes: [], message: 'The last stored check result is not current.' });
});

test('an older run that writes last does not replace a newer result', async () => {
  const env = { STATUS: kvOf() };
  const clock = () => AT + 900_000;
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT + 900_000), clock });
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock });
  assert.equal(JSON.parse(env.STATUS.raw).checked, new Date(AT + 900_000).toISOString());
});

test('a slow mail does not hold the result back, and a run that sends nothing writes once', async () => {
  let release, asked;
  const held = new Promise(r => { release = r; }), sending = new Promise(r => { asked = r; });
  const env = { STATUS: kvOf(), ALERT_TO: 'a@example.com', EMAIL: { send: async () => { asked(); await held; } } };
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT });
  assert.equal(env.STATUS.puts, 1);
  const run = monitor(env, { fetchImpl: stubFetch({ '/pricing': { status: 503 } }), now: new Date(AT + 900_000), clock: () => AT + 900_000, mailWaitMs: 5 });
  await sending;
  await new Promise(r => setTimeout(r, 100));
  const during = JSON.parse(env.STATUS.raw);
  release();
  await run;
  assert.equal(during.checked, new Date(AT + 900_000).toISOString());
  assert.equal(during.notified, 'ok');
  assert.equal(JSON.parse(env.STATUS.raw).notified, 'failing');
});

test('a time-out while the body is let go is not a pass, whether the letting go refuses or never ends', async () => {
  const answer = cancel => async () => ({ status: 200, headers: new Headers(HTML), body: { cancel } });
  assert.equal((await probe('/', answer(async () => { throw new DOMException('late', 'TimeoutError'); }))).error, 'timeout');
  const real = AbortSignal.timeout, stop = new AbortController();
  AbortSignal.timeout = () => stop.signal;
  try {
    const run = probe('/', answer(() => new Promise(() => {})));
    setImmediate(() => stop.abort(new DOMException('late', 'TimeoutError')));
    const late = await Promise.race([run, new Promise(r => setTimeout(() => r({ error: 'still waiting' }), 1000))]);
    assert.equal(late.error, 'timeout');
  } finally { AbortSignal.timeout = real; }
});

test('a stored record is read field by field: only what the page needs goes out, and a record of another shape is no result', async () => {
  const good = buildState(PATHS.map(path => ({ path, status: 200, ms: 2, ok: true })), new Date(AT));
  const env = { STATUS: kvOf() };
  env.STATUS.raw = JSON.stringify({ ...good, note: 'n', probes: good.probes.map(p => ({ ...p, extra: 'x' })) });
  assert.deepEqual(await shown(env, AT), { checked: good.checked, probes: good.probes });
  for (const bad of [{ ...good, checked: null }, { ...good, probes: good.probes.slice(1) }, { ...good, probes: good.probes.map(p => ({ ...p, status: 0 })) }, { ...good, probes: good.probes.map(p => ({ ...p, ms: -1 })) }, 5]) {
    env.STATUS.raw = JSON.stringify(bad);
    assert.equal((await shown(env, AT)).checked, null, JSON.stringify(bad).slice(0, 80));
  }
});

test('an error class that is on no list is logged as "error"', async () => {
  const env = { STATUS: { get: async () => { throw Object.assign(new Error('x'), { name: 'Error private-731' }); } } };
  const said = [], real = console.warn;
  console.warn = line => said.push(line);
  try { await statusResponse(env); } finally { console.warn = real; }
  assert.deepEqual(said, ['state read failed: error']);
});

test('a record dated far ahead of the clock does not stop the monitor from storing', async () => {
  const env = { STATUS: kvOf() };
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT + 86_400_000), clock: () => AT + 86_400_000 });
  await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT });
  assert.equal(JSON.parse(env.STATUS.raw).checked, new Date(AT).toISOString());
});

// Where a request or a log line could go beside the answer. Each of these settings sends it to one more place, and PRIVACY.md names none of them. (Traces and the /subscribe switch have tests of their own.)
// A preview with no observability block of its own takes the site's: `wrangler preview` of the pinned Wrangler, 4.176.0, sends previews.observability or else the site's, and the same for logpush. So the block that a preview gets is read here, and never skipped.
// What this cannot see: a new store or queue, which is a binding like any other.
test('wrangler.jsonc sends no request and no log line to a place PRIVACY.md does not name: no log push, no tail, no data set, no outside destination, for the site and for previews', () => {
  const config = JSON.parse(jsoncWithoutComments(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')));
  for (const [where, c] of [['the site', config], ['previews', config.previews]]) {
    for (const key of ['logpush', 'tail_consumers', 'streaming_tail_consumers', 'analytics_engine_datasets', 'pipelines']) assert.equal(c[key], undefined, `${where}: ${key}`);
    const seen = c.observability ?? config.observability;
    assert.deepEqual([seen?.logs?.invocation_logs, seen?.logs?.destinations, seen?.traces?.destinations], [false, undefined, undefined], `${where}: invocation_logs, logs.destinations, traces.destinations`);
  }
});

// While Workers Issues is on, a request that fails can be kept: a document that says nothing of a visitor is stored says so with that exception beside it.
test('while Workers Issues is on, THREAT_MODEL.md does not say without exception that nothing a visitor sends is stored', () => {
  const config = JSON.parse(jsoncWithoutComments(readFileSync(join(ROOT, 'wrangler.jsonc'), 'utf8')));
  if (config.observability.issues?.enabled !== true) return;
  const actor = readFileSync(join(ROOT, 'THREAT_MODEL.md'), 'utf8').split(/\n(?=- |\n)/).find(p => p.includes('**A visitor.**'));
  assert.ok(actor, 'the paragraph on a visitor');
  assert.match(actor, /Workers Issues/, 'said without the exception: ' + actor.replace(/\s+/g, ' ').trim());
});

test('a failure thrown as a bare text, with no class name, is logged as "error" at the read, the send and the write', async () => {
  const no = async () => { throw undefined; };
  const { errors } = await captureBoth(() => monitor(
    { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: { send: no }, STATUS: { get: no, put: no } },
    { fetchImpl: stubFetch({ '/': new Response('x', { status: 503 }) }), sleep: noWait },
  ));
  assert.deepEqual(errors, ['state read failed: error', 'alert send failed: error', 'state write failed: error', 'state write given up after 4 tries']);
});

test('the mail binding lets one sender through, the one the Worker sends from', () => {
  const config = JSON.parse(jsoncWithoutComments(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8')));
  // Every send_email list in the file, under previews or a named environment too: neither inherits the top one, so each is checked.
  const lists = node => (node && typeof node === 'object') ? Object.entries(node).flatMap(([k, v]) => (k === 'send_email' ? [v] : lists(v))) : [];
  const sent = [...new Set([...readFileSync(new URL('../worker/index.mjs', import.meta.url), 'utf8').matchAll(/env\.(\w+)\.send\(/g)].map(m => m[1]))];
  assert.equal(sent.length, 1, 'worker/index.mjs sends through one binding');
  assert.ok(config.send_email, 'the top level has the binding');
  for (const list of lists(config)) assert.deepEqual(list.map(b => [b.name, b.allowed_sender_addresses]), [[sent[0], [config.vars.ALERT_FROM]]]);
});

// A run whose mail is slow stores twice. `between` runs after the first write and before the mail ends.
const slowMail = async (env, between = async () => {}, clock = () => AT, mailFails = false) => {
  let release, asked;
  const held = new Promise((ok, no) => { release = () => (mailFails ? no(new Error('mail refused')) : ok()); }), sending = new Promise(r => { asked = r; });
  env.ALERT_TO = 'a@example.com';
  env.EMAIL = { send: async () => { asked(); await held; } };
  const run = monitor(env, { fetchImpl: stubFetch({ '/pricing': { status: 503 } }), now: new Date(AT), clock, mailWaitMs: 5 });
  await sending;
  await new Promise(r => setTimeout(r, 200));
  await between();
  release();
  await run;
};

test('the second write of a slow mail comes a full second after the first, so the store takes it', async () => {
  const at = [];
  const env = { STATUS: kvOf() }, put = env.STATUS.put;
  env.STATUS.put = async (k, v) => { if (at.length && Date.now() - at.at(-1) < 1000) throw new Error('one write a second'); at.push(Date.now()); await put(k, v); };
  const { errors } = await captureBoth(() => slowMail(env));
  assert.deepEqual(errors, []);
  assert.equal(at.length, 2);
  assert.equal(JSON.parse(env.STATUS.raw).notified, 'failing');
});

test('a mail that ends after a newer run stored: the newer time and results stay, and that the owner was told is taken over', async () => {
  const env = { STATUS: kvOf() };
  let time = AT; // the older run's clock goes on while its mail hangs
  await slowMail(env, () => monitor(env, { fetchImpl: stubFetch(), now: new Date(time = AT + 900_000), clock: () => time }), () => time);
  const stored = JSON.parse(env.STATUS.raw);
  assert.equal(stored.checked, new Date(AT + 900_000).toISOString());
  assert.ok(stored.probes.every(p => p.ok), 'the newer results stay');
  assert.equal(stored.notified, 'failing');
});

test('a stored time counts as newer only if it is after the run\'s start and at most a minute ahead of the clock at the write', async () => {
  for (const [ahead, clock, kept] of [[600_000, 5_000, false], [3_600_000, 3_601_000, true], [61_000, 0, false], [60_000, 0, true]]) {
    const env = { STATUS: kvOf() };
    await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT + ahead), clock: () => AT + ahead });
    await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT + clock });
    assert.equal(JSON.parse(env.STATUS.raw).checked, new Date(kept ? AT + ahead : AT).toISOString(), `${ahead} ms ahead, clock +${clock}`);
  }
});

test('an early write that failed is made again after a slow mail settles, gone out or not; one that stood is not made twice', async () => {
  for (const [mailFails, earlyFails, puts, notified] of [[true, true, 2, 'ok'], [false, true, 2, 'failing'], [true, false, 1, 'ok']]) {
    const env = { STATUS: kvOf() }, put = env.STATUS.put;
    let asked = 0;
    env.STATUS.put = async (k, v) => { asked += 1; if (earlyFails && asked === 1) throw new Error('put refused'); await put(k, v); };
    await captureBoth(() => slowMail(env, undefined, undefined, mailFails));
    const why = 'mail fails ' + mailFails + ', early write fails ' + earlyFails;
    assert.equal(asked, puts, why);
    assert.equal(JSON.parse(env.STATUS.raw).notified, notified, why);
  }
});

test('a stored time that is not text ends no run: the record counts as none and a good one is written over it', async () => {
  for (const planted of ['{"checked":{"toString":null}}', '{"checked":5}', '{"checked":["2099-01-01T00:00:00Z"]}', '{}']) {
    const env = { STATUS: kvOf() };
    env.STATUS.raw = planted;
    await monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT });
    assert.equal(JSON.parse(env.STATUS.raw).checked, new Date(AT).toISOString(), planted);
    assert.equal((await shown(env, AT)).probes.length, PATHS.length, planted);
  }
});

// The store refuses the first `refusals` writes; time is a stand-in that only notes each wait asked for.
const recovery = async refusals => {
  const env = { ...mailbox(), ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', STATUS: kvOf() }, put = env.STATUS.put, waits = [];
  env.STATUS.raw = JSON.stringify({ checked: new Date(AT - 900_000).toISOString(), notified: 'failing', probes: [] });
  let asked = 0;
  env.STATUS.put = async (k, v) => { asked += 1; if (asked <= refusals) throw new Error('429'); await put(k, v); };
  const sleep = async ms => { waits.push(ms); };
  const run = (overrides, at) => monitor(env, { fetchImpl: stubFetch(overrides), now: new Date(at), clock: () => at, sleep });
  const { errors } = await captureBoth(() => run({}, AT));
  return { env, waits, errors, asked, run };
};

test('a last write that the store refuses is tried again, so a sent recovery is recorded and the next outage is mailed', async () => {
  const { env, waits, errors, asked, run } = await recovery(2);
  assert.equal(env.sent.length, 1, 'the recovery mail went out');
  assert.equal(asked, 3, 'it stops at the first write that is taken');
  assert.equal(waits.length, 2);
  assert.ok(waits.every(ms => ms >= 1000), 'at least a second between writes');
  assert.ok(!errors.some(e => e.includes('given up')), errors.join('; '));
  assert.equal(JSON.parse(env.STATUS.raw).notified, 'ok');
  await captureBoth(() => run({ '/pricing': { status: 503 } }, AT + 900_000));
  assert.equal(env.sent.length, 2, 'the next outage sends its mail');
});

test('when every try is refused the run ends, says so once, and the record stays as it was', async () => {
  const { env, waits, errors, asked, run } = await recovery(Infinity);
  assert.equal(asked, 4, 'the write and three more');
  assert.equal(waits.length, 3);
  assert.deepEqual(errors.filter(e => e.includes('given up')), ['state write given up after 4 tries']);
  // what the record then says: still "failing", so the next outage is not mailed
  assert.equal(JSON.parse(env.STATUS.raw).notified, 'failing');
  await captureBoth(() => run({ '/pricing': { status: 503 } }, AT + 900_000));
  assert.equal(env.sent.length, 1);
});

test('a try made after a newer run stored does not replace its record', async () => {
  const env = { STATUS: kvOf() }, put = env.STATUS.put, newer = JSON.stringify({ checked: new Date(AT + 900_000).toISOString(), notified: 'ok', probes: [] });
  env.STATUS.put = async (k, v) => { env.STATUS.put = put; throw new Error('429'); };
  await captureBoth(() => monitor(env, { fetchImpl: stubFetch(), now: new Date(AT), clock: () => AT + 900_000, sleep: async () => { env.STATUS.raw = newer; } }));
  assert.equal(env.STATUS.raw, newer);
  assert.equal(env.STATUS.puts, 0);
});
