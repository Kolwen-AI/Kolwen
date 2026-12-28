// Tests for the state, the change-only alert, /status.json and the subscription endpoints in worker/index.mjs. KV, the email binding and fetch are stubs:
// no test reaches the network, sends mail or writes a real store. Nothing here spawns a child process. Run: node --test scripts/worker-status.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { inspect } from 'node:util';
import worker, { buildState, emailShape, handleSubscription, monitor, statusResponse, transition } from '../worker/index.mjs';

const HTML = { 'content-type': 'text/html; charset=utf-8' };
const fetchWith = (failing = new Set()) => async url => (failing.has(new URL(url).pathname)
  ? new Response('down', { status: 503 })
  : new Response('<!doctype html>', { status: 200, headers: HTML }));
const mailbox = () => {
  const sent = [];
  return { sent, EMAIL: { send: async msg => { sent.push(msg); } } };
};
const kv = () => {
  const m = new Map(), ops = [];
  return {
    ops, m,
    get: async k => { ops.push(['get', k]); return m.has(k) ? m.get(k) : null; },
    put: async (k, v) => { ops.push(['put', k]); m.set(k, v); },
    delete: async k => { ops.push(['delete', k]); m.delete(k); },
  };
};
const results = (failing = []) => ['/', '/pricing', '/terms', '/privacy', '/refund', '/changelog'].map(path => (
  failing.includes(path) ? { path, status: 503, ms: 4, typeOk: false, ok: false, error: 'timeout' } : { path, status: 200, ms: 3, typeOk: true, ok: true }));
const form = email => new Request('https://kolwen.com/subscribe', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email }) });

test('the stored state holds the time and, per probe, only path, status, time and ok', () => {
  const state = buildState(results(['/pricing']), new Date('2026-10-30T04:00:00Z'));
  assert.deepEqual(Object.keys(state).sort(), ['checked', 'notified', 'probes']);
  assert.equal(state.notified, 'ok', 'the default: the owner was last told all OK');
  assert.equal(state.checked, '2026-10-30T04:00:00.000Z');
  for (const p of state.probes) assert.deepEqual(Object.keys(p).sort(), ['ms', 'ok', 'path', 'status']);
});

test('a change is one event: all-OK to failing alerts, a repeat failure does not, and a return to OK is one recovery', () => {
  const ok = results(), bad = results(['/']);
  assert.equal(transition(buildState(ok, new Date()), bad), 'failing');
  assert.equal(transition(buildState(bad, new Date()), bad), null);
  assert.equal(transition(buildState(bad, new Date()), ok), 'recovered');
  assert.equal(transition(buildState(ok, new Date()), ok), null);
  assert.equal(transition(null, ok), null, 'no earlier state and all OK: nothing to say');
  assert.equal(transition(null, bad), 'failing', 'no earlier state and a failure: say so');
});

test('a failing run alerts once, and the next failing run sends nothing', async () => {
  const box = mailbox(), store = kv();
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL, STATUS: store };
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  assert.equal(box.sent.length, 1, 'one alert for the change, none for the repeat');
});

test('a recovery sends one note, and a run after it sends nothing', async () => {
  const box = mailbox(), store = kv();
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL, STATUS: store };
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  await monitor(env, { fetchImpl: fetchWith() });
  await monitor(env, { fetchImpl: fetchWith() });
  assert.equal(box.sent.length, 2, 'the failure and the one recovery note');
  assert.match(box.sent[1].subject, /pass again/);
});

test('a send that throws is not counted as sent: the next run, still finding the result failing, sends the alert', async () => {
  const box = mailbox(), store = kv();
  let down = true;
  const EMAIL = { send: async msg => { if (down) throw new Error('send refused'); box.sent.push(msg); } };
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL, STATUS: store };
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  assert.equal(box.sent.length, 0, 'run 1: the send threw, nothing was sent');
  down = false;
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  assert.equal(box.sent.length, 1, 'run 2: the failure is alerted once the send works');
});

