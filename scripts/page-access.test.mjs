// What a page's own file can say about WCAG 2.2 A and AA, read from web/ without a browser: the text colours a `:root` rule names (SC 1.4.3; the reading theme's are
// surface-check's rule 22), a link or control taken out of the Tab order and a positive tabindex (SC 2.1.1, 2.4.3), a focus mark taken away or, for the links of the main part, left to the browser (SC 2.4.7), Thai text
// outside a Thai passage (SC 3.1.2), a table body row with no header cell (SC 1.3.1) and an added Tab stop with no role or name (SC 4.1.2). Each rule reads only the
// page's own tags and style blocks.
// LIMIT: it does not see what needs a rendered page, such as the contrast of a control's edge, wider text spacing, what covers a focused control and the size of a target. It also does not read the language of a text in an attribute (`alt`, `aria-label`, `title`).
// HOUSE FORM: a focus mark is an outline. A rule that removes one is refused even where another rule or a shadow draws a mark; for a mouse click write `:focus:not(:focus-visible)`.
// Pure functions over the tracked pages, node builtins only. Run: node --test scripts/page-access.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { htmlTokens } from './lib/html-tokens.mjs';
import { styleBlocksOf, stripCssComments } from './lib/rendered-text.mjs';
import { htmlPages } from './lib/web-files.mjs';
import { parseColor, ratio } from './lib/contrast.mjs';
import { LANGS, PAGE_PATHS, urlOf } from './lib/legal-render.mjs';
import { needWords } from './lib/language-words.mjs';

const WEB = join(dirname(dirname(fileURLToPath(import.meta.url))), 'web');
const NATIVE = new Set(['a', 'button', 'input', 'select', 'textarea', 'summary']);
// A group with one Tab stop (tabs, a menu) gives its other members tabindex -1; these roles are also named by their own text.
const IN_GROUP = new Set(['tab', 'radio', 'menuitem', 'option']);
const NAMED_BY_TEXT = new Set([...IN_GROUP, 'button', 'link', 'checkbox', 'switch']);
const THAI = /\p{sc=Thai}/u;
const TEXT_COLOURS = ['txt', 'txt2', 'quiet', 'accent2', 'ink', 'dim', 'amber'];
const GROUNDS = ['bg', 'bg2', 'card'];
// An outline of no width, of no style or of a transparent colour, alone or first in the shorthand.
const NO_OUTLINE = /(?:^|;)\s*outline(?:-style|-width|-color)?\s*:\s*(?:(?:0[a-z]*|none)(?![\w.])|[^;]*\btransparent\b)/i;

