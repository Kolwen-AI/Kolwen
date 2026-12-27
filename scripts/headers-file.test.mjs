// Tests for the one reader of web/_headers (scripts/lib/headers-file.mjs): a detach line (`! Name`) is a removal of a header from its rule.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHeadersFile, declarations, parsePolicy, patternMatches, resolveHeaders, CROSS_ORIGIN_PATHS, robotsRailMisses, notFoundVerdict } from './lib/headers-file.mjs';
import { needWords } from './lib/language-words.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// KOLWEN_WEB_DIR, when set, is the web/ folder the shipped list is read from: a test-only way to hold a scratch copy to the same assertions.
const WEB = process.env.KOLWEN_WEB_DIR || join(ROOT, 'web');
// The shipped list is read from web/ (every image and font file there), never written by hand.
const shippedFiles = readdirSync(WEB, { recursive: true }).map(p => '/' + String(p).split('\\').join('/')).filter(p => /\.(png|jpe?g|svg|ico|woff2)$/i.test(p));

test('every shipped font file has its own one-year immutable rule, every one-year rule names a shipped font file, and a missing font path matches none', () => {
  const file = process.env.KOLWEN_HEADERS_FILE || join(WEB, '_headers');
  const rules = parseHeadersFile(readFileSync(file, 'utf8'));
  const year = rules.filter(r => r.headers.some(h => h.name === 'Cache-Control' && /max-age=31536000/.test(h.value)));
  const fonts = shippedFiles.filter(p => p.startsWith('/fonts/') && p.endsWith('.woff2'));
  assert.ok(fonts.length > 0, `${file}: web/ holds font files to read`);
  for (const f of fonts) assert.ok(year.some(r => r.pattern === f), `${file}: ${f} has its own one-year rule`);
  assert.deepEqual(year.map(r => r.pattern).filter(p => !fonts.includes(p)), [], `${file}: every one-year rule names a shipped font file`);
  for (const missing of ['/fonts/thai/kw-sans-thai-400.0000000000.woff2', '/fonts/mono/kw-mono-400.0000000000.woff2']) {
    assert.deepEqual(year.filter(r => patternMatches(r.pattern, missing)).map(r => r.pattern), [], `${missing} matches a one-year rule`);
  }
});

test('a detach line in a rule is kept as a removal of that header, and never as one of the rule\'s headers', () => {
  const rules = parseHeadersFile('/*\n  X-Frame-Options: DENY\n  ! Content-Security-Policy\n');
  assert.deepEqual(rules[0].removes, [{ name: 'Content-Security-Policy', line: 3 }]);
  assert.deepEqual(rules[0].headers.map(h => h.name), ['X-Frame-Options']);
  assert.deepEqual(declarations(rules, 'Content-Security-Policy'), []);
});

// What a path is served: the matching path rules in UTF-8 byte order of their patterns, a header set twice joined with a comma, and a detach
// removing what an earlier rule set (Cloudflare's Workers static assets headers page, the "Detach a header" section and its two examples).
test('a path is served what its rules add in byte order: a header set twice is joined, a detach removes it, and a detach then a set serves the one new value', () => {
  const rules = parseHeadersFile('/assets/*\n  Cache-Control: public, max-age=0, s-maxage=86400\n/assets/model.bin\n  ! Cache-Control\n  Cache-Control: public, max-age=604800\n/assets/twice.bin\n  Cache-Control: no-store\n');
  assert.equal(resolveHeaders(rules, '/assets/model.bin').get('cache-control'), 'public, max-age=604800');
  assert.equal(resolveHeaders(rules, '/assets/twice.bin').get('cache-control'), 'public, max-age=0, s-maxage=86400, no-store');
  assert.equal(resolveHeaders(rules, '/assets/other.bin').get('cache-control'), 'public, max-age=0, s-maxage=86400');
  // a detach in a rule that sorts BEFORE the one that sets the header removes nothing
  assert.equal(resolveHeaders(parseHeadersFile('/p/0.txt\n  ! X-A\n/p/:name\n  X-A: 1\n'), '/p/0.txt').get('x-a'), '1');
});