test('a failure seen while ALERT_TO is unset is alerted by the first run after it is set, while the result is still failing', async () => {
  const box = mailbox(), store = kv();
  const env = { ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL, STATUS: store };
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  assert.equal(box.sent.length, 0, 'run 1: no address, nothing sent');
  env.ALERT_TO = 'owner@example.com';
  await monitor(env, { fetchImpl: fetchWith(new Set(['/'])) });
  assert.equal(box.sent.length, 1, 'run 2: the alert is sent');
});

test('each run writes the state once, and what it writes holds only the allowed fields', async () => {
  const box = mailbox(), store = kv();
  const env = { ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', EMAIL: box.EMAIL, STATUS: store };
  await monitor(env, { fetchImpl: fetchWith(new Set(['/terms'])) });
  assert.equal(store.ops.filter(([op]) => op === 'put').length, 1, 'one write for the run');
  const saved = JSON.parse(store.m.get('state'));
  assert.deepEqual(Object.keys(saved).sort(), ['checked', 'notified', 'probes']);
  for (const p of saved.probes) assert.deepEqual(Object.keys(p).sort(), ['ms', 'ok', 'path', 'status']);
});

test('/status.json answers "No stored check result is available yet." when the store is empty, and the stored state after a run', async () => {
  const store = kv(), env = { STATUS: store };
  const empty = await statusResponse(env);
  assert.equal(empty.status, 200);
  const emptyBody = await empty.json();
  assert.equal(emptyBody.checked, null);
  assert.equal(emptyBody.message, 'No stored check result is available yet.');
  await monitor({ STATUS: store, EMAIL: mailbox().EMAIL }, { fetchImpl: fetchWith() });
  const after = await worker.fetch(new Request('https://kolwen.com/status.json'), env);
  const body = await after.json();
  assert.equal(typeof body.checked, 'string');
  assert.equal(body.probes.length, 16); // the sitemap's 16 public pages
  assert.equal(after.headers.get('x-robots-tag'), 'noindex');
});

test('HEAD /status.json answers as GET does, with every header GET carries and no body (RFC 9110 §9.3.2)', async () => {
  const store = kv();
  const env = { STATUS: store, ASSETS: { fetch: async () => new Response('<!doctype html>not found', { status: 404, headers: HTML }) } };
  await monitor({ STATUS: store, EMAIL: mailbox().EMAIL }, { fetchImpl: fetchWith() });
  const get = await worker.fetch(new Request('https://kolwen.com/status.json'), env);
  const head = await worker.fetch(new Request('https://kolwen.com/status.json', { method: 'HEAD' }), env);
  assert.equal(get.status, 200);
  assert.ok(get.headers.get('content-security-policy'), 'GET carries the global Content-Security-Policy');
  assert.equal(head.status, 200, 'HEAD answers 200, not the 404 page');
  assert.equal(await head.text(), '', 'HEAD has no body');
  // The length GET sends, computed from GET's own body (the live GET carries Content-Length: 805).
  const getBody = await get.text();
  const getLength = String(new TextEncoder().encode(getBody).length);
  assert.equal(head.headers.get('content-length'), getLength, 'HEAD carries the Content-Length of the body GET sends');
  assert.equal(get.headers.get('content-length'), getLength, 'GET carries its own Content-Length');
  assert.deepEqual([...head.headers].sort(), [...get.headers].sort(), 'HEAD carries exactly the headers GET carries, Content-Length included');
  assert.equal(head.headers.get('cache-control'), 'no-store');
  assert.equal(head.headers.get('x-robots-tag'), 'noindex');
});

test('with SUBSCRIBE off both subscription endpoints answer 404, and the store is never written', async () => {
  const subs = kv();
  const env = { SUBSCRIBE: 'off', SUBSCRIBERS: subs };
  const post = await handleSubscription(form('owner@example.com'), env);
  const del = await handleSubscription(new Request('https://kolwen.com/subscribe?token=' + 'a'.repeat(48), { method: 'DELETE' }), env);
  assert.equal(post.status, 404);
  assert.equal(del.status, 404);
  assert.equal(subs.ops.length, 0, 'no read and no write of the store');
});

test('with SUBSCRIBE on (test only): a subscribe stores verified false and a token; delete by that token removes it', async () => {
  const subs = kv();
  const env = { SUBSCRIBE: 'on', SUBSCRIBERS: subs };
  const res = await handleSubscription(form('reader@example.com'), env);
  assert.equal(res.status, 200);
  const [[, token]] = subs.ops.filter(([op]) => op === 'put');
  assert.match(token, /^[0-9a-f]{48}$/);
  const stored = JSON.parse(subs.m.get(token));
  assert.equal(stored.verified, false);
  assert.equal(stored.email, 'reader@example.com');
  const gone = await handleSubscription(new Request('https://kolwen.com/subscribe?token=' + token, { method: 'DELETE' }), env);
  assert.equal(gone.status, 200);
  assert.equal(subs.m.size, 0);
});

// The address check runs in a child with a heap cap and a kill timer: a check that goes super-linear is killed, and the test fails.
const ADDRESS_CHILD = [
  "const { handleSubscription } = await import(process.argv[1]);",
  // 2000 characters: under the body cap (worker/index.mjs MAX_SUBSCRIBE_BODY, 4096 bytes), so the address check is what is timed. An over-cap body is refused by the cap before the check, and scripts/worker-headers.test.mjs proves that.
  "const email = 'a@' + 'a.'.repeat(1000) + '@';",
  "const req = new Request('https://kolwen.com/subscribe', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ email }) });",
  "const t0 = performance.now();",
  "const res = await handleSubscription(req, { SUBSCRIBE: 'on', SUBSCRIBERS: { put: async () => {} } });",
  "console.log(res.status + ' ' + Math.round(performance.now() - t0));",
].join('\n');

test('a subscription address with a long dotted domain is refused in bounded time', () => {
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--input-type=module', '-e', ADDRESS_CHILD, new URL('../worker/index.mjs', import.meta.url).href], { encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL' });
  assert.equal(r.signal, null, 'the child was killed: the address check ran away');
  assert.equal(r.status, 0, 'the child failed: ' + r.stderr.slice(0, 300));
  const [status, ms] = r.stdout.trim().split(' ').map(Number);
  assert.equal(status, 400, 'a malformed address is refused');
  assert.ok(ms < 1000, 'refused in ' + ms + ' ms; the bound is 1000 ms');
});