// One page -> what is wrong, by rule, and how much each rule had to read (so that no rule passes on nothing).
function readPage(html) {
  const found = { colour: [], order: [], focus: [], thai: [], row: [], stop: [] };
  const read = { colour: 0, order: 0, focus: 0, thai: 0, row: 0, stop: 0 };
  const tokens = htmlTokens(html);
  // Only an element that the page closes somewhere can hold others; a void element never is.
  const closable = new Set(tokens.filter(token => token.closing).map(token => token.name));
  const ancestors = [];
  let row = null;
  const endRow = () => {
    if (row && !row.header) found.row.push(`a row of a table body has no header cell with scope="row": ${row.first}`);
    row = null;
  };
  for (const { type, text, name, attrs, closing } of tokens) {
    if (type === 'text' && THAI.test(text)) {
      read.thai++;
      const lang = ancestors.map(a => a.lang).filter(l => l !== undefined).pop();
      if (!/^th(-|$)/i.test(lang ?? '')) found.thai.push(`Thai text under lang="${lang}": ${text.trim().slice(0, 30)}`);
    }
    if (type !== 'tag') continue;
    if (closing) {
      const opened = ancestors.map(a => a.name).lastIndexOf(name);
      if (opened !== -1) ancestors.splice(opened);
      if (['tr', 'tbody', 'table'].includes(name)) endRow();
      continue;
    }
    if (name === 'tr' && !ancestors.some(a => a.name === 'thead')) { endRow(); read.row++; row = { header: false, first: '' }; }
    if (row && name === 'th' && attrs.get('scope') === 'row') row.header = true;
    if (row && !row.first && (name === 'td' || name === 'th')) row.first = `<${name}>`;
    const tab = attrs.get('tabindex'), native = NATIVE.has(name), role = attrs.get('role') ?? (name === 'section' ? 'region' : '');
    if (native) read.order++;
    if (native && !IN_GROUP.has(role) && tab !== undefined && Number(tab) < 0) found.order.push(`<${name} href="${attrs.get('href') ?? ''}"> is taken out of the Tab order`);
    if (tab !== undefined && Number(tab) > 0) found.order.push(`<${name}> has tabindex="${tab}", which changes the order`);
    if (!native && tab === '0') {
      read.stop++;
      if (!(role && (NAMED_BY_TEXT.has(role) || attrs.get('aria-label') || attrs.get('aria-labelledby')))) found.stop.push(`<${name}> is a stop of Tab without a role and a name`);
    }
    if (closable.has(name)) ancestors.push({ name, lang: attrs.get('lang') });
  }
  const css = styleBlocksOf(html).map(block => stripCssComments(block)).join('\n');
  for (const [, colourName] of css.matchAll(/(?<![-\w])color\s*:\s*var\(--([\w-]+)/g)) {
    if (!TEXT_COLOURS.includes(colourName)) found.colour.push(`--${colourName} colours text and is not in TEXT_COLOURS, so nothing measures it`);
  }
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = selector.trim();
    if (sel.includes(':focus')) read.focus++;
    if (NO_OUTLINE.test(body) && !sel.split(',').every(one => one.includes(':not(:focus-visible)'))) found.focus.push(`"${sel}" takes the focus mark away`);
    if (sel !== ':root') continue;
    const colour = Object.fromEntries([...body.matchAll(/--([\w-]+)\s*:\s*([^;]+)/g)].map(m => [m[1], parseColor(m[2])]));
    for (const n of [...TEXT_COLOURS, ...GROUNDS]) if (n in colour && !colour[n]) found.colour.push(`--${n} is written in a form this test cannot read`);
    for (const f of TEXT_COLOURS) {
      for (const g of GROUNDS) {
        if (!colour[f] || colour[g]?.a !== 1) continue;
        read.colour++;
        const r = ratio(colour[f], colour[g]);
        if (r < 4.5) found.colour.push(`--${f} on --${g} is ${r.toFixed(2)}:1, under 4.5:1`);
      }
    }
  }
  return { found, read };
}

const pages = htmlPages(WEB).map(name => ({ name, ...readPage(readFileSync(join(WEB, name), 'utf8')) }));
const across = rule => pages.flatMap(p => p.found[rule].map(what => `${p.name}: ${what}`));

test('each rule finds its planted fault and leaves the sound form beside it alone', () => {
  const doc = (body, css = '') => `<html lang="en"><head><style>${css}</style></head><body>${body}</body></html>`;
  const style = css => doc('', css);
  const table = rows => doc(`<table>${rows}</table>`);
  assert.ok(THAI.test('โคลเวน') && !THAI.test('Kolwen'), 'the script test tells Thai from Latin letters');
  const faults = [
    ['a weak --dim', 'colour', style(':root{--bg:#ffffff;--dim:#8f8f8f}')],
    ['a weak --amber', 'colour', style(':root{--bg:#ffffff;--amber:#999999}')],
    ['a text colour that is not listed', 'colour', style('p{color:var(--brand)}')],
    ['a listed colour that cannot be read', 'colour', style(':root{--bg:#ffffff;--dim:hsl(0 0% 30%)}')],
    ['a link out of the Tab order', 'order', doc('<a href="/" tabindex="-1">a</a>')],
    ['a positive tabindex', 'order', doc('<button tabindex="2">a</button>')],
    ['outline:0 on focus', 'focus', style('.a:focus-visible{outline:0}')],
    ['outline:none after another property', 'focus', style('a:focus{color:red;outline:none}')],
    ['outline:none on every link and button', 'focus', style('a,button{outline:none}')],
    ['outline:0px', 'focus', style('a:focus-visible{outline:0px}')],
    ['outline:0 with a style and a colour', 'focus', style('a:focus-visible{outline:0 solid red}')],
    ['a transparent outline', 'focus', style('a:focus-visible{outline:2px solid transparent}')],
    ['one selector of a list is exempt', 'focus', style('a:focus,b:focus:not(:focus-visible){outline:none}')],
    ['Thai outside a Thai passage', 'thai', doc('<p>โคลเวน</p>')],
    ['a row with no header cell', 'row', table('<tbody><tr><td>a</td><td>b</td></tr></tbody>')],
    ['a table with no tbody tag', 'row', table('<tr><td>a</td></tr>')],
    ['a row with no end tag', 'row', table('<tbody><tr><td>a</td></tbody>')],
    ['a stop with no role or name', 'stop', doc('<div tabindex="0">a</div>')],
  ];
  assert.deepEqual(faults.filter(([, rule, html]) => readPage(html).found[rule].length !== 1).map(([what]) => what), [], 'these planted faults were not found');
  const sound = [
    ['a grey that passes', style(':root{--bg:#ffffff;--dim:#5b5b5b;--amber:#5b5b5b}p{color:var(--dim);background-color:var(--brand)}')],
    ['a main that takes focus from a script', doc('<main tabindex="-1"><a href="/">a</a></main>')],
    ['tabindex 0 on a button', doc('<button tabindex="0">a</button>')],
    ['the second tab of a tab list', doc('<div role="tablist"><button role="tab">A</button><button role="tab" tabindex="-1">B</button></div>')],
    ['an outline with a width', style('.a:focus-visible{outline:2px solid currentColor;outline-offset:0}b:focus{outline:0.2em solid}')],
    ['no outline for a mouse click only', style('a:focus:not(:focus-visible){outline:none}')],
    ['a Thai passage', doc('<p lang="th-TH"><br><b>โคลเวน</b></p><p>Kolwen</p>')],
    ['a row with its header cell, a head row without', table('<thead><tr><td>a</td></tr></thead><tbody><tr><th scope="row">a</th><td>b</td></tr></tbody>')],
    ['a named region', doc('<div role="region" aria-label="a" tabindex="0">a</div>')],
    ['a button role named by its text', doc('<div role="button" tabindex="0">Open</div>')],
    ['a named section', doc('<section aria-label="a" tabindex="0">a</section>')],
  ];
  assert.deepEqual(sound.filter(([, html]) => Object.values(readPage(html).found).flat().length).map(([what]) => what), [], 'a fault was read in these sound forms');
});

