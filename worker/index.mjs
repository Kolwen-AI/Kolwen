import { MTA_STS_HOST, MTA_STS_PATH, MTA_STS_POLICY } from './mta-sts.mjs';
// Kolwen's Worker. fetch hands every request to the ASSETS binding unchanged, with two exceptions: GET /status.json answers from the stored state (binding STATUS,
// when it exists), and /subscribe answers 404 unless SUBSCRIBE is "on" (binding SUBSCRIBERS). The routes are WORKER_ROUTES (the policy path too); wrangler.jsonc's assets.run_worker_first
// lists the same paths, so a browser's navigation to them reaches this function too (scripts/worker-routes.test.mjs holds the two lists equal).
// scheduled runs every 15 minutes (triggers.crons in wrangler.jsonc): it probes the sitemap pages on kolwen.com, writes ONE state object to STATUS (96 a day
// against Free's 1,000 writes; one more in a run whose mail is slow and still goes out; up to three more tries where the store refuses the last write), and mails an alert when the result changes (all-OK to failing, and one recovery note from failing back to all-OK), or when it cannot know what it last told (below).
// Every wait on the store or the mail has a deadline (STORE_WAIT_MS, MAIL_END_MS); past it the call counts as refused. After a refused or late read the run does not know what
// the owner was told, so it stores "unknown", and the next run that can read mails how things are (at most one more mail for each refused read; while the store takes no write, one mail each run).
// Rules kept here: a probe reads no response body; the state, the alert and the log lines hold only paths, status codes, timings, ok flags and the UTC time (never a body,
// a header, an IP, an address or a secret); with ALERT_TO unset nothing is sent and the log line holds no address.
// The change rule compares this run with the last result the owner was told about (notified), which moves only after a send succeeds; the 15-minute schedule bounds the rate. With STATUS unbound nothing is remembered, so a failing run alerts on every run.
// shortcut: whether a cron or a secret reaches a preview deployment is not on the Cloudflare pages read for this file; the ALERT_TO secret is the guard until a preview setting is read.
// shortcut: KV is eventually consistent; the window is not on the pages read, so /status.json can lag a run by that window.

// The public pages: the English ones and their Thai twins under /th/. The sitemap lists the same 16 addresses (worker-monitor.test.mjs holds them equal).
export const PATHS = ['/', '/pricing', '/terms', '/privacy', '/subprocessors', '/refund', '/changelog', '/accessibility', '/th/', '/th/pricing', '/th/terms', '/th/privacy', '/th/subprocessors', '/th/refund', '/th/changelog', '/th/accessibility'];
const ORIGIN = 'https://kolwen.com';
const TIMEOUT_MS = 10_000;
const HTML = 'text/html';
const STATE_KEY = 'state';
// Three runs. A stored result older than this is not shown as a result: the monitor may have stopped.
const MAX_AGE_MS = 3 * 15 * 60_000;
const MAIL_WAIT_MS = 2000; // how long a run waits for a mail before it stores its result
const STORE_WAIT_MS = 5000; // a read or a write of the store that has not answered by then counts as refused
const MAIL_END_MS = 10_000; // and a mail by then as not sent
// A record older than this at the start of a run has missed a run (they come every 15 minutes; 5 minutes are left for a late start): a write may have been lost,
// so what it says was last told is not known. Price: after a gap in the schedule, one mail that all pages pass.
const GAP_MS = 20 * 60_000;
const WRITE_GAP_MS = 1100; // the store takes one write a second for a key
const LAST_WRITE_RETRIES = 3; // tries after the first for the run's last write, WRITE_GAP_MS apart
const pause = ms => new Promise(ok => setTimeout(ok, ms));
// The call's own answer, or a TimeoutError after `ms`. A call that fails later is already handled here, and the timer goes with the answer.
const within = (call, ms) => new Promise((ok, no) => {
  const timer = setTimeout(() => no(new DOMException('no answer in time', 'TimeoutError')), ms);
  Promise.resolve(call).then(v => { clearTimeout(timer); ok(v); }, e => { clearTimeout(timer); no(e); });
});
const SKEW_MS = 60_000; // a run's clock and a request's clock may differ by this much
// The only error class names a log line may hold: a name outside the list is the thrower's own text.
const ERROR_CLASSES = ['Error', 'TypeError', 'SyntaxError', 'RangeError', 'TimeoutError', 'AbortError'];
const errorClass = e => (ERROR_CLASSES.includes(e?.name) ? e.name : 'error');
// The site's security headers on every response the Worker builds itself: web/_headers sets them on asset responses only. The four shared values are the /* rule's
// (scripts/worker-headers.test.mjs reads that rule and compares), and the CSP is the Worker's own: nothing to load, nothing to frame.
const SITE_HEADERS = {
  'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'accelerometer=(), autoplay=(), bluetooth=(), camera=(), display-capture=(), encrypted-media=(), fullscreen=(), geolocation=(), gyroscope=(), hid=(), idle-detection=(), magnetometer=(), microphone=(), midi=(), payment=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), serial=(), sync-xhr=(), usb=(), web-share=(), xr-spatial-tracking=()',
  'cross-origin-opener-policy': 'same-origin',
  'cross-origin-resource-policy': 'same-origin',
};
// The preview host (a host ending in .previews.kolwen.com) answers noindex on every response the Worker builds itself. web/_headers reaches
// only the static assets, so the Worker sets it here, in secured(), the one place every such response passes through. kolwen.com gets nothing added.
export const isPreviewHost = host => String(host ?? '').toLowerCase().endsWith('.previews.kolwen.com');
const secured = (res, host = '') => { for (const [name, value] of Object.entries(SITE_HEADERS)) res.headers.set(name, value); if (isPreviewHost(host)) res.headers.set('x-robots-tag', 'noindex'); return res; };