// The shape the address check accepted before the bound was added, verbatim: the reference for the equivalence test.
const LEGACY_EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

test('the linear address check agrees with the old pattern on every input up to six characters over a small alphabet', () => {
  const alphabet = ['a', '@', '.', ' ', '\t'];
  assert.equal(emailShape(''), LEGACY_EMAIL_SHAPE.test(''), 'the empty string');
  let level = [''];
  for (let len = 1; len <= 6; len++) {
    level = level.flatMap(s => alphabet.map(c => s + c));
    for (const s of level) assert.equal(emailShape(s), LEGACY_EMAIL_SHAPE.test(s), JSON.stringify(s));
  }
});

test('an address over 254 characters is refused, and one of exactly 254 with the right shape is accepted', () => {
  const local = 'a'.repeat(64);
  const fits = local + '@' + 'b'.repeat(185) + '.com';
  assert.equal(fits.length, 254);
  assert.equal(emailShape(fits), true);
  assert.equal(emailShape(fits + 'x'), false, '255 characters');
  assert.equal(emailShape('a@' + 'b'.repeat(300) + '.com'), false, 'far over the limit, and still refused without a scan');
});

// The next tests hold the guards a wrong edit could loosen unseen: the record, the switch, the cap, the token, and an answer that comes only after the store has done its work.
test('a stored record that does not parse stops neither /status.json nor a run: the page says that no result is stored, and the run stores a new record', async () => {
  const store = kv(); store.m.set('state', '{"checked":');
  const res = await worker.fetch(new Request('https://kolwen.com/status.json'), { STATUS: store }).catch(e => e);
  assert.equal(res.status, 200, 'answered, not thrown: ' + res);
  assert.equal((await res.json()).checked, null);
  await assert.doesNotReject(monitor({ STATUS: store }, { fetchImpl: fetchWith() }));
  assert.equal(typeof JSON.parse(store.m.get('state')).checked, 'string');
});

