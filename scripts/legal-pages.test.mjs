// Tests for the legal-page renderer (scripts/lib/legal-render.mjs) and its CLI (scripts/legal-pages.mjs --check).
// The CLI tests run it against a throwaway copy of the tree, so no tracked file is touched. Every child has a heap cap and a kill timeout.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, existsSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reEscape } from './lib/re-escape.mjs';
import { READING } from './lib/layout-tokens.mjs';
import { PENDING } from './lib/legal-page-text.mjs';
import { sectionIds, sectionIdsFor, headingText, fileOf, urlOf, localizeLinks } from './lib/legal-render.mjs';
import { builtFolder } from './lib/temp-copy.mjs';
import { parseHeadersFile, resolveHeaders } from './lib/headers-file.mjs';
import { needWords } from './lib/language-words.mjs';

// CodeRabbit 4638814826: a slug collision fails the render. A positional suffix would give a later heading a new fragment, and a heading inserted above would move an existing one.
test('CodeRabbit 4638814826: two headings that slug alike fail the render, and a heading inserted above them is refused, so no fragment moves', () => {
  const two = '<main><h2>Alpha</h2><p>a</p><h2>Alpha!</h2><p>b</p></main>';
  const inserted = '<main><h2>Alpha</h2><p>n</p><h2>Alpha</h2><p>a</p><h2>Alpha!</h2><p>b</p></main>';
  assert.throws(() => sectionIds(two, {}), /Alpha/, 'two headings that slug alike are an error');
  assert.throws(() => sectionIds(inserted, {}), /Alpha/, 'a heading inserted above them is refused, not numbered');
});

// CodeQL #75: an entity is decoded once. `&amp;lt;` is the text `&lt;` (an escaped less-than sign), never `<`.
test('CodeQL #75: headingText decodes each entity once, so &amp;lt; is the text &lt;, and &amp;amp; is &amp;', () => {
  assert.equal(headingText('A &amp;lt; B'), 'A &lt; B');
  assert.equal(headingText('A &amp;amp; B'), 'A &amp; B');
  assert.equal(headingText('A &lt; B'), 'A < B');
});

// Section ids come from each section's heading (not its position), the English and Thai pages of one document share them, and the old s-N fragments
// still reach the section they reached (their frozen map is scripts/lib/legal-section-legacy.mjs, keyed by page path and language).
const K169_WEB = join(dirname(fileURLToPath(import.meta.url)), '..', 'web');
const K169_LEGACY = (await import(new URL('./lib/legal-section-legacy.mjs', import.meta.url))).LEGACY_SECTIONS;
// Strips tags until the text stops changing (CodeQL #76, #77): a removal can join two halves into a new tag, so one pass is not enough to leave no tag.
const stripTags = text => { let prev; do { prev = text; text = text.replace(/<[^>]*>/g, ''); } while (text !== prev); return text; };
const k169H2 = html => [...html.matchAll(/<h2 id="([^"]+)"[^>]*>([\s\S]*?)<\/h2>/g)].map(m => ({ id: m[1], text: stripTags(m[2]).trim() }));
const k169IdOf = (html, text) => k169H2(html).find(h => h.text === text)?.id;
const k169File = (path, lang) => (lang === 'th' ? 'th/' : '') + (path === '/' ? 'index' : path.slice(1)) + '.html';

test('inserting a section leaves every other section id unchanged', () => {
  const before = '<main><h2>Alpha</h2><p>a</p><h2>Beta</h2><p>b</p></main>';
  const after = '<main><h2>New section</h2><p>n</p><h2>Alpha</h2><p>a</p><h2>Beta</h2><p>b</p></main>';
  const b = sectionIds(before, {}), a = sectionIds(after, {});
  assert.equal(k169IdOf(b, 'Alpha'), 'alpha');
  assert.equal(k169IdOf(b, 'Beta'), 'beta');
  assert.equal(k169IdOf(a, 'Alpha'), k169IdOf(b, 'Alpha'), 'Alpha keeps its id');
  assert.equal(k169IdOf(a, 'Beta'), k169IdOf(b, 'Beta'), 'Beta keeps its id');
});

test('the English and Thai page of one document give each section the same id', () => {
  for (const path of Object.keys(K169_LEGACY)) {
    const en = k169H2(readFileSync(join(K169_WEB, k169File(path, 'en')), 'utf8')).map(h => h.id);
    const th = k169H2(readFileSync(join(K169_WEB, k169File(path, 'th')), 'utf8')).map(h => h.id);
    assert.deepEqual(th, en, `${path}: the Thai section ids are the English ones`);
  }
});

