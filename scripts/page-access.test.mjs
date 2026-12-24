// What a page's own file can say about WCAG 2.2 A and AA, read from web/ without a browser: the text colours a `:root` rule names (SC 1.4.3; the reading theme's are
// surface-check's rule 22), a link or control
// taken out of the Tab order and a positive tabindex (SC 2.1.1, 2.4.3), a focus mark taken away (SC 2.4.7), Thai text outside a Thai passage (SC 3.1.2), a
// table body row with no header cell (SC 1.3.1) and an added Tab stop with no role or name (SC 4.1.2). Each rule reads only the page's own tags and style blocks.
// LIMIT: it does not see what needs a rendered page, such as the contrast of a control's edge, wider text spacing, what covers a focused control and the size of a target.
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

const WEB = join(dirname(dirname(fileURLToPath(import.meta.url))), 'web');
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const NATIVE = new Set(['a', 'button', 'input', 'select', 'textarea', 'summary']);
const THAI = /\p{Script=Thai}/u;
const TEXT_COLOURS = ['txt', 'txt2', 'quiet', 'accent2', 'ink', 'dim'];
const GROUNDS = ['bg', 'bg2', 'card'];

// One page -> what is wrong, by rule, and how much each rule had to read (so that no rule passes on nothing).
function readPage(html) {
  const found = { colour: [], order: [], focus: [], thai: [], row: [], stop: [] };
  const read = { colour: 0, order: 0, focus: 0, thai: 0, row: 0, stop: 0 };
  const open = [];
  let row = null;
  for (const t of htmlTokens(html)) {
    const lang = open.findLast(e => e.lang !== undefined)?.lang;
    if (t.type === 'text' && THAI.test(t.text)) {
      read.thai++;
      if (!/^th(-|$)/i.test(lang ?? '')) found.thai.push(`Thai text under lang="${lang}": ${t.text.trim().slice(0, 30)}`);
    }
    if (t.type !== 'tag') continue;
    if (t.closing) {
      const at = open.findLastIndex(e => e.name === t.name);
      if (at >= 0) open.length = at;
      if (t.name === 'tr' && row) {
        if (!row.header) found.row.push(`a row of a table body has no header cell with scope="row": ${row.first}`);
        row = null;
      }
      continue;
    }
    if (t.name === 'tr' && open.some(e => e.name === 'tbody')) { read.row++; row = { header: false, first: '' }; }
    if (row && t.name === 'th' && t.attrs.get('scope') === 'row') row.header = true;
    if (row && !row.first && (t.name === 'td' || t.name === 'th')) row.first = `<${t.name}>`;
    const tab = t.attrs.get('tabindex'), native = NATIVE.has(t.name);
    if (native) read.order++;
    if (native && tab !== undefined && Number(tab) < 0) found.order.push(`<${t.name} href="${t.attrs.get('href') ?? ''}"> is taken out of the Tab order`);
    if (tab !== undefined && Number(tab) > 0) found.order.push(`<${t.name}> has tabindex="${tab}", which changes the order`);
    if (!native && tab === '0') {
      read.stop++;
      if (!(t.attrs.get('role') && (t.attrs.get('aria-label') || t.attrs.get('aria-labelledby')))) found.stop.push(`<${t.name}> is a stop of Tab without a role and a name`);
    }
    if (!VOID.has(t.name)) open.push({ name: t.name, lang: t.attrs.get('lang') });
  }
  const css = stripCssComments(styleBlocksOf(html).join('\n'));
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = selector.trim();
    if (sel.includes(':focus') && !sel.includes(':not(:focus-visible)')) {
      read.focus++;
      if (/(?:^|;)\s*outline(?:-style|-width)?\s*:\s*(?:0|none)(?![\w.])/.test(body)) found.focus.push(`"${sel}" takes the focus mark away`);
    }
    if (sel !== ':root') continue;
    const colour = Object.fromEntries([...body.matchAll(/--([a-z0-9]+)\s*:\s*([^;]+)/g)].map(m => [m[1], parseColor(m[2])]));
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
  const page = (body, css = '') => `<html lang="en"><head><style>${css}</style></head><body>${body}</body></html>`;
  assert.ok(THAI.test('โคลเวน') && !THAI.test('Kolwen'), 'the script test tells Thai from Latin letters');
  for (const [rule, bad, sound] of [
    ['colour', page('', ':root{--bg:#ffffff;--dim:#8f8f8f}'), page('', ':root{--bg:#ffffff;--dim:#5b5b5b}')],
    ['order', page('<a href="/" tabindex="-1">a</a>'), page('<main tabindex="-1"><a href="/">a</a></main>')],
    ['order', page('<button tabindex="2">a</button>'), page('<button tabindex="0">a</button>')],
    ['focus', page('', '.a:focus-visible{outline:0}'), page('', '.a:focus-visible{outline:2px solid currentColor;outline-offset:0}')],
    ['focus', page('', 'a:focus{color:red;outline:none}'), page('', 'a:focus:not(:focus-visible){outline:none}')],
    ['thai', page('<p>โคลเวน</p>'), page('<p lang="th"><b>โคลเวน</b></p><p>Kolwen</p>')],
    ['row', page('<table><tbody><tr><td>a</td><td>b</td></tr></tbody></table>'), page('<table><thead><tr><td>a</td></tr></thead><tbody><tr><th scope="row">a</th><td>b</td></tr></tbody></table>')],
    ['stop', page('<div tabindex="0">a</div>'), page('<div role="region" aria-label="a" tabindex="0">a</div>')],
  ]) {
    assert.equal(readPage(bad).found[rule].length, 1, `${rule} misses ${bad}`);
    assert.deepEqual(Object.values(readPage(sound).found).flat(), [], `a fault is read in ${sound}`);
  }
});

test('every rule had something to read on the pages of web/', () => {
  assert.ok(pages.length >= 22, `only ${pages.length} pages were read`);
  for (const rule of Object.keys(pages[0].read)) assert.ok(pages.some(p => p.read[rule] > 0), `the ${rule} rule read nothing on any page`);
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

test('Thai text stands in a Thai passage on every page (SC 3.1.2)', () => {
  assert.deepEqual(across('thai'), []);
});

test('every row of a table body has a header cell (SC 1.3.1)', () => {
  assert.deepEqual(across('row'), []);
});

test('a Tab stop that a page adds has a role and a name (SC 4.1.2)', () => {
  assert.deepEqual(across('stop'), []);
});