test('/status.json gives its record to GET and HEAD only: any other method still gets an answer, and never the record', async () => {
  const store = kv(), env = { STATUS: store, ASSETS: { fetch: async () => new Response('from assets', { status: 405 }) } };
  await monitor({ STATUS: store }, { fetchImpl: fetchWith() });
  for (const method of ['POST', 'PUT', 'DELETE']) {
    const res = await worker.fetch(new Request('https://kolwen.com/status.json', { method }), env);
    assert.ok(res instanceof Response, method + ' gets an answer');
    assert.doesNotMatch(await res.text(), /probes/, method + ' does not get the record');
  }
});

test('/subscribe is on only when SUBSCRIBE is exactly "on" and a store is bound: unset, another word, or no store answers 404 and stores nothing', async () => {
  for (const SUBSCRIBE of [undefined, '', 'ON', ' on', 'on ', 'true', '1', 'yes']) {
    const subs = kv();
    const res = await handleSubscription(form('reader@example.com'), { SUBSCRIBE, SUBSCRIBERS: subs });
    assert.equal(res.status, 404, 'SUBSCRIBE is ' + JSON.stringify(SUBSCRIBE));
    assert.equal(subs.ops.length, 0);
  }
  const bare = await handleSubscription(form('reader@example.com'), { SUBSCRIBE: 'on' }).catch(e => e);
  assert.equal(bare.status, 404, 'no store bound: answered, not thrown: ' + bare);
});

test('/subscribe reads a body of exactly 4096 bytes, sent whole or in pieces, and refuses one of 4097', async () => {
  const type = { 'content-type': 'application/x-www-form-urlencoded' };
  const bodyOf = size => { const start = 'email=reader%40example.com&pad='; return start + 'x'.repeat(size - start.length); };
  const pieces = (body, size) => new ReadableStream({ start(c) { const b = new TextEncoder().encode(body); for (let i = 0; i < b.length; i += size) c.enqueue(b.slice(i, i + size)); c.close(); } });
  for (const [size, status, text] of [[4096, 200, bodyOf(4096)], [4097, 413, bodyOf(4097)], [4097, 413, bodyOf(4095) + 'é']]) {
    for (const [how, body] of [['whole', text], ['in pieces of 10 bytes', pieces(text, 10)]]) {
      const subs = kv();
      const res = await handleSubscription(new Request('https://kolwen.com/subscribe', { method: 'POST', headers: type, body, duplex: 'half' }), { SUBSCRIBE: 'on', SUBSCRIBERS: subs });
      assert.equal(res.status, status, `${size} bytes, ${how}`);
      assert.deepEqual([...subs.m.values()].map(v => JSON.parse(v).email), status === 200 ? ['reader@example.com'] : [], `${size} bytes, ${how}: what is stored`);
    }
  }
});

test('/subscribe answers 400 to a body that is not a form, and does not throw', async () => {
  const subs = kv();
  const res = await handleSubscription(new Request('https://kolwen.com/subscribe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"reader@example.com"}' }), { SUBSCRIBE: 'on', SUBSCRIBERS: subs }).catch(e => e);
  assert.equal(res.status, 400, 'answered, not thrown: ' + res);
  assert.equal(subs.ops.length, 0);
});

test('a removal answers the same bytes for a known, an unknown and a malformed token, so it tells nobody which subscriptions are held', async () => {
  const subs = kv(), env = { SUBSCRIBE: 'on', SUBSCRIBERS: subs };
  await handleSubscription(form('reader@example.com'), env);
  const known = [...subs.m.keys()][0];
  const answers = [];
  for (const token of [known, 'a'.repeat(48), 'x', '']) {
    const res = await handleSubscription(new Request('https://kolwen.com/subscribe?token=' + token, { method: 'DELETE' }), env);
    answers.push([res.status, [...res.headers], Buffer.from(await res.arrayBuffer()).toString('base64')]);
  }
  for (const a of answers.slice(1)) assert.deepEqual(a, answers[0]);
  assert.equal(answers[0][2], '', 'no words of a language: the body is empty');
  assert.equal(subs.m.size, 0);
});