// One probe: the path, the status, the time taken, whether the content type is text/html, and ok (200 and text/html). A timeout or a network failure is named
// by its class only, never by its message.
export async function probe(path, fetchImpl, origin = ORIGIN) {
  const started = Date.now();
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    const res = await fetchImpl(origin + path, { redirect: 'manual', signal, headers: { 'user-agent': 'kolwen-monitor' } });
    // letting the body go has the same deadline; any other failure of it is nothing, for the body is never read
    const late = new Promise((_, reject) => { if (signal.aborted) reject(signal.reason); else signal.addEventListener('abort', () => reject(signal.reason), { once: true }); });
    try { await Promise.race([late, res.body?.cancel()]); } catch (e) { if (signal.aborted || e?.name === 'TimeoutError') throw e; }
    // the media type is compared before its parameters, trimmed and lowercased: RFC 9110 §8.3.1 makes it case-insensitive
    const typeOk = ((res.headers.get('content-type') ?? '').split(';')[0] || '').trim().toLowerCase() === HTML;
    return { path, status: res.status, ms: Math.max(0, Date.now() - started), typeOk, ok: res.status === 200 && typeOk };
  } catch (e) {
    return { path, status: 0, ms: Math.max(0, Date.now() - started), typeOk: false, ok: false, error: e?.name === 'TimeoutError' ? 'timeout' : 'network error' };
  }
}

// The state this run leaves in STATUS: the time, the last result the owner was told about (notified), and per probe only its path, status, time and ok.
export function buildState(results, when, notified = 'ok') {
  return { checked: when.toISOString(), notified, probes: results.map(({ path, status, ms, ok }) => ({ path, status, ms, ok })) };
}

// What changed since the stored state: 'failing' (all OK before, a failure now), 'recovered' (a failure before, all OK now), or null. No stored state counts as all OK.
export function transition(prev, results) {
  const wasOk = prev ? prev.probes.every(p => p.ok) : true;
  const nowOk = results.every(r => r.ok);
  if (wasOk && !nowOk) return 'failing';
  if (prev && !wasOk && nowOk) return 'recovered';
  return null;
}

// The alert, from the probe results only. Each line names a path, what it answered and how long it took.
export function composeAlert(results, when) {
  const failed = results.filter(r => !r.ok);
  const lines = failed.map(r => `${r.path}: ${r.error ?? `HTTP ${r.status}`}, ${r.ms} ms${r.typeOk ? '' : ', content type not text/html'}`);
  return {
    subject: `Kolwen: ${failed.length} of ${results.length} page checks failed`,
    text: [`${failed.length} of ${results.length} page checks failed at ${when.toISOString()} (UTC).`, ...lines, '', 'The probe details above contain only the paths, the HTTP status or error, the timings and the content-type result; no response body or response header is included.'].join('\n'),
  };
}

