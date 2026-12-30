// Tests for the subprocessor page (web/subprocessors.html, generated from web-src/pages/subprocessors.html), public: linked from the footer of every page
// and listed in the site map, with no noindex. Read-only: nothing here writes web/ or reaches the network. Run: node --test scripts/subprocessor-page.test.mjs
import { createHash } from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeAttribute } from './lib/rendered-text.mjs';
import { htmlTokens } from './lib/html-tokens.mjs';
import { builtFolder } from './lib/temp-copy.mjs';
import { needWords } from './lib/language-words.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = f => readFileSync(join(ROOT, f), 'utf8');
const NOINDEX = /<meta name="robots" content="noindex">/;

// Every spelling a link can take, in the attributes a browser follows a URL from: href (a link), src (a script, an image, a frame), action
// (a form), formaction (a button), poster (a video frame) and data (an object), and the url= of a refresh meta, whatever the order of its
// attributes and whether its values are quoted. Any quotes or none, any case, a trailing slash, .html, the full origin, a query or a fragment,
// a character reference in a value (decoded once, as the browser decodes it; an unknown named reference is kept as written), a
// percent-encoded path (decoded before it is compared), a relative path (resolved against a page of the site), and a trailing dot on the host.
const LINK_ATTR = /\s(?:href|src|action|formaction|poster|data)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi;
const SITE = 'https://kolwen.com/index.html';
// decodeAttribute throws on a named reference it does not know, so such a reference is held back as text and comes out as written.
const decodeHref = s => decodeAttribute(s.replace(/&([a-z][a-z0-9]*);/gi, (m, name) => {
  try { decodeAttribute(m); return m; } catch { return '&amp;' + name + ';'; }
}));
// the refresh metas, read by the tokenizer (their own attributes only, in any order); http-equiv is decoded once before it is compared, and the
// content is decoded once, as the browser decodes it, before its url= is read; the url read from it is not decoded again
// read with scripting on (a noscript's body is raw text, so a meta inside it is not a tag) and with scripting off (it is markup): both count.
// A meta outside any noscript is read by both modes, so the targets are a set: one meta, one target.
const refreshTargets = text => [...new Set([htmlTokens(text), htmlTokens(text, { scripting: false })].flatMap(tokens => tokens
  .filter(t => t.type === 'tag' && !t.closing && t.name === 'meta')
  .filter(t => decodeHref(t.attrs.get('http-equiv') ?? '').trim().toLowerCase() === 'refresh')
  .map(t => t.attrs.get('content'))
  .filter(c => c !== undefined)
  .map(c => (decodeHref(c).match(/url\s*=\s*["']?([^"']+)/i) || [])[1])
  .filter(Boolean)))];
const hrefsIn = text => [...[...text.matchAll(LINK_ATTR)].map(m => decodeHref(m[1] ?? m[2] ?? m[3])), ...refreshTargets(text)];
const resolvesTo = (href, target, base = SITE) => {
  let u;
  try { u = new URL(href.trim(), base); } catch { return false; }
  const host = u.hostname.replace(/\.$/, '');
  if (host !== 'kolwen.com' && host !== 'www.kolwen.com') return false;
  let path;
  try { path = decodeURIComponent(u.pathname); } catch { return false; }
  return path.replace(/\/+$/, '').replace(/\.html$/i, '').toLowerCase() === target;
};
// A head link (canonical or alternate) names the page itself; it is not a link to it.
const linksTo = (text, target) => hrefsIn(text.replace(/<link\b[^>]*\brel="(?:canonical|alternate)"[^>]*>/gi, '')).filter(h => resolvesTo(h, target));

// A page's own language switch (a.lang-link) is a link to its twin, the other dark page, so it is not a link from elsewhere. The generator writes the switch as
// class then href. The exemption is only the twin's own switch, on the twin's own page: web/subprocessors.html and web/th/subprocessors.html, and the same
// pair for /legal. Its switch blocks (the header's and the footer's) are cut out by position, and only a block that holds exactly that one link is cut; any other
// page, and any block with another href, stays in the text, so every link in it is scanned.
const TWIN = { '/subprocessors': 'web/th/subprocessors.html', '/th/subprocessors': 'web/subprocessors.html', '/legal': 'web/th/legal.html', '/th/legal': 'web/legal.html' };
const CLOSE_DIV = '</div>';
const withoutOwnSwitches = (text, t) => {
  let out = '', i = 0;
  for (;;) {
    const a = text.indexOf('<div class="lswitch"', i);
    if (a < 0) return out + text.slice(i);
    const b = text.indexOf(CLOSE_DIV, a);
    if (b < 0) return out + text.slice(i);
    const end = b + CLOSE_DIV.length, block = text.slice(a, end);
    // every URL attribute in the block counts, in any quoting: a block with one more link than its own switch is not cut out
    const own = hrefsIn(block).length === 1 && block.includes('class="lang-link" href="' + t + '"');
    out += text.slice(i, own ? a : end);
    i = end;
  }
};
const unexplainedHits = (text, file, targets) => targets.flatMap(t => {
  const scanned = TWIN[t] === file ? withoutOwnSwitches(text, t) : text;
  return linksTo(scanned, t).map(h => file + ' href="' + h + '"');
});

// The no-link scan over one tree: the pages, both language directories, the page templates and the shared block module. A test can plant a link in a copy
// of the tree and run the same scan, so each check is seen to report what it claims to.
const scanRoot = (root, targets) => {
  const sources = [
    ...readdirSync(join(root, 'web')).filter(f => f.endsWith('.html')).map(f => 'web/' + f),
    ...readdirSync(join(root, 'web', 'th')).filter(f => f.endsWith('.html')).map(f => 'web/th/' + f),
    ...readdirSync(join(root, 'web-src', 'pages')).map(f => 'web-src/pages/' + f),
    'scripts/lib/legal-render.mjs',
  ];
  return sources.flatMap(f => unexplainedHits(readFileSync(join(root, f), 'utf8'), f, targets));
};
// A temporary copy of the parts scanRoot reads; plant(dir) changes the copy, and the caller removes it.
const copyTree = plant => {
  return builtFolder(tmpdir(), 'kolwen-subproc-', dir => {
    cpSync(join(ROOT, 'web'), join(dir, 'web'), { recursive: true });
    cpSync(join(ROOT, 'web-src'), join(dir, 'web-src'), { recursive: true });
    mkdirSync(join(dir, 'scripts', 'lib'), { recursive: true });
    copyFileSync(join(ROOT, 'scripts', 'lib', 'legal-render.mjs'), join(dir, 'scripts', 'lib', 'legal-render.mjs'));
    plant(dir);
  });
};
// Inserts text before the first occurrence of a marker in one file of the copy (no regular expression: the marker is a plain string).
const plantBefore = (dir, file, marker, add) => {
  const p = join(dir, file), text = readFileSync(p, 'utf8'), i = text.indexOf(marker);
  assert.ok(i >= 0, file + ' holds the marker ' + marker);
  writeFileSync(p, text.slice(0, i) + add + text.slice(i));
};

test('the subprocessor page is generated, indexable in both languages, in the site map, and linked from the footer of every page', () => {
  assert.ok(existsSync(join(ROOT, 'web', 'subprocessors.html')), 'web/subprocessors.html is generated by node scripts/legal-pages.mjs --write');
  for (const f of ['web/subprocessors.html', 'web/th/subprocessors.html']) assert.doesNotMatch(read(f), NOINDEX, f + ' is indexable');
  const sitemap = read('web/sitemap.xml');
  for (const u of ['https://kolwen.com/subprocessors', 'https://kolwen.com/th/subprocessors']) assert.ok(sitemap.includes('<loc>' + u + '</loc>'), 'the site map lists ' + u);
  // every page, the 404 page, the legal page and the page itself included; an English page links the English address, a Thai page the Thai one
  for (const [dir, link] of [['web', '/subprocessors'], ['web/th', '/th/subprocessors']]) {
    for (const f of readdirSync(join(ROOT, dir)).filter(n => n.endsWith('.html'))) {
      const page = read(dir + '/' + f), a = page.indexOf('<footer class="site-footer"');
      assert.ok(a >= 0, dir + '/' + f + ' has the site footer');
      assert.ok(hrefsIn(page.slice(a, page.indexOf('</footer>', a))).includes(link), dir + '/' + f + ' links ' + link + ' from its footer');
    }
  }
});

test('the no-link check reads every spelling of a link, and reports none that points elsewhere', () => {
  const spellings = [
    "<a href='/subprocessors'>x</a>", '<a href=/subprocessors>x</a>', '<a HREF="/Subprocessors/">x</a>',
    '<a href="/subprocessors.html?lang=th#top">x</a>', '<a href="https://kolwen.com/subprocessors">x</a>', '<a href="./subprocessors">x</a>',
  ];
  for (const s of spellings) assert.equal(linksTo(s, '/subprocessors').length, 1, s);
  for (const s of ['<a href="/subprocessors-old">x</a>', '<a href="/subprocessors/x">x</a>', '<a href="https://example.com/subprocessors">x</a>']) assert.equal(linksTo(s, '/subprocessors').length, 0, s);
});

test('the no-link check decodes character references in an href and resolves a relative one', () => {
  const missed = [
    '<a href="&#x2f;subprocessors">x</a>', '<a href="/sub&#112;rocessors">x</a>', '<a href="&#47;subprocessors">x</a>',
    '<a href="../subprocessors">x</a>', '<a href="./../subprocessors/?x=1#y">x</a>',
  ];
  assert.deepEqual(missed.filter(s => linksTo(s, '/subprocessors').length !== 1), [], 'spellings of a link to the page that the check misses');
  const passed = ['<a href="../subprocessors-old">x</a>', '<a href="&#x2f;subprocessors-old">x</a>'];
  assert.deepEqual(passed.filter(s => linksTo(s, '/subprocessors').length !== 0), [], 'spellings that do not link to the page that the check reports');
});

test('the no-link check keeps an unknown reference as written and decodes the path before it compares', () => {
  // an unrelated href with an unknown named reference is no link to the page, and the check does not fail on it
  const unrelated = '<a href="https://example.com/?x=1&campaign;">x</a>';
  assert.doesNotThrow(() => linksTo(unrelated, '/subprocessors'));
  assert.deepEqual(linksTo(unrelated, '/subprocessors'), []);
  // a percent-encoded path is the path it encodes
  assert.equal(linksTo('<a href="/sub%70rocessors">x</a>', '/subprocessors').length, 1);
  // a malformed escape is not a match, and is not an error
  assert.deepEqual(linksTo('<a href="/%E0%A4%A">x</a>', '/subprocessors'), []);
});

test('the no-link check reads a src, an action and a refresh target, and a host with a trailing dot', () => {
  const missed = [
    '<script src="/subprocessors"></script>',
    "<form action='../subprocessors'></form>",
    '<meta http-equiv="refresh" content="0; url=/subprocessors">',
    '<a href="https://kolwen.com./subprocessors">x</a>',
    '<img src="https://kolwen.com./subprocessors/?x=1">',
  ];
  assert.deepEqual(missed.filter(s => linksTo(s, '/subprocessors').length !== 1), [], 'spellings of a link to the page that the check misses');
  const passed = ['<script src="https://example.com./subprocessors"></script>', '<meta http-equiv="refresh" content="0; url=/terms">'];
  assert.deepEqual(passed.filter(s => linksTo(s, '/subprocessors').length !== 0), [], 'spellings that do not link to the page that the check reports');
});

test('an unknown reference survives as written in the decoded href', () => {
  assert.deepEqual(hrefsIn('<a href="/a?x=1&campaign;">x</a>'), ['/a?x=1&campaign;']);
});

test('the no-link check reads formaction, poster, object data and any refresh meta, and decodes a refresh url once', () => {
  const missed = [
    '<button formaction="/subprocessors">x</button>',
    '<video poster="/subprocessors"></video>',
    '<object data="/subprocessors"></object>',
    '<meta content="0; url=/subprocessors" http-equiv="refresh">',
    '<meta http-equiv=refresh content=0;url=/subprocessors>',
  ];
  assert.deepEqual(missed.filter(s => linksTo(s, '/subprocessors').length !== 1), [], 'spellings of a link to the page that the check misses');
  const passed = ['<meta http-equiv="refresh" content="0; url=/&amp;#115;ubprocessors">', '<button formaction="/terms">x</button>'];
  assert.deepEqual(passed.filter(s => linksTo(s, '/subprocessors').length !== 0), [], 'spellings that do not link to the page, or that a browser reads once');
});

test('a refresh meta is read from its own attributes, and its http-equiv is decoded once', () => {
  assert.deepEqual(linksTo('<meta data-x="content=0; url=/subprocessors" http-equiv="refresh" content="0; url=/terms">', '/subprocessors'), []);
  assert.equal(linksTo('<meta http-equiv="refr&#101;sh" content="0; url=/subprocessors">', '/subprocessors').length, 1);
});

test('the subprocessor page is read as prose, and loads nothing from another origin', () => {
  const html = read('web/subprocessors.html');
  assert.match(html, /<html lang="en" data-job="prose">/);
  const urls = [...html.matchAll(/<(?:script|img|iframe)[^>]*\ssrc="([^"]*)"/gi)].map(m => m[1]).concat([...html.matchAll(/<link[^>]*\shref="([^"]*)"/gi)].map(m => m[1]));
  for (const u of urls) assert.ok(!/^(?:https?:)?\/\//.test(u) || u.startsWith('https://kolwen.com/'), 'loads ' + u);
});

test('rule 16 exempts exactly two noindex pages in both languages by name, and no other production page carries noindex', () => {
  const set = /const NOINDEX_META_OK = new Set\(\[([^\]]*)\]\);/.exec(read('scripts/surface-check.mjs'));
  assert.ok(set, 'surface-check.mjs names the noindex exemption set');
  const OK = ['web/404.html', 'web/legal.html', 'web/th/404.html', 'web/th/legal.html'];
  assert.deepEqual([...set[1].matchAll(/'([^']+)'/g)].map(m => m[1]).sort(), [...OK].sort());
  const pages = [...readdirSync(join(ROOT, 'web')).filter(f => f.endsWith('.html')), ...readdirSync(join(ROOT, 'web', 'th')).filter(f => f.endsWith('.html')).map(f => 'th/' + f)];
  for (const f of pages.filter(f => !OK.includes('web/' + f))) {
    assert.doesNotMatch(read('web/' + f), NOINDEX, 'web/' + f + ' must stay indexable');
  }
});

test('a refresh meta inside a noscript is read: the no-link check scans with scripting off as well as on', () => {
  assert.equal(linksTo('<noscript><meta http-equiv="refresh" content="0; url=/subprocessors"></noscript>', '/subprocessors').length, 1);
});

// The legal hub is dark: noindex, out of the sitemap, and linked from no page, template or shared block (
// named for /legal). KOLWEN_SITE_ROOT, when set, is the tree the witness reads instead of this repository: a test-only way to hold a temporary copy
// with a planted link or sitemap entry to the same assertion.
test('the legal hub is dark: noindex, no sitemap entry, and no page, template or shared block links to /legal', () => {
  const SITE = process.env.KOLWEN_SITE_ROOT || ROOT;
  const readSite = f => readFileSync(join(SITE, f), 'utf8');
  assert.match(readSite('web/legal.html'), NOINDEX);
  assert.doesNotMatch(readSite('web/sitemap.xml'), /\/legal</, 'no sitemap entry names the legal hub');
  // both language directories are scanned, and both addresses of the hub are targets (CodeRabbit 4601272494)
  const hits = scanRoot(SITE, ['/legal', '/th/legal']);
  assert.deepEqual(hits, [], 'no page, template or shared block links to the legal hub');
});

// ── A language-switch link to a dark page is not exempt on a public page. Each planted link is a hit, on an English and on a Thai page ──────────
const DARK = ['/legal', '/th/legal'];
const SWITCH = t => '<a class="lang-link" href="' + t + '" lang="en" hreflang="en">x</a>';
for (const t of DARK) for (const f of ['web/index.html', 'web/th/index.html']) {
  test(`a language-switch link to ${t} on ${f}, a public page and not that page's twin, is a hit`, () => {
    const dir = copyTree(d => plantBefore(d, f, '</main>', SWITCH(t)));
    try {
      const hits = scanRoot(dir, DARK);
      assert.ok(hits.includes(f + ' href="' + t + '"'), 'the planted switch-shaped link is reported: ' + JSON.stringify(hits));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}
test('a switch-shaped link to /legal on the subprocessor page is a hit: only its own twin is exempt', () => {
  const dir = copyTree(d => plantBefore(d, 'web/subprocessors.html', '</main>', SWITCH('/legal')));
  try {
    const hits = scanRoot(dir, ['/legal', '/th/legal']);
    assert.ok(hits.includes('web/subprocessors.html href="/legal"'), JSON.stringify(hits));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('control: a plain link to /legal on a public page is a hit', () => {
  const dir = copyTree(d => plantBefore(d, 'web/index.html', '</main>', '<a href="/legal">x</a>'));
  try {
    const hits = scanRoot(dir, DARK);
    assert.ok(hits.includes('web/index.html href="/legal"'), JSON.stringify(hits));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
// The own-switch exemption counts every URL attribute in the block, whatever its quoting. A second, single-quoted link to the twin's own address,
// planted inside the twin's own switch block, must still be scanned (it is not cut out with the block).
test('a single-quoted link to the twin address, inside the twin page\'s own switch block, is a hit', () => {
  const dir = copyTree(d => {
    const p = join(d, 'web/subprocessors.html'), text = readFileSync(p, 'utf8');
    const a = text.indexOf('<div class="lswitch"');
    assert.ok(a >= 0, 'web/subprocessors.html holds its switch block');
    const b = text.indexOf('</div>', a);
    writeFileSync(p, text.slice(0, b) + "<a href='/th/subprocessors'>x</a>" + text.slice(b));
  });
  try {
    const hits = scanRoot(dir, ['/th/subprocessors']);
    assert.ok(hits.includes('web/subprocessors.html href="/th/subprocessors"'), 'the single-quoted link is reported: ' + JSON.stringify(hits));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the Changes part carries its four dated lines in both languages', () => {
  for (const [file, dates] of [['web/subprocessors.html', ['27 December 2026', '25 December 2026', '24 December 2026', '31 October 2026']], ['web/th/subprocessors.html', ['27 ธันวาคม 2569', '25 ธันวาคม 2569', '24 ธันวาคม 2569', '31 ตุลาคม 2569']]]) {
    const part = read(file).split('id="changes-title"')[1];
    for (const d of dates) assert.ok(part.includes(d), `${file} has no change line dated ${d}`);
  }
});

test('neither language has a GitHub row, and each introduction says why', () => {
  for (const [file, why] of [['web/subprocessors.html', 'GitHub is not in the list'], ['web/th/subprocessors.html', 'GitHub ไม่อยู่ในรายการนี้']]) {
    const page = read(file);
    assert.ok(page.includes(why), `${file} does not say why GitHub is not listed`);
    assert.doesNotMatch(page, /<dd><p>GitHub<\/p><\/dd>/, `${file} carries a GitHub row`);
  }
});

// The transfer column says what the provider's own agreement offers, in both languages; no column label calls it the basis.
const plainApostrophes = s => s.replace(/&#(?:39|x27);|&apos;/gi, "'");
const NEW_HEADING = { 'web/subprocessors.html': "Transfer terms in the provider's agreement", 'web/th/subprocessors.html': 'ข้อกำหนดการโอนข้อมูลในข้อตกลงของผู้ให้บริการ' };
const NEW_SENTENCE = { 'web/subprocessors.html': "The transfer column states what each provider's own agreement offers, not the basis Kolwen relies on for a transfer.", 'web/th/subprocessors.html': 'คอลัมน์การโอนข้อมูลระบุสิ่งที่ข้อตกลงของผู้ให้บริการแต่ละรายมีให้ ไม่ใช่ฐานที่ Kolwen อาศัยในการโอนข้อมูล' };
const OLD_BASIS = ['Transfer basis', 'ฐานการโอนข้อมูล'];

test('the transfer column is headed by its agreement terms, and the page says it is not the basis, in both languages', () => {
  for (const page of Object.keys(NEW_HEADING)) {
    const text = plainApostrophes(read(page));
    assert.ok(text.includes(NEW_HEADING[page]), `${page} heads the transfer column with its agreement terms`);
    assert.ok(text.includes(NEW_SENTENCE[page]), `${page} says the column is not the basis Kolwen relies on`);
  }
});

test('no column label of either subprocessor page calls the transfer column the basis', () => {
  for (const page of Object.keys(NEW_HEADING)) {
    const labels = [...read(page).matchAll(/<(th|dt)\b[^>]*>([\s\S]*?)<\/\1>/g)].map(m => m[2]);
    for (const old of OLD_BASIS) assert.ok(!labels.some(l => l.includes(old)), `${page} still labels the column "${old}"`);
  }
});

// Cloudflare's terms, effective 15 January 2027, treat the network data it derives from traffic as its own, and its Privacy Policy makes it an independent controller for that data; the Cloudflare row's other columns cover only its processing on Kolwen's behalf, and the introduction names the three rows that use data for their own purposes. The sentences are the page's text in each language, and each is checked as the page carries it.
const NETWORK_DATA_SENTENCES = {
  en: [
    `From 15 January 2027 Cloudflare's own terms treat the data it derives from the traffic on its network, such as IP addresses, network fingerprints (traits of a connection) and records of requests, as Cloudflare's own ("Network Data"), and its Privacy Policy says that for this data Cloudflare acts as an independent data controller. Cloudflare's use of this data is its own and is not on Kolwen's behalf.`,
    `The other columns of this row cover only what Cloudflare processes on Kolwen's behalf.`,
    `The Cloudflare, Paddle and Microsoft rows say where those providers also use data for their own purposes.`,
  ],
  th: [
    `ตั้งแต่ 15 มกราคม 2570 ข้อตกลงของ Cloudflare ถือว่าข้อมูลที่ Cloudflare สร้างขึ้นจากทราฟฟิกบนเครือข่ายของตน เช่น ที่อยู่ IP ลายนิ้วมือเครือข่าย (ลักษณะทางเทคนิคของการเชื่อมต่อ) และบันทึกคำขอ เป็นของ Cloudflare เอง (“Network Data”) และนโยบายความเป็นส่วนตัวของ Cloudflare ระบุว่าสำหรับข้อมูลนี้ Cloudflare เป็นผู้ควบคุมข้อมูลอิสระ`,
    `Cloudflare ใช้ข้อมูลนี้เพื่อวัตถุประสงค์ของตนเอง ไม่ได้ใช้ในนามของ Kolwen`,
    `คอลัมน์อื่นของแถวนี้ครอบคลุมเฉพาะสิ่งที่ Cloudflare ประมวลผลในนามของ Kolwen`,
    `แถวของ Cloudflare, Paddle และ Microsoft ระบุว่าผู้ให้บริการเหล่านั้นใช้ข้อมูลเพื่อวัตถุประสงค์ของตนเองด้วยในกรณีใด`,
  ],
};
// The text as the page's generator writes it: the same escapes the page carries for a quote, an apostrophe, an ampersand, a less-than and a greater-than sign.
const escaped = t => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/'/g, '&#39;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
test('the subprocessors pages date Cloudflare\'s terms, not its activity; the introduction names the three rows that use data for their own purposes; and the data cell says the other columns cover processing on Kolwen\'s behalf, in both languages', () => {
  for (const [lang, file] of [['en', 'web/subprocessors.html'], ['th', 'web/th/subprocessors.html']]) {
    const page = read(file);
    for (const sentence of NETWORK_DATA_SENTENCES[lang]) assert.ok(page.includes(escaped(sentence)), `${file} does not carry: ${sentence.slice(0, 60)}`);
  }
});

test('the Anthropic row stands in both languages with its eight cells, as the catalogue has them, and the page no longer says it has no row', () => {
  for (const [tag, file] of [['en', 'web/subprocessors.html'], ['th', 'web/th/subprocessors.html']]) {
    const { columns, row7: row = {} } = JSON.parse(read('web-src/i18n/' + tag + '.json')).subprocessors;
    const keys = ['provider', 'purpose', 'data', 'where', 'basis', 'retention', 'dpa', 'from'];
    assert.deepEqual(Object.keys(row), keys, tag + ' row7 has its eight cells');
    const page = plainApostrophes(read(file));
    // each cell under its own label, in order: the row's whole list as the page writes it
    // the retention cell alone is a `t` paragraph, so that a pin of the surface check can reach it
    const cell = k => '<dt><p>' + escaped(columns[k]) + '</p></dt><dd><p' + (k === 'retention' ? ' class="t"' : '') + '>' + escaped(row[k]) + '</p></dd>';
    const list = '<dl class="row">' + keys.map(cell).join('') + '</dl>';
    assert.ok(page.replace(/>\s+</g, '><').includes(plainApostrophes(list)), file + ' does not carry the row, each cell under its label');
    assert.doesNotMatch(page.split('id="changes-title"')[0], /this list has no row for Anthropic|รายการนี้ยังไม่มีแถวของ Anthropic/, file);
    assert.doesNotMatch(row.retention, /\[pending legal review\]|\[รอที่ปรึกษากฎหมาย\]/, tag + ' retention carries no pending mark');
    assert.doesNotMatch(page, /is not stated here yet|ยังไม่ได้ระบุในที่นี้ว่า/, file);
  }
});

const { classify } = await import(new URL('./lib/legal-render.mjs', import.meta.url));
const DRAFT_FP = { en: 'a5b379b107a19c94', th: '3c7b55717e27839d' };
test('the built privacy pages: the rights draft and the Network Data paragraph each in its own language, the controller line and the GitHub passages held', () => {
  const source = read('PRIVACY.md');
  const pages = { en: read('web/privacy.html'), th: read('web/th/privacy.html') };
  const once = (needle, lang) => {
    assert.ok(source.includes(needle), 'PRIVACY.md does not carry: ' + needle);
    assert.equal(pages[lang].split(needle).length - 1, 1, lang + ' page shows once: ' + needle);
    assert.ok(!pages[lang === 'en' ? 'th' : 'en'].includes(needle), 'the other page shows: ' + needle);
  };
  for (const d of ['show you the personal data it holds about you', 'You may also complain to a data protection authority', 'From 15 January 2027 Cloudflare&#39;s own terms']) {
    if (d.includes('&#39;')) assert.equal(pages.en.split(d).length - 1, 1, d); else once(d, 'en');
  }
  for (const d of ['ขอให้แก้ไขข้อมูลให้ถูกต้อง', 'คุณมีสิทธิร้องเรียนต่อหน่วยงานคุ้มครองข้อมูลส่วนบุคคล', 'ตั้งแต่ 15 มกราคม 2570 ข้อตกลงของ Cloudflare']) once(d, 'th');
  assert.match(pages.en, /<div class="draft" role="group" aria-label="Draft, waiting for legal review">\s*<p>\[pending legal review\] You may ask Kolwen/);
  assert.match(pages.th, /<div class="draft" role="group" aria-label="ฉบับร่าง รอที่ปรึกษากฎหมายตรวจสอบ">\s*<p>\[รอที่ปรึกษากฎหมาย\]/);
  // each draft shown in public is held by a fingerprint of its words: a change is made twice, on purpose
  const drafts = classify('PRIVACY.md', source, {}).items.filter(i => i.draft);
  const fp = lang => createHash('sha256').update(drafts.filter(i => i.only === lang).map(i => i.text).join(' ').replace(/\s+/g, ' ').trim()).digest('hex').slice(0, 16);
  assert.deepEqual({ en: fp('en'), th: fp('th') }, DRAFT_FP, 'the words of a draft shown in public changed: the change needs its reviewer, then the new fingerprint goes here');
  assert.ok(pages.th.includes('ผู้ดูแลเปิดดูคร่าว ๆ'), 'the Contact sentence is in Thai on the Thai page');
  assert.ok(!pages.th.includes('reaches the maintainer. Automated tools'), 'and its English is not');
  const held = ['The data controller is', 'ผู้ควบคุมข้อมูลส่วนบุคคลคือ', 'What reaches Kolwen through GitHub', 'สิ่งที่มาถึง Kolwen ผ่าน GitHub', 'Please do not put sensitive personal data', 'กรุณาอย่าใส่ข้อมูลส่วนบุคคลที่อ่อนไหว'];
  for (const d of held) {
    assert.ok(source.includes(d), 'PRIVACY.md does not carry: ' + d);
    for (const [lang, page] of Object.entries(pages)) assert.ok(!page.includes(d), lang + ' page shows a held passage: ' + d);
  }
});

test('the summary bullet on Kolwen\'s own systems stands in Thai on the Thai privacy page, its bold part bold', () => {
  const page = read('web/th/privacy.html');
  assert.ok(page.includes("<li class=\"t\">ระบบของ Kolwen เอง คือเว็บไซต์และ Work"), 'the bullet is in Thai');
  assert.ok(page.includes("<strong>แต่มีบุคคลภายนอกระบบดังกล่าวที่จัดการข้อมูล</strong>"), 'the bold part is bold');
});

// WCAG 2.2 SC 3.1.2: the name of an English section quoted inside a Thai sentence is marked as English.
test('the Thai privacy page marks each quoted English section name as English', () => {
  const page = read('web/th/privacy.html');
  for (const name of ['Who else sees your request', 'Worker logs']) {
    assert.ok(page.includes('“<span lang="en">' + name + '</span>”'), name + ' is not marked');
    assert.ok(!page.includes('“' + name + '”'), name + ' stands unmarked');
  }
});

// ── the languages these rules have words for (scripts/lib/language-words.mjs) ──
test('every language of the site has its words in the rules of this file', () => {
  needWords({
    'the footer link to the subprocessors page': ['en', 'th'],
    'the no-link scan of the dark pages': ['en', 'th'],
    'the pages that may carry noindex': ['en', 'th'],
    'the dated lines of the changes': ['en', 'th'],
    'why GitHub has no row': ['en', 'th'],
    'the heading and the sentence of the transfer column': ['en', 'th'],
    'the Network Data sentences': NETWORK_DATA_SENTENCES,
    'the Anthropic row': ['en', 'th'],
    'the drafts shown on the privacy page': DRAFT_FP,
    'the passages of the privacy page in its own language': ['en', 'th'],
  });
});

// The incident plan's provider table is what is read on the day a provider reports a breach, so it names no less than the public page does.
test('the incident plan names the planned records that the Supabase row of the page names', () => {
  assert.match(read('web/subprocessors.html'), /records of purchases, credits and chargebacks/);
  const row = read('governance/incident-response.md').split('\n').find(l => l.startsWith('| **Supabase**'));
  assert.match(row.split(' | ')[0], /records of purchases, credits and chargebacks/);
});