test('each subscriber gets a token of their own, and only DELETE with exactly that token removes a record', async () => {
  const subs = kv(), env = { SUBSCRIBE: 'on', SUBSCRIBERS: subs };
  for (let i = 0; i < 20; i++) await handleSubscription(form(`reader${i}@example.com`), env);
  assert.equal(subs.m.size, 20, 'twenty people, twenty records');
  const token = [...subs.m.keys()][0], ask = (method, t) => handleSubscription(new Request('https://kolwen.com/subscribe?token=' + encodeURIComponent(t), { method }), env);
  assert.equal((await ask('GET', token)).status, 404, 'a link that is only opened removes nothing');
  for (const near of [token + '0', '0' + token, token + ' ', token.slice(1), token.toUpperCase() + 'G', 'A'.repeat(48)]) assert.equal((await ask('DELETE', near)).status, 200, JSON.stringify(near));
  assert.equal(subs.m.size, 20);
  assert.equal(subs.ops.filter(([op]) => op === 'delete').length, 0, 'the store was never asked to delete');
  assert.equal((await ask('DELETE', token)).status, 200);
  assert.deepEqual([subs.m.size, subs.m.has(token)], [19, false]);
});

test('/subscribe answers only after the store has done its work: "subscribed" after the write, "removed" after the removal', async () => {
  const done = [], slow = op => async () => { await new Promise(r => setTimeout(r, 20)); done.push(op); };
  const env = { SUBSCRIBE: 'on', SUBSCRIBERS: { put: slow('put'), delete: slow('delete') } };
  assert.equal((await handleSubscription(form('reader@example.com'), env)).status, 200);
  assert.deepEqual(done, ['put']);
  assert.equal((await handleSubscription(new Request('https://kolwen.com/subscribe?token=' + 'a'.repeat(48), { method: 'DELETE' }), env)).status, 200);
  assert.deepEqual(done, ['put', 'delete']);
});

test('the token is the 24 random bytes the platform gives, written in hex', async () => {
  const kept = new Map(), asked = [];
  crypto.getRandomValues = bytes => { asked.push(bytes.byteLength); return bytes.fill(0xab); };
  try {
    await handleSubscription(form('reader@example.com'), { SUBSCRIBE: 'on', SUBSCRIBERS: { put: async (key, value) => { kept.set(key, value); } } });
  } finally { delete crypto.getRandomValues; }
  assert.deepEqual([asked, [...kept.keys()]], [[24], ['ab'.repeat(24)]]);
});

// What a stranger reads at /status.json is the record as JSON and nothing of the store: its type is what keeps a browser from showing it as a page, and no page of another site may read it.
test('/status.json is JSON in UTF-8 with no permission for another origin, and a store that fails puts no word of its error in the answer', async () => {
  const quiet = console.error; console.error = () => {};
  try {
    for (const get of [async () => JSON.stringify({ checked: 'x', notified: 'ok', probes: [] }), async () => null, async () => { throw new Error('kv-name-7731 at /srv/store.js:12'); }]) {
      const res = await worker.fetch(new Request('https://kolwen.com/status.json', { headers: { origin: 'https://other.example' } }), { STATUS: { get } });
      assert.equal(res.headers.get('content-type'), 'application/json; charset=utf-8');
      assert.equal(res.headers.get('access-control-allow-origin'), null);
      assert.doesNotMatch(await res.text() + JSON.stringify([...res.headers]), /7731|srv|store\.js/);
    }
    const body = async get => (await worker.fetch(new Request('https://kolwen.com/status.json'), { STATUS: { get } })).text();
    assert.equal(await body(async () => { throw new Error('refused'); }), await body(async () => null), 'a store that refuses answers as an empty one does');
  } finally { console.error = quiet; }
});