// The recovery note: all checks pass again. It holds the count and the UTC time, nothing else.
// `lost`: what was told before could not be read from the record, so nothing says that a failure came first.
export function composeRecovery(results, when, lost = false) {
  const again = lost ? '' : ' again';
  return {
    subject: `Kolwen: all ${results.length} page checks pass${again}`,
    text: `All ${results.length} page checks passed${again} at ${when.toISOString()} (UTC).${lost ? ' What was told before could not be read from the record.' : ''} The count and the time above are all this note holds; no response body or response header is included.`,
  };
}

// What a refused or late read gives: what stood before is not known, and a run that writes after it says so.
const UNREAD = Object.freeze({ notified: 'unknown' });

// quiet: set where a visitor's request reads, because a line written in it may be stored with that request.
async function readState(env, quiet = false) {
  if (!env.STATUS) return null;
  let raw;
  try { raw = await within(env.STATUS.get(STATE_KEY), STORE_WAIT_MS); } catch (e) { if (!quiet) console.error(`state read failed: ${errorClass(e)}`); return UNREAD; }
  // an absent record is silent: no record is the first run's state, not a fault. A torn one is not known.
  try { return JSON.parse(raw) ?? null; } catch { return UNREAD; }
}

// false when the write failed. The read here says nothing: the run has read the record already and one line is enough.
// A run that writes late does not replace a newer result: it adds only that the owner was told (`told`). shortcut: KV has no compare-and-write and is eventually consistent, so two runs that overlap within its window can still cross.
async function writeState(env, results, now, notified, { quiet = false, told = false, keep = false, clock } = {}) {
  if (!env.STATUS) return true;
  // newer: stored after this run began, and not ahead of the clock now; a record further ahead is a wrong clock or a hand's write, and is written over
  // a stored time that is not text is no time: Date.parse would throw on an object, and the record is then written over
  const prev = await readState(env, true), at = typeof prev?.checked === 'string' ? Date.parse(prev.checked) : NaN;
  const newer = at > now.getTime() && at - clock() <= SKEW_MS;
  if (newer && !told) return true;
  // `keep`: the run could not read and has mailed nothing, so what this read finds stands
  if (keep && prev !== UNREAD) notified = now.getTime() - at > GAP_MS ? 'unknown' : prev?.notified ?? 'ok';
  try { await within(env.STATUS.put(STATE_KEY, JSON.stringify(newer ? { ...prev, notified } : buildState(results, now, notified))), STORE_WAIT_MS); return true; } catch (e) { if (!quiet) console.error(`state write failed: ${errorClass(e)}`); return false; }
}

// The last result the owner was told about, in the shape transition() judges: no record, or a record from before `notified`, counts as told all OK.
const toldState = prev => ({ probes: [{ ok: (prev?.notified ?? 'ok') !== 'failing' }] });

// One run: probe every path, mail one alert when the result differs from the last one the owner was told about, and store the state once. `notified` moves only after a
// send succeeds, so a failed send, or a failure seen while ALERT_TO is unset, is alerted by the next run that still finds it. Returns { sent, dark, results }.
export async function monitor(env, { fetchImpl = fetch, now = new Date(), mailWaitMs = MAIL_WAIT_MS, clock = Date.now, sleep = pause } = {}) {
  const results = await Promise.all(PATHS.map(path => probe(path, fetchImpl)));
  // one JSON line per probe: the logs carry only these (no body, no header, no visitor request)
  for (const r of results) console.log(JSON.stringify({ probe: r.path, status: r.status, ms: r.ms, ok: r.ok, error: r.error }));
  const prev = await readState(env);
  // A record that says "not known" (a run before could not read) is followed by one mail of how things are, once the store can be read again.
  const lost = prev !== UNREAD && (prev?.notified === 'unknown' || now.getTime() - (typeof prev?.checked === 'string' ? Date.parse(prev.checked) : NaN) > GAP_MS);
  const change = lost ? (results.every(r => r.ok) ? 'recovered' : 'failing') : transition(toldState(prev), results);
  let notified = lost ? 'unknown' : prev?.notified ?? 'ok', sent = false, dark = false;
  let wrote = null, wroteAt; // null: not stored yet
  if (change && !env.ALERT_TO) {
    console.log('alert path dark: ALERT_TO is not set, so nothing was sent');
    dark = true;
  } else if (change) {
    const { subject, text } = change === 'failing' ? composeAlert(results, now) : composeRecovery(results, now, lost);
    try {
      const sending = within(env.EMAIL.send({ to: env.ALERT_TO, from: env.ALERT_FROM, subject, text }), MAIL_END_MS);
      // a mail that is slow does not hold the result back: it is stored, and stored again only if the mail then goes out
      let timer;
      const prompt = await Promise.race([sending.then(() => true), new Promise(ok => { timer = setTimeout(ok, mailWaitMs, false); })]).finally(() => clearTimeout(timer));
      // while a mail is out and has not answered, what the owner was told is not known: only a mail that went out changes it
      if (!prompt) { notified = 'unknown'; wrote = await writeState(env, results, now, notified, { clock }); wroteAt = Date.now(); await sending; }
      console.log('alert sent');
      sent = true;
      notified = change === 'failing' ? 'failing' : 'ok';
    } catch (e) {
      // a failure of the Worker itself, at error level so Workers Issues keeps it; the class only, never the message (an address can sit in it)
      console.error(`alert send failed: ${errorClass(e)}`);
    }
  }
  // one write per run; a second one only where the mail was slow and then went out, or the first failed. The last write, if refused, is tried again:
  // without it the record may keep saying that the owner was not told, or that a fault still stands
  if (!wrote || sent) {
    const wait = wroteAt === undefined ? 0 : Math.min(WRITE_GAP_MS, wroteAt + WRITE_GAP_MS - Date.now()); // never longer, though the clock is set back meanwhile
    if (wait > 0) await sleep(wait);
    let stored = false;
    for (let again = 0; !stored && again <= LAST_WRITE_RETRIES; again++) {
      if (again) await sleep(WRITE_GAP_MS);
      // one line for the first refusal and one if the run gives up: the tries between say nothing
      stored = await writeState(env, results, now, notified, { quiet: again > 0 || wrote === false, told: sent, keep: prev === UNREAD && !change, clock });
    }
    if (!stored) console.error(`state write given up after ${LAST_WRITE_RETRIES + 1} tries`);
  }
  return { sent, dark, results };
}