// A detach reaches only a header that a rule whose pattern sorts EARLIER set (Cloudflare's headers page: "a rule whose pattern sorts earlier in UTF-8 byte order"). A pattern is not earlier
// than itself, so a later block of the SAME pattern does not remove what an earlier block of that pattern set; it can still remove what a strictly earlier pattern set.
test('a detach in a later block of the same pattern does not remove the header an earlier block of that pattern set, and still removes an earlier pattern\'s', () => {
  const same = parseHeadersFile('/p/x\n  X-A: one\n/p/x\n  ! X-A\n');
  assert.equal(resolveHeaders(same, '/p/x').get('x-a'), 'one', 'the same pattern: the header stays');
  const both = parseHeadersFile('/p/*\n  X-A: base\n/p/x\n  X-A: one\n/p/x\n  ! X-A\n  X-A: two\n');
  assert.equal(resolveHeaders(both, '/p/x').get('x-a'), 'one, two', 'the detach removes the earlier pattern\'s value and keeps the same pattern\'s, then the set joins');
  const earlier = parseHeadersFile('/p/*\n  X-A: base\n/p/x\n  ! X-A\n  X-A: own\n');
  assert.equal(resolveHeaders(earlier, '/p/x').get('x-a'), 'own', 'a strictly earlier pattern is still detached');
  assert.equal(resolveHeaders(parseHeadersFile('/p/x\n  X-A: one\n  ! X-A\n'), '/p/x').get('x-a'), 'one', 'a detach in the block that sets it removes nothing of its own');
});

// The brand icon and the link-preview image may be shown by another site; every other response stays same-origin, and the two images keep every
// other header the site sets.
test('the brand icon and the link-preview image are served Cross-Origin-Resource-Policy cross-origin alone, and only they', () => {
  const rules = parseHeadersFile(readFileSync(join(WEB, '_headers'), 'utf8'));
  assert.deepEqual(CROSS_ORIGIN_PATHS, ['/apple-touch-icon.png', '/og.jpg']);
  const corp = p => resolveHeaders(rules, p).get('cross-origin-resource-policy');
  for (const p of CROSS_ORIGIN_PATHS) assert.equal(corp(p), 'cross-origin', p);
  for (const p of ['/', '/index.html', '/favicon.svg', '/favicon-32.png', '/band-home.svg', '/no-such-page']) assert.equal(corp(p), 'same-origin', p);
  const pages = readdirSync(WEB, { recursive: true }).map(p => '/' + String(p).split('\\').join('/'));
  assert.deepEqual(pages.filter(p => corp(p) !== 'same-origin').sort(), [...CROSS_ORIGIN_PATHS].sort(), 'every other file under web/ is same-origin');
  const site = resolveHeaders(rules, '/');
  for (const p of CROSS_ORIGIN_PATHS) {
    const own = resolveHeaders(rules, p);
    for (const h of ['content-security-policy', 'referrer-policy', 'cross-origin-opener-policy', 'permissions-policy']) assert.equal(own.get(h), site.get(h), p + ' ' + h);
  }
});

test('a rule with no detach line has no removals, and its headers are read as before', () => {
  const rules = parseHeadersFile('/a\n  Cache-Control: no-store\n');
  assert.deepEqual(rules[0].removes, []);
  assert.deepEqual(rules[0].headers, [{ name: 'Cache-Control', value: 'no-store', line: 2 }]);
});