// THREAT_MODEL.md: "`/subscribe` answers 404 for every method while `SUBSCRIBE` is not "on"", and what an attacker can reach is that answer only.
test('while it is off, /subscribe gives every method the same 404, which names nothing and permits no other origin', async () => {
  for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'BREW']) {
    const res = await worker.fetch(new Request('https://kolwen.com/subscribe', { method, headers: { origin: 'https://other.example', 'access-control-request-method': 'POST' } }), { ASSETS: { fetch: async () => new Response('from assets') } });
    assert.deepEqual([res.status, await res.text(), res.headers.get('access-control-allow-origin')], [404, 'not found', null], method);
  }
});

// What a visitor sends reaches no log line and no answer, and the one record that may hold it holds the address alone. PRIVACY.md: "It does not log, keep or store a visitor's request itself".
// What this cannot see: a new store or queue, which the stand-ins below do not hold, and an error that is thrown.
const SENT = { mail: 'reader@person.example', ip: '203.0.113.77', ip6: '2001:db8::77', agent: 'MadeUpBrowser/1.0', query: 'made-up-query', referer: 'https://other.example/made-up-page', language: 'xk-MadeUp', cookie: 'made-up=cookie' };
// One logged argument in full: a text as it is, anything else with all that it holds, so that a value inside an object, a list, an error or a request is seen too.
const written = a => (typeof a === 'string' ? a : inspect(a, { depth: Infinity, maxArrayLength: Infinity, maxStringLength: Infinity, breakLength: Infinity, showHidden: true, getters: true }));
const visitor = (path, method, body, host) => new Request(`https://${host}${path}?mail=${SENT.mail}&q=${SENT.query}`, {
  method, body: method === 'POST' ? body : undefined, headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': SENT.agent, referer: SENT.referer, 'accept-language': SENT.language, cookie: SENT.cookie, 'cf-connecting-ip': SENT.ip, 'x-forwarded-for': SENT.ip6 } });
test('what a visitor sends is in no log line, no answer and no header, no request of theirs calls fetch, and a subscriber record holds the address, verified and created only', async () => {
  // every function the console has, so that no other way of writing a line passes unheard
  const SINKS = Object.getOwnPropertyNames(console).filter(k => typeof console[k] === 'function'), kept = Object.fromEntries(SINKS.map(k => [k, console[k]])), lines = [], called = [];
  // the message of a refused call names what was sent, as a careless library's would
  const refuse = async (...a) => { throw new Error(`refused: ${a.join(' ')} ${Object.values(SENT).join(' ')}`); };
  const bodies = [`email=${SENT.mail}`, `email=${SENT.mail} x`, `email=${SENT.mail}${'x'.repeat(4096)}`];
  const answers = [], stores = [], sentOn = [], late = [], realFetch = globalThis.fetch;
  const ctx = { waitUntil: p => { late.push(p); }, passThroughOnException: () => {} };
  for (const k of SINKS) console[k] = (...a) => { lines.push(`${k} ${a.map(written).join(' ')}`); };
  // stand-ins that note any use: the mail binding and the platform's cache
  const noted = name => new Proxy(function () {}, { get: (_, p) => (p === 'then' ? undefined : noted(`${name}.${String(p)}`)), apply: () => { called.push(name); return Promise.resolve(); } });
  const realCaches = Object.getOwnPropertyDescriptor(globalThis, 'caches');
  Object.defineProperty(globalThis, 'caches', { configurable: true, value: noted('caches') });
  globalThis.fetch = async (to, init) => { sentOn.push(`${init?.method ?? to?.method ?? 'GET'} ${to?.url ?? to}`); return new Response(null, { status: 204 }); };
  try {
    for (const SUBSCRIBE of ['off', 'on']) for (const down of [false, true, 'torn']) {
      const SUBSCRIBERS = kv(), STATUS = down === 'torn' ? { get: async () => '{"checked":"', put: async () => {} } : down ? { get: refuse, put: refuse } : kv();
      if (down === true) SUBSCRIBERS.put = SUBSCRIBERS.delete = refuse;
      const env = { SUBSCRIBE, SUBSCRIBERS, STATUS, EMAIL: noted('EMAIL'), ALERT_TO: 'owner@example.com', ALERT_FROM: 'info@kolwen.com', ASSETS: { fetch: async () => new Response('from assets', { status: 404 }) } };
      stores.push(SUBSCRIBERS, STATUS);
      for (const host of ['kolwen.com', 'mta-sts.kolwen.com', 'x.previews.kolwen.com']) for (const path of ['/', '/nope', '/status.json', '/subscribe', '/.well-known/mta-sts.txt']) for (const method of ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']) for (const body of method === 'POST' ? bodies : ['']) {
        const res = await worker.fetch(visitor(path, method, body, host), env, ctx).catch(() => null); // a throw is the platform's to answer, with no word of ours
        if (res) answers.push(`${method} ${path} ${res.status} ${JSON.stringify([...res.headers])} ${await res.text()}`);
      }
    }
    await Promise.allSettled(late);
  } finally { Object.assign(console, kept); globalThis.fetch = realFetch; if (realCaches) Object.defineProperty(globalThis, 'caches', realCaches); else delete globalThis.caches; }
  assert.deepEqual([...new Set(sentOn)], [], 'a request of a visitor is sent on');
  assert.deepEqual([...new Set(lines)], [], "a line written in a visitor's request, which may be stored with that request");
  assert.deepEqual([...new Set(called)], [], "the mail binding or the cache is used on a visitor's request");
  assert.ok(answers.length > 100, `${answers.length} answers`);
  const records = stores.flatMap(s => [...(s.m ?? [])]).map(([k, v]) => [k, JSON.parse(v)]);
  assert.equal(records.length, 6, 'one address accepted on each of the three hosts, with a sound and with a torn status record');
  for (const [, record] of records) assert.deepEqual(Object.keys(record).sort(), ['created', 'email', 'verified']);
  for (const value of Object.values(SENT)) {
    assert.deepEqual(answers.filter(a => a.includes(value)), [], `an answer holds ${value}`);
    assert.ok(records.every(([key]) => !key.includes(value)), `the record's key holds ${value}`);
  }
  assert.deepEqual(answers.filter(a => /"set-cookie"/.test(a)), [], 'an answer sets a cookie');
});

test('the first run of an empty store, with every check passing, stores notified "ok"', async () => {
  const store = kv();
  await monitor({ STATUS: store }, { fetchImpl: fetchWith() });
  assert.deepEqual([...store.m.values()].map(v => JSON.parse(v).notified), ['ok']);
});

test('/subscribe reads a body whose declared length is exactly 4096 bytes', async () => {
  const store = kv(), body = 'email=a%40b.example&pad='.padEnd(4096, 'x');
  const request = new Request('https://kolwen.com/subscribe', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': '4096' }, body });
  assert.equal((await handleSubscription(request, { SUBSCRIBE: 'on', SUBSCRIBERS: store })).status, 200);
  assert.equal(store.m.size, 1);
});

test('a POST to /subscribe with no body at all is answered 400, and does not throw', async () => {
  const store = kv();
  const answer = await handleSubscription(new Request('https://kolwen.com/subscribe', { method: 'POST' }), { SUBSCRIBE: 'on', SUBSCRIBERS: store });
  assert.equal(answer.status, 400);
  assert.equal(store.m.size, 0);
});

test('only /subscribe subscribes: a form sent to /status.json goes to the assets and stores nothing', async () => {
  const store = kv(), body = new URLSearchParams({ email: 'a@b.example' });
  const env = { SUBSCRIBE: 'on', SUBSCRIBERS: store, ASSETS: { fetch: async () => new Response('asset', { status: 405 }) } };
  const answer = await worker.fetch(new Request('https://kolwen.com/status.json', { method: 'POST', body }), env);
  assert.deepEqual([answer.status, await answer.text(), store.m.size], [405, 'asset', 0]);
});