// What a visitor is told of a stored record, read field by field: the time, and per page its path, status, time taken and ok. A record of another shape is no result, and
// an old one (or one from the future) keeps its time and loses its results, so the page says that the last result could not be loaded.
export function publicState(record, now) {
  const none = { checked: null, message: 'No stored check result is available yet.' };
  const at = typeof record?.checked === 'string' ? Date.parse(record.checked) : NaN;
  if (Number.isNaN(at) || !Array.isArray(record.probes) || record.probes.length !== PATHS.length) return none;
  const probes = [];
  for (const path of PATHS) {
    const p = record.probes.find(one => one?.path === path);
    if (!p || !Number.isInteger(p.status) || !(Number.isFinite(p.ms) && p.ms >= 0) || typeof p.ok !== 'boolean' || (p.ok && p.status !== 200)) return none;
    probes.push({ path, status: p.status, ms: p.ms, ok: p.ok });
  }
  const checked = new Date(at).toISOString();
  if (now - at > MAX_AGE_MS || at - now > SKEW_MS) return { checked, stale: true, probes: [], message: 'The last stored check result is not current.' };
  return { checked, probes };
}

// GET /status.json: what publicState makes of the stored record.
export async function statusResponse(env, host = '', now = Date.now()) {
  const state = publicState(await readState(env, true), now);
  const body = JSON.stringify(state);
  // The byte length of THIS body, computed here, never a constant: HEAD copies these headers and sends no body.
  const length = String(new TextEncoder().encode(body).length);
  // The machine-read status record is kept out of search indexes on purpose, on every host: a named exception to the production-never-noindex rail.
  return secured(new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'content-length': length, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } }), host);
}

