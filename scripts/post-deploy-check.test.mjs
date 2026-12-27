// Tests for scripts/post-deploy-check.mjs: a response that sets a cookie is a miss that names the cookie, never its value.
// No network: the probed site is a local node:http server that answers every path. The CLI is spawned under a heap cap and a
// kill timer, and asynchronously, because the local server answers in THIS process (a synchronous spawn would block it).
// The pure naming rule is scripts/lib/cookie-misses.mjs; its tests are at the end of this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cookieMisses, cookieName } from './lib/cookie-misses.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SCRIPT = join(ROOT, 'scripts', 'post-deploy-check.mjs');
const HEAP_MB = 512, KILL_MS = 90000;

// A local site that answers every path with 200 and the given Set-Cookie values (none when the list is empty).
function serve(setCookies) {
  return new Promise(ok => {
    const s = createServer((req, res) => {
      if (setCookies.length) res.setHeader('Set-Cookie', setCookies);
      res.statusCode = 200;
      res.end('x');
    });
    s.listen(0, '127.0.0.1', () => ok({ s, origin: `http://127.0.0.1:${s.address().port}` }));
  });
}

// Runs the real checker against one origin, for a short wait. Resolves with its exit code and both streams.
function runCheck(origin) {
  return new Promise(ok => {
    execFile(process.execPath, [`--max-old-space-size=${HEAP_MB}`, SCRIPT, '--origin', origin, '--wait', '3'],
      { cwd: ROOT, encoding: 'utf8', timeout: KILL_MS, killSignal: 'SIGKILL', env: { ...process.env, TEMP: process.env.TEMP, TMPDIR: process.env.TMPDIR } },
      (err, stdout, stderr) => ok({ code: err ? err.code ?? 1 : 0, out: stdout + stderr }));
  });
}

test('a response that sets a cookie is a miss that names the cookie', async () => {
  const { s, origin } = await serve(['sid=TOPSECRET-VALUE-7731; Path=/; HttpOnly']);
  try {
    const r = await runCheck(origin);
    assert.match(r.out, /sets the cookie "sid"/, 'the cookie NAME is reported');
    assert.equal(r.code, 1, 'a cookie is a finding, so the check fails');
  } finally { s.close(); }
});

test('the value of a cookie never stands in the output', async () => {
  const { s, origin } = await serve(['sid=TOPSECRET-VALUE-7731; Path=/', 'theme=dark-side-9981']);
  try {
    const r = await runCheck(origin);
    assert.doesNotMatch(r.out, /TOPSECRET-VALUE-7731|dark-side-9981/, 'no cookie value is printed');
    assert.match(r.out, /"sid"/);
    assert.match(r.out, /"theme"/);
  } finally { s.close(); }
});

test('a cookie name with spaces, a non-ASCII letter and a long run is made safe on its own line', async () => {
  const long = 'n'.repeat(200);
  const { s, origin } = await serve([`bad name \u00e9=SAFE-VALUE-1; Path=/`, `${long}=LONG-VALUE-2; Path=/`]);
  try {
    const r = await runCheck(origin);
    const lines = r.out.split('\n').filter(l => /sets the cookie/.test(l));
    assert.equal(lines.length >= 2, true, 'each cookie gets its own line');
    for (const l of lines) assert.ok(l.length < 400, 'a line stays short');
    assert.doesNotMatch(r.out, /bad name|\u00e9/, 'the raw name with a space and an accented letter is not printed');
    assert.doesNotMatch(r.out, /SAFE-VALUE-1|LONG-VALUE-2/);
  } finally { s.close(); }
});

test('with no cookie set, the check prints no cookie miss', async () => {
  const { s, origin } = await serve([]);
  try {
    const r = await runCheck(origin);
    assert.doesNotMatch(r.out, /sets the cookie/, 'no cookie, no cookie line');
  } finally { s.close(); }
});

// The naming rule as a pure function: no network.
test('cookieMisses: no Set-Cookie gives no miss', () => {
  assert.deepEqual(cookieMisses('/', []), []);
});

test('cookieMisses: one miss per cookie, naming it and never its value', () => {
  const out = cookieMisses('/', ['sid=SECRET-1; Path=/', 'x=SECRET-2']);
  assert.equal(out.length, 2);
  assert.ok(out.every(m => !/SECRET/.test(m)), 'no value in any miss');
  assert.match(out[0], /"sid"/);
  assert.match(out[1], /"x"/);
});

test('cookieName: a line break cannot write a line of its own', () => {
  const name = cookieName('a\r\nFAIL forged=1');
  assert.doesNotMatch(name, /[\r\n]/);
  const out = cookieMisses('/', ['a\r\nFAIL forged=1=v']);
  assert.equal(out.length, 1, 'one cookie is one miss, whatever its name holds');
  assert.equal(out[0].split('\n').length, 1);
});

test('cookieName: only letters, digits, dot, underscore and dash survive; the rest becomes "?"; at most 64 characters', () => {
  assert.equal(cookieName('ok_name.1-x=v'), 'ok_name.1-x');
  assert.equal(cookieName('bad name\u00e9=v'), 'bad?name?');
  assert.equal(cookieName('n'.repeat(200) + '=v').length, 64);
});