// The served policy limits connections to the site itself. The connection control of a page is connect-src (fetch, XMLHttpRequest, WebSocket,
// EventSource); when it is absent it falls back to default-src (CSP Level 3, "directive fallback list", https://www.w3.org/TR/CSP3/#directive-fallback-list).
// KOLWEN_HEADERS_FILE, when set, is read instead of web/_headers: a test-only way to hold a temporary copy to the same assertion.
test('the served policy limits connections to the site itself: connect-src is \'self\', or default-src is \'self\' with no connect-src of its own', () => {
  const file = process.env.KOLWEN_HEADERS_FILE || join(ROOT, 'web', '_headers');
  const rules = parseHeadersFile(readFileSync(file, 'utf8'));
  const star = rules.find(r => r.pattern === '/*');
  assert.ok(star, `${file}: the /* rule exists`);
  const csp = star.headers.find(h => h.name.toLowerCase() === 'content-security-policy');
  assert.ok(csp, `${file}: the /* rule has a Content-Security-Policy`);
  const { dirs } = parsePolicy(csp.value);
  const connect = dirs.get('connect-src'), fallback = dirs.get('default-src') || [];
  const limited = connect ? connect.length === 1 && connect[0] === "'self'" : fallback.length === 1 && fallback[0] === "'self'";
  assert.ok(limited, `${file}: connect-src is ${connect ? connect.join(' ') : 'absent'}, and with no connect-src the connection control falls back to default-src, which is ${fallback.join(' ') || 'absent'}; under CSP Level 3 "directive fallback" (https://www.w3.org/TR/CSP3/#directive-fallback-list) neither limits connections to 'self'`);
});

// A one-day image rule is named for each shipped image, so a missing image path matches none. Cloudflare JOINS the values of every matching
// rule, so a wildcard image rule could never sit beside a named one.
test('a missing .jpg, .png or .svg path matches no one-day Cache-Control rule, and every shipped image has a rule of its own', () => {
  const file = process.env.KOLWEN_HEADERS_FILE || join(ROOT, 'web', '_headers');
  const rules = parseHeadersFile(readFileSync(file, 'utf8'));
  const oneDay = rules.filter(r => r.headers.some(h => h.name === 'Cache-Control' && /max-age=86400/.test(h.value)));
  for (const missing of ['/no-such-image.jpg', '/no-such-image.png', '/no-such-image.svg']) {
    const hits = oneDay.filter(r => patternMatches(r.pattern, missing)).map(r => r.pattern);
    assert.deepEqual(hits, [], `${file}: ${missing} matches a one-day rule`);
  }
  assert.deepEqual(oneDay.filter(r => r.pattern.includes('*')).map(r => r.pattern), [], `${file}: no one-day rule is a wildcard`);
  // The shipped images are read from web/, not written by hand, so a seventh image added later fails here until its rule exists.
  for (const shipped of shippedFiles.filter(p => !p.startsWith('/fonts/'))) {
    assert.ok(oneDay.some(r => r.pattern === shipped), `${file}: ${shipped} has its own named one-day rule`);
  }
});