const text = (body, status = 200, host = '') => secured(new Response(body, { status, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' } }), host);
// The shape a subscription address must have: at most 254 characters (RFC 5321's path limit), no whitespace, one "@" with a
// non-empty local part, and a dot in the domain that is neither its first nor its last character. The length check runs
// first, so no long input reaches a scan, and every step after it is a single linear pass.
const MAX_EMAIL_LENGTH = 254;
export function emailShape(email) {
  if (email.length > MAX_EMAIL_LENGTH || /\s/.test(email)) return false;
  const at = email.indexOf('@');
  if (at < 1 || email.indexOf('@', at + 1) !== -1) return false;
  return email.slice(at + 1).slice(1, -1).includes('.');
}
const TOKEN_SHAPE = /^[0-9a-f]{48}$/;

// The largest form body /subscribe reads. One address is under 300 bytes; the cap is generous and refuses a body that would be parsed whole.
const MAX_SUBSCRIBE_BODY = 4096;

// Reads the request body up to MAX_SUBSCRIBE_BODY bytes, from its declared length first and from the stream otherwise. Null when over the cap: the body is not parsed.
async function boundedBody(request) {
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (declared > MAX_SUBSCRIBE_BODY) return null;
  if (!request.body) return new Uint8Array(0);
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_SUBSCRIBE_BODY) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) { bytes.set(chunk, at); at += chunk.byteLength; }
  return bytes;
}

// /subscribe, switched off by default: while SUBSCRIBE is not "on" both methods answer 404 and the store is not touched. Returns null for any other path.
// A subscriber is stored under a random token as { email, verified: false, created }; no mail is sent in this build.
// A removal answers the same status and the same empty body for every token, known, unknown or malformed, so that the route tells nobody which subscriptions
// are held. The words a reader is to see come with the page that the link in a mail opens; that page is not built.
// One case differs: where the store refuses, a well-formed token's request fails, while a malformed one, which asks the store nothing, is answered.

export async function handleSubscription(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/subscribe') return null;
  // Before this is switched on: an address signed up twice holds two records, and one removal takes one of them; its calls to the store have no deadline;
  // a link in a mail sends GET while the removal here answers DELETE, so what the link opens is still to be built.
  const off = env.SUBSCRIBE !== 'on' || !env.SUBSCRIBERS;
  if (off) return secured(new Response('not found', { status: 404 }), url.hostname);
  if (request.method === 'POST') {
    const body = await boundedBody(request);
    if (body === null) return text('request body too large', 413, url.hostname);
    // parsed here, never returned: a Request carries the bytes so the form is read the same way the route read it before the cap
    const form = await new Request(request.url, { method: 'POST', headers: { 'content-type': request.headers.get('content-type') ?? '' }, body }).formData().catch(() => null);
    const email = String(form?.get('email') ?? '').trim();
    if (!emailShape(email)) return text('enter an email address', 400, url.hostname);
    const token = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, '0')).join('');
    await env.SUBSCRIBERS.put(token, JSON.stringify({ email, verified: false, created: new Date().toISOString() }));
    return text('subscribed; no confirmation mail is sent in this build', 200, url.hostname);
  }
  if (request.method === 'DELETE') {
    const token = url.searchParams.get('token') ?? '';
    if (TOKEN_SHAPE.test(token)) await env.SUBSCRIBERS.delete(token);
    return text('', 200, url.hostname);
  }
  return secured(new Response('not found', { status: 404 }), url.hostname);
}

// The paths the Worker answers itself. Every other path goes to the assets; a navigation to one of these reaches the Worker only through run_worker_first (wrangler.jsonc).
// RFC 8461 policy for mta-sts.kolwen.com: testing mode, served on that host only. The body is the design's, CRLF line endings.
const mtaStsResponse = (method, host = '') => secured(new Response(method === 'HEAD' ? null : MTA_STS_POLICY, { headers: { 'content-type': 'text/plain; charset=utf-8', 'content-length': String(new TextEncoder().encode(MTA_STS_POLICY).length), 'cache-control': 'no-store' } }), host);
// Ruled on 2026-11-30: /status.json and the MTA-STS policy are read-only GETs and owe no app-level rate limit. /subscribe owes a rate limit and CSRF protection before it is switched on, as it owes them now that its route is in code.
export const WORKER_ROUTES = ['/status.json', '/subscribe', MTA_STS_PATH];

export default {
  fetch: async (request, env) => {
    const { pathname, hostname } = new URL(request.url);
    if (!WORKER_ROUTES.includes(pathname)) return env.ASSETS.fetch(request);
    if (pathname === MTA_STS_PATH) {
      if (hostname !== MTA_STS_HOST || (request.method !== 'GET' && request.method !== 'HEAD')) return env.ASSETS.fetch(request);
      return mtaStsResponse(request.method, hostname);
    }
    // RFC 9110 §9.3.2: HEAD answers as GET does, with the same status and headers and no body.
    if ((request.method === 'GET' || request.method === 'HEAD') && pathname === '/status.json') {
      const res = await statusResponse(env, hostname);
      return request.method === 'HEAD' ? secured(new Response(null, { status: res.status, headers: res.headers }), hostname) : res;
    }
    return (await handleSubscription(request, env)) ?? env.ASSETS.fetch(request);
  },
  scheduled: (_event, env, ctx) => ctx.waitUntil(monitor(env)),
};