test('the four old fragments of the two former /terms sections all land on Subscriptions and credits, in both languages', () => {
  for (const lang of ['en', 'th']) {
    const out = sectionIdsFor('/terms', lang, '<main><h2>Subscriptions and credits</h2></main>');
    assert.deepEqual([...out.matchAll(/<span id="([^"]+)">/g)].map(m => m[1]), ['s-6', 's-9', 'keys-subscriptions-and-credits', 'limits-on-keys'], lang);
  }
});

test('a heading that slugs to an old link name of its page is refused', () => {
  const page = '<main><h2>Subscriptions and credits</h2><h2>Limits on keys</h2></main>';
  assert.throws(() => sectionIdsFor('/terms', 'en', page), /limits-on-keys/);
});

test('each legacy s-N fragment still reaches the section it reached, on both pages', () => {
  for (const [path, langs] of Object.entries(K169_LEGACY)) {
    for (const lang of ['en', 'th']) {
      const file = k169File(path, lang);
      const html = readFileSync(join(K169_WEB, file), 'utf8');
      for (const [sN, text] of Object.entries(langs[lang])) {
        const piece = html.split('</h2>').find(p => p.includes('id="' + sN + '"'));
        assert.ok(piece, `${file}: #${sN} is on the page`);
        assert.equal(stripTags(piece.replace(/^[\s\S]*?<h2[^>]*>/, '')).trim(), text, `${file}: #${sN} is the section it was`);
      }
    }
  }
});

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const lib = await import(new URL('./lib/legal-render.mjs', import.meta.url));
const { REFUND_ROWS, TEXT_TWINS } = await import(new URL('./lib/legal-page-text.mjs', import.meta.url));
const slotLib = await import(new URL('./lib/controller-slot.mjs', import.meta.url));
const fontCoverage = await import(new URL('./lib/font-coverage.mjs', import.meta.url));
const { HEADER_CSS, classify, renderPages, renderSource, shell, inline, plain, escText, escAttr, anchorOf, holdProblems, siteFooterHtml, footersOf, FOOTER_CSS, STYLE, SOURCES } = lib;
// The text of rendered HTML with its tags removed, entities left as they are (so it compares with escText(plain(markdown))).
const textOf = html => html.split('<').map((part, i) => (i === 0 ? part : part.slice(part.indexOf('>') + 1))).join('').replace(/\s+/g, ' ').trim();
const read = rel => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');
const holds = JSON.parse(read('scripts/lib/legal-holds.json'));
const state = JSON.parse(read('legal/legal-state.json'));
const inputs = () => ({ terms: read('TERMS.md'), privacy: read('PRIVACY.md'), clause: read('legal/thai-7day-clause.md'), changelog: read('CHANGELOG.md'), state, holds });
const count = (s, needle) => s.split(needle).length - 1;
// The document of a page: the text inside its <main>. One language per file, so a page's <main> holds its one language's document.
const docEn = html => html.slice(html.indexOf('<main'), html.indexOf('</main>'));
// The Thai twin of an English page address: web/terms.html -> web/th/terms.html.
const thFile = file => file.replace('web/', 'web/th/');
// Above every test that reads it: a test that runs first (a name filter) runs before the rest of this file is read.
const TEMPLATE_PAGES = ['web/index.html', 'web/pricing.html', 'web/404.html', 'web/status.html', 'web/subprocessors.html', 'web/accessibility.html', 'web/legal.html'];
const ACTIVE = { ...state, sellerType: 'company', incorporated: { on: '2026-12-01' } };

test('a passage carrying a marker is held, one without is shown as written', () => {
  const c = classify('X.md', 'Plain sentence.\n\nA claim [pending legal review] here.\n\nA Thai [รอ ที่ปรึกษา กฎหมาย] one.\n', {});
  assert.deepEqual(c.items.map(i => i.held), [false, true, true]);
});

test('a marker is held however its words are spaced, in either language', () => {
  const md = ['A [pending  legal review] claim.', 'A [pending\tlegal\treview] claim.', 'A [pending\nlegal\nreview] claim.',
    'Thai [รอที่ปรึกษากฎหมาย] claim.', 'Thai [รอ ที่ปรึกษา กฎหมาย] claim.', 'Thai [รอ  ที่ปรึกษา\tกฎหมาย] claim.'].join('\n\n');
  const c = classify('X.md', md, {});
  assert.deepEqual(c.items.map(i => i.held), [true, true, true, true, true, true]);
});

test('a marker on the head of a block quote holds every passage of the quote, an unmarked quote is not held', () => {
  const md = '> [pending legal review] head\n>\n> second paragraph\n> 1. a list item\n\n> unmarked head\n>\n> second\n';
  const c = classify('X.md', md, {});
  assert.deepEqual(c.items.map(i => i.held), [true, true, true, false, false]);
});

test('an unset placeholder holds its passage, and so does a {{token}}', () => {
  const c = classify('X.md', 'Kept for **[N days]** then deleted.\n\nThanks from {{since}} on.\n\nPlain.\n', {});
  assert.deepEqual(c.items.map(i => i.held), [true, true, false]);
});

test('list items are separate passages, headings and comments are not passages', () => {
  const md = '# Title\n\n## H\n\n<!-- a comment -->\n\n- one\n- two\n  wrapped\n\n1. first\n2. second\n\nA paragraph\nover two lines.\n';
  const c = classify('X.md', md, {});
  assert.equal(c.stats.passages, 5);
  assert.deepEqual(c.items.filter(i => i.kind === 'passage').map(i => i.text), ['one', 'two wrapped', 'first', 'second', 'A paragraph over two lines.']);
});

test('the hold list holds a passage by its first eight words, in its own file only', () => {
  const md = 'Alpha beta gamma delta epsilon zeta eta theta iota.\n\nOther text.\n';
  const list = [{ file: 'X.md', anchor: 'Alpha beta gamma delta epsilon zeta eta theta', reason: 'awaits counsel' }];
  assert.deepEqual(classify('X.md', md, { holds: list }).items.map(i => i.held), [true, false]);
  assert.deepEqual(classify('Y.md', md, { holds: list }).items.map(i => i.held), [false, false]);
  assert.equal(anchorOf('a  b\nc d e f g h i j'), 'a b c d e f g h');
});

test('the shipped hold list is sound over the shipped sources: every entry matches, none is redundant, each reason is the generic one', () => {
  const i = inputs();
  const perFile = { [SOURCES.terms]: classify(SOURCES.terms, i.terms, { holds: holds.holds }), [SOURCES.privacy]: classify(SOURCES.privacy, i.privacy, { holds: holds.holds }), [SOURCES.clause]: classify(SOURCES.clause, i.clause, { holds: holds.holds }) };
  assert.deepEqual(holdProblems(holds.holds, perFile), []);
  for (const h of holds.holds) assert.equal(h.reason, 'awaits counsel');
});

test('a stale entry, a redundant entry, a duplicate and a named-tool reason are each reported', () => {
  const i = inputs();
  const mk = list => ({ [SOURCES.terms]: classify(SOURCES.terms, i.terms, { holds: list }), [SOURCES.privacy]: classify(SOURCES.privacy, i.privacy, { holds: list }), [SOURCES.clause]: classify(SOURCES.clause, i.clause, { holds: list }) });
  const base = holds.holds[0];
  const stale = [...holds.holds, { file: 'TERMS.md', anchor: 'no such passage anywhere in this file', reason: 'awaits counsel' }];
  assert.match(holdProblems(stale, mk(stale)).join('\n'), /matches no passage/);
  const marked = [...holds.holds, { file: 'TERMS.md', anchor: anchorOf(classify('TERMS.md', i.terms, {}).items.find(p => p.kind === 'passage' && p.byMarker).text), reason: 'awaits counsel' }];
  assert.match(holdProblems(marked, mk(marked)).join('\n'), /redundant/);
  const dup = [...holds.holds, base];
  assert.match(holdProblems(dup, mk(dup)).join('\n'), /listed twice/);
  const why = [{ ...base, reason: 'Zorblax answer 12' }, ...holds.holds.slice(1)];
  assert.match(holdProblems(why, mk(why)).join('\n'), /reason must be exactly/);
});

test('no passage is dropped: for each source, passages = shown as written + held, and the page shows exactly those', () => {
  const { pages } = renderPages(inputs());
  for (const [file, src] of [['web/terms.html', SOURCES.terms], ['web/privacy.html', SOURCES.privacy]]) {
    const c = classify(src, src === SOURCES.terms ? inputs().terms : inputs().privacy, { holds: holds.holds });
    assert.equal(c.stats.passages, c.stats.text + c.stats.held + c.stats.draft);
    // each language has its own file, and each file shows the same passages
    for (const f of [file, thFile(file)]) {
      const doc = mainOf(pages[f]);
      const other = f === file ? 'th' : 'en';
      assert.equal(count(doc, 'class="t"'), c.items.filter(p => p.kind === 'passage' && !p.held && !p.draft && p.only !== other).length, f + ' shown as written');
    }
  }
});

// The lines of a render, as "class text" in order, headings as "h text".
const linesOf = (md, lang = 'en') => [...renderSource(SOURCES.terms, md.join('\n'), lang, { holds: [] }).html.matchAll(/<(h\d|p|li)(?: class="(\w+)")?[^>]*>([\s\S]*?)<\/\1>/g)]
  .map(m => m[1][0] === 'h' ? 'h ' + m[3] : (m[1] === 'li' ? 'li ' : '') + (m[2] === 'pending' ? 'held' : m[3]));
const H = n => '[pending legal review] Zqheld' + n + '.';

test('held passages that follow one another are one line; a spoken one or a heading parts them', () => {
  assert.deepEqual(linesOf([H(1), '', H(2)]), ['held']);
  assert.deepEqual(linesOf([H(1), '', 'Spoken.', '', H(2)]), ['held', 'Spoken.', 'held']);
  assert.deepEqual(linesOf(['## A', '', H(1), '', H(2), '', '## B', '', H(3)]), ['h A', 'held', 'h B', 'held']);
  assert.deepEqual(linesOf([H(1), '', '- ' + H(2), '- ' + H(3), '', H(4)]), ['held'], 'a list that is held whole joins them');
  assert.deepEqual(linesOf(['- One.', '- ' + H(1), '- ' + H(2), '- Two.', '- ' + H(3)]), ['li One.', 'li held', 'li Two.', 'li held']);
  assert.deepEqual(linesOf([H(1), '', '- ' + H(2), '- Two.']), ['held', 'li held', 'li Two.'], 'a held line in a list that speaks keeps its place');
  assert.deepEqual(linesOf(['1. ' + H(1), '2. ' + H(2), '3. Three.']), ['li held', 'li held', 'li Three.'], 'a numbered list that also speaks keeps its numbers');
  assert.deepEqual(linesOf(['1. ' + H(1), '2. ' + H(2)]), ['held'], 'a numbered list that is held whole is one line and no list');
  assert.deepEqual(linesOf(['1. ' + H(1), '2. Two.']), ['li held', 'li Two.']);
  const th = renderSource(SOURCES.terms, [H(1), '', H(2)].join('\n'), 'th', { holds: [] }).html;
  assert.equal(th, '<p class="pending">' + PENDING.th + '</p>');
});

test('each held passage of the terms and the privacy page has a line that stands for it, no two such lines stand together, and none of its words is shown', () => {
  for (const [file, key] of [[SOURCES.terms, 'terms'], [SOURCES.privacy, 'privacy']]) {
    const c = classify(file, inputs()[key], { holds: holds.holds });
    const html = renderSource(file, inputs()[key], 'en', { holds: holds.holds }).html;
    assert.doesNotMatch(html, /<p class="pending">([^<]*)<\/p>\s*<p class="pending">\1<\/p>/, file);
    let at = 0, owed = null;
    for (const it of c.items.filter(i => i.only !== 'th' && i.level !== 1)) { // the page carries its own title
      if (it.held) { owed ??= it; continue; }
      const next = html.indexOf('>' + inline(it.text) + '<', at);
      assert.ok(next >= 0, file + ': not found: ' + it.text.slice(0, 60));
      if (owed) assert.match(html.slice(at, next), /class="pending"/, file + ': no line for ' + owed.text.slice(0, 60));
      at = next; owed = null;
    }
    if (owed) assert.match(html.slice(at), /class="pending"/, file + ': no line for the last held passage');
    for (const p of c.items.filter(i => i.held)) assert.ok(!html.includes(escText(plain(p.text)).slice(0, 40)), p.text.slice(0, 40));
  }
});

test('the counts of the three sources today', () => {
  const i = inputs();
  const s = file => classify(file, i[{ 'TERMS.md': 'terms', 'PRIVACY.md': 'privacy', 'legal/thai-7day-clause.md': 'clause' }[file]], { holds: holds.holds }).stats;
  assert.deepEqual(s('TERMS.md'), { passages: 131, text: 23, held: 106, draft: 2 });
  assert.deepEqual(s('PRIVACY.md'), { passages: 107, text: 21, held: 63, draft: 23 });
  assert.deepEqual(s('legal/thai-7day-clause.md'), { passages: 4, text: 0, held: 4, draft: 0 });
});

test('every passage shown as written is verbatim: its text on the page equals the source text with its marks removed', () => {
  for (const [file, key] of [[SOURCES.terms, 'terms'], [SOURCES.privacy, 'privacy']]) {
    const c = classify(file, inputs()[key], { holds: holds.holds });
    const html = renderSource(file, inputs()[key], 'en', { holds: holds.holds }).html;
    const shown = [...html.matchAll(/<(?:p|li) class="t"[^>]*>([\s\S]*?)<\/(?:p|li)>/g)].map(m => textOf(m[1]));
    const want = c.items.filter(i => i.kind === 'passage' && !i.held && !i.draft && i.only !== 'th').map(i => escText(plain(i.text)));
    assert.deepEqual(shown, want, file);
  }
});

// WCAG 2.2 SC 3.1.2: the name of an English section quoted inside a Thai sentence is marked as English.
test('the Thai terms page marks the English section name it quotes in straight quotes', () => {
  const page = read('web/th/terms.html');
  const name = 'Acceptable use and how it is enforced';
  assert.ok(page.includes('&quot;<span lang="en">' + name + '</span>&quot;'), name + ' is not marked');
  assert.ok(!page.includes('&quot;' + name + '&quot;'), name + ' stands unmarked');
});

test('a language pair stands each on its own page, a draft pair in full under its mark, and three wrong entries are refused', () => {
  const md = ['A net paragraph one two three four five.', '> Thai net one two three four five six.', '', '## Rights', '', '> [pending legal review] You may ask one two three four.', '>', '> - first right', '', '> [รอที่ปรึกษากฎหมาย] **สิทธิ**', '>', '> ข้อแรก'].join('\n');
  const pairs = [{ file: 'PRIVACY.md', en: 'A net paragraph one two three four five.', th: 'Thai net one two three four five six.' },
    { file: 'PRIVACY.md', draft: true, en: '[pending legal review] You may ask one two', th: '[รอที่ปรึกษากฎหมาย] **สิทธิ**' }];
  assert.deepEqual(classify('PRIVACY.md', md, { pairs }).problems, []);
  assert.deepEqual(classify('PRIVACY.md', md, { pairs }).stats, { passages: 6, text: 2, held: 0, draft: 4 });
  const en = renderSource('PRIVACY.md', md, 'en', { pairs }).html, th = renderSource('PRIVACY.md', md, 'th', { pairs }).html;
  assert.ok(en.includes('<div class="draft" role="group"') && en.includes('[pending legal review] You may ask') && en.includes('first right') && !en.includes('ข้อแรก') && !en.includes('Thai net'), en);
  assert.ok(th.includes('<div class="draft" role="group"') && th.includes('[รอที่ปรึกษากฎหมาย]') && th.includes('ข้อแรก') && th.includes('Thai net') && !th.includes('first right') && !th.includes('A net paragraph'), th);
  const refused = p => classify('PRIVACY.md', md, { pairs: [p] }).problems.join(' ');
  assert.match(refused({ file: 'PRIVACY.md', en: 'no such passage', th: 'Thai net one two three four five six.' }), /matches no passage/);
  assert.match(refused({ file: 'PRIVACY.md', draft: true, en: 'A net paragraph one two three four five.', th: '[รอที่ปรึกษากฎหมาย] **สิทธิ**' }), /carries no pending mark/);
  assert.match(refused({ file: 'PRIVACY.md', en: '[pending legal review] You may ask one two', th: 'Thai net one two three four five six.' }), /no draft carries a pending mark/);
});

test('a Thai twin that matches no passage of any source is a render problem', () => {
  TEXT_TWINS.push({ anchor: 'no passage starts with these words at all ever', en: 'x', th: 'y' });
  try {
    assert.match(renderPages(inputs()).problems.join('\n'), /Thai twin matches no passage of any source: no passage starts/);
  } finally { TEXT_TWINS.pop(); }
  assert.doesNotMatch(renderPages(inputs()).problems.join('\n'), /Thai twin matches no passage/);
});

test('a held passage never shows its own text', () => {
  const i = inputs();
  const shown = textOf(renderSource(SOURCES.terms, i.terms, 'en', { holds: holds.holds }).html);
  const c = classify(SOURCES.terms, i.terms, { holds: holds.holds });
  const held = c.items.filter(x => x.kind === 'passage' && x.held);
  assert.ok(held.some(p => p.text.startsWith('**')), 'the sample must include held passages that open with Markdown marks');
  for (const p of held) assert.ok(!shown.includes(escText(plain(p.text)).slice(0, 40)), p.text.slice(0, 40));
});

test('escaping covers & < > " and \' for text and for attribute values, and a description cannot leave its attribute', () => {
  for (const fn of [escText, escAttr]) assert.equal(fn('a&b<c>d"e\'f'), 'a&amp;b&lt;c&gt;d&quot;e&#39;f');
  const page = shell({ lang: 'en', title: 'T <b>', description: 'x" onmouseover="alert(1)" <script>', path: '/p"q', body: '', job: 'default' });
  assert.match(page, /<meta name="description" content="x&quot; onmouseover=&quot;alert\(1\)&quot; &lt;script&gt;">/);
  assert.ok(page.includes('<title>T &lt;b&gt;</title>'), 'the title is escaped and written as given: the page titles are complete sentences, so no suffix is added');
  assert.ok(page.includes('href="https://kolwen.com/p&quot;q"'));
});

test('an HTML comment is structure: removed whole across lines, including one that ends with --!>', () => {
  const c = classify('X.md', 'A\n\n<!-- one\ntwo -->\n\nB\n\n<!-- three --!>\n\nC\n', {});
  assert.deepEqual(c.items.filter(i => i.kind === 'passage').map(i => i.text), ['A', 'B', 'C']);
});

test('refund row R2 is the TERMS.md passage: a changed passage is reported, and a held passage becomes a pending line on the refund page', () => {
  const i = inputs();
  const changed = renderPages({ ...i, terms: i.terms.replace('unused credits at the price paid', 'unused credits at half the price paid') });
  assert.match(changed.problems.join('\n'), /refund row R2: the TERMS\.md passage changed/);
  assert.match(docEn(changed.pages['web/refund.html']), /at half the price paid/, 'the refund page follows the terms page');
  const gone = renderPages({ ...i, terms: i.terms.replace('**When Kolwen ends the contract without cause**, it refunds', '**Without cause**, it refunds') });
  assert.match(gone.problems.join('\n'), /refund row R2 names a TERMS\.md passage that is not there/);
  const R2 = REFUND_ROWS[0].from;
  const held = renderPages({ ...i, holds: { ...holds, holds: [...holds.holds, { file: 'TERMS.md', anchor: R2, reason: 'awaits counsel' }] } });
  assert.deepEqual(held.problems, []);
  const doc = docEn(held.pages['web/refund.html']);
  assert.ok(!doc.includes('unused credits at the price paid.'), 'a held passage is not promised on the refund page');
  assert.equal(count(doc, 'class="t"'), 1);
  assert.equal(count(doc, 'class="pending"'), 9);
  assert.match(held.report.join('\n'), /refund rows 9 passages = 1 shown as written \+ 8 held/);
});

test('the pages carry no raw {{token}}, no marker-less pending line, and nothing a production page must not have', () => {
  const { pages } = renderPages(inputs());
  // four legal documents, each in two files: the English and the Thai one
  assert.equal(Object.keys(pages).length, 8);
  for (const [file, html] of Object.entries(pages).filter(([name]) => name !== 'web/changelog.html' && name !== 'web/th/changelog.html')) {
    assert.ok(!html.includes('{{'), file + ' has a raw token');
    assert.ok(!/noindex/i.test(html), file + ' asks search engines to skip it');
    assert.ok(!/PREVIEW/.test(html), file + ' is marked as a preview');
    assert.ok(!/<form\b|<input\b[^>]*type=["']?(?:submit|button)/i.test(html), file + ' has a form or a submit control');
    // the language is a plain link now: a legal page holds no button at all
    assert.equal(count(html, '<button'), 0, file + ' has a button: the switch is a link');
    for (const m of html.matchAll(/class="pending"[^>]*>([^<]*)</g)) assert.ok(/^\[(?:pending legal review|รอที่ปรึกษากฎหมาย)\]/.test(m[1]), file + ': ' + m[1].slice(0, 50));
    if (file.startsWith('web/th/')) {
      const en = pages[file.replace('web/th/', 'web/')];
      assert.equal(count(mainOf(html), 'class="pending"'), count(mainOf(en), 'class="pending"'), file + ': the Thai and English files show the same number of pending lines');
      assert.equal(count(mainOf(html), 'class="t"'), count(mainOf(en), 'class="t"'), file + ': the Thai and English files show the same number of statements');
    }
  }
});

test('the refund page shows R2 to R9 and the bought-credit row: two statements and seven pending lines, and the 7-day clause as one pending line while it is not in force', () => {
  const { pages, report } = renderPages(inputs());
  const doc = docEn(pages['web/refund.html']);
  assert.equal(count(doc, 'class="t"'), 2);
  assert.equal(count(doc, 'class="pending"'), 8);
  assert.match(doc, /Thai 7-day cancellation right is drafted/);
  assert.match(report.join('\n'), /legal\/thai-7day-clause\.md 4 passages = 0 shown as written \+ 4 held \(not in force/);
  assert.ok(!/deducts? the days you used/i.test(doc.replace('deducts the days you used is waiting for review', '')), 'the page promises neither a deduction nor no deduction');
});

test('when the legal-state record says the clause is in force, the refund page shows it dated, in place of R8, and nothing is dropped', () => {
  const { pages, problems, report } = renderPages({ ...inputs(), state: ACTIVE });
  assert.deepEqual(problems, []);
  const doc = docEn(pages['web/refund.html']);
  assert.match(doc, /binds Kolwen from 2026-12-01/);
  assert.ok(!doc.includes('{{') && !doc.includes('is drafted. It is not in force yet'));
  assert.match(report.join('\n'), /in force since 2026-12-01/);
  const c = classify(SOURCES.clause, inputs().clause.split('{{since}}').join('2026-12-01'), { holds: holds.holds, active: true });
  assert.equal(c.stats.passages, c.stats.text + c.stats.held);
  assert.equal(c.stats.text, 2);
});

test('a refund row that is pending without the marker, or shown as written with it, is refused', () => {
  const rows = REFUND_ROWS;
  const keepPending = rows[2].en, keepText = rows[0].en;
  try {
    rows[2].en = 'To ask for a refund, write to us.';
    assert.match(renderPages(inputs()).problems.join('\n'), /refund row R4 is pending and must begin with the marker/);
    rows[2].en = keepPending;
    rows[0].en = keepText + ' [pending legal review]';
    assert.match(renderPages(inputs()).problems.join('\n'), /refund row R2 is shown as written and must not carry a marker/);
  } finally { rows[2].en = keepPending; rows[0].en = keepText; }
  assert.deepEqual(renderPages(inputs()).problems, []);
});

test('the Thai twin of a statement is checked against the source, so an edit to the source cannot leave it behind', () => {
  const i = inputs();
  const out = renderPages({ ...i, terms: i.terms.replace('under\nPaddle\'s own buyer terms', 'under\nPaddle\'s own terms') });
  assert.match(out.problems.join('\n'), /Thai twin .* out of step/);
});

test('the built privacy pages link the subprocessors page at its own address in each language', () => {
  const pages = Object.fromEntries(Object.entries(renderPages(inputs()).pages).map(([f, html]) => [f.replace(/\\/g, '/'), html]));
  assert.ok(pages['web/privacy.html'].includes('<a href="https://kolwen.com/subprocessors">'), 'the English sentence links the English page');
  assert.ok(pages['web/th/privacy.html'].includes('<a href="https://kolwen.com/th/subprocessors">'), 'the Thai sentence links the Thai page');
});

test('a Thai twin carries an https link through the inline reader, and escapes everything else', () => {
  const twin = TEXT_TWINS.find(t => t.anchor.startsWith('Mail sent to a kolwen.com address'));
  const keep = twin.th;
  const thai = () => Object.entries(renderPages(inputs()).pages).find(([f]) => f.replace(/\\/g, '/') === 'web/th/privacy.html')[1];
  try {
    twin.th = 'ก [ข](https://kolwen.com/th/subprocessors) ค';
    assert.ok(thai().includes('ก <a href="https://kolwen.com/th/subprocessors">ข</a> ค'), 'the https link is a link');
    twin.th = 'ก <b>ข</b> ค';
    assert.ok(thai().includes('ก &lt;b&gt;ข&lt;/b&gt; ค'), 'a tag in a twin is text');
    twin.th = 'ก [ข](javascript:alert(1)) ค';
    const page = thai();
    assert.ok(page.includes('ก [ข](javascript:alert(1)) ค'), 'a javascript address stays written out');
    assert.ok(!page.includes('href="javascript:'), 'and is no link');
  } finally { twin.th = keep; }
});

test('inline marks: bold, italic around code, code with a pipe, and escaping', () => {
  assert.equal(inline('a **b** c'), 'a <strong>b</strong> c');
  assert.equal(inline('*Measured: `x | y` ok.*'), '<em>Measured: <code>x | y</code> ok.</em>');
  assert.equal(inline('1 < 2 & 3'), '1 &lt; 2 &amp; 3');
  assert.equal(plain('*Measured: `x` ok.* **b**'), 'Measured: x ok. b');
});

test('the same inputs give the same pages', () => {
  assert.deepEqual(renderPages(inputs()).pages, renderPages(inputs()).pages);
});

// ── the CLI, against a throwaway copy of the tree ──────────────────────────────────────────────
const FILES = ['web/band-404.svg', 'scripts/lib/sitemap-content.json', 'web/band-home.svg', 'web/accessibility.html', 'web/legal.html', 'scripts/legal-pages.mjs','scripts/lib/legal-render.mjs', 'scripts/lib/amount-picker.mjs', 'scripts/lib/picker-script.mjs', 'scripts/lib/legal-section-legacy.mjs', 'scripts/lib/layout-tokens.mjs', 'scripts/lib/legal-page-text.mjs', 'scripts/lib/legal-state.mjs', 'scripts/lib/legal-holds.json', 'TERMS.md', 'PRIVACY.md', 'legal/thai-7day-clause.md', 'legal/legal-state.json', 'web/terms.html', 'web/privacy.html', 'web/refund.html', 'web/pricing.html', 'CHANGELOG.md', 'web/changelog.html', 'web/index.html', 'web/404.html', 'web/status.html', 'web/subprocessors.html', 'web/_headers', 'scripts/lib/headers-file.mjs', 'scripts/lib/page-sync.mjs', 'scripts/lib/csp-hashes.mjs', 'scripts/lib/page-claims.mjs',
  'scripts/lib/i18n-catalogue.mjs', 'scripts/lib/page-template.mjs', 'scripts/lib/html-tokens.mjs', 'scripts/lib/rendered-text.mjs', 'scripts/lib/contained-read.mjs', 'scripts/lib/web-files.mjs', 'scripts/lib/language-words.mjs', 'scripts/lib/report-field.mjs', 'scripts/lib/html-entities.json', 'web-src/i18n/en.json', 'web-src/i18n/th.json', 'web-src/pages/home.html', 'web-src/pages/accessibility.html', 'web-src/pages/legal.html', 'web-src/pages/pricing.html', 'web-src/pages/notfound.html', 'web-src/pages/status.html', 'web-src/pages/subprocessors.html', 'scripts/lib/controller-slot.mjs', 'legal/controller.json',
  // the Thai pages: each in its own file, the same sources and the same shared blocks
  'web/th/index.html', 'web/th/pricing.html', 'web/th/404.html', 'web/th/status.html', 'web/th/subprocessors.html', 'web/th/legal.html', 'web/th/accessibility.html', 'web/th/terms.html', 'web/th/privacy.html', 'web/th/refund.html', 'web/th/changelog.html'];
function copyTree() {
  return builtFolder(tmpdir(), 'legal-pages-', dir => {
    for (const f of FILES) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), readFileSync(join(ROOT, f))); }
  });
}
// The house shape (scripts/secret-gate.test.mjs): a child of this test sees HOME, USERPROFILE and every temp variable pointing at the test's own folder,
// so nothing it does can touch the developer's real home or temp.
const childEnv = dir => { const home = join(dir, '.sandbox-home'); mkdirSync(home, { recursive: true }); return { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, XDG_CONFIG_HOME: home }; };
const check = (dir, ...args) => spawnSync(process.execPath, ['--max-old-space-size=2048', join(dir, 'scripts/legal-pages.mjs'), ...(args.length ? args : ['--check'])], { encoding: 'utf8', timeout: 60000, cwd: dir, env: childEnv(dir) });
// A function declaration, so a test that runs first (a name filter) finds it already there.
function edit(dir, f, fn) { return writeFileSync(join(dir, f), fn(readFileSync(join(dir, f), 'utf8'))); }

test('--check passes on the committed pages', () => {
  const dir = copyTree();
  try { const r = check(dir); assert.equal(r.status, 0, r.stdout + r.stderr); assert.match(r.stdout, /22 pages \(each in English and Thai/); } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a heading one page cannot take is one problem beside the others: only its files are left out, and --write writes nothing', () => {
  const bad = s => s.replace('## Refunds', '## Limits on keys\n\nx\n\n## Refunds').replace('unused credits at the price paid', 'unused credits at half the price paid');
  const i = inputs();
  const broken = renderPages({ ...i, terms: bad(i.terms) });
  assert.match(broken.problems.join('\n'), /web\/terms\.html: .*limits-on-keys/);
  assert.match(broken.problems.join('\n'), /refund row R2: the TERMS\.md passage changed/);
  assert.ok(!broken.pages['web/terms.html'] && !broken.pages['web/th/terms.html'], 'the terms files are left out');
  assert.ok(broken.pages['web/privacy.html'], 'the privacy page is rendered');
  const dir = copyTree();
  try {
    edit(dir, 'TERMS.md', bad);
    const before = readFileSync(join(dir, 'web/privacy.html'), 'utf8') + readFileSync(join(dir, 'web/refund.html'), 'utf8');
    const r = check(dir, '--write');
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.equal(readFileSync(join(dir, 'web/privacy.html'), 'utf8') + readFileSync(join(dir, 'web/refund.html'), 'utf8'), before, 'no page was written');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--check fails, naming the page, when one word of a statement in a source changes; --write puts it right', () => {
  const dir = copyTree();
  try {
    edit(dir, 'TERMS.md', s => s.replace('Thai law governs these Terms', 'Thai law rules these Terms'));
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/terms\.html differs from the render of its sources, line \d+/);
    assert.equal(check(dir, '--write').status, 0);
    assert.equal(check(dir).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--check fails when a hold entry is removed: the held passage would be shown', () => {
  const dir = copyTree();
  try {
    edit(dir, 'scripts/lib/legal-holds.json', s => { const j = JSON.parse(s); j.holds = j.holds.filter(h => !h.anchor.startsWith('Paddle\'s refund policy is the floor')); return JSON.stringify(j, null, 2) + '\n'; });
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/terms\.html differs/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--check fails on a stale hold entry, on a hand-edited page and on a pricing page with another style block', () => {
  for (const [what, fn, re] of [
    ['stale entry', dir => edit(dir, 'scripts/lib/legal-holds.json', s => { const j = JSON.parse(s); j.holds.push({ file: 'TERMS.md', anchor: 'matches nothing at all in the file', reason: 'awaits counsel' }); return JSON.stringify(j, null, 2); }), /matches no passage/],
    ['hand edit', dir => edit(dir, 'web/refund.html', s => s.replace('Refunds', 'Refunds!')), /FAIL web\/refund\.html differs/],
    ['pricing style', dir => edit(dir, 'web/pricing.html', s => s.replace('--bg:#0f0d0b', '--bg:#0f0d0c')), /web\/pricing\.html does not carry the same <style> block/],
    ['missing page', dir => rmSync(join(dir, 'web/privacy.html')), /web\/privacy\.html is missing/],
  ]) {
    const dir = copyTree();
    try { fn(dir); const r = check(dir); assert.equal(r.status, 1, what + '\n' + r.stdout + r.stderr); assert.match(r.stdout, re, what); } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('the CLI refuses an unknown flag with exit 2 and prints usage on --help', () => {
  const dir = copyTree();
  try {
    const bad = check(dir, '--nope');
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /unknown argument/);
    const help = check(dir, '--help');
    assert.equal(help.status, 0);
    assert.match(help.stdout, /usage: node scripts\/legal-pages\.mjs/);
    assert.ok(existsSync(join(dir, 'web/terms.html')));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the shared footer and the changelog page ────────────────────────────────────────────────────
const LINKS = ['/', '/pricing', '/changelog', '/terms', '/privacy', '/subprocessors', '/refund', '/accessibility', 'https://github.com/Kolwen-AI/Kolwen', 'https://huggingface.co/kolwen', 'https://www.npmjs.com/package/kolwen', '/llms.txt', 'mailto:info@kolwen.com', 'mailto:support@kolwen.com', 'mailto:abuse@kolwen.com', 'mailto:appeals@kolwen.com', 'https://kolwen.com/.well-known/security.txt'];
const hrefs = block => [...block.matchAll(/<a href="([^"]*)"/g)].map(m => m[1]);

// The Thai footer links to the Thai address of each page of the site (one language per file: /th/ for the home page, /th/<page> for the rest). The plain-link switch is a <a class="lang-link">, which hrefs() does not read.
const THAI_LINKS = LINKS.map(h => (['/', '/pricing', '/changelog', '/terms', '/privacy', '/subprocessors', '/refund', '/accessibility'].includes(h) ? (h === '/' ? '/th/' : '/th' + h) : h));
test('the shared footer links the same seventeen places in both languages, in one order, with no buy word and no payment address', () => {
  for (const [lang, want] of [['en', LINKS], ['th', THAI_LINKS]]) {
    const b = siteFooterHtml({ lang, path: '/' });
    assert.deepEqual(hrefs(b), want, lang);
    assert.ok(!/^\s/m.test(b), 'no line of the block is indented, so it is byte-identical wherever it sits');
    assert.ok(!/paddle|checkout|_ptxn/i.test(b));
  }
});

test('every generated page holds one shared footer, in the language of its own file', () => {
  const { pages } = renderPages(inputs());
  for (const [file, html] of Object.entries(pages)) {
    const lang = file.startsWith('web/th/') ? 'th' : 'en';
    const f = footersOf(html);
    assert.equal(f.length, 1, file + ' holds one footer');
    assert.ok(f[0].startsWith(`<footer class="site-footer" lang="${lang}"`), file + ' footer is in its own language');
  }
});

test('the four template pages hold the same two footer blocks and carry the footer rules in a style block', () => {
  for (const file of TEMPLATE_PAGES) {
    // a template holds its footer as one shared block (the renderer writes each language's footer into its own file); the footer rules come in with the style block
    assert.equal(count(read(lib.SITE_PAGES.find(p => p.file === file).template), '{{block:site-footer}}'), 1, file + ' is generated from a template that holds the shared footer block once');
    assert.match(read(lib.SITE_PAGES.find(p => p.file === file).template), /\{\{raw:style\}\}|\{\{block:site-footer-css\}\}/, file + ' template carries the style block, which holds the footer rules');
  }
  assert.ok(STYLE.includes(FOOTER_CSS));
});

// A page the sitemap announces must be reachable by a link a visitor can follow: from the shared footer (every page carries it) or from the home page.
// UNANNOUNCED names the pages that are deliberately linked from nowhere; today the status page, which the sitemap does not list either. Anything else the sitemap lists and no link reaches fails here.
const UNANNOUNCED = ['/status', '/th/status'];
test('every page the sitemap lists is linked from the shared footer or the home page, or is named as unannounced', () => {
  const listed = [...read('web/sitemap.xml').matchAll(/<loc>https:\/\/kolwen\.com([^<]*)<\/loc>/g)].map(m => m[1] || '/');
  assert.ok(listed.length >= 14, 'the sitemap was read: ' + listed.length);
  const linked = new Set([...hrefs(siteFooterHtml({ lang: 'en', path: '/' })), ...hrefs(siteFooterHtml({ lang: 'th', path: '/' })), ...hrefs(read('web/index.html')), ...hrefs(read('web/th/index.html'))]);
  const orphans = listed.filter(p => !linked.has(p) && !UNANNOUNCED.includes(p));
  assert.deepEqual(orphans, [], 'sitemap pages no footer or home-page link reaches');
});

const NINE = ['web/index.html', 'web/pricing.html', 'web/404.html', 'web/status.html', 'web/subprocessors.html', 'web/accessibility.html', 'web/legal.html', 'web/terms.html', 'web/privacy.html', 'web/refund.html', 'web/changelog.html'];
test('every built page carries the accessibility link in its footer, in its own language', () => {
  for (const f of NINE) {
    for (const [file, want] of [[f, '/accessibility'], [thFile(f), '/th/accessibility']]) {
      const foot = footersOf(read(file))[0];
      assert.ok(hrefs(foot).includes(want), file + ' footer links ' + want);
    }
  }
});

test('the changelog page shows every passage of CHANGELOG.md as written, with no hold, and every footer link', () => {
  const i = inputs();
  const { pages, report } = renderPages(i);
  const html = pages['web/changelog.html'];
  const c = classify(SOURCES.changelog, i.changelog, { holds: [], noHold: true });
  assert.equal(c.stats.held, 0);
  assert.equal(c.stats.text, c.stats.passages);
  for (const f of ['web/changelog.html', 'web/th/changelog.html']) {
    const doc = docEn(pages[f]);
    assert.equal(count(doc, 'class="t"'), c.stats.passages, f + ': passages on the page = passages in CHANGELOG.md');
    assert.equal(count(doc, 'class="pending"'), 0);
  }
  assert.match(report.join('\n'), new RegExp('web/changelog\\.html: CHANGELOG\\.md ' + c.stats.passages + ' passages = ' + c.stats.passages + ' shown as written \\+ 0 held'));
  assert.ok(!/class="banner"/.test(html), 'the changelog is not a draft legal page, so it carries no draft banner');
  const shown = [...docEn(html).matchAll(/<(?:p|li) class="t"[^>]*>([\s\S]*?)<\/(?:p|li)>/g)].map(m => textOf(m[1]));
  assert.deepEqual(shown, c.items.filter(x => x.kind === 'passage').map(p => escText(plain(p.text))));
});

// The text of a document whose language is not Thai where it is written: each element takes its own lang, else its parent's.
function thaiOutsideThai(html, base) {
  const stack = [base], found = [];
  for (const [, close, tag, attrs, text] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)([^>]*)>|([^<]+)/gi)) {
    if (text) { if (/[\u0E00-\u0E7F]/.test(text) && stack.at(-1) !== 'th') found.push(text.trim()); }
    else if (close) stack.pop();
    else if (!/^(?:br|img|input|hr|meta|link|wbr)$/i.test(tag) && !attrs.endsWith('/')) stack.push(/\blang="([^"]+)"/.exec(attrs)?.[1] || stack.at(-1));
  }
  return found;
}

test('every run of Thai on the two changelog pages is marked as Thai', () => {
  const { pages } = renderPages(inputs());
  assert.deepEqual(thaiOutsideThai(docEn(pages['web/changelog.html']), 'en'), []);
  assert.deepEqual(thaiOutsideThai(docEn(pages['web/th/changelog.html']), 'th'), []);
});

test('the Thai view of the changelog says the log is kept in English; the English view and the legal pages carry no such line', () => {
  const { pages } = renderPages(inputs());
  const line = 'บันทึกการเปลี่ยนแปลงนี้เขียนเป็นภาษาอังกฤษ';
  assert.equal(count(docEn(pages['web/th/changelog.html']), line), 1);
  assert.equal(count(docEn(pages['web/changelog.html']), line), 0);
  for (const f of ['web/terms.html', 'web/privacy.html', 'web/refund.html']) assert.equal(count(pages[f], line), 0, f);
  assert.equal(count(docEn(pages['web/th/changelog.html']), 'class="pending"'), 0, 'a status line, not a pending line');
});

test('a [text](https://...) link is a link and anything else stays text', () => {
  assert.equal(inline('see [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); ok'), 'see <a href="https://keepachangelog.com/en/1.1.0/">Keep a Changelog</a>; ok');
  assert.equal(inline('[x](javascript:alert(1))'), '[x](javascript:alert(1))');
  assert.equal(plain('see [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)'), 'see Keep a Changelog');
});

test('--check fails, naming the page and the language, when the footer of a template page drifts', () => {
  for (const [file, from, to, re] of [
    ['web/index.html', '<a href="/terms">Terms</a>', '<a href="/terms">Terms </a>', /FAIL web\/index\.html footer differs from the shared footer, line \d+/],
    ['web/th/pricing.html', '<a href="/th/privacy">ความเป็นส่วนตัว</a>', '<a href="/th/privacy">ความเป็นส่วนตัว </a>', /FAIL web\/th\/pricing\.html footer differs from the shared footer/],
    ['web/404.html', '<a href="/changelog">Changelog</a>', '<a href="/changelogs">Changelog</a>', /FAIL web\/404\.html footer differs from the shared footer/],
  ]) {
    const dir = copyTree();
    try {
      edit(dir, file, x => { assert.ok(x.includes(from), file + ' holds the anchor'); return x.replace(from, to); });
      const r = check(dir);
      assert.equal(r.status, 1, file + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout, re, file);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('--check fails when a template page loses its footer or its footer rules', () => {
  for (const [file, fn, re] of [
    ['web/index.html', x => x.replace(/<footer class="site-footer"[^>]*>[\s\S]*?<\/footer>/, ''), /FAIL web\/index\.html footer differs from the shared footer, line \d+/],
    ['web/404.html', x => x.replace(FOOTER_CSS, ''), /FAIL web\/404\.html footer css differs from the shared footer rules, line \d+/],
  ]) {
    const dir = copyTree();
    try { edit(dir, file, fn); const r = check(dir); assert.equal(r.status, 1, file + '\n' + r.stdout + r.stderr); assert.match(r.stdout, re, file); } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('--check fails, naming web/changelog.html, when CHANGELOG.md changes by one word; --write puts it right', () => {
  const dir = copyTree();
  try {
    edit(dir, 'CHANGELOG.md', x => { assert.ok(x.includes('No product has shipped.'), 'anchor'); return x.replace('No product has shipped.', 'No product has been shipped.'); });
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/changelog\.html differs from the render of its sources, line \d+/);
    assert.equal(check(dir, '--write').status, 0);
    assert.equal(check(dir).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the CLI child runs with HOME, USERPROFILE and the temp variables inside the folder of the test', () => {
  const dir = copyTree();
  try {
    const probe = spawnSync(process.execPath, ['--max-old-space-size=256', '-e', 'const e = process.env; console.log(JSON.stringify([e.HOME, e.USERPROFILE, e.TEMP, e.TMP, e.TMPDIR, e.XDG_CONFIG_HOME]))'], { encoding: 'utf8', timeout: 30000, env: childEnv(dir) });
    const seen = JSON.parse(probe.stdout);
    for (const v of seen) assert.ok(v.startsWith(dir), v + ' is inside ' + dir);
    for (const [name, v] of Object.entries({ HOME: process.env.HOME, USERPROFILE: process.env.USERPROFILE })) if (v) assert.notEqual(seen[name === 'HOME' ? 0 : 1], v, name + ' is not the real one');
    assert.equal(check(dir).status, 0, 'the CLI still runs in the sandbox');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the shared blocks: --write generates the four template pages with them between fixed markers, and --check names the block that drifted ──────────
const WATCHED = [...TEMPLATE_PAGES, 'web/_headers', 'web/terms.html', 'web/privacy.html', 'web/refund.html', 'web/changelog.html'];
const mk = (name, css) => (css ? { name, begin: `/* ${name}:begin */`, end: `/* ${name}:end */` } : { name, begin: `<!-- ${name}:begin -->`, end: `<!-- ${name}:end -->` });
// One footer per file: each page carries one footer pair, in its own language. The nine blocks are SYNC_BLOCKS.
const MARK = { links: mk('site-links'), fonts: mk('site-fonts'), tokens: mk('site-tokens-css', true), hcss: mk('site-header-css', true), css: mk('site-footer-css', true), ncss: mk('site-noscript-css', true), header: mk('site-header'), footer: mk('site-footer'), script: mk('site-script', true) };
const LABEL = { links: 'head links', fonts: 'font manifest link', tokens: 'layout tokens', hcss: 'header css', css: 'footer css', ncss: 'noscript css', header: 'header', footer: 'footer', script: 'page script' };
const lf = s => s.replace(/\r\n/g, '\n');
const snap = (dir, files) => Object.fromEntries(files.map(f => [f, readFileSync(join(dir, f))]));
const sameBytes = (a, b) => Object.keys(a).every(f => Buffer.compare(a[f], b[f]) === 0);
// The comments of _headers talk about style-src too, so the directive is read from the one indented policy line.
const styleSrcLine = text => /^[ \t]+Content-Security-Policy:[^\r\n]*/m.exec(text)[0].split(';').map(d => d.trim()).find(d => d.split(/\s+/)[0] === 'style-src');
const sortedStyleSrc = text => styleSrcLine(text).split(/\s+/).filter(t => t.startsWith("'sha256-")).sort();
const FOOTER_ANCHOR = { 'web/index.html': ['<a href="/terms">Terms</a>', '<a href="/terms">Terms </a>'], 'web/pricing.html': ['<a href="/privacy">Privacy</a>', '<a href="/privacy">Privacy </a>'], 'web/404.html': ['<a href="/changelog">Changelog</a>', '<a href="/changelogs">Changelog</a>'], 'web/status.html': ['<a href="/terms">Terms</a>', '<a href="/terms">Terms </a>'], 'web/legal.html': ['<a href="/changelog">Changelog</a>', '<a href="/changelogs">Changelog</a>'], 'web/accessibility.html': ['<a href="/terms">Terms</a>', '<a href="/terms">Terms </a>'], 'web/subprocessors.html': ['<a href="/terms">Terms</a>', '<a href="/terms">Terms </a>'] };

test('reEscape turns any text into a regex that matches exactly that text, backslash included', () => {
  const every = '\\^$.*+?()[]{}|/-';
  for (const c of every) assert.ok(new RegExp('^' + reEscape(c) + '$').test(c), 'matches ' + c);
  const text = 'a\\b.c/d-e (f)[g]{h}|i+j*k?l^m$n';
  assert.ok(new RegExp('^' + reEscape(text) + '$').test(text));
  assert.ok(!new RegExp('^' + reEscape('a.c') + '$').test('abc'), 'a dot stays a dot');
  assert.ok(!new RegExp('^' + reEscape('a\\.c') + '$').test('a.c'), 'a backslash before a dot is two characters');
});

test('reEscape output is a valid pattern under the u and v flags too, for every printable ASCII character (a hyphen outside a class needs no escape, and "\\-" is a SyntaxError there)', () => {
  for (const flags of ['', 'u', 'v']) {
    for (let code = 0x20; code < 0x7f; code++) {
      const c = String.fromCharCode(code);
      assert.ok(new RegExp('^' + reEscape(c) + '$', flags).test(c), `U+${code.toString(16)} with flags "${flags}"`);
      assert.ok(new RegExp('^' + reEscape('a' + c + 'b') + '$', flags).test('a' + c + 'b'), `a${c}b with flags "${flags}"`);
    }
  }
});

test('the sync markers are named once, in the lib, and are the ones the pages carry', () => {
  assert.deepEqual(lib.SYNC_BLOCKS.map(b => [b.name, b.begin, b.end]), [MARK.links, MARK.fonts, MARK.tokens, MARK.hcss, MARK.css, MARK.ncss, MARK.header, MARK.footer, MARK.script].map(m => [m.name, m.begin, m.end]), 'the array order is the one expected document order');
  const cli = read('scripts/legal-pages.mjs');
  for (const m of Object.values(MARK)) assert.ok(!cli.includes(m.name), 'the CLI does not retype ' + m.name);
});

test('every one of the 22 pages carries every marker pair exactly once, and the header pair holds the header', () => {
  const pages = { ...renderPages(inputs()).pages };
  for (const f of TEMPLATE_PAGES) { pages[f] = read(f); pages[thFile(f)] = read(thFile(f)); }
  assert.equal(Object.keys(pages).length, 22);
  for (const [f, html] of Object.entries(pages)) {
    for (const k of Object.keys(MARK)) assert.equal(count(html, MARK[k].begin) + count(html, MARK[k].end), 2, f + ' ' + k);
    assert.ok(pairText(html, MARK.header).includes('<header class="site-header">'), f + ' the header pair holds the header');
  }
});

test('an edited footer on a template page fails --check, naming page and block, and --write restores it to the bytes it had', () => {
  for (const f of TEMPLATE_PAGES) {
    const dir = copyTree();
    try {
      const before = snap(dir, WATCHED);
      const [from, to] = FOOTER_ANCHOR[f];
      edit(dir, f, x => { assert.ok(x.includes(from), f + ' holds the anchor'); return x.replace(from, to); });
      const r = check(dir);
      assert.equal(r.status, 1, f + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' footer differs from the shared footer, line \\d+'));
      const w = check(dir, '--write');
      assert.equal(w.status, 0, w.stdout + w.stderr);
      for (const g of WATCHED) { const now = readFileSync(join(dir, g)); if (TEMPLATE_PAGES.includes(g) || g === 'web/_headers') assert.equal(Buffer.compare(before[g], now), 0, g + ' is byte for byte what it was'); else assert.equal(lf(now.toString('utf8')), lf(before[g].toString('utf8')), g + ' is the same text'); }
      assert.equal(check(dir).status, 0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});
// The three site pages are generated whole (web-src/pages + the language catalogue), so a damaged marker is not a thing --write must refuse to guess about: --check names the block, and --write generates the page again,
// marker included, and changes nothing else.
test('a marker that is missing from a site page fails --check naming the block, and --write generates the page again with the marker back', () => {
  for (const [f, k, edge] of [['web/index.html', 'header', 'begin'], ['web/404.html', 'footer', 'end'], ['web/th/pricing.html', 'footer', 'begin'], ['web/index.html', 'css', 'end'], ['web/404.html', 'css', 'begin']]) {
    const dir = copyTree();
    try {
      const orig = snap(dir, WATCHED);
      const marker = MARK[k][edge];
      edit(dir, f, x => { assert.ok(x.includes(marker), f + ' holds ' + marker); return x.replace(marker, ''); });
      const r = check(dir);
      assert.equal(r.status, 1, f + k + edge + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' ' + LABEL[k] + ': .*missing'), f + k + edge);
      assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' differs from the render of its sources'), 'and the whole page is named too');
      const w = check(dir, '--write');
      assert.equal(w.status, 0, f + k + edge + '\n' + w.stdout + w.stderr);
      assert.ok(sameBytes(orig, snap(dir, WATCHED)), 'every watched page and _headers are back to the bytes they had');
      assert.equal(check(dir).status, 0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('a marker that is doubled, or out of order, in a site page fails --check naming the block, and --write generates the page again', () => {
  for (const [what, f, k, fn, re] of [
    ['doubled begin', 'web/index.html', 'footer', (x, m) => x.replace(m.begin, m.begin + '\n' + m.begin), /doubled/],
    ['doubled end', 'web/404.html', 'header', (x, m) => x.replace(m.end, m.end + '\n' + m.end), /doubled/],
    ['doubled css', 'web/pricing.html', 'css', (x, m) => x.replace(m.begin, m.begin + '\n' + m.begin), /doubled/],
    ['end before begin', 'web/th/pricing.html', 'footer', (x, m) => x.replace(m.begin, '@@B@@').replace(m.end, m.begin).replace('@@B@@', m.end), /before the begin marker/],
  ]) {
    const dir = copyTree();
    try {
      const orig = snap(dir, WATCHED);
      edit(dir, f, x => { assert.ok(x.includes(MARK[k].begin) && x.includes(MARK[k].end), f); return fn(x, MARK[k]); });
      const r = check(dir);
      assert.equal(r.status, 1, what + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' ' + LABEL[k] + ': .*'), what);
      assert.match(r.stdout, re, what);
      const w = check(dir, '--write');
      assert.equal(w.status, 0, what + '\n' + w.stdout + w.stderr);
      assert.ok(sameBytes(orig, snap(dir, WATCHED)), what + ': the pages are back to the bytes they had');
      assert.equal(check(dir).status, 0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

test('a hand edit of a site page, in a CRLF page or an LF page, is undone by --write: the page is generated again, as LF, whole', () => {
  for (const eol of ['crlf', 'lf']) {
    for (const f of TEMPLATE_PAGES) {
      const dir = copyTree();
      try {
        const orig = readFileSync(join(dir, f));
        const [from, to] = FOOTER_ANCHOR[f];
        edit(dir, f, x => { const y = lf(x).replace(from, to).replace(/<main[^>]*>/, m => m + '<!-- keep-me-7f3a -->'); return eol === 'crlf' ? y.replace(/\n/g, '\r\n') : y; });
        assert.ok(readFileSync(join(dir, f), 'utf8').includes('keep-me-7f3a'));
        const c = check(dir);
        assert.equal(c.status, 1, c.stdout + c.stderr);
        assert.ok(c.stdout.includes(`FAIL ${f} differs from the render of its sources`), f + ' ' + eol);
        const w = check(dir, '--write');
        assert.equal(w.status, 0, w.stdout + w.stderr);
        assert.equal(Buffer.compare(readFileSync(join(dir, f)), orig), 0, f + ' ' + eol + ': back to the generated bytes, LF only');
      } finally { rmSync(dir, { recursive: true, force: true }); }
    }
  }
});

test('--write on the committed tree changes no template page and not _headers', () => {
  const dir = copyTree();
  try {
    const before = snap(dir, [...TEMPLATE_PAGES, 'web/_headers']);
    const w = check(dir, '--write');
    assert.equal(w.status, 0, w.stdout + w.stderr);
    assert.ok(sameBytes(before, snap(dir, [...TEMPLATE_PAGES, 'web/_headers'])));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a hand edit of a footer rule makes --check fail on the page and on the hash; --write puts the page right and the hash list needs no edit', async () => {
  const { inlineStyles, cspHash } = await import(new URL('./lib/csp-hashes.mjs', import.meta.url));
  const dir = copyTree();
  try {
    const before = snap(dir, [...TEMPLATE_PAGES, 'web/_headers']);
    edit(dir, 'web/index.html', x => { assert.ok(x.includes('.site-footer{display:block;margin-top:var(--kw-space-footer-offset)'), 'anchor'); return x.replace('.site-footer{display:block;margin-top:var(--kw-space-footer-offset)', '.site-footer{display:block;margin-top:73px'); });
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/index\.html footer css differs from the shared footer rules, line \d+/);
    assert.match(r.stdout, /FAIL web\/_headers style-src does not admit sha256-[A-Za-z0-9+/=]+ \(the <style> block of web\/index\.html\)/);
    assert.doesNotMatch(r.stdout, /FAIL web\/_headers style-src admits sha256-[A-Za-z0-9+/=]+, which no <style> block/, 'the old hash is still carried by the other pages, so it is not stale');
    assert.equal(check(dir, '--write').status, 0);
    assert.ok(sameBytes(before, snap(dir, [...TEMPLATE_PAGES, 'web/_headers'])), 'page and _headers are back to their bytes');
    assert.equal(check(dir).status, 0);
    assert.deepEqual(inlineStyles(lf(readFileSync(join(dir, 'web/index.html'), 'utf8'))).map(cspHash).every(h => readFileSync(join(dir, 'web/_headers'), 'utf8').includes(h)), true);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an edited footer rule in the lib is carried to all nine pages by one --write, and to the style-src hashes of _headers', async () => {
  const { inlineStyles, cspHash } = await import(new URL('./lib/csp-hashes.mjs', import.meta.url));
  const dir = copyTree();
  try {
    const headersBefore = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const rule = '.site-footer a:hover{text-decoration-thickness:2px}';
    edit(dir, 'scripts/lib/legal-render.mjs', x => { assert.ok(x.includes(rule), 'anchor'); return x.replace(rule, '.site-footer a:hover{text-decoration-thickness:3px}'); });
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    for (const f of TEMPLATE_PAGES) assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' footer css differs'), f);
    const w = check(dir, '--write');
    assert.equal(w.status, 0, w.stdout + w.stderr);
    assert.match(w.stdout, /wrote web\/_headers/);
    for (const f of [...TEMPLATE_PAGES, 'web/terms.html', 'web/privacy.html', 'web/refund.html', 'web/changelog.html']) assert.ok(readFileSync(join(dir, f), 'utf8').includes('text-decoration-thickness:3px'), f);
    const headers = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const want = new Set(['web/index.html', 'web/pricing.html', 'web/404.html', 'web/status.html', 'web/subprocessors.html', 'web/accessibility.html', 'web/legal.html', 'web/terms.html', 'web/privacy.html', 'web/refund.html', 'web/changelog.html', 'web/band-404.svg', 'web/band-home.svg'].flatMap(f => inlineStyles(readFileSync(join(dir, f), 'utf8')).map(cspHash)));
    assert.deepEqual(sortedStyleSrc(headers), [...want].sort(), 'style-src admits exactly the hashes of the nine pages and the two SVG images');
    assert.equal(headers.split(/\r?\n/).filter((l, i) => l !== headersBefore.split(/\r?\n/)[i]).length, 1, 'one line of _headers changed: the CSP line');
    assert.equal(check(dir).status, 0);
    assert.equal(check(dir, '--write').status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('--check fails when a style hash of _headers no longer matches any page, and --write drops the stale one', () => {
  const dir = copyTree();
  try {
    const before = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const first = /'sha256-([A-Za-z0-9+/=]+)'/.exec(styleSrcLine(before))[1];
    const forged = (first[0] === 'A' ? 'B' : 'A') + first.slice(1);
    writeFileSync(join(dir, 'web/_headers'), before.replace(first, forged));
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/_headers style-src does not admit sha256-/);
    assert.match(r.stdout, new RegExp('FAIL web/_headers style-src admits sha256-' + reEscape(forged)));
    assert.equal(check(dir, '--write').status, 0);
    assert.equal(check(dir).status, 0);
    assert.deepEqual(sortedStyleSrc(readFileSync(join(dir, 'web/_headers'), 'utf8')), sortedStyleSrc(before));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the pairs are located on the original text and checked against each other: overlap, nesting, order ──────────
// The text of a pair with its markers, and the page with that text cut out / put back.
function pairText(x, m) { return x.slice(x.indexOf(m.begin), x.indexOf(m.end) + m.end.length); }
const CROSS = [
  ['nesting: the footer pair begins before the header pair and holds it', 'web/index.html', 'footer', (x, M) => x.replace(M.footer.begin, '').replace(M.header.begin, M.footer.begin + '\n' + M.header.begin), /nest/],
  ['nesting: the header pair inside the footer pair', 'web/pricing.html', 'footer', (x, M) => x.replace(M.header.end, '').replace(M.footer.end, M.footer.end + '\n' + M.header.end), /nest/],
  ['overlap: the header pair runs into the footer pair', 'web/404.html', 'header', (x, M) => x.replace(M.header.end, '').replace(M.footer.begin, M.footer.begin + '\n' + M.header.end), /overlap/],
  ['order: the header and footer blocks swapped whole', 'web/index.html', 'footer', (x, M) => { const h = pairText(x, M.header), f = pairText(x, M.footer); return x.replace(h, '@@H@@').replace(f, h).replace('@@H@@', f); }, /expected document order/],
  ['order: the header pair above the footer rules in the style block', 'web/404.html', 'header', (x, M) => { const c = pairText(x, M.css), h = pairText(x, M.header); return x.replace(c, '@@C@@').replace(h, c).replace('@@C@@', h); }, /expected document order/],
];
for (const [what, f, k, fn, re] of CROSS) {
  test(`${what} fails --check naming the block, and --write generates the page again`, () => {
    const dir = copyTree();
    try {
      const orig = snap(dir, WATCHED);
      edit(dir, f, x => { const y = fn(x, MARK); assert.notEqual(y, x, 'the edit changed the page'); return y; });
      const r = check(dir);
      assert.equal(r.status, 1, what + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout, new RegExp('FAIL ' + reEscape(f) + ' ' + reEscape(LABEL[k]) + ': .*'), what);
      assert.match(r.stdout, re, what);
      const w = check(dir, '--write');
      assert.equal(w.status, 0, what + '\n' + w.stdout + w.stderr);
      assert.ok(sameBytes(orig, snap(dir, WATCHED)), what + ': back to the generated bytes');
      assert.equal(check(dir).status, 0);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}

// ── the style-src directive is found by its NAME at the start of a directive, and the EFFECTIVE directive is judged ──────────
const cspLine = text => /^[ \t]+Content-Security-Policy:[^\r\n]*/m.exec(text)[0];
const directive = (line, name) => line.split(';').map(d => d.trim()).find(d => d === name || d.startsWith(name + ' '));
// The documents the policy governs: the nine pages and the two SVG images, whose <style> the policy admits by hash.
const pagesOf = () => Object.fromEntries([...NINE, 'web/band-404.svg', 'web/band-home.svg'].map(f => [f, read(f)]));
// The committed _headers with extra directives put in front of the real style-src directive (in the CSP line only: the comments mention style-src too).
const withBefore = (extra, text = read('web/_headers')) => text.replace(cspLine(text), line => line.replace('style-src ', () => extra + ' style-src '));
const hashesIn = text => styleSrcLine(text).split(/\s+/).filter(t => t.startsWith("'sha256-"));
const DECOY = "'sha256-DECOYDECOYDECOYDECOYDECOYDECOYDECOYDECOY000='";

for (const other of ['style-src-elem', 'style-src-attr']) {
  test(`a ${other} directive listed before style-src is left alone: the line is rewritten at style-src only`, async () => {
    const { planStyleSrc, hashProblems, styleHashes } = await import(new URL('./lib/page-sync.mjs', import.meta.url));
    const decoy = `${other} 'self' ${DECOY};`;
    const headers = withBefore(decoy);
    assert.ok(headers.includes(decoy + ' style-src '), 'the decoy sits before style-src');
    const pages = pagesOf();
    const moved = { ...pages, 'web/404.html': pages['web/404.html'].replace('.fine{font-size:var(--kw-font-size-1);margin:0}', '.fine{font-size:var(--kw-font-size-3);margin:0}') };
    const pre = Object.fromEntries(Object.entries(pages).map(([f, h]) => [f, styleHashes(h)])), post = Object.fromEntries(Object.entries(moved).map(([f, h]) => [f, styleHashes(h)]));
    const plan = planStyleSrc(headers, pre, post);
    assert.ok(!plan.problem, plan.problem);
    assert.equal(plan.replaced, 1);
    const was = cspLine(headers), now = cspLine(plan.text);
    assert.equal(directive(now, other), directive(was, other), `the ${other} directive survives byte for byte`);
    assert.notEqual(directive(now, 'style-src'), directive(was, 'style-src'), 'style-src took the new hash');
    for (const d of was.split(';')) if (!d.trim().startsWith('style-src ')) assert.ok(now.includes(d), 'every other directive survives: ' + d.trim().slice(0, 30));
    assert.equal(plan.text.split('\n').filter((l, i) => l !== headers.split('\n')[i]).length, 1, 'one line of the file changed');
    assert.ok(now.indexOf(decoy) < now.indexOf('style-src '), 'the order of the directives is kept');
    if (other === 'style-src-attr') assert.deepEqual(hashProblems(pages, headers), [], 'style-src-attr governs style attributes, not <style> blocks: nothing to report');
  });
}

test('style-src-elem is the directive a browser applies to <style> blocks: --check judges it, --write leaves it byte for byte', async () => {
  const { planStyleSrc, hashProblems, styleHashes } = await import(new URL('./lib/page-sync.mjs', import.meta.url));
  const pages = pagesOf();
  const lacking = withBefore(`style-src-elem 'self' ${DECOY};`);
  const problems = hashProblems(pages, lacking);
  assert.ok(problems.length >= 1, 'a style-src-elem that lacks the hashes is a problem');
  for (const p of problems) assert.match(p, /^web\/_headers style-src-elem does not admit sha256-/, 'each problem names style-src-elem, not style-src');
  const admitting = withBefore(`style-src-elem 'self' ${hashesIn(read('web/_headers')).join(' ')};`);
  assert.deepEqual(hashProblems(pages, admitting), [], 'a style-src-elem that admits every hash is not a problem');
  const post = Object.fromEntries(Object.entries(pages).map(([f, h]) => [f, styleHashes(h)]));
  const plan = planStyleSrc(lacking, post, post);
  assert.ok(!plan.problem, plan.problem);
  assert.equal(plan.text, lacking, 'nothing to move, so nothing is rewritten');
  assert.equal(directive(cspLine(plan.text), 'style-src-elem'), directive(cspLine(lacking), 'style-src-elem'));
});

test('style-src inside a source of another directive is not the style-src directive: it is read and rewritten by directive name', async () => {
  const { planStyleSrc, hashProblems, styleHashes } = await import(new URL('./lib/page-sync.mjs', import.meta.url));
  const pages = pagesOf();
  for (const decoy of ['script-src https://cdn.example/style-src', "img-src 'self' https://x.example/style-src 'none'", 'connect-src style-src']) {
    const headers = withBefore(decoy + ';');
    assert.deepEqual(hashProblems(pages, headers), [], decoy + ': a matching policy reads as matching');
    const moved = { ...pages, 'web/404.html': pages['web/404.html'].replace('.fine{font-size:var(--kw-font-size-1);margin:0}', '.fine{font-size:var(--kw-font-size-3);margin:0}') };
    const pre = Object.fromEntries(Object.entries(pages).map(([f, h]) => [f, styleHashes(h)])), post = Object.fromEntries(Object.entries(moved).map(([f, h]) => [f, styleHashes(h)]));
    const plan = planStyleSrc(headers, pre, post);
    assert.ok(!plan.problem, plan.problem);
    const was = cspLine(headers), now = cspLine(plan.text);
    assert.equal(directive(now, decoy.split(' ')[0]), directive(was, decoy.split(' ')[0]), decoy + ': that directive survives byte for byte');
    assert.notEqual(directive(now, 'style-src'), directive(was, 'style-src'), decoy + ': style-src took the new hash');
    assert.equal(plan.replaced, 1);
  }
});

test('the CLI: a style-src-elem without the hashes fails --check naming it, --write leaves it alone, and one that admits them passes', () => {
  const dir = copyTree();
  try {
    const real = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const lacking = withBefore(`style-src-elem 'self' ${DECOY};`, real);
    writeFileSync(join(dir, 'web/_headers'), lacking);
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/_headers style-src-elem does not admit sha256-[A-Za-z0-9+/=]+ \(the <style> block of web\/index\.html\)/);
    assert.doesNotMatch(r.stdout, /FAIL web\/_headers style-src does not admit/, 'style-src itself is fine');
    const w = check(dir, '--write');
    assert.equal(w.status, 0, w.stdout + w.stderr);
    assert.equal(readFileSync(join(dir, 'web/_headers'), 'utf8'), lacking, '--write did not touch the file: the only directive that lacks hashes is the one it never edits');
    assert.equal(check(dir).status, 1, 'still named by --check');
    writeFileSync(join(dir, 'web/_headers'), withBefore(`style-src-elem 'self' ${hashesIn(real).join(' ')};`, real));
    const ok = check(dir);
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// surface-check rule 13 judges the EFFECTIVE directive too. It reads the tracked files with git, so it runs in a throwaway repository of them.
// The folder is removed when the copy or a git step throws (builtFolder); a test may pass its own list of files.
function surfaceCopy(list) {
  return builtFolder(tmpdir(), 'surface-', dir => {
    const env = childEnv(dir);
    const files = list ?? spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 }).stdout.split('\0').filter(Boolean);
    for (const f of files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), readFileSync(join(ROOT, f))); }
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
  });
}
const surface = dir => spawnSync(process.execPath, ['--max-old-space-size=2048', join(dir, 'scripts/surface-check.mjs')], { encoding: 'utf8', timeout: 120000, cwd: dir, env: childEnv(dir) });

test('surface-check rule 13 judges style-src-elem and script-src-elem, the directives a browser applies to the blocks', () => {
  const dir = surfaceCopy();
  try {
    const real = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const base = surface(dir);
    assert.equal(base.status, 0, 'the committed tree passes: ' + base.stdout + base.stderr);
    const put = text => writeFileSync(join(dir, 'web/_headers'), text);
    put(withBefore(`style-src-elem 'self' ${DECOY};`, real));
    const a = surface(dir);
    assert.equal(a.status, 1, 'a style-src-elem that lacks the hashes fails rule 13: ' + a.stdout + a.stderr);
    assert.match(a.stdout + a.stderr, /style-src-elem does not admit the inline style whose hash is/);
    assert.match(a.stdout + a.stderr, /style-src-elem admits 'sha256-DECOY/, 'its stale hash is named too');
    put(withBefore(`style-src-elem 'self' ${hashesIn(real).join(' ')};`, real));
    const b = surface(dir);
    assert.equal(b.status, 0, 'a style-src-elem that admits every hash and self passes: ' + b.stdout + b.stderr);
    put(real.replace(cspLine(real), line => line.replace('script-src ', () => "script-src-elem 'self'; script-src ")));
    const c = surface(dir);
    assert.equal(c.status, 1, 'a script-src-elem without the hash and the beacon fails: ' + c.stdout + c.stderr);
    assert.match(c.stdout + c.stderr, /script-src-elem does not admit the inline script whose hash is/);
    assert.match(c.stdout + c.stderr, /script-src-elem is the directive a browser applies to the beacon/);
    put(real.replace(cspLine(real), line => line.replace('script-src ', () => "script-src-elem 'self' 'unsafe-inline'; script-src ")));
    const d = surface(dir);
    assert.equal(d.status, 1, d.stdout + d.stderr);
    assert.match(d.stdout + d.stderr, /script-src-elem carries 'unsafe-inline'/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the header, the footer as a zone of its own, the grid, the switch ──────────────────────────────────────────────────────────
// All 22 pages as text (one language per file): the eight rendered from their Markdown sources and the seven template pages, each in its English file and its Thai one (the committed files, read from disk).
const eightPages = () => { const pages = { ...renderPages(inputs()).pages }; for (const f of TEMPLATE_PAGES) { pages[f] = read(f); pages[thFile(f)] = read(thFile(f)); } return pages; };
function mainOf(html) { return html.slice(html.indexOf('<main'), html.indexOf('</main>') + 7); }

test('the header is on every page with its three items, one per language, and the switch is a link', () => {
  for (const [f, html] of Object.entries(eightPages())) {
    const lang = f.startsWith('web/th/') ? 'th' : 'en';
    const oLang = lang === 'th' ? 'en' : 'th';
    const home = lang === 'th' ? '/th/' : '/';
    const pricing = lang === 'th' ? '/th/pricing' : '/pricing';
    const name = f.replace(/^web\/(th\/)?/, '').replace(/\.html$/, '');
    const enPath = name === '404' ? null : (name === 'index' ? '/' : '/' + name);
    const oPath = lang === 'th' ? (enPath ?? '/') : (enPath === null || enPath === '/' ? '/th/' : '/th' + enPath);
    assert.equal(count(html, '<header'), 1, f + ' has one header');
    const header = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
    assert.equal(count(header, '<nav '), 1, f + ': one labelled nav, in the language of the file');
    const nav = header.slice(header.indexOf(`<nav lang="${lang}"`)).split('</nav>')[0];
    assert.match(nav, /aria-label="[^"]+"/, f + ': the nav is labelled');
    assert.deepEqual([...nav.matchAll(/<a\b[^>]*\shref="([^"]*)"/g)].map(m => m[1]), [home, pricing, oPath], f + ': the mark, then Pricing, then the switch to the other language');
    assert.match(nav, /<a class="hmark" href="[^"]*" aria-label="[^"]+"><svg[^>]*aria-hidden="true">/, f + ': the mark link has an accessible name');
    assert.equal(count(nav, '<button'), 0, f + ': no button: the switch is a link');
    assert.match(nav, new RegExp(`<span lang="${lang}" aria-current="page">`), f + ': the current language is shown as text');
    assert.match(nav, new RegExp(`<a class="lang-link" href="${oPath}" lang="${oLang}" hreflang="${oLang}">`), f + ': the other language is a link to its own address');
    assert.ok(!/dashboard|sign.?in|log.?in|แดชบอร์ด|เข้าสู่ระบบ/i.test(header), f + ': no Dashboard and no Sign in until the service exists');
    assert.ok(!/langbar|id="lang-(en|th)"/.test(html), f + ': no language bar and no id-keyed switch is left, in markup or in CSS');
    assert.ok(html.indexOf('<header') < html.indexOf('<main'), f + ': the header comes before main');
  }
});

test('the footer and the header are outside main on every page, so their width does not depend on the page column', () => {
  for (const [f, html] of Object.entries(eightPages())) {
    const main = mainOf(html);
    assert.ok(!main.includes('<footer') && !main.includes('<header'), f + ': nothing of the shared blocks is inside main');
    const after = html.slice(html.indexOf('</main>'));
    assert.equal(count(after, '<footer class="site-footer"'), 1, f + ': the footer follows main');
    assert.equal(footersOf(html).length, 1, f + ': one footer, in the language of the file');
  }
});

test('every built page closes with a strip of layered rock above the footer, in place of the 1px line, and the picture has its own cache rule', () => {
  const pages = readdirSync(join(ROOT, 'web'), { recursive: true }).map(p => 'web/' + String(p).split('\\').join('/')).filter(p => p.endsWith('.html'));
  assert.ok(pages.length >= 22 && pages.includes('web/th/404.html'), 'the built pages of both languages are read: ' + pages.length);
  for (const f of pages) {
    const rules = css(read(f)).match(/\.site-footer\{[^}]*\}/g) || [];
    assert.equal(rules.length, 1, f + ': one footer box rule');
    assert.ok(rules[0].includes(';background:url(/footer-strata.svg) 50% 0/max(100%,2400px) auto no-repeat;'), f + ': the rule draws the strip');
    assert.ok(rules[0].includes(';border-top:0;') && !rules[0].includes('border-top:1px'), f + ': the line is gone');
    assert.ok(rules[0].includes(';padding-block:calc(var(--kw-space-footer-top) + 32px) var(--kw-space-footer-end);'), f + ': the text starts below the 32px strip');
  }
  assert.ok(existsSync(join(ROOT, 'web/footer-strata.svg')), 'the picture is in web/');
  assert.equal(resolveHeaders(parseHeadersFile(read('web/_headers')), '/footer-strata.svg').get('cache-control'), 'public, max-age=86400');
});

test('the footer grid is 2 columns below 640px, 3 from 640px and 5 from 1024px, by viewport, with nothing else keyed to a width', () => {
  const media = [...FOOTER_CSS.matchAll(/@media \(min-width:(\d+)px\)\{[^{]*\{grid-template-columns:repeat\((\d+),minmax\(0,1fr\)\)\}\}/g)].map(m => [+m[1], +m[2]]);
  assert.deepEqual(media, [[640, 3], [1024, 5]]);
  // Below 640px the number of columns follows the text size: a column is never narrower than 7.5rem or 40% of the row (two at most; one when two of 7.5rem do not fit).
  assert.ok(FOOTER_CSS.includes('.site-footer .fgroups{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(var(--kw-size-footer-column),40%)),1fr));'), 'the base follows the text size');
  assert.equal(count(FOOTER_CSS, '@media'), 2, 'no other media query');
  assert.ok(!/@media/.test(HEADER_CSS), 'the header has no width breakpoint: it wraps');
  for (const [f, html] of Object.entries(eightPages())) assert.ok(css(html).includes(FOOTER_CSS), f + ' carries the same rules');
});

test('reflow at 320px, structurally: every track may shrink to zero, every link may break anywhere, the header row wraps, and no rule gives the header or the footer a width of its own', () => {
  assert.ok(!/(?<![-\w])(?:min-)?width:\d+(?:px|rem)/.test(FOOTER_CSS.replace(/@media \(min-width:\d+px\)/g, '')), 'no fixed width in the footer rules');
  assert.ok(!/(?<![-\w])(?:min-)?width:\d+(?:px|rem)/.test(HEADER_CSS), 'no fixed width in the header rules');
  for (const m of FOOTER_CSS.matchAll(/grid-template-columns:([^;}]*)[;}]/g)) assert.match(m[1], /^repeat\((?:\d,minmax\(0,1fr\)|auto-fit,minmax\(min\(100%,max\(var\(--kw-size-footer-column\),40%\)\),1fr\))\)$/, 'every track may shrink to the width it has: ' + m[1]);
  assert.match(FOOTER_CSS, /\.site-footer a\{[^}]*overflow-wrap:anywhere/);
  assert.match(HEADER_CSS, /\.site-header a\{[^}]*overflow-wrap:anywhere/);
  assert.match(HEADER_CSS, /\.site-header nav\{[^}]*flex-wrap:wrap/);
  assert.match(FOOTER_CSS, /\.fbar\{[^}]*flex-wrap:wrap/);
  assert.match(FOOTER_CSS, /\.fgroup\{[^}]*min-width:0/, 'a grid item may shrink below its content');
  assert.match(FOOTER_CSS, /\.fwrap\{width:100%;max-width:var\(--kw-size-container-wide\)/);
});

test('the registration slot prints nothing until it is set: no placeholder text and no empty element', () => {
  for (const lang of ['en', 'th']) {
    const ctx = { lang, path: '/' };
    assert.equal(siteFooterHtml(ctx), siteFooterHtml(ctx, null));
    assert.ok(!siteFooterHtml(ctx).includes('freg'), 'no slot element');
    assert.equal(siteFooterHtml(ctx, { en: '', th: '' }), siteFooterHtml(ctx), 'an empty value prints nothing');
    assert.equal(siteFooterHtml(ctx, {}), siteFooterHtml(ctx));
  }
  assert.equal(lib.REGISTRATION, null, 'nothing is set today');
  const reg = { en: 'Registration no. 123', th: 'เลขทะเบียน 123' };
  assert.match(siteFooterHtml({ lang: 'en', path: '/' }, reg), /<p class="fine freg">Registration no\. 123<\/p>/);
  assert.ok(!siteFooterHtml({ lang: 'en', path: '/' }, reg).includes('เลขทะเบียน'), 'each language prints its own');
  assert.match(siteFooterHtml({ lang: 'th', path: '/' }, reg), /<p class="fine freg">เลขทะเบียน 123<\/p>/);
});

test('the page script keeps no storage: it clears the key the old switch wrote, and reads and writes nothing; every page carries it once and one plain link per switch', () => {
  assert.equal(count(lib.SCRIPT, "localStorage.removeItem('kolwen-lang')"), 1, 'the old key is cleared');
  assert.equal(count(lib.SCRIPT, 'localStorage.setItem'), 0, 'nothing is written');
  assert.equal(count(lib.SCRIPT, 'localStorage.getItem'), 0, 'nothing is read');
  assert.ok(!/cookie|sessionStorage|indexedDB/.test(lib.SCRIPT.split('\n').filter(l => !l.trim().startsWith('//')).join('\n')), 'no other storage in the code (a comment may name the cookie it avoids)');
  assert.match(lib.SCRIPT, /a\.lang-link/, 'the script handles the other-language link (the section fragment, M5)');
  for (const [f, html] of Object.entries(eightPages())) {
    const scripts = [...html.matchAll(/<script>\n([\s\S]*?)\n<\/script>/g)].map(m => m[1]);
    assert.equal(scripts.length, 1, f + ' has one page script');
    assert.equal(scripts[0], MARK.script.begin + '\n' + lib.SCRIPT + '\n' + MARK.script.end, f + ' carries the shared script between its markers');
    assert.equal(count(html, 'data-lang-set='), 0, f + ' has no switch button');
    assert.equal(count(html, 'class="lang-link"'), 2, f + ': one plain link in the header and one in the footer bar');
  }
  assert.match(read('PRIVACY.md'), /one key/, "PRIVACY.md's one-key sentence is still there");
});

test('each page carries its title in the language of its file: the English file the English title, the Thai file the Thai one, and no switch meta tag is left', () => {
  const en = JSON.parse(read('web-src/i18n/en.json')), th = JSON.parse(read('web-src/i18n/th.json'));
  assert.ok(!lib.SCRIPT.includes('document.title'), 'the script does not rewrite the title (each file has its own)');
  const TEMPLATED = { 'index.html': 'home', 'pricing.html': 'pricing', '404.html': 'notfound', 'status.html': 'status', 'subprocessors.html': 'subprocessors', 'legal.html': 'legal', 'accessibility.html': 'accessibility' };
  for (const [file, group] of Object.entries(TEMPLATED)) {
    assert.ok(read('web/' + file).includes('<title>' + escText(en[group].meta.title) + '</title>'), file + ' carries its English title');
    assert.ok(read('web/th/' + file).includes('<title>' + escText(th[group].meta.title) + '</title>'), 'th/' + file + ' carries its Thai title');
    assert.equal(count(read('web/th/' + file), 'name="kolwen-title-th"'), 0, 'th/' + file + ' carries no switch meta tag');
  }
});

test('with no script a reader gets the page in the language of its file: no rule is needed, and each file declares its own language', () => {
  assert.equal(lib.NOSCRIPT_STYLE, '', 'the noscript block is empty: each file is one language, and the switch is a link');
  for (const [f, html] of Object.entries(eightPages())) {
    const lang = f.startsWith('web/th/') ? 'th' : 'en';
    assert.match(html, new RegExp(`<html lang="${lang}"`), f + ': the document language is the file\'s');
  }
});

// ── the footer's gaps: llms.txt under Code, the switch in the bottom bar, the contact addresses ──────────────────────────────────
const groupOf = (block, heading) => { const cls = ['Contact', 'ติดต่อ'].includes(heading) ? 'fgroup fcontact' : 'fgroup'; const m = new RegExp('<div class="' + cls + '"><p class="fh">' + reEscape(heading) + '</p>(.*?)</div>').exec(block); assert.ok(m, 'group ' + heading); return m[1]; };

test('llms.txt is linked under Code, in both languages, and the file exists', () => {
  for (const [lang, heading] of [['en', 'Code'], ['th', 'โค้ด']]) {
    const code = groupOf(siteFooterHtml({ lang, path: '/' }), heading);
    assert.deepEqual([...code.matchAll(/href="([^"]*)"/g)].map(m => m[1]), ['https://github.com/Kolwen-AI/Kolwen', 'https://huggingface.co/kolwen', 'https://www.npmjs.com/package/kolwen', '/llms.txt'], lang);
    assert.match(code, /<a href="\/llms\.txt">llms\.txt<\/a>/, lang + ': the link text is the file name');
  }
  assert.ok(existsSync(join(ROOT, 'web/llms.txt')), 'the file the footer links is in web/');
});

test("the TH/EN switch is also in the footer's bottom bar, beside the copyright and the unchanged trademark status", () => {
  for (const lang of ['en', 'th']) {
    const b = siteFooterHtml({ lang, path: '/' });
    const bar = b.slice(b.indexOf('<div class="fbar">'));
    assert.match(bar, /<p class="fine">© 2026 Kolwen · (trademark application pending|คำขอจดทะเบียนเครื่องหมายการค้าอยู่ระหว่างรอผลการพิจารณา)<\/p>/, lang + ': the status wording is the one CLAUDE.md fixes');
    assert.equal(count(bar, 'class="lang-link"'), 1, lang + ': the switch link is in the bar');
    assert.equal(count(bar, '<button'), 0, lang + ': no button in the bar');
    assert.ok(bar.indexOf('class="fine"') < bar.indexOf('class="lswitch"'), lang + ': the switch follows the copyright');
    assert.ok(!b.slice(0, b.indexOf('<div class="fbar">')).includes('lang-link'), lang + ': the switch is only in the bar');
  }
});

test('Contact lists info, support, abuse and appeals beside the security.txt, in both languages, each address once and only on kolwen.com', () => {
  for (const [lang, heading] of [['en', 'Contact'], ['th', 'ติดต่อ']]) {
    const contact = groupOf(siteFooterHtml({ lang, path: '/' }), heading);
    assert.deepEqual([...contact.matchAll(/href="([^"]*)"/g)].map(m => m[1]), ['mailto:info@kolwen.com', 'mailto:support@kolwen.com', 'mailto:abuse@kolwen.com', 'mailto:appeals@kolwen.com', 'https://kolwen.com/.well-known/security.txt'], lang);
  }
});

// ── rule 17 lets stand only the switch buttons the shared header and footer render ───────────────────────────────────────────────
// Rule 4 refuses the invisible characters. The one it lets through is the no-break space the Thai typography row puts before the repetition mark (the house typography rule for Thai), and only there.
test('surface-check rule 4 lets a no-break space stand before the Thai repetition mark and refuses it anywhere else', () => {
  const dir = surfaceCopy();
  try {
    const NB = String.fromCharCode(0xa0), MAIYAMOK = String.fromCharCode(0xe46);
    const page = readFileSync(join(dir, 'web/th/pricing.html'), 'utf8');
    assert.ok(page.includes(NB + MAIYAMOK), 'the pricing page has a no-break space before the repetition mark');
    const base = surface(dir);
    assert.equal(base.status, 0, 'and the committed tree passes: ' + base.stdout + base.stderr);
    for (const [what, text] of [['between two English words', readFileSync(join(dir, 'web/pricing.html'), 'utf8').replace('Coming soon', 'Coming' + NB + 'soon')], ['after the repetition mark', page.replace(NB + MAIYAMOK + ' ', NB + MAIYAMOK + NB)]]) {
      const target = what.startsWith('between') ? 'web/pricing.html' : 'web/th/pricing.html';
      writeFileSync(join(dir, target), text);
      const r = surface(dir);
      assert.equal(r.status, 1, what + ': ' + r.stdout + r.stderr);
      assert.ok((r.stdout + r.stderr).includes(target + ': invisible character U+A0'), what);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Rule 4 reads the Unicode classes, not a list: every space separator (Zs) and every default-ignorable code point except the plain space, the one no-break space before ๆ, and the emoji presentation selectors.
test('surface-check rule 4 refuses every other space separator and default-ignorable character, and a no-break space written as an entity, and lets the emoji selectors and the plain space stand', () => {
  const dir = surfaceCopy();
  try {
    const page = readFileSync(join(dir, 'web/pricing.html'), 'utf8');
    for (const [name, cp] of [['narrow no-break space', 0x202f], ['figure space', 0x2007], ['thin space', 0x2009], ['ideographic space', 0x3000], ['word joiner', 0x2060], ['soft hyphen', 0xad], ['Mongolian vowel separator', 0x180e], ['zero width space', 0x200b], ['byte order mark', 0xfeff], ['zero width non-joiner', 0x200c]]) {
      writeFileSync(join(dir, 'web/pricing.html'), page.replace('Coming soon', 'Coming' + String.fromCharCode(cp) + 'soon'));
      const r = surface(dir);
      assert.equal(r.status, 1, name + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, new RegExp('web/pricing\\.html: invisible character U\\+' + cp.toString(16).toUpperCase() + '\\b'), name);
    }
    // with and without the closing semicolon: the HTML decoder reads `&nbsp` and a numeric reference whose digits end at a non-digit as the same no-break space (CodeRabbit 4307106778)
    for (const entity of ['&nbsp;', '&#160;', '&#xA0;', '&nbsp', '&#160', '&#xA0', '&#0160', '&#x00a0', '&#X0A0', '&NonBreakingSpace;', '&nbspx']) {
      writeFileSync(join(dir, 'web/pricing.html'), page.replace('Coming soon', 'Coming' + entity + ' soon'));
      const r = surface(dir);
      assert.equal(r.status, 1, entity + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /web\/pricing\.html: invisible character U\+A0 written as an entity/, entity);
    }
    // a reference that only STARTS with those digits is another character, not a no-break space (U+0640, U+0A01, U+3E80): no finding from this rule
    for (const other of ['&#1600;', '&#xA01;', '&#16000;', '&NBSP;', '&NBSP', '&Nbsp;', '&NonbreakingSpace;', '&nonbreakingspace;']) { // HTML names are case-sensitive: `&NBSP;` is no reference at all (CodeRabbit 4309062069)
      writeFileSync(join(dir, 'web/pricing.html'), page.replace('Coming soon', 'Coming' + other + ' soon'));
      const r = surface(dir);
      assert.doesNotMatch(r.stdout + r.stderr, /written as an entity \(&nbsp;\)/, other + ': ' + r.stdout + r.stderr);
    }
    // Where the reference stands decides whether a browser reads it: in an attribute value a legacy name (no semicolon) followed by a letter, a digit or `=` is NOT decoded (a query string such as
    // ?a=1&nbspx=2 is a URL), while a numeric reference and a name with its semicolon are; a comment and the body of a script or a style are not decoded at all; in text and in a title the legacy name is.
    const inA = value => page.replace('Coming soon', 'Coming soon<a href="/x' + value + '">y</a>');
    const inTitle = value => page.replace('Coming soon', 'Coming soon<span title="' + value + '">y</span>');
    const caught = [['a text node, legacy name then a letter', page.replace('Coming soon', 'Coming&nbspx soon')], ['a text node, legacy name then =', page.replace('Coming soon', 'Coming&nbsp=2 soon')],
      ['an attribute, numeric without a semicolon then a letter', inTitle('a&#160b')], ['an attribute, name with its semicolon', inTitle('a&nbsp;b')], ['an attribute, legacy name then a space', inTitle('a&nbsp b')], ['an attribute, legacy name at the end of the value', inTitle('a&nbsp')],
      ['an attribute, legacy name then a plain character that is no letter', inA('?a=1&nbsp-2')], ['an attribute, hex without a semicolon then a letter', inTitle('a&#xA0g')]];
    const clean = [['an attribute, legacy name then a letter (a query string)', inA('?a=1&nbspx=2')], ['an attribute, legacy name then =', inA('?a=1&nbsp=2')], ['an attribute, legacy name then a digit', inTitle('a&nbsp1')],
      ['a comment', page.replace('Coming soon', 'Coming soon<!-- &nbsp; &#160 &nbsp -->')], ['the body of a script', page.replace('Coming soon', 'Coming soon<script>var s = "&nbsp; &#160";</script>')],
      ['the body of a style', page.replace('Coming soon', 'Coming soon<style>a::after{content:"&nbsp"}</style>')]];
    for (const [what, text] of caught) { writeFileSync(join(dir, 'web/pricing.html'), text); const r = surface(dir); assert.match(r.stdout + r.stderr, /written as an entity \(&nbsp;\)/, what + ': ' + r.stdout + r.stderr); }
    for (const [what, text] of clean) { writeFileSync(join(dir, 'web/pricing.html'), text); const r = surface(dir); assert.doesNotMatch(r.stdout + r.stderr, /written as an entity \(&nbsp;\)/, what + ': ' + r.stdout + r.stderr); }
    for (const [what, text] of [['an emoji presentation selector after a symbol', page.replace('Coming soon', 'Coming' + String.fromCharCode(0x26a0, 0xfe0f) + 'soon')], ['a plain space', page.replace('Coming soon', 'Coming  soon')]]) {
      writeFileSync(join(dir, 'web/pricing.html'), text);
      const r = surface(dir);
      assert.equal(r.status, 0, what + ': ' + r.stdout + r.stderr);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('surface-check rule 4 also refuses U+2800, U+2028 and U+2029, and an invisible character or a no-break space written as a character reference in a page, whichever form it takes', () => {
  const dir = surfaceCopy();
  try {
    const page = readFileSync(join(dir, 'web/pricing.html'), 'utf8');
    const put = text => writeFileSync(join(dir, 'web/pricing.html'), text);
    for (const [name, cp] of [['braille pattern blank', 0x2800], ['line separator', 0x2028], ['paragraph separator', 0x2029]]) {
      put(page.replace('Coming soon', 'Coming' + String.fromCharCode(cp) + 'soon'));
      const r = surface(dir);
      assert.equal(r.status, 1, name + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, new RegExp('web/pricing\\.html: invisible character U\\+' + cp.toString(16).toUpperCase() + '\\b'), name);
    }
    for (const [ref, cp] of [['&#8239;', 0x202f], ['&#x200B;', 0x200b], ['&shy;', 0xad], ['&zwj;', 0x200d], ['&ZeroWidthSpace;', 0x200b], ['&#x2800;', 0x2800]]) {
      put(page.replace('Coming soon', 'Coming' + ref + 'soon'));
      const r = surface(dir);
      assert.equal(r.status, 1, ref + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, new RegExp('web/pricing\\.html: invisible character U\\+' + cp.toString(16).toUpperCase() + ' \\(written as a character reference\\)'), ref);
    }
    for (const ref of ['&NonBreakingSpace;', '&nbsp;']) {
      put(page.replace('Coming soon', 'Coming' + ref + 'soon'));
      const r = surface(dir);
      assert.equal(r.status, 1, ref + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /web\/pricing\.html: invisible character U\+A0 written as an entity/, ref);
      assert.doesNotMatch(r.stdout + r.stderr, /invisible character U\+A0 \(written as a character reference\)/, ref + ' is named once');
    }
    // an ordinary entity is no finding, and a reference rule 4 cannot read is named, never skipped
    put(page.replace('Coming soon', 'Coming &amp; going &lt;soon&gt;'));
    assert.equal(surface(dir).status, 0, 'ordinary character references pass');
    put(page.replace('Coming soon', 'Coming &bogusref; soon'));
    const bogus = surface(dir);
    assert.equal(bogus.status, 1, 'an unknown reference is a finding: ' + bogus.stdout + bogus.stderr);
    assert.match(bogus.stdout + bogus.stderr, /web\/pricing\.html: has a character reference rule 4 cannot read/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// GitHub draws a Markdown file through a renderer that decodes entity references outside code, so a published README can carry an invisible character as `&#x200B;`. Rule 4 reads a Markdown
// file with its code (fenced blocks and inline code spans) and its comments taken out, decodes the TERMINATED references (CommonMark decodes no other: `&nbsp` with no semicolon is text, and so is a
// name it does not know), and refuses what a page refuses.
test('surface-check rule 4 reads the character references of a Markdown file outside its code, as GitHub draws it', () => {
  const dir = surfaceCopy();
  try {
    const readme = readFileSync(join(dir, 'README.md'), 'utf8');
    const put = tail => writeFileSync(join(dir, 'README.md'), readme + '\n\n' + tail + '\n');
    for (const [ref, cp] of [['&#x200B;', 0x200b], ['&#8203;', 0x200b], ['&ZeroWidthSpace;', 0x200b], ['&shy;', 0xad], ['&#8239;', 0x202f], ['&#x2800;', 0x2800]]) {
      put('A' + ref + 'B in a paragraph.');
      const r = surface(dir);
      assert.equal(r.status, 1, ref + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, new RegExp('README\\.md: invisible character U\\+' + cp.toString(16).toUpperCase() + ' \\(written as a character reference\\)'), ref);
    }
    for (const ref of ['&nbsp;', '&NonBreakingSpace;', '&#160;', '&#xA0;']) {
      put('A' + ref + 'B in a paragraph.');
      const r = surface(dir);
      assert.equal(r.status, 1, ref + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /README\.md: invisible character U\+A0 written as an entity/, ref);
    }
    // CodeRabbit 4309797641, PR #58: a backslash makes the character after it literal outside code, so an escaped backtick opens no code span (its prose is still prose) and an
    // escaped ampersand starts no reference; inside a code span a backslash is just a backslash, so it does not hide the closing backtick; an escaped backslash escapes nothing after it
    const BSL = String.fromCharCode(92);
    for (const [what, tail] of [
      ['escaped backticks around a reference', BSL + '`A&#x200B;B' + BSL + '`'],
      ['one escaped backtick before a reference', 'a ' + BSL + '` b &#x200B; c'],
      ['a span closed by a backtick that follows a backslash, then a reference', '`code' + BSL + '` then A&#x200B;B after'],
      ['an escaped backslash before a reference', BSL + BSL + '&#x200B;'],
      ['an escaped backtick that would otherwise open a double-backtick span, then a reference', BSL + '``x`` A&#x200B;B'],
    ]) {
      put(tail);
      const r = surface(dir);
      assert.equal(r.status, 1, what + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /README\.md: invisible character U\+200B \(written as a character reference\)/, what);
    }
    for (const [what, tail] of [
      ['an escaped ampersand before a reference', BSL + '&#x200B;'],
      ['an escaped ampersand before a no-break space', 'A' + BSL + '&nbsp;B'],
      ['an escaped ampersand after a real span', '`x` ' + BSL + '&#x200B;'],
      // the pass is linear: delimiters with no closer, repeated (a run of every length once, 20,000 unclosed comments, 20,000 escaped backticks); the run ends, and nothing in it is a reference
      ['unclosed delimiters in bulk', Array.from({ length: 300 }, (_, k) => '`'.repeat(k + 1) + ' x ').join('') + '\n\n' + '<!-- a '.repeat(20000) + '\n\n' + (BSL + '` ').repeat(20000)],
    ]) {
      put(tail);
      const r = surface(dir);
      assert.equal(r.status, 0, what + ': ' + r.stdout + r.stderr);
    }
    // a reference inside code is shown as typed, and a reference GitHub does not decode is text: all clean
    for (const [what, tail] of [
      ['an inline code span', 'Write `A&#x200B;B` and ``C&nbsp;D`` to show them.'],
      ['a fenced block', '```html\nA&#x200B;B &nbsp; C\n```'],
      ['a tilde fence', '~~~\nA&ZeroWidthSpace;B\n~~~'],
      ['a comment', '<!-- A&#x200B;B -->'],
      ['ordinary references', 'Fish &amp; chips, 1 &lt; 2, &copy; 2026, &#35; and &#x41;.'],
      ['a reference with no semicolon', 'A&nbsp B and C&#x200B D are text, not references.'],
      ['a name no table holds', 'A &bogusref; B stays as typed.'],
    ]) {
      put(tail);
      const r = surface(dir);
      assert.equal(r.status, 0, what + ': ' + r.stdout + r.stderr);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('surface-check rule 17 allows no live button: the switch is a link, so a button in main, the header or the footer is refused', () => {
  const dir = surfaceCopy();
  try {
    const base = surface(dir);
    assert.equal(base.status, 0, 'the committed tree passes: ' + base.stdout + base.stderr);
    const page = join(dir, 'web/th/pricing.html'), real = readFileSync(page, 'utf8');
    assert.ok(real.includes('<a class="lang-link" href="/pricing" lang="en" hreflang="en">'), 'the Thai page holds its plain switch link to the English address');
    assert.ok(!/<button(?![^>]*\sdisabled)/.test(real), 'every button on the page is a disabled buy button, which rule 17 allows');
    // The page's main element, as the renderer writes it (id and tabindex for the skip link's target): the cases insert their markup right after it.
    const MAIN_OPEN = '<main id="main" tabindex="-1">';
    const cases = [
      ['a buy button in main', x => x.replace(MAIN_OPEN, () => MAIN_OPEN + '<button type="button">Buy now</button>')],
      ['a button in the header block', x => x.replace(MARK.header.begin, () => MARK.header.begin + '\n<button type="button">Buy now</button>')],
      ['a button in the footer block', x => x.replace(MARK.footer.begin, () => MARK.footer.begin + '\n<button type="button">Buy</button>')],
      ['a switch-looking button in main', x => x.replace(MAIN_OPEN, () => MAIN_OPEN + '<button type="button" data-lang-set="en">English</button>')],
    ];
    for (const [what, fn] of cases) {
      const y = fn(real);
      assert.notEqual(y, real, what + ': the page changed');
      writeFileSync(page, y);
      const r = surface(dir);
      assert.equal(r.status, 1, what + '\n' + r.stdout + r.stderr);
      assert.match(r.stdout + r.stderr, /web\/th\/pricing\.html: line \d+: has a button that is not disabled/, what);
    }
    writeFileSync(page, real);
    assert.equal(surface(dir).status, 0, 'back to the committed page it passes again');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the switch is a link: focus and the section fragment are measured in the render check, not here ─────────────────────
// The old tests pressed a switch button and read which block took focus. The scheme has no button to press: the switch is an <a> with its own
// address, so Tab reaches it, Enter follows it and the page script adds the section fragment. rendered-check.mjs measures all three (keys, m5).

// ── WCAG 2.2 SC 1.4.3: every footer text colour against the background it sits on, at least 4.5:1 ──────────
// The footer takes its page's colour at full strength (no opacity anywhere in FOOTER_CSS) and hover does not change the colour, so what is
// measured is the colour each page gives the footer. WCAG 2.x relative luminance and contrast ratio.
const lin = c => { const v = c / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (fg, a, bg) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
// The page's own style blocks, without the layout tokens block (which holds the reading theme's colours for BOTH schemes: they are measured below, from the palette).
function css(html) { return (html.match(/<style>[\s\S]*?<\/style>/g) || []).join('\n').replace(/\/\* site-tokens-css:begin \*\/[\s\S]*?\/\* site-tokens-css:end \*\//, ''); }
const varIn = (text, name) => { const m = new RegExp('--' + name + ':(#[0-9a-fA-F]{6})').exec(text); assert.ok(m, 'var --' + name); return rgb(m[1]); };

// The one allowed divergence (the head's ruling, 2026-11-16): the skip link draws over the page content when it is focused, so it names its own ground and its
// text colour, the body's own pair (--txt on --bg). Only a rule whose selector is .skip (or .skip:focus) may set those two values. Every other header rule is
// held to inherit for its colour, and to transparent, inherit or none for its background.
const SKIP_SELECTOR = /^\.skip(:focus)?$/;
// The one other background: the footer box's strip of layered rock. It sits in the box's own top padding, above the text, and sets no colour.
const STRIP = 'url(/footer-strata.svg) 50% 0/max(100%,2400px) auto no-repeat';
function headerColourViolations(css) {
  const out = [];
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selector = m[1].trim(), body = m[2];
    for (const d of body.matchAll(/(?:^|;)\s*(color|background(?:-color)?):([^;]*)/g)) {
      const prop = d[1], value = d[2];
      const plain = prop === 'color' ? value === 'inherit' : ['transparent', 'inherit', 'none'].includes(value);
      const skipOwn = SKIP_SELECTOR.test(selector) && (prop === 'color' ? value === 'var(--txt)' : value === 'var(--bg)');
      const strip = selector === '.site-footer' && prop === 'background' && value === STRIP;
      if (!plain && !skipOwn && !strip) out.push(selector + ' sets ' + prop + ':' + value);
    }
  }
  return out;
}
// A browser that does not know :focus-visible drops every rule that names it; the skip link must still show when it takes the focus.
test('every page shows its skip link on focus in a browser that does not know :focus-visible', () => {
  const files = readdirSync(join(ROOT, 'web'), { recursive: true }).map(f => String(f).replaceAll('\\', '/')).filter(f => f.endsWith('.html'));
  assert.ok(files.length >= 22, 'the pages were not listed');
  for (const f of files) {
    const known = readFileSync(join(ROOT, 'web', f), 'utf8').replace(/[^{}>]*:focus-visible[^{}]*\{[^{}]*\}/g, '');
    if (known.includes('class="skip"')) assert.match(known, /\.skip:focus\{clip-path:none;/, f);
  }
});
test('the footer and header css have no opacity and no hover colour, so no text is dimmed below its page colour', () => {
  for (const [name, rules] of [['footer', FOOTER_CSS], ['header', HEADER_CSS]]) {
    assert.ok(!/opacity/.test(rules), 'no opacity in the ' + name + ' rules');
    assert.deepEqual(headerColourViolations(rules), [], 'the only colour a ' + name + ' rule sets is inherit, except the skip link\'s own pair');
    assert.ok(!/:hover\{[^}]*color/.test(rules), name + ': hover does not change the colour (it underlines)');
  }
});
test('the colour check is not vacuous: a header rule that sets a colour, or a skip rule with another colour, is a violation', () => {
  assert.deepEqual(headerColourViolations(HEADER_CSS + '\n.site-header nav{color:var(--txt)}'), ['.site-header nav sets color:var(--txt)']);
  assert.deepEqual(headerColourViolations(HEADER_CSS + '\n.skip{color:var(--quiet)}'), ['.skip sets color:var(--quiet)']);
  assert.deepEqual(headerColourViolations('.site-footer a{background:' + STRIP + '}'), ['.site-footer a sets background:' + STRIP]);
  assert.deepEqual(headerColourViolations('.site-footer{background:var(--bg)}'), ['.site-footer sets background:var(--bg)']);
});

test('every footer text colour measures at least 4.5:1 on every page background (dark pages with the brightest gradient point, the 404 page in both colour schemes)', () => {
  const { pages } = renderPages(inputs());
  // The dark pages with a gradient are the two default pages that have one. The four prose pages take the reading theme (a solid ground, light or dark by the device): their footer and header
  // colours are the palette's quiet and txt on its bg, in each scheme, and the page must say it is a prose page.
  const dark = { 'web/index.html': read('web/index.html'), 'web/pricing.html': read('web/pricing.html') };
  const rows = [];
  for (const [file, html] of Object.entries(pages)) {
    assert.match(html, new RegExp('<html lang="' + (file.startsWith('web/th/') ? 'th' : 'en') + '" data-job="prose">'), file + ': a prose page');
    for (const scheme of ['light', 'dark']) {
      const p = READING[scheme];
      rows.push([`${file} footer (${scheme} scheme)`, ratio(rgb(p.quiet), rgb(p.bg))], [`${file} header (${scheme} scheme)`, ratio(rgb(p.txt), rgb(p.bg))]);
    }
  }
  for (const [file, html] of Object.entries(dark)) {
    const c = css(html);
    assert.match(c, /footer\{[^}]*color:var\(--quiet\)/, file + ': the footer takes --quiet');
    const text = varIn(c, 'quiet'), bg = varIn(c, 'bg');
    const g = /radial-gradient\(circle at [^,]+,rgba\((\d+),(\d+),(\d+),([.\d]+)\)/.exec(c);
    assert.ok(g, file + ': the body gradient');
    const peak = mix([+g[1], +g[2], +g[3]], +g[4], bg);
    rows.push([file + ' footer (base)', ratio(text, bg)], [file + ' footer (gradient peak)', ratio(text, peak)]);
    // The header takes the page's body colour (--txt): its links, the Kolwen name and the switch buttons inherit it, and hover and the pressed state change no colour.
    assert.match(c, /body\{[^}]*color:var\(--txt\)/, file + ': the body colour is --txt');
    const head = varIn(c, 'txt');
    rows.push([file + ' header (base)', ratio(head, bg)], [file + ' header (gradient peak)', ratio(head, peak)]);
  }
  const nf = css(read('web/404.html'));
  const light = { ink: varIn(nf.split('@media')[0], 'ink'), bg: varIn(nf.split('@media')[0], 'bg') };
  const darkM = /@media \(prefers-color-scheme:dark\)\{:root\{([^}]*)\}/.exec(nf);
  assert.ok(darkM, '404 dark scheme');
  // On the 404 page a footer link inherits the body colour (--ink) and a footer paragraph (the group labels and the copyright) takes the page's own p rule (--dim).
  assert.match(nf, /color:var\(--ink\)/, '404: the body colour, which a footer link inherits, is --ink');
  assert.match(nf, /(^|\n)p\{[^}]*color:var\(--dim\)/, '404: a paragraph takes --dim');
  const dimLight = varIn(nf.split('@media')[0], 'dim'), dimDark = varIn(darkM[1], 'dim'), bgDark = varIn(darkM[1], 'bg');
  rows.push(['web/404.html link (light)', ratio(light.ink, light.bg)], ['web/404.html label and copyright (light)', ratio(dimLight, light.bg)],
    ['web/404.html link (dark)', ratio(varIn(darkM[1], 'ink'), bgDark)], ['web/404.html label and copyright (dark)', ratio(dimDark, bgDark)]);
  if (process.env.PRINT_CONTRAST) for (const [name, r] of rows) console.log('CONTRAST ' + r.toFixed(2) + ':1 ' + name);
  for (const [name, r] of rows) assert.ok(r >= 4.5, name + ' measures ' + r.toFixed(2) + ':1');
  assert.ok(rows.length >= 23, 'the sample covers nine pages, two backgrounds on the dark ones, and the 404 page in two schemes for its links and for its paragraphs');
});

// ── the controller name slot (the privacy page alone names the data controller, the brand Kolwen with the owner's own name) ─────────────────────────────────────────────────────────
// The NAME is not in this repository yet: legal/controller.json holds an empty name, PRIVACY.md carries no slot, and the build is green. The slot ({{controller-name}}) is placed into PRIVACY.md by one
// line when the name arrives; until then these tests carry a stand-in slot through the same render. The names below are made up for the tests and are nobody's.
const SLOT = slotLib.SLOT;
const EMPTY_NAME = { schema: 1, name: '' };
const NAME_EN = 'Kolwen (Test Person)', NAME_TH = 'Kolwen (ผู้ทดสอบ ตัวอย่าง)';
const withSlot = privacy => privacy.replace(/\s*$/, '\n') + '\nThe controller of this notice is ' + SLOT + '.\n';

test('the controller record holds exactly schema and name, and a name is plain text of one line: no markup, no template, no line break', () => {
  for (const ok of [EMPTY_NAME, { schema: 1, name: NAME_EN }, { schema: 1, name: NAME_TH }]) assert.deepEqual(slotLib.validateController(ok), [], JSON.stringify(ok));
  const bad = [{ schema: 1 }, { schema: 1, name: '', extra: 1 }, { schema: 2, name: '' }, { schema: 1, name: 5 }, null, [],
    { schema: 1, name: 'A\nB' }, { schema: 1, name: '<b>A</b>' }, { schema: 1, name: 'A ' + SLOT }, { schema: 1, name: '*A*' }, { schema: 1, name: '[A](x)' }, { schema: 1, name: 'A'.repeat(121) },
    { schema: 1, name: 'A' + String.fromCharCode(92) + 'B' }, { schema: 1, name: 'A' + String.fromCharCode(34) + 'B' }, { schema: 1, name: ' A' }, { schema: 1, name: 'A&amp;B' }];
  for (const rec of bad) assert.ok(slotLib.validateController(rec).length > 0, 'refused: ' + JSON.stringify(rec));
});

test('today: PRIVACY.md carries no slot, an empty record builds green, and the record changes no page', () => {
  assert.ok(!read('PRIVACY.md').includes(SLOT), 'the slot is not placed yet');
  assert.deepEqual(JSON.parse(read(slotLib.CONTROLLER_FILE)), EMPTY_NAME, 'no name in the record yet');
  const a = renderPages({ ...inputs(), controller: EMPTY_NAME }), b = renderPages(inputs());
  assert.deepEqual(a.problems, []);
  assert.deepEqual(a.pages, b.pages);
});

test('the slot with an empty or missing name fails loud, and no page carries a placeholder', () => {
  for (const controller of [EMPTY_NAME, undefined]) {
    const r = renderPages({ ...inputs(), privacy: withSlot(read('PRIVACY.md')), ...(controller ? { controller } : {}) });
    assert.ok(r.problems.some(p => /^PRIVACY\.md carries the controller name slot .* holds no name/.test(p) && p.includes('legal/controller.json')), r.problems.join(' | '));
    for (const [file, html] of Object.entries(r.pages)) assert.ok(!html.includes('controller-name'), file + ' carries the slot');
  }
});

test('a value renders on the privacy page only, in both languages, and an invalid record is a problem even when no slot is placed', () => {
  for (const name of [NAME_EN, NAME_TH]) {
    const r = renderPages({ ...inputs(), privacy: withSlot(read('PRIVACY.md')), controller: { schema: 1, name } });
    assert.deepEqual(r.problems, [], name);
    const privacy = r.pages['web/privacy.html'];
    assert.ok(docEn(privacy).includes(escText(name)), name + ': English document');
    assert.ok(docEn(r.pages['web/th/privacy.html']).includes(escText(name)), name + ': Thai document');
    assert.ok(!privacy.includes('controller-name'));
    for (const [file, html] of Object.entries(r.pages)) if (file !== 'web/privacy.html' && file !== 'web/th/privacy.html') assert.ok(!html.includes(escText(name)), file + ' names the controller');
  }
  const bad = renderPages({ ...inputs(), controller: { schema: 1, name: '<b>x</b>' } });
  assert.ok(bad.problems.some(p => p.startsWith('legal/controller.json:')), bad.problems.join(' | '));
});

// A misspelt slot was read as an unset placeholder and HELD the passage, so the controller sentence vanished from the page with the build green. In PRIVACY.md a token that reads as the slot
// (case and white space folded) but is not the exact slot now fails the build, naming the token; any other unknown token keeps the hold.
test('a misspelt controller slot in PRIVACY.md fails the build, naming the token, with a name or without one; another unknown token keeps the hold', () => {
  const near = ['{{ controller-name }}', '{{Controller-Name}}', '{{CONTROLLER-NAME}}', '{{controller-name }}', '{{\tcontroller-name\t}}'];
  for (const token of near) for (const controller of [EMPTY_NAME, { schema: 1, name: NAME_EN }]) {
    const r = renderPages({ ...inputs(), privacy: read('PRIVACY.md').replace(/\s*$/, '\n') + '\nThe controller of this notice is ' + token + ' and ZQXJ marker.\n', controller });
    const hit = r.problems.find(p => p.startsWith('PRIVACY.md carries the token ' + JSON.stringify(token)));
    assert.ok(hit && /reads as the controller name slot .* is not the exact slot \{\{controller-name\}\}/.test(hit), JSON.stringify(token) + ' ' + JSON.stringify(controller) + ': ' + r.problems.join(' | '));
  }
  const other = renderPages({ ...inputs(), privacy: read('PRIVACY.md').replace(/\s*$/, '\n') + '\nAn unrelated {{some-other-token}} ZQXJ marker.\n', controller: EMPTY_NAME });
  assert.ok(!other.problems.some(p => /controller/i.test(p)), 'another unknown token is not a controller problem: ' + other.problems.join(' | '));
  assert.ok(!other.pages['web/privacy.html'].includes('ZQXJ'), 'and it keeps the hold: the passage is held, not shown');
  assert.deepEqual(slotLib.nearSlotTokens('a {{ controller-name }} b {{controller-name}} c {{x}} {{Controller-Name}}'), ['{{ controller-name }}', '{{Controller-Name}}'], 'the exact slot and other tokens are not near misses');
});

test('a misspelt controller slot fails the CLI build with exit 1 and the token in the message', () => {
  const dir = copyTree();
  try {
    edit(dir, 'PRIVACY.md', s => s.replace(/\s*$/, '\n') + '\nThe controller of this notice is {{ controller-name }}.\n');
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL PRIVACY\.md carries the token "\{\{ controller-name \}\}"/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('every other source refuses the slot, with a value or without one', () => {
  for (const [key, file] of [['terms', 'TERMS.md'], ['clause', 'legal/thai-7day-clause.md'], ['changelog', 'CHANGELOG.md']]) {
    for (const controller of [EMPTY_NAME, { schema: 1, name: NAME_EN }]) {
      const i = inputs();
      const r = renderPages({ ...i, [key]: i[key] + '\n\nThe controller is ' + SLOT + '.\n', controller });
      assert.ok(r.problems.some(p => p.startsWith(file + ':') && /belongs to PRIVACY\.md only/.test(p)), file + ' ' + JSON.stringify(controller) + ': ' + r.problems.join(' | '));
    }
  }
  assert.equal(slotLib.slotProblems('web-src/pages/home.html', 'a ' + SLOT + ' b').length, 1);
  assert.deepEqual(slotLib.slotProblems('web-src/pages/home.html', 'plain'), []);
});

test('a site template that carries the slot fails the build (home, pricing, the 404 page and the status page each)', () => {
  for (const page of ['home', 'pricing', 'notfound', 'status', 'subprocessors', 'accessibility', 'legal']) {
    const dir = copyTree();
    try {
      edit(dir, `web-src/pages/${page}.html`, s => s.replace('</main>', `<p>${SLOT}</p></main>`));
      const r = check(dir);
      assert.equal(r.status, 1, page + ': ' + r.stdout + r.stderr);
      assert.match(r.stdout, new RegExp(`FAIL web-src/pages/${page}\\.html: the controller name slot \\{\\{controller-name\\}\\} belongs to PRIVACY\\.md only`));
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
});

// The (b) half: a person's name on the privacy page trips no gate, and nothing was loosened to let it through. No gate reads a personal name today (a name has no pattern, so the rule "no personal data in
// this repository" is prose); what is proven here is that the name reaches the page through the one source, that every gate that reads the tree passes with it in place, in English and Thai, and that the gates
// still bite beside it (a kitchen path planted in another file fails the same run).
test('a person name on the privacy page: surface-check, the secret gate, the page weight, the page check and the font coverage all pass, and the gates still refuse what they refused', () => {
  const dir = surfaceCopy(), env = childEnv(dir);
  const run = (script, ...args) => spawnSync(process.execPath, ['--max-old-space-size=2048', join(dir, 'scripts', script), ...args], { encoding: 'utf8', timeout: 120000, cwd: dir, env });
  try {
    for (const name of [NAME_EN, NAME_TH]) {
      writeFileSync(join(dir, 'legal/controller.json'), JSON.stringify({ schema: 1, name }, null, 2) + '\n');
      edit(dir, 'PRIVACY.md', s => (s.includes(SLOT) ? s : withSlot(s)));
      const w = run('legal-pages.mjs', '--write');
      assert.equal(w.status, 0, name + ' --write: ' + w.stdout + w.stderr);
      assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env, timeout: 60000 }).status, 0);
      for (const [script, args] of [['legal-pages.mjs', ['--check']], ['surface-check.mjs', []], ['secret-gate.mjs', []], ['page-weight.mjs', []]]) {
        const r = run(script, ...args);
        assert.equal(r.status, 0, `${name}: ${script} ${args.join(' ')}: ${r.stdout}${r.stderr}`);
      }
      assert.deepEqual(fontCoverage.coverageGaps(join(dir, 'web')), [], name + ': the fonts cover every character the pages render');
    }
    edit(dir, 'README.md', s => s + '\nsee ' + 'scratch' + 'pad/notes for the plan\n'); // the pieces are joined here so that this file itself holds no kitchen path for the gate to read
    assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env, timeout: 60000 }).status, 0);
    const kitchen = run('surface-check.mjs');
    assert.equal(kitchen.status, 1, 'a kitchen path is still refused with the name in place: ' + kitchen.stdout + kitchen.stderr);
    assert.match(kitchen.stdout + kitchen.stderr, /internal path or private-repo reference/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the <style> inside a shipped SVG is admitted by hash, as a page's is ──
// An SVG served as a document, or drawn by an <img> in a browser that applies the SVG response's own policy, carries its own <style>. The site policy
// refuses it unless its hash is in style-src, so the generator and surface-check rule 13 hash the <style> of every SVG under web/, as they do a page's.
const svgStyleHash = dir => "'sha256-" + createHash('sha256').update(/<style>([\s\S]*?)<\/style>/.exec(readFileSync(join(dir, 'web/band-404.svg'), 'utf8'))[1], 'utf8').digest('base64') + "'";

test('--check fails when the SVG style hash is missing from _headers, names the SVG, and --write restores it', () => {
  const dir = copyTree();
  try {
    const h = svgStyleHash(dir);
    edit(dir, 'web/_headers', t => t.replace(' ' + h, ''));
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, /FAIL web\/_headers style-src does not admit sha256-.*\(the <style> block of web\/band-404\.svg\)/);
    assert.equal(check(dir, '--write').status, 0);
    assert.equal(check(dir).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('an edited SVG style makes its old hash stale: --check names the old hash and the SVG, and --write moves the hash to the new bytes', () => {
  const dir = copyTree();
  try {
    const old = svgStyleHash(dir);
    edit(dir, 'web/band-404.svg', s => s.replace('fill:#fbfaf8', 'fill:#fbfaf9'));
    assert.notEqual(svgStyleHash(dir), old);
    const r = check(dir);
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp('FAIL web/_headers style-src admits ' + reEscape(old.slice(1, -1))));
    assert.match(r.stdout, /FAIL web\/_headers style-src does not admit sha256-.*\(the <style> block of web\/band-404\.svg\)/);
    assert.equal(check(dir, '--write').status, 0);
    assert.equal(check(dir).status, 0);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('surface-check rule 13 hashes the <style> of a shipped SVG: a policy without its hash fails, and the policy with it passes', () => {
  const dir = surfaceCopy();
  try {
    const real = readFileSync(join(dir, 'web/_headers'), 'utf8');
    const h = svgStyleHash(dir);
    const put = text => writeFileSync(join(dir, 'web/_headers'), text);
    put(real.replace(' ' + h, ''));
    const a = surface(dir);
    assert.equal(a.status, 1, 'a policy without the SVG style hash fails rule 13: ' + a.stdout + a.stderr);
    assert.match(a.stdout + a.stderr, new RegExp('style-src does not admit the inline style whose hash is ' + reEscape(h)));
    put(real);
    const b = surface(dir);
    assert.equal(b.status, 0, 'the committed policy passes: ' + b.stdout + b.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// surfaceCopy removes the folder it made when a listed file cannot be read, and the read error comes back to the caller.
test('surfaceCopy removes the folder it made when a listed file cannot be read, and throws that read error', () => {
  const own = mkdtempSync(join(tmpdir(), 'surface-own-'));
  const saved = { TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
  try {
    for (const k of Object.keys(saved)) process.env[k] = own;
    assert.throws(() => surfaceCopy(['no/such/file.txt']), /ENOENT/);
    assert.deepEqual(readdirSync(own), [], 'no folder is left in the temp folder');
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    rmSync(own, { recursive: true, force: true });
  }
});

test('the home page names its four places in its structured data, in both languages', () => {
  for (const f of ['web/index.html', 'web/th/index.html']) {
    const m = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(read(f));
    assert.ok(m, f + ' carries its structured data');
    assert.deepEqual(JSON.parse(m[1]).sameAs, ['https://github.com/Kolwen-AI/Kolwen', 'https://huggingface.co/kolwen', 'https://www.npmjs.com/package/kolwen', 'https://pypi.org/project/kolwen/'], f);
  }
});

// The Worker mails when the result changes, or when it cannot know what it last told. The privacy notice says so in both languages.
test('the privacy page says when the alert mail is sent', () => {
  const en = 'the Worker tries to mail Kolwen when the result of its checks changes, or when it cannot know what it last told Kolwen.';
  const th = 'Worker พยายามส่งอีเมลถึง Kolwen เมื่อผลการตรวจเปลี่ยน หรือเมื่อ Worker ไม่อาจรู้ได้ว่าครั้งล่าสุดแจ้ง Kolwen ไว้อย่างไร';
  assert.ok(readFileSync(join(ROOT, 'PRIVACY.md'), 'utf8').includes(en), 'PRIVACY.md');
  assert.ok(readFileSync(join(ROOT, 'web/privacy.html'), 'utf8').includes(en), 'web/privacy.html');
  assert.ok(readFileSync(join(ROOT, 'web/th/privacy.html'), 'utf8').includes(th), 'web/th/privacy.html');
});

// Each legal page shows the day its text last changed and links the public history of its source file. The date is the page's own lastmod in the sitemap record (never typed here),
// written the way the site writes a date: day, month name, year, with the Buddhist-era year in Thai.
const VERSIONS_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const VERSIONS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const VERSIONS_TH = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const versionsDate = (iso, lang) => { const [y, m, d] = iso.split('-').map(Number); return lang === 'th' ? `${d} ${VERSIONS_TH[m - 1]} ${y + 543}` : `${d} ${VERSIONS_EN[m - 1]} ${y}`; };
test('each legal page shows its last-changed date from the sitemap record and links the history of its own built page, in both languages', () => {
  const record = JSON.parse(readFileSync(join(VERSIONS_ROOT, 'scripts/lib/sitemap-content.json'), 'utf8'));
  const base = 'https://github.com/Kolwen-AI/Kolwen/commits/main/';
  for (const name of ['terms', 'refund', 'privacy']) {
    for (const lang of ['en', 'th']) {
      const source = 'web/' + (lang === 'th' ? 'th/' : '') + name + '.html';
      const url = 'https://kolwen.com' + (lang === 'th' ? '/th' : '') + '/' + name;
      const html = readFileSync(join(VERSIONS_ROOT, 'web', lang === 'th' ? 'th' : '', name + '.html'), 'utf8');
      const lines = [...html.matchAll(/<p class="fine" data-page-versions>([\s\S]*?)<\/p>/g)].map(m => m[1]);
      assert.equal(lines.length, 1, `${lang}/${name}: one last-changed line`);
      const label = lang === 'th' ? 'แก้ไขล่าสุด:' : 'Last changed:', link = lang === 'th' ? 'ฉบับก่อนหน้า' : 'Earlier versions';
      assert.equal(lines[0], `${label} ${versionsDate(record[url].lastmod, lang)} · <a href="${base}${source}">${link}</a>`, `${lang}/${name}`);
    }
  }
  const changelog = readFileSync(join(VERSIONS_ROOT, 'web/changelog.html'), 'utf8');
  assert.ok(!changelog.includes('data-page-versions'), 'the changelog page is not one of the three legal pages and carries no such line');
});

// The marker is the legal pages' alone: the sitemap hash skips a paragraph that carries it on ANY page, so no other built page may carry it.
test('no built page other than the six legal pages carries data-page-versions', () => {
  const legal = new Set(['terms', 'refund', 'privacy'].flatMap(n => ['web/' + n + '.html', 'web/th/' + n + '.html']));
  const walk = dir => readdirSync(join(VERSIONS_ROOT, dir), { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(dir + '/' + e.name) : [dir + '/' + e.name]);
  const carriers = walk('web').filter(f => /\.(html|xml|txt|json|svg)$/.test(f) && readFileSync(join(VERSIONS_ROOT, f), 'utf8').includes('data-page-versions'));
  assert.deepEqual(carriers.sort(), [...legal].sort());
});

test('a language the site does not have yet gets its own file and address, never those of the English page', () => {
  assert.equal(fileOf('web/terms.html', 'qtz'), 'web/qtz/terms.html');
  assert.deepEqual(['/', '/terms'].map(p => urlOf(p, 'qtz')), ['/qtz/', '/qtz/terms']);
});

test('a page in a language other than English links the pages of its own language, never the Thai ones', () => {
  const html = '<a class="lang-link" href="/terms">English</a><a href="/">x</a><a href="/terms">x</a><a href="/top-up">x</a>';
  for (const lang of ['th', 'qtz']) assert.equal(localizeLinks(html, lang), `<a class="lang-link" href="/terms">English</a><a href="/${lang}/">x</a><a href="/${lang}/terms">x</a><a href="/top-up">x</a>`);
});

// ── the languages these rules have words for (scripts/lib/language-words.mjs) ──
test('every language of the site has its words in the rules of this file', () => {
  needWords({
    'the section ids of a page': ['en', 'th'],
    'no passage of a legal source is dropped': ['en', 'th'],
    'the link to the subprocessors page': ['en', 'th'],
    'the footer links, in order': { en: LINKS, th: THAI_LINKS },
    'the accessibility link in the footer': ['en', 'th'],
    'every passage of the changelog': ['en', 'th'],
    'a passage in another script on the changelog': ['en', 'th'],
    'the line on the language of the changelog': ['en', 'th'],
    'the template pages: header, footer, script and document language': ['en', 'th'],
    'no Dashboard and no Sign in': ['en', 'th'],
    'the registration slot': ['en', 'th'],
    'the title of a page': ['en', 'th'],
    'llms.txt under Code': ['en', 'th'],
    'the trademark status': ['en', 'th'],
    'the contact addresses': ['en', 'th'],
    'the structured data of the home page': ['en', 'th'],
    'the alert mail sentence': ['en', 'th'],
    'the last-changed line of a legal page': { en: VERSIONS_EN, th: VERSIONS_TH },
  });
});

// A bullet moves when another is laid beside it, so a pointer by place goes wrong without a word changing.
test('no sentence of the Terms points to a neighbouring bullet by its place', () => {
  const byPlace = /\b(?:next|previous|preceding|following)\s+(?:\w+\s+){0,2}(?:bullet|paragraph|clause)s?\b|\b(?:bullets?|paragraphs?|clauses?)\s+(?:\w+\s+){0,2}(?:above|below)\b|(?:ข้อ|ย่อหน้า)(?:ที่)?(?:อยู่)?(?:ถัดไป|ก่อนหน้า|ข้างต้น|ด้านล่าง|ด้านบน)/g;
  for (const p of ['the bullet immediately below', 'the bullet just above', 'the next two bullets', 'ข้อที่อยู่ด้านล่าง', 'ย่อหน้าที่อยู่ถัดไป']) assert.notEqual(p.match(byPlace), null, p);
  assert.equal(read('TERMS.md').match(byPlace), null);
});

// The list on /legal against the footer's "Legal" group of the same page: the footer is written from one list in scripts/lib/legal-render.mjs, so no third one is kept here.
test('the list on /legal names the legal pages the footer links, in both languages, and each is a page the site ships', () => {
  for (const prefix of ['', '/th']) {
    const html = readFileSync(join(ROOT, `web${prefix}/legal.html`), 'utf8');
    const hrefs = s => [...s.matchAll(/<a href="(\/[^"]*)"/g)].map(m => m[1]);
    const listed = hrefs(html.slice(html.indexOf('<main'), html.indexOf('</main>')));
    const footer = [...html.matchAll(/<div class="fgroup">.*?<\/div>/g)].map(m => hrefs(m[0])).find(g => g.includes(`${prefix}/terms`)) ?? [];
    assert.deepEqual(listed, footer, `web${prefix}/legal.html`);
    for (const href of listed) assert.ok(existsSync(join(ROOT, `web${href}.html`)), href + ' is listed and not shipped');
  }
});

// Runs fn on a copy of the tree, with the named files changed first: null takes one away, a function edits it, a text replaces it.
const inCopy = (files, fn) => { const dir = copyTree(); try { for (const [f, v] of Object.entries(files)) { if (v === null) rmSync(join(dir, f), { recursive: true }); else edit(dir, f, typeof v === 'function' ? v : () => v); } return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); } };
const TAIL = ' (run node scripts/legal-pages.mjs --write)';

test('the CLI takes one flag, and a library or a source it cannot use is one line, exit 1, and nothing else', () => {
  const usage = 'usage: node scripts/legal-pages.mjs [--write | --check]   (--help prints this; no other flag is accepted)\n';
  inCopy({}, dir => {
    for (const args of [['--check', '--write'], ['--nope']]) { const r = check(dir, ...args); assert.deepEqual([r.status, r.stdout, r.stderr], [2, '', 'unknown argument: ' + args.join(' ') + '\n' + usage]); }
    for (const flag of ['-h', '--help']) { const r = check(dir, flag); assert.deepEqual([r.status, r.stdout, r.stderr], [0, usage, '']); }
  });
  for (const name of ['amount-picker', 'legal-render', 'page-sync']) for (const [text, why] of [['throw new Error("planted");\n', 'import failed'], ['throw Object.assign(new Error("planted"), { code: "EPLANTED" });\n', 'EPLANTED']]) inCopy({ ['scripts/lib/' + name + '.mjs']: text }, dir => {
    const r = check(dir); assert.deepEqual([r.status, r.stdout, r.stderr], [1, '', 'FAIL scripts/lib/' + name + '.mjs could not be loaded (' + why + '); restore it from the repository\n'], name);
  });
  for (const [f, v, why] of [['TERMS.md', null, /^FAIL a source could not be read: ENOENT\n$/], ['legal/controller.json', '{', /^FAIL a source could not be read: Expected property name [^\n]*\n$/]]) inCopy({ [f]: v }, dir => {
    const r = check(dir); assert.deepEqual([r.status, r.stdout], [1, '']); assert.match(r.stderr, why);
  });
});

test('--write says what it did to web/_headers, and writes nothing when that file or a switched-off page is in its way', () => {
  const page = 'web/terms.html', drift = { [page]: s => s + 'x' }, kept = (dir, r, said) => { assert.equal(r.status, 1, r.stdout + r.stderr); assert.equal(r.stderr, said); assert.ok(readFileSync(join(dir, page), 'utf8').endsWith('x')); assert.doesNotMatch(r.stdout, /^wrote /m); };
  inCopy({ ...drift, 'web/_headers': null }, dir => kept(dir, check(dir, '--write'), 'FAIL web/_headers is missing, so its style-src hashes could not be updated\nnothing was written\n'));
  inCopy({ ...drift, 'web/_headers': s => s.replace(/; script-src [^;\n]*/, '') }, dir => kept(dir, check(dir, '--write'), 'FAIL web/_headers its Content-Security-Policy has no script-src directive\nnothing was written\n'));
  inCopy({ 'web/_headers': s => s.replace(/(; style-src [^;\n]*?) 'sha256-[^']*'/, '$1') }, dir => { const r = check(dir, '--write'); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /^wrote web\/_headers \(style-src: 0 replaced, 0 removed, 1 added; script-src: 0 replaced, 0 removed, 0 added\)$/m); assert.equal(check(dir).status, 0); });
  for (const files of [['web/top-up.html'], ['web/top-up.html', 'web/th/top-up.html']]) inCopy(drift, dir => {
    for (const f of files) mkdirSync(join(dir, f)); const r = check(dir, '--write');
    kept(dir, r, files.map(f => 'FAIL ' + f + ': ERR_FS_EISDIR\n').join('') + (files.length === 1 ? '1 removal failed' : '2 removals failed') + '; nothing was written\n');
  });
});

test('--check names each file that is gone once for each thing it could not compare, and a page whose blocks cannot be read', () => {
  const said = (files, fn = () => {}) => inCopy(files, dir => { fn(dir); const r = check(dir); assert.equal(r.status, 1, r.stdout + r.stderr); return r.stdout.split('\n').filter(l => l.startsWith('FAIL ')); });
  assert.deepEqual(said({ 'web/pricing.html': null }).filter(l => l.startsWith('FAIL web/pricing.html')), ['FAIL web/pricing.html is missing' + TAIL, 'FAIL web/pricing.html is missing, so its style block could not be compared', 'FAIL web/pricing.html is missing, so its shared blocks could not be compared']);
  assert.deepEqual(said({ 'web/_headers': null }), ['FAIL web/_headers is missing, so its style-src hashes could not be compared']);
  inCopy({ 'web/_headers': null }, dir => { assert.ok(check(dir).stdout.endsWith('\n1 problem(s)\n')); mkdirSync(join(dir, 'web/_headers')); const r = check(dir); assert.equal(r.status, 1); assert.match(r.stderr, /^FAIL legal-pages: EISDIR: [^\n]*\n$/); });
  const from = 'the render of its sources, line ', at = s => said({ 'web/terms.html': t => t.replace(/<title>.*/, () => s) }).filter(l => l.includes(from)).join('\n');
  for (const n of [140, 141]) assert.ok(at('y'.repeat(n)).endsWith('but the file has \x60' + 'y'.repeat(140) + (n > 140 ? '...' : '') + '\x60' + TAIL), String(n));
  assert.match(said({ 'web/terms.html': t => t + '<!-- more -->' }).join('\n'), /rendered \x60\x60 but the file has \x60<!-- more -->\x60/);
  assert.match(said({ 'web/terms.html': t => t.trimEnd() }).join('\n'), /rendered \x60\x60 but the file has \x60\(no line\)\x60/);
  const lib = 'scripts/lib/legal-render.mjs', sync = 'scripts/lib/page-sync.mjs';
  assert.deepEqual([...new Set(said({ [lib]: s => s.replace('return { pages, contexts, problems };', 'return { pages, problems };') }).filter(l => l.startsWith('FAIL web/index.html')))], ['FAIL web/index.html has no page context (language and address), so its shared blocks could not be rendered for comparison']);
  assert.deepEqual(said({ [sync]: s => s.replace(/(export function inspect\([^)]*\) \{)/, '$1 throw new Error("planted");') }).filter(l => l.startsWith('FAIL web/index.html')), ['FAIL web/index.html: its shared blocks could not be compared (planted)']);
});

// A figure that moves in one language only leaves two drafts that say different things. The bullets of Refunds are paired from the end: the English list has one more at its start.
test('the marked bullets of Refunds hold the same figures in both languages', () => {
  const part = read('TERMS.md').split('\n## Refunds\n')[1].split('\n## ')[0].split('\n');
  const figures = start => part.filter(l => l.startsWith(start)).map(l => l.match(/\d+(?:,\d{3})*/g) ?? []);
  const en = figures('- [pending legal review]'), th = figures('> - [รอที่ปรึกษากฎหมาย]');
  assert.ok(th.length >= 9 && en.length >= th.length, `${en.length} English bullets, ${th.length} Thai ones`);
  assert.deepEqual(th, en.slice(en.length - th.length));
});

test('PRIVACY.md says how many legal gaps it names, in both languages', () => {
  const text = read('PRIVACY.md'), gaps = new Set([...text.matchAll(/GAP (\d+)—/g)].map(m => m[1])).size;
  const word = { 4: ['four', 'สี่'], 5: ['five', 'ห้า'], 6: ['six', 'หก'], 7: ['seven', 'เจ็ด'] }[gaps];
  assert.ok(word, `no word here for ${gaps} gaps`);
  assert.match(text, new RegExp(`the ${word[0]} legal gaps`));
  assert.match(text, new RegExp(`${word[0]} gaps total`, 'i'));
  assert.ok(text.includes(`${word[1]}จุด`), `the Thai text does not count ${word[1]}จุด`);
});

// The builder stops on a line it does not understand, and says which line and what to write.
const problemsOf = (lines, opts = {}) => classify(SOURCES.terms, lines.join('\n'), { pairs: [], ...opts }).problems;
const stops = (lines, line, words, opts) => {
  const p = problemsOf(lines, opts);
  assert.equal(p.length, 1, JSON.stringify(p));
  assert.match(p[0], new RegExp('^TERMS\\.md line ' + line + ': .*' + words));
};

test('a second top heading stops the build, wherever it stands', () => {
  stops(['# Terms', '', 'A text.', '', '# [pending legal review] Fees are capped.'], 5, 'write "## "');
  stops(['A text.', '# Terms'], 2, 'write "## "');
});
test('a table stops the build', () => stops(['# T', '', '| Plan | Days |'], 3, 'table'));
test('a code fence, an HTML tag, an image, a rule or underline, a link definition and a "#" with no space stop the build', () => {
  for (const [line, words] of [['```', 'code block'], ['<b>x</b>', 'HTML'], ['![a](https://e.test/a.png)', 'image'], ['---', 'line of'], ['===', 'line of'], ['[a]: https://e.test', 'link definition'], ['#Heading', 'heading']]) stops(['# T', '', line], 3, words);
});
test('a numbered list that starts elsewhere than 1, or skips a number, stops the build; one that runs 1, 2, 3 does not', () => {
  stops(['# T', '', '7. File a claim.'], 3, 'write 1\\.');
  stops(['# T', '', '1. One.', '3. Three.'], 4, 'write 2\\.');
  stops(['# T', '', '1. One.', '', 'Between.', '', '2. Two.'], 7, 'write 1\\.');
  assert.deepEqual(problemsOf(['# T', '', '1. One.', '', '2. Two.', '   more of two.', '3) Three.', '', '## S', '', '1. Again.', '- a bullet', '1. Again.']), []);
});
test('a quote starts its own numbers: a "2." that opens a quote stops the build, whatever stood before the quote', () => {
  stops(['# T', '', '1. One.', '', '> 2. Two.'], 5, 'write 1\\.');
  assert.deepEqual(problemsOf(['# T', '', '1. One.', '', '> 1. One.', '> 2. Two.']), []);
});
test('two draft quotes with no blank line between them stop the build', () => {
  const pairs = [{ file: SOURCES.terms, draft: true, en: '[pending legal review] You may ask Kolwen by', th: '[รอที่ปรึกษากฎหมาย] **สิทธิของคุณ**' }];
  stops(['# T', '', '> [pending legal review] You may ask Kolwen by email', '>', '> [รอที่ปรึกษากฎหมาย] **สิทธิของคุณ**'], 5, 'blank line', { pairs });
});
test('the changelog is held to the same forms when the pages are built', () => {
  const { problems } = renderPages({ terms: '# T\n', privacy: '# P\n', clause: '', changelog: '# Changelog\n\n| a | b |\n', state: null, holds: { holds: [] } });
  assert.ok(problems.some(p => /^CHANGELOG\.md line 3: .*table/.test(p)), problems.slice(0, 5).join('\n'));
});

// What Markdown puts under a marked item belongs to it: it is never shown as finished text.
const heldOf = lines => classify(SOURCES.terms, lines.join('\n'), { pairs: [] }).items.filter(i => i.kind === 'passage').map(i => i.held);
const MARKED = '- [pending legal review] Item.';
test('a line right under a quote without its ">" stops the build', () => {
  stops(['> [pending legal review] Draft one', 'more of the draft'], 2, 'write ">" before it to keep it in the quote\\. Only if it is no part of the quote, leave a blank line before it: it is then shown as finished text');
  assert.deepEqual(problemsOf(['> [pending legal review] Draft one', '>', '', 'After a blank line.']), []);
});
test('a second paragraph under a marked item is held with it', () => {
  assert.deepEqual(heldOf([MARKED, '', '  More.', '', 'Outside.']), [true, true, false]);
});
test('a quote under a marked item is held with it', () => {
  assert.deepEqual(heldOf([MARKED, '', '  > Quoted.', '', '> Another quote.']), [true, true, false]);
});
test('spaces inside a quote do not put it under a marked item outside; a quote indented before its ">" stays held', () => {
  assert.deepEqual(heldOf([MARKED, '', '>    Spaced inside the quote.']), [true, false]);
  assert.deepEqual(heldOf([MARKED, '', '  >    Indented.']), [true, true]);
  // an owner that stands in a quote itself: what counts is the space before the mark one level deeper than the owner's
  for (const inner of ['>   >  Text.', '>   > Text.']) assert.deepEqual(heldOf(['> Shown first.', '>', '> - [pending legal review] Held.', '>', inner]), [false, true, true], inner);
});
test('a list item under a marked item stops the build unless it is marked or listed itself', () => {
  stops([MARKED, '  - Nested'], 2, 'under a marked item.*give it the pending mark to hold it\\. Only if it is no part of that item, move it out: it is then shown as finished text');
  assert.deepEqual(problemsOf([MARKED, '  - [pending legal review] Nested', '- Beside']), []);
  assert.deepEqual(problemsOf([MARKED, '  - Nested'], { holds: [{ file: SOURCES.terms, anchor: 'Nested' }] }), []);
});
test('a comment that is never closed stops the build, and is not printed without a word', () => {
  stops(['Text <!-- a private note'], 1, 'comment');
  assert.deepEqual(problemsOf(['The sign `<!--` in code.']), []);
});

test('a bracket that speaks of legal review and is no mark the reader knows stops the build, with the file and the line', () => {
  const said = md => lib.classify('TERMS.md', md, { pairs: [] }).problems;
  for (const bad of ['[pending legal reviews]', '[pending  LegalReview]', '[Legal Review]', '[pending legal review', '[waiting: legal review]', '[รอ ที่ปรึกษา กฎหมาย ตรวจ]', '[ที่ปรึกษากฎหมาย]', '[pending legal-review]', '[pending **legal** review]', '[รอที่ปรึกษากฏหมาย]', '[รอที่ปรึกษา]', '[pending le**gal** review]']) {
    for (const md of ['# T\n\nA sentence ' + bad + ' here.', '# T\n\n## Part ' + bad]) {
      const problems = said(md);
      assert.equal(problems.length, 1, md);
      assert.match(problems[0], /^TERMS\.md line 3: .*not a mark/, md);
    }
  }
  for (const good of ['[pending legal review]', '[ Pending  Legal Review ]', '[รอที่ปรึกษากฎหมาย]', '[ รอ ที่ปรึกษา กฎหมาย ]', 'legal review without brackets', 'a [link](https://example.org/a) then legal review']) assert.deepEqual(said('# T\n\nA sentence ' + good + '.'), [], good);
  assert.equal(lib.classify('TERMS.md', '# T\n\nA [ pending legal review ] sentence.', { pairs: [] }).stats.held, 1);
});

test('a heading inside a held list item takes no hold away, and a heading beside it ends the item', () => {
  const held = md => lib.classify('TERMS.md', md, { pairs: [] }).items.filter(i => i.kind === 'passage' && i.held).map(i => i.text);
  assert.deepEqual(held('# T\n\n- Parent [pending legal review]\n\n  ## Scope\n\n  The child.'), ['Parent [pending legal review]', 'The child.']);
  assert.deepEqual(held('# T\n\n- Parent [pending legal review]\n\n## Scope\n\n  Not a child.'), ['Parent [pending legal review]']);
});

test('a draft quote whose head is not its first passage stops the build', () => {
  const md = '# T\n\n> Before it. [pending legal review]\n>\n> The head here. [pending legal review]\n\n> หัวข้อ ของ เรา [รอที่ปรึกษากฎหมาย]';
  const pairs = [{ file: 'TERMS.md', en: lib.anchorOf('The head here. [pending legal review]'), th: lib.anchorOf('หัวข้อ ของ เรา [รอที่ปรึกษากฎหมาย]'), draft: true }];
  const c = lib.classify('TERMS.md', md, { pairs });
  assert.match(c.problems.join('\n'), /TERMS\.md line \d+: .*another passage stands before/);
  assert.equal(c.items.find(i => i.text?.startsWith('Before it')).held, true);
});

test('a list row under a held one whose list hold is lifted stops the build', () => {
  const file = lib.SOURCES.clause, md = '# T\n\n- Parent [pending legal review]\n  - The child row.';
  const holds = [{ file, anchor: 'The child row.', reason: lib.HOLD_REASON }];
  assert.deepEqual(lib.classify(file, md, { holds, pairs: [] }).problems, []);
  assert.match(lib.classify(file, md, { holds, active: true, pairs: [] }).problems.join('\n'), /line 4: a list item under a marked item/);
});

test('a hold entry for the changelog, which is never held, is refused', () => {
  const holds = [{ file: 'CHANGELOG.md', anchor: 'no such passage', reason: lib.HOLD_REASON }];
  assert.match(lib.holdProblems(holds, {}).join('\n'), /never held/);
});