// Previews are served on previews.kolwen.com. The host is the scope of the noindex, never a path, and kolwen.com never carries it.
// A host pattern is matched here by a local matcher over the documented placeholder semantics (one dot-delimited label per placeholder, * greedy to the end).
const hostMatches = (pattern, url) => new RegExp('^' + pattern.split(/(\*|:[A-Za-z]\w*)/).filter(p => p !== '').map(p => p === '*' ? '.*' : /^:[A-Za-z]/.test(p) ? '[^./]+' : p.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('') + '$').test(url);
const noindexRules = () => parseHeadersFile(readFileSync(join(WEB, '_headers'), 'utf8')).filter(r => r.headers.some(h => h.name.toLowerCase() === 'x-robots-tag' && /\bnoindex\b/i.test(h.value)));

test('the preview host previews.kolwen.com carries X-Robots-Tag noindex from web/_headers', () => {
  assert.ok(noindexRules().some(r => r.pattern === 'https://:preview.previews.kolwen.com/*'), 'web/_headers has no noindex rule on https://:preview.previews.kolwen.com/*');
  for (const u of ['https://pr-12.previews.kolwen.com/', 'https://abc123-pr-12.previews.kolwen.com/pricing']) assert.ok(hostMatches('https://:preview.previews.kolwen.com/*', u), u);
  assert.ok(!hostMatches('https://:preview.previews.kolwen.com/*', 'https://previews.kolwen.com/'));
});

test('no noindex rule matches kolwen.com, www.kolwen.com, or sets noindex on a production path', () => {
  for (const r of noindexRules()) {
    assert.ok(!r.pattern.startsWith('/'), `${r.pattern} sets noindex on a path, which is a production path`);
    for (const host of ['https://kolwen.com/', 'https://www.kolwen.com/', 'https://kolwen.com/index.html']) assert.ok(!hostMatches(r.pattern, host), `${r.pattern} matches ${host}`);
  }
});

test('the workers.dev preview rule is gone with the workers.dev previews, so no noindex rule names a workers.dev host', () => {
  assert.deepEqual(noindexRules().map(r => r.pattern).filter(p => /workers\.dev/.test(p)), []);
});

// THE WALL: a page on which a person pays, signs in or talks with the assistant carries no third party's script. Every page under web/ stands on one of two
// lists. OWN_POLICY is for such a page: its served script-src names no host. A page on neither list fails, so a new page is placed by a person.
const READ_ONLY = ['404.html', 'accessibility.html', 'changelog.html', 'index.html', 'legal.html', 'pricing.html', 'privacy.html', 'refund.html', 'status.html', 'subprocessors.html', 'terms.html',
  'th/404.html', 'th/accessibility.html', 'th/changelog.html', 'th/index.html', 'th/legal.html', 'th/pricing.html', 'th/privacy.html', 'th/refund.html', 'th/status.html', 'th/subprocessors.html', 'th/terms.html'];
const OWN_POLICY = [];
function wallProblems(pages, ownPolicy, rules) {
  const out = [];
  for (const p of pages) {
    if (!ownPolicy.includes(p)) {
      if (!READ_ONLY.includes(p)) out.push(`${p} is on neither list: THE WALL, a page where a person pays, signs in or talks goes on OWN_POLICY`);
      continue;
    }
    const address = '/' + p.replace(/(^|\/)index\.html$/, '$1').replace(/\.html$/, '');
    const csp = resolveHeaders(rules, address).get('content-security-policy') || '';
    // script-src-elem, where a policy has one, is what rules the script elements
    const scripts = csp.split(';').map(d => d.trim().toLowerCase().split(/\s+/)).filter(d => d[0] === 'script-src' || d[0] === 'script-src-elem');
    const bad = v => !/^'.*'$/.test(v) || v === "'unsafe-inline'" || v === "'strict-dynamic'";
    if (!scripts.some(d => d[0] === 'script-src') || scripts.some(d => d.slice(1).some(bad))) out.push(`${p}: THE WALL, its served script-src must exist and name no host`);
  }
  return out;
}
test('the wall: every page under web/ is read-only or has a policy that names no script host', () => {
  const pages = readdirSync(new URL('../web/', import.meta.url), { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => f.endsWith('.html'));
  const rules = parseHeadersFile(readFileSync(new URL('../web/_headers', import.meta.url), 'utf8'));
  assert.deepEqual(wallProblems(pages, OWN_POLICY, rules), []);
  assert.match(wallProblems([...pages, 'pay.html'], OWN_POLICY, rules).join(), /pay\.html is on neither list: THE WALL/);
  const planted = parseHeadersFile("/pay\n  Content-Security-Policy: script-src 'self' https://static.cloudflareinsights.com\n");
  assert.match(wallProblems(['pay.html'], ['pay.html'], planted).join(), /name no host/);
  assert.deepEqual(wallProblems(['pay.html'], ['pay.html'], parseHeadersFile("/pay\n  Content-Security-Policy: script-src 'self'\n")), []);
  for (const policy of ["script-src 'self'; script-src-elem 'self' https://evil.example", "script-src 'self' 'unsafe-inline'", "script-src 'self' 'strict-dynamic'",
    "script-src 'self'; script-src-elem 'unsafe-inline'", "script-src 'self'; script-src-elem 'strict-dynamic'"]) {
    assert.match(wallProblems(['pay.html'], ['pay.html'], parseHeadersFile("/pay\n  Content-Security-Policy: " + policy + "\n")).join(), /THE WALL/, policy);
  }
});

// Read alone, "your browser loads it" would be untrue for the visitors the counter's setting leaves out, so the dated sentence stands directly after it.
const COUNTER = {
  'web/privacy.html': ["<code>static.cloudflareinsights.com</code>, an address of Cloudflare&#39;s.", "As of 25 December 2026, our visitor counter is set to leave out visitors whom Cloudflare estimates, from their IP address, to be in the European Economic Area, the United Kingdom or Switzerland. According to Cloudflare&#39;s documentation, the counter script is not added to their pages and the counter processes no performance data about their visit."],
  'web/th/privacy.html': ["<code>static.cloudflareinsights.com</code> ซึ่งเป็นที่อยู่ของ Cloudflare", "ณ วันที่ 25 ธันวาคม 2569 ตัวนับผู้เข้าชมของเราตั้งให้เว้นผู้เข้าชมที่ Cloudflare ประมาณจากที่อยู่ IP ว่าอยู่ในเขตเศรษฐกิจยุโรป สหราชอาณาจักร หรือสวิตเซอร์แลนด์ ตามเอกสารของ Cloudflare สคริปต์ของตัวนับไม่ถูกเพิ่มในหน้าที่ผู้เข้าชมกลุ่มนี้ได้รับ และตัวนับไม่ประมวลผลข้อมูลประสิทธิภาพจากการเข้าชมของผู้เข้าชมกลุ่มนี้"],
};
// every mention of the host, in every paragraph, and at least one
const datedFollows = (page, [host, dated]) => {
  const rest = page.split('</p>').flatMap(p => p.split(host).slice(1));
  return rest.length > 0 && rest.every(r => r.trimStart().startsWith(dated));
};
test('the counter: on both privacy pages the dated sentence follows the one naming the counter host, in one paragraph', () => {
  for (const [file, pair] of Object.entries(COUNTER)) {
    const page = readFileSync(join(ROOT, file), 'utf8');
    const [host, dated] = pair;
    assert.ok(datedFollows(page, pair), file);
    const gone = page.replace(dated, '');
    for (const [what, planted] of [
      ['the dated sentence taken out', gone],
      ['the dated sentence moved before the first', gone.replace(host, dated + ' ' + host)],
      ['the dated sentence in the next paragraph', page.replace(' ' + dated, '</p><p class="t">' + dated)],
      ['the first alone, the dated sentence in another paragraph', gone.replace('</main>', '<p class="t">' + dated + '</p></main>')],
      ['the host named again, alone, in a second paragraph', page.replace('</main>', '<p class="t">' + host + '</p></main>')],
    ]) {
      assert.notEqual(planted, page, file + ': nothing planted, ' + what);
      assert.ok(!datedFollows(planted, pair), file + ': not caught, ' + what);
    }
  }
});

// ── the languages these rules have words for (scripts/lib/language-words.mjs) ──
test('every language of the site has its words in the rules of this file', () => {
  needWords({
    'the dated sentence beside the visitor counter': { en: COUNTER['web/privacy.html'], th: COUNTER['web/th/privacy.html'] },
  });
});

// web/_headers: "every standardized feature the page does not use". A feature that leaves the list is open again to every page and frame, so the list only grows.
const OFF = ['accelerometer', 'autoplay', 'bluetooth', 'camera', 'display-capture', 'encrypted-media', 'fullscreen', 'geolocation', 'gyroscope', 'hid', 'idle-detection', 'magnetometer', 'microphone', 'midi', 'payment', 'picture-in-picture', 'publickey-credentials-get', 'screen-wake-lock', 'serial', 'sync-xhr', 'usb', 'web-share', 'xr-spatial-tracking'];
test('the Permissions-Policy turns off every feature on the list, for the site itself too', () => {
  const rules = parseHeadersFile(readFileSync(process.env.KOLWEN_HEADERS_FILE || join(WEB, '_headers'), 'utf8'));
  const off = resolveHeaders(rules, '/').get('permissions-policy').split(',').map(p => p.trim());
  assert.deepEqual(OFF.filter(f => !off.includes(f + '=()')), [], 'no longer turned off');
});

// docs/DEPLOY.md and docs/TRUST.md: "On `kolwen.com` and `www.kolwen.com` an unmatched path must serve the committed 404 page with those headers".
test('both hosts that the documents call production are held to its rules', () => {
  for (const host of ['kolwen.com', 'www.kolwen.com']) {
    assert.equal(robotsRailMisses(host, new Headers({ 'X-Robots-Tag': 'noindex' })).length, 1, host + ' may say noindex');
    assert.equal(notFoundVerdict(host, false, new Headers(), null).misses.length, 1, host + ' may serve another 404 page');
  }
});