test('every rule had something to read on the pages of web/', () => {
  const listed = LANGS.flatMap(lang => [...PAGE_PATHS, '/404'].map(path => urlOf(path, lang).slice(1).replace(/(^|\/)$/, '$1index') + '.html'));
  assert.deepEqual(listed.filter(name => !pages.some(p => p.name === name)), [], 'these pages of the site were not read');
  for (const rule of ['colour', 'order', 'focus', 'thai']) assert.deepEqual(pages.filter(p => p.read[rule] === 0).map(p => p.name), [], `the ${rule} rule read nothing on these pages`);
  for (const rule of ['row', 'stop']) assert.ok(pages.some(p => p.read[rule] > 0), `the ${rule} rule read nothing on any page`);
});

test('no page names a text colour under 4.5:1 on its own ground (SC 1.4.3)', () => {
  assert.deepEqual(across('colour'), []);
});

test('no page takes a link or a control out of the Tab order (SC 2.1.1, 2.4.3)', () => {
  assert.deepEqual(across('order'), []);
});

test('no page takes a focus mark away (SC 2.4.7)', () => {
  assert.deepEqual(across('focus'), []);
});

// Without a rule the browser's own ring is drawn, and that is not equally strong in every browser.
test('a link in the main part of every page has a focus rule of the site', () => {
  assert.ok(pages.length >= 2, 'no page was read');
  const without = pages.map(p => p.name).filter(name => {
    const text = readFileSync(join(WEB, name), 'utf8'), main = text.slice(text.search(/<main\b/), text.lastIndexOf('</' + 'main'));
    // a rule for all links, or for the links of the main part, that draws an outline
    return /<a\s[^>]*href=/.test(main) && !/(^|[\s,{}])(a|:where\(main a\)|main a):focus-visible[^{}]*\{[^}]*outline:\s*[1-9]/m.test(text);
  });
  assert.deepEqual(without, []);
});

test('Thai text stands in a Thai passage on every page (SC 3.1.2)', () => {
  assert.deepEqual(across('thai'), []);
});

test('every row of a table body has a header cell (SC 1.3.1)', () => {
  assert.deepEqual(across('row'), []);
});

test('a Tab stop that a page adds has a role and a name (SC 4.1.2)', () => {
  assert.deepEqual(across('stop'), []);
});

// ── the languages these rules have words for (scripts/lib/language-words.mjs) ──
test('every language of the site has its words in the rules of this file', () => {
  needWords({
    'text stands in a passage of its own language': ['en', 'th'],
  });
});