// a header with no "=" has no name; the text is the value, so it is never printed.
test('a Set-Cookie with no "=" is named "?", and its text never stands in the output', () => {
  assert.equal(cookieName('SECRETVAL'), '?');
  assert.equal(cookieName('SECRETVAL; Path=/'), '?');
  const out = cookieMisses('/', ['SECRETVAL']);
  assert.ok(out.every(m => !/SECRETVAL/.test(m)));
});

// the message says what the page says: the site sets no cookie.
test('the miss says the privacy page says this site sets none', () => {
  const out = cookieMisses('/', ['sid=x']);
  assert.match(out[0], /the privacy page says this site sets none/);
  assert.doesNotMatch(out[0], /names no cookie/);
});

// each place reports under its own name (mutant: a place's line removed makes this red).
test('a cookie only on the 404 page is named under the 404 page, and on no file', async () => {
  const s = createServer((req, res) => {
    if (req.url.startsWith('/no-such-page-')) res.setHeader('Set-Cookie', 'only404=V1; Path=/');
    res.statusCode = req.url.startsWith('/no-such-page-') ? 404 : 200;
    res.end('x');
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  try {
    const r = await runCheck(`http://127.0.0.1:${s.address().port}`);
    assert.match(r.out, /\(the 404 page\): sets the cookie "only404"/, 'the 404 page line is printed');
    assert.doesNotMatch(r.out, /^index\.html: sets the cookie/m, 'no file line for the 404-only cookie');
  } finally { s.close(); }
});

// a cookie on a redirect is named under the redirect's source, not passed over.
test('a cookie only on a static redirect is named under that redirect', async () => {
  const { parseRedirectsFile, isDynamic } = await import('./lib/redirects-file.mjs');
  const { readFileSync } = await import('node:fs');
  const rule = parseRedirectsFile(readFileSync(join(ROOT, 'web', '_redirects'), 'utf8')).find(r => !isDynamic(r));
  assert.ok(rule, 'the real web/_redirects has a static rule to test');
  const s = createServer((req, res) => {
    if (req.url === rule.source) res.setHeader('Set-Cookie', 'onredirect=V2; Path=/');
    res.statusCode = req.url === rule.source ? 301 : 200;
    res.setHeader('Location', '/elsewhere');
    res.end('x');
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  try {
    const r = await runCheck(`http://127.0.0.1:${s.address().port}`);
    assert.ok(r.out.includes(`${rule.source}: sets the cookie "onredirect"`), 'the redirect line is printed');
  } finally { s.close(); }
});

// `nosniff` matters most on what is not a page: without it a browser may run a text file of the site as a script, or read one as a page. The zone sets it, so only this check can miss it.
// The check is run against kolwen.com with fetch replaced before it starts, so nothing leaves the machine: a page has nosniff, `rest` is what every other file gets.
const zoneRun = rest => new Promise(ok => {
  const stub = `globalThis.fetch = async u => { const p = new URL(u).pathname, page = p === '/' || p.endsWith('.html') || p.startsWith('/no-such-page');
    return new Response('x', { headers: { 'content-type': page ? 'text/html' : 'text/plain', ...(page ? { 'strict-transport-security': 'max-age=31536000', 'x-content-type-options': 'nosniff' } : ${JSON.stringify(rest)}) } }); };`;
  execFile(process.execPath, [`--max-old-space-size=${HEAP_MB}`, '--import', 'data:text/javascript,' + encodeURIComponent(stub), SCRIPT, '--wait', '1'], { cwd: ROOT, encoding: 'utf8', timeout: KILL_MS, killSignal: 'SIGKILL' }, (err, stdout, stderr) => ok(stdout + stderr));
});
const HSTS = { 'strict-transport-security': 'max-age=31536000' }, NOSNIFF = { 'x-content-type-options': 'nosniff' };
test('on the production host a file that is not a page and comes without nosniff or HSTS is a miss that names the file', async () => {
  const [bare, whole, noHsts, off] = await Promise.all([zoneRun(HSTS), zoneRun({ ...HSTS, ...NOSNIFF }), zoneRun(NOSNIFF), zoneRun({ ...NOSNIFF, 'strict-transport-security': 'max-age=0' })]);
  assert.ok(off.includes('- robots.txt: Strict-Transport-Security is missing or switched off'), 'max-age=0 tells a browser to forget the rule');
  assert.match(whole, /fonts\/fonts\.css: served 1 chars/, 'the check ran and read the style sheet');
  assert.doesNotMatch(whole, /X-Content-Type-Options/);
  assert.doesNotMatch(whole, /Strict-Transport-Security/);
  for (const file of ['fonts/fonts.css', 'robots.txt', 'favicon.svg']) {
    assert.ok(bare.includes(`- ${file}: X-Content-Type-Options is missing`), file);
    assert.ok(noHsts.includes(`- ${file}: Strict-Transport-Security is missing`), file);
  }
});

// What this check is for: a served file that is not the committed one is a finding that names the file, a picture by its hash and a text by its length.
test('a served file that is not the committed one is a finding that names it: a picture by its hash, a page and a style sheet by their length', async () => {
  const { s, origin } = await serve([]);
  try {
    const r = await runCheck(origin);
    assert.equal(r.code, 1);
    assert.match(r.out, /- favicon-32\.png: served sha [0-9a-f]{16}, committed [0-9a-f]{16}/);
    for (const file of ['pricing.html', 'fonts/fonts.css']) assert.match(r.out, new RegExp('- ' + file + ': served 1 chars, committed [0-9]+'));
  } finally { s.close(); }
});
