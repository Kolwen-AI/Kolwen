// The rendered checks (the house accessibility and typography rules, and the CSP the pages are served under), in a real headless browser, over every page of web/ in both languages:
//   reflow   a 320 CSS px wide viewport has no horizontal scroll (WCAG 2.2 SC 1.4.10): documentElement.scrollWidth <= clientWidth.
//   images   at 320 CSS px every <img> renders no wider than the page's content box: its rendered width is at most documentElement.clientWidth and at most its parent's content width (a measurement, never a read of the stylesheet).
//   zoom     text at 200% (SC 1.4.4): the root font-size is set to 200%, as the visitor's own setting does, on a 1280 px window, and then
//            - the page does not scroll sideways, and
//            - no element's text is cut: an element with overflow hidden or clip whose content is larger than its box, and a text rectangle that sticks out of an ancestor that clips. Nothing else is
//              measured: a box that grows with its text is not a loss, and text a script moves is not read.
//   csp      the browser reports no Content-Security-Policy violation while the page loads under the real headers (a hash that no longer matches shows here, in a real browser). Only a CSP violation
//            fails it. What the browser says about the Permissions-Policy header (a feature name it does not know) is printed on a separate NOTE line and never fails the run.
// Each file is one language (web/<page>.html English, web/th/<page>.html Thai): nothing is clicked, and a page whose html lang is not its file's language fails (check name: language).
// And for the reading theme (layout-tokens.mjs), on the pages that declare data-job="prose", in the light and the dark colour scheme, each emulated on its own:
//   theme      the ground is the solid colour of the scheme (no background image), and the page says it supports both schemes;
//   contrast   every element that holds text has a computed text colour against the colour it really sits on of at least 4.5:1, or 3:1 for large text (SC 1.4.3). A translucent colour is composited
//              over what lies beneath it, up to the first opaque ground; the element's own opacity counts; a disabled control is exempt, as the standard exempts it. A background IMAGE is not
//              read (the reading theme has none; the default pages' faint gradient is outside this check);
//   lineheight the computed line height of the text of a prose page is at least 1.5 times its font size in the English document, and 1.65 in the Thai one (SC 1.4.8 as a target).
//   measure    no rendered line of Latin text in a prose page holds more than 80 characters (SC 1.4.8 as a target, never claimed as met). The line is read from the browser: each word of a text node is
//              asked for its box, the boxes are grouped into lines by their top, and the characters of a line are its words and the spaces between them. The Thai document is MEASURED, never failed:
//              Thai sets no spaces between words, so the WCAG character count does not transfer; its words are the ICU word segments (Intl.Segmenter, a dictionary), and what is recorded is the
//              column width in em of the Thai font size, and the characters per line, so a measure is taken from the rendered column and never borrowed from the Latin number.
// And for every page, the other way: a page that declares data-job="default" does not carry the reading theme's color-scheme, so the theme has not leaked into it (that the default pages
// render as they did is shown by comparing their screenshots, not by this check).
// And for every page, a resource asked for by host name: the browser resolves no host name (browser.mjs), so such a resource fails with net::ERR_NAME_NOT_RESOLVED, and that is a finding (check name:
// resources), never a silent miss.
// The pages are answered by scripts/lib/static-server.mjs (over HTTP, or over the DevTools channel for a browser that cannot reach a server on this machine) and driven by scripts/lib/browser.mjs
// (DevTools protocol over Node's own WebSocket; no dependency).
//
// WHERE IT RUNS. On Linux and macOS: the Chrome, Chromium or Edge found on the machine (scripts/lib/browser.mjs MAC and LINUX_NAMES; Edge is started with msImplicitSignin off, so it signs no account in). On Windows: the Blink headless shell INSIDE WSL (scripts/lib/wsl-route.mjs), never a Windows browser. With no route
// on this machine the run says so in one line and exits 3, "not run here": never a pass, and the pass is the pull request's CI (the rendered job) or a person's own browser looking at the pages. In
// CI (CI=true) a missing browser FAILS (exit 1): a silent skip in CI is the one outcome this script refuses.
// Exit codes: 0 passed, 1 findings (or no browser in CI), 2 a bad argument, 3 not run here.
// And for every page, in both languages, the Thai text is drawn by the site's own Thai face (check name: glyphs):
//   glyphs   every rendered element whose own text holds a Thai character (U+0E01-U+0E5B) is read for the faces the browser drew it with (the DevTools protocol's
//            CSS.getPlatformFontsForNode, which names each face's familyName, isCustomFont and glyphCount). It fails when a face that is not one the site ships (KW Sans Thai, KW Mono;
//            a system or browser default) drew it, or when no shipped KW Sans Thai face with glyphs draws it (the tofu case: a Latin face and no Thai one). A Latin face beside KW Sans Thai is
//            fine: KW Mono's unicode-range keeps Thai out of it. LIMIT: the protocol reports faces per ELEMENT, not per character, so a Thai character shaped by a face the site ships but that
//            lacks the glyph, in an element that also holds a face with Thai, is not seen; hidden text (the other language's document) is not read.
// And for every page, in both languages, the header's keyboard and layout (the header's design rules; check names: skip, header, keys). Each starts from a fresh load in its language:
//   skip     at rest the page's skip link is clipped away, not hidden, and its accessible name is the catalogue's shared.skip; the first Tab from a fresh load focuses it, inside the
//            viewport and unclipped; Enter on it moves focus to main#main; the other language's copy is display:none (out of the tab order). LIMIT: one viewport height (400 px), not every
//            height. Its contrast is NOT read here: the focused link takes the body's own pair (--txt on --bg), which the contrast check reads on the prose pages only, so on the default pages
//            the pair is named, not measured.
//   header   at 320 CSS px the header's visible items sit on at most two rows (a trigger to reopen the menu decision) and each is inside the viewport; each header link's visible text is in its
//            accessible name (WCAG 2.5.3, Label in Name); no two header links share a name. LIMIT: the names are the page's aria-label or text, not the browser's full name computation.
//   keys     Tab from a fresh load visits the skip link, the mark, Pricing, English and ไทย in that order; Space and Enter on the other language move the html lang and the focus to the
//            same-language header button now shown, and leave the scroll position unchanged; the language already shown changes neither. LIMIT: the scroll is 200 px into the page, so a page shorter
//            than 300 px fails as "cannot be read" rather than passing.
//   lang-url each page names its own address as canonical and carries its alternates and og:locale; the 404 pages carry neither link.
//   m5       on the terms pages, the section at the top of the window before the other-language link is followed is still in view after.
//   fragment an address that names a section keeps it through the language link, on the terms and pricing pages.
//   billing  on the pricing pages, the chosen period has a mark of its own, its group holds only the two periods, and a change moves nothing.
//   large-text  on a narrow screen at 200% text: one footer column, no footer word cut, no page wider than the screen; and the footer's column counts.
//   Not checked here: the dark and light schemes for the header checks (default scheme only), the Tab after Enter into main, axe and the Nu checker, text spacing at 320 px, visual order after wrapping, the footer's language toggle, a throwing localStorage, and keyboard traps.
// Usage: node scripts/rendered-check.mjs [--web <dir>] [--only reflow,zoom,csp,theme,contrast,lineheight,measure,glyphs,skip,header,keys,billing,large-text,focus] [--no-headers]
import { isMainModule } from './lib/entry-guard.mjs'; // by real path: a run through a junction or a symlink still runs
import { fileURLToPath } from 'node:url';
import { appendFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { htmlPages } from './lib/web-files.mjs';
import { findRoute, launchBrowser, foreignCookies, EXIT_NOT_RUN_HERE, NAME_NOT_RESOLVED, startTimings, startLine, startSummary } from './lib/browser.mjs';
import { READING } from './lib/layout-tokens.mjs';
import { parseColor } from './lib/contrast.mjs';
import { reportField } from './lib/report-field.mjs';
import { billingCheck, largeTextCheck } from './lib/rendered-layout.mjs';
import { languagesOf, wordProblems } from './lib/language-words.mjs';
import { headerChecks, pressKey, pause, charCodesOf, langPath, englishOf } from './lib/rendered-header.mjs';
import { spawnSync as spawnChildSync } from 'node:child_process';
import { cpSync as copyFileTreeSync, mkdirSync as makeDir, existsSync as pathExists, writeFileSync as writeTextFile } from 'node:fs';
// The one folder the switch-on copy makes is made and removed by this module (scripts/lib/temp-copy.mjs), outside this file's browser code.
import { makeOwnFolder, removeOwnFolder } from './lib/temp-copy.mjs';
import { tmpdir as osTmp } from 'node:os';
import { join as joinPath, dirname as dirOf } from 'node:path';
import { focusVisible, targetOk } from './lib/focus-visible.mjs';
export { headerChecks, charCodesOf, langPath, englishOf } from './lib/rendered-header.mjs';

export const ALL_CHECKS = ['reflow', 'images', 'zoom', 'csp', 'theme', 'contrast', 'lineheight', 'measure', 'glyphs', 'skip', 'header', 'keys', 'lang-url', 'm5', 'fragment', 'billing', 'large-text'];
const READING_CHECKS = ['theme', 'contrast', 'lineheight', 'measure'];
export const MAX_LATIN_CHARS = 80; // SC 1.4.8 (AAA), the target the reading theme holds itself to
export const urlPathOf = file => (file === 'index.html' ? '/' : '/' + file.replace(/\.html$/, '').replace(/\/index$/, '/'));
// One language per file: web/th/* is Thai, every other page English (one language per URL).
const langOf = file => (file.startsWith('th/') ? 'th' : 'en');
// The line height each language asks of a reading page, as [least, most], and how many lines a page must give before its measure counts as read.
const LINE_HEIGHT = { en: [1.5, Infinity], th: [1.65, 1.65] };
const LEAST_LINES = { en: 5, th: 2 };
// The checks that hold a limit, a face, an address or a list of pages for each language, and the languages they hold it for. The rest measure a page the same way in every language. A folder of web/ in
// another language is refused before a browser starts: these checks would pass its pages, or measure them as English (scripts/lib/language-words.mjs).
const CHECK_LANGUAGES = {
  measure: LEAST_LINES, lineheight: LINE_HEIGHT,
  ...Object.fromEntries(['glyphs', 'keys', 'lang-url', 'm5', 'fragment', 'billing', 'large-text', 'focus'].map(check => [check, ['en', 'th']])),
};
export const languageProblems = (webDir, checks) => wordProblems(Object.fromEntries(Object.entries(CHECK_LANGUAGES).filter(([check]) => checks.includes(check))), languagesOf(htmlPages(webDir)));

// ── page-side measurements, as functions whose source is sent to the page ────────────────────────────────────────
function measureReflow() {
  const de = document.documentElement;
  const over = [];
  if (de.scrollWidth > de.clientWidth) {
    for (const el of document.body.querySelectorAll('*')) {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.right > de.clientWidth + 1) over.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' ends at ' + Math.round(r.right));
      if (over.length >= 4) break;
    }
  }
  return { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, over };
}

function measureImages() {
  const de = document.documentElement;
  const over = [];
  const imgs = [...document.querySelectorAll('img')];
  for (const el of imgs) {
    const w = el.getBoundingClientRect().width;
    const parent = el.parentElement;
    let bound = de.clientWidth;
    if (parent && parent.clientWidth > 0) {
      const cs = getComputedStyle(parent);
      bound = Math.min(bound, parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
    }
    if (w > bound + 1) over.push(el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '') + ' is ' + Math.round(w) + ' px wide in a page of ' + Math.round(bound) + ' px');
    if (over.length >= 4) break;
  }
  return { images: imgs.length, clientWidth: de.clientWidth, over };
}

function measureZoom() {
  const issues = [];
  const de = document.documentElement;
  if (de.scrollWidth > de.clientWidth + 1) issues.push('the page scrolls sideways: scrollWidth ' + de.scrollWidth + ' > clientWidth ' + de.clientWidth);
  const clips = v => v === 'hidden' || v === 'clip';
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  const textRects = el => {
    const rects = [];
    for (const n of el.childNodes) {
      if (n.nodeType === 3 && n.nodeValue.trim()) {
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const rc of range.getClientRects()) if (rc.width > 0 && rc.height > 0) rects.push(rc);
      }
    }
    return rects;
  };
  let read = 0;
  for (const el of document.body.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const rects = textRects(el);
    if (!rects.length) continue;
    read++;
    if ((clips(cs.overflowX) && el.scrollWidth > el.clientWidth + 1) || (clips(cs.overflowY) && el.scrollHeight > el.clientHeight + 1)) {
      issues.push('text is cut by its own box: ' + name(el) + ' (content ' + el.scrollWidth + 'x' + el.scrollHeight + ' in a box of ' + el.clientWidth + 'x' + el.clientHeight + ')');
    }
    for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      const ac = getComputedStyle(a);
      if (!clips(ac.overflowX) && !clips(ac.overflowY)) continue;
      const box = a.getBoundingClientRect();
      const left = box.left + a.clientLeft, top = box.top + a.clientTop, right = left + a.clientWidth, bottom = top + a.clientHeight;
      if (rects.some(rc => (clips(ac.overflowX) && (rc.left < left - 1 || rc.right > right + 1)) || (clips(ac.overflowY) && (rc.top < top - 1 || rc.bottom > bottom + 1)))) {
        issues.push('text of ' + name(el) + ' is cut by ' + name(a));
        break;
      }
    }
  }
  return { issues: issues.slice(0, 6), read };
}

function measureContrast() {
  const parse = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = c => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
  const ratio = (f, b) => { const x = lum(over(f, b)), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const groundOf = el => {
    const layers = [];
    for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a === 1) break; } }
    let base = layers.length && layers[layers.length - 1].a === 1 ? layers.pop() : { r: 255, g: 255, b: 255, a: 1 };
    while (layers.length) base = over(layers.pop(), base);
    return base;
  };
  const opacityOf = el => { let o = 1; for (let e = el; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const name = el => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).join('.') : '');
  let read = 0, worst = Infinity;
  const fails = [];
  for (const el of document.body.querySelectorAll('*')) {
    let own = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) own = true;
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || el.closest(':disabled')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const fg = parse(cs.color);
    if (!fg) continue;
    fg.a *= opacityOf(el);
    const bg = groundOf(el);
    const fontPx = parseFloat(cs.fontSize), large = fontPx >= 24 || (fontPx >= 18.66 && Number(cs.fontWeight) >= 700);
    const value = ratio(fg, bg), floor = large ? 3 : 4.5;
    read++;
    worst = Math.min(worst, value);
    if (value < floor) fails.push(name(el) + ' ' + value.toFixed(2) + ':1 (floor ' + floor + ') ' + cs.color + ' on rgb(' + Math.round(bg.r) + ', ' + Math.round(bg.g) + ', ' + Math.round(bg.b) + ')');
  }
  return { read, worst: Number.isFinite(worst) ? worst : null, fails: fails.slice(0, 6), failCount: fails.length };
}

function measureLineHeights(rootSelector) {
  const root = document.querySelector(rootSelector);
  const rows = [];
  for (const el of root.querySelectorAll('h1, h2, h3, p, li')) {
    let own = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && n.nodeValue.trim()) own = true;
    if (!own) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none') continue;
    const lh = parseFloat(cs.lineHeight), fs = parseFloat(cs.fontSize);
    rows.push({ tag: el.tagName.toLowerCase(), cls: typeof el.className === 'string' ? el.className : '', ratio: Number.isFinite(lh) ? lh / fs : null });
  }
  return rows;
}

function measureLines(rootSelector, locale) {
  const root = document.querySelector(rootSelector);
  const seg = locale === 'th' ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const blocks = new Map();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const el = n.parentElement;
    if (!el || getComputedStyle(el).display === 'none') continue;
    const block = el.closest('p, li, h1, h2, h3');
    if (!block || (block.classList.contains('pending') && !seg)) continue;
    // the Thai document holds Thai sentences and, where a source is English, English ones: the Thai measure is taken from the blocks that are Thai script
    if (seg && !/\p{Script=Thai}/u.test(block.textContent)) continue;
    const text = n.nodeValue;
    const pieces = seg ? [...seg.segment(text)].filter(s => s.isWordLike).map(s => [s.index, s.index + s.segment.length]) : [...text.matchAll(/\S+/g)].map(m => [m.index, m.index + m[0].length]);
    for (const [a, b] of pieces) {
      const range = document.createRange();
      range.setStart(n, a);
      range.setEnd(n, b);
      // a word that the browser breaks across lines has one box per line: its characters are shared between them by the width of each box
      const rects = [...range.getClientRects()].filter(r => r.width >= 1);
      if (!rects.length) continue;
      if (!blocks.has(block)) blocks.set(block, []);
      const total = rects.reduce((s, r) => s + r.width, 0);
      rects.forEach((rect, i) => blocks.get(block).push({ top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right, chars: (b - a) * (rect.width / total), first: i === 0 }));
    }
  }
  const lines = []; // { chars, block }
  let tall = 0;
  for (const [block, words] of blocks) {
    words.sort((x, y) => x.top - y.top || x.left - y.left);
    let cur = null;
    const lh = parseFloat(getComputedStyle(block).lineHeight) || 20;
    for (const w of words) {
      if (cur && w.top - cur.top < lh * 0.6) { cur.chars += w.chars + (seg || !w.first ? 0 : 1); cur.left = Math.min(cur.left, w.left); cur.right = Math.max(cur.right, w.right); } else { cur = { top: w.top, chars: w.chars, left: w.left, right: w.right, block }; lines.push(cur); }
    }
    tall += words.length ? 1 : 0;
  }
  // a line that is the last of its block is short by nature and is left out of the average, not out of the maximum
  const last = new Set();
  for (const [block] of blocks) { const mine = lines.filter(l => l.block === block); if (mine.length) last.add(mine[mine.length - 1]); }
  const full = lines.filter(l => !last.has(l));
  // the column is the text column: the box less its own inline padding (the 33em column is the max-width of the content, the inset sits outside it)
  const colCs = getComputedStyle(root);
  const col = root.getBoundingClientRect().width - parseFloat(colCs.paddingLeft) - parseFloat(colCs.paddingRight);
  const fontPx = parseFloat(getComputedStyle(root.querySelector('.legal p, .legal li') || root.querySelector('p, li')).fontSize); // the BODY text (a subtitle or a note before it is not the body)
  return { lines: lines.length, max: lines.reduce((m, l) => Math.max(m, l.chars), 0), average: full.length ? full.reduce((s, l) => s + l.chars, 0) / full.length : null, columnPx: col, fontPx, columnEm: col / fontPx };
}

function measureTheme() {
  const cs = getComputedStyle(document.body);
  return { job: document.documentElement.dataset.job ?? null, image: cs.backgroundImage, color: cs.backgroundColor, scheme: getComputedStyle(document.documentElement).colorScheme };
}

// ── glyphs: the Thai text of the page, by the face the browser drew each element's text with ──────────────────────────────────────────────────────
export const SITE_FACES = ['KW Sans Thai', 'KW Mono'];
export const SITE_THAI_FACE = 'KW Sans Thai';
// Page side: tags each rendered element whose own text holds a Thai character, once, in document order. A hidden element (the other language's document) has no client rect and is not read.
function tagThaiElements() {
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!/[ก-๛]/.test(n.nodeValue)) continue;
    const el = n.parentElement;
    if (!el || el.hasAttribute('data-glyph-probe') || el.closest('script,style,noscript,template')) continue;
    if (el.getClientRects().length === 0) continue;
    el.setAttribute('data-glyph-probe', String(found.length));
    found.push({ tag: el.tagName.toLowerCase(), sample: n.nodeValue.trim().slice(0, 40) });
  }
  return found;
}
// The verdict on one element's faces (CSS.getPlatformFontsForNode's fonts): null when the site's own Thai face draws it and no other face but the site's own does, else the reason.
// A face is the site's own when the browser loaded it from a @font-face (isCustomFont) under one of the site's family names. The protocol reports a weight of a family under
// the name that the font file carries (KW Sans Thai SmBld, KW Sans Thai Medm), so the name matches as the family or the family followed by a space.
const isSiteFace = f => f.isCustomFont && SITE_FACES.some(s => f.familyName === s || (f.familyName || '').startsWith(s + ' '));
export function glyphVerdict(fonts) {
  const shipped = fonts.filter(isSiteFace);
  const other = fonts.filter(f => !shipped.includes(f));
  if (other.length) return `a face the site does not ship draws it (${other.map(f => reportField(f.familyName || 'unnamed')).join(', ')})`;
  const thai = shipped.find(f => f.familyName === SITE_THAI_FACE || (f.familyName || '').startsWith(SITE_THAI_FACE + ' '));
  if (!thai || !(thai.glyphCount > 0)) return `no ${SITE_THAI_FACE} face draws it (the faces: ${fonts.length ? fonts.map(f => reportField(f.familyName || 'unnamed')).join(', ') : 'none'})`;
  return null;
}
// Node side: each tagged element with the faces the protocol reports for it; the tags are removed again, so the page is left as it was.
export async function thaiElementFaces(page) {
  const tags = await page.evaluate(`(${tagThaiElements})()`);
  try {
    // The layout is forced and every font is loaded before the faces are read: a Thai face still loading would read as the fallback it is about to replace.
    await page.evaluate('(() => { void document.body.offsetWidth; return document.fonts.ready.then(() => true); })()');
    await page.send('DOM.enable');
    await page.send('CSS.enable');
    const { root } = await page.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await page.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-glyph-probe]' });
    const out = [];
    for (const nodeId of nodeIds) {
      // One element the browser cannot read (a node removed by a page update, say) is recorded as that element's own failure, and the run goes on to the next element.
      try {
        const { attributes } = await page.send('DOM.getAttributes', { nodeId });
        const at = attributes.indexOf('data-glyph-probe');
        const tag = tags[Number(attributes[at + 1])];
        const { fonts } = await page.send('CSS.getPlatformFontsForNode', { nodeId });
        out.push({ ...tag, fonts });
      } catch (e) {
        out.push({ tag: 'element', sample: '', fonts: null, error: e && e.message ? String(e.message) : String(e) });
      }
    }
    return out;
  } finally {
    await page.evaluate(`(() => { document.querySelectorAll('[data-glyph-probe]').forEach(e => e.removeAttribute('data-glyph-probe')); return true; })()`);
  }
}

// What the browser's own log says about a page's response headers, sorted. A Content-Security-Policy violation is what the csp check is for and fails it. A message about the Permissions-Policy
// header (the browser does not know a feature name that another engine, or a later version of the same one, does) is not a CSP violation: it is returned as a note and never fails the check, so
// the run is not red on the version of the browser the runner happens to ship. Any other message the browser files under 'security' (mixed content, say) is a note too: not this check's to fail.
export function classifyLogs(logs) {
  const violations = [], notes = [];
  for (const l of logs) {
    if (/permissions[- ]policy|feature[- ]policy/i.test(l.text)) notes.push({ kind: 'permissions-policy', text: l.text });
    else if (/content security policy/i.test(l.text)) violations.push(l);
    else if (l.source === 'security') notes.push({ kind: 'security', text: l.text });
  }
  return { violations, notes };
}

// ── the run ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Returns { failures: [{ page, lang, check, detail }], measured: [{ page, lang, check, ... }], notes: [{ page, lang, kind, text }] }. A note is something the browser said that is not a failure.
// Cookies for a failure line: the domain and the names, never a value (a cookie reaches this file with its value already dropped).
const jarDetail = (list, where) => {
  const by = new Map();
  for (const c of list) by.set(c.domain, [...(by.get(c.domain) ?? []), c.name]);
  const shown = [...by.entries()].sort().slice(0, 8).map(([d, names]) => `${reportField(d)} (${names.sort().slice(0, 12).map(reportField).join(', ')}${names.length > 12 ? ', ...' : ''})`).join('; ');
  return `${list.length} cookie(s) outside the served 127.0.0.1 origin in ${where}: ${shown}${by.size > 8 ? '; ...' : ''}`;
};
// The detail of a Content-Security-Policy violation: the browser's own message, which this run did not write, escaped (lib/report-field.mjs).
export const violationDetail = l => `the browser reports: ${reportField(l.text.slice(0, 200))}`;
// One FAIL line of a run. The detail arrives already escaped where it was built, so the line is one line by construction.
export const failLine = f => `FAIL ${reportField(f.page)} [${f.lang}] ${f.check}: ${f.detail}`;

// The head links of the page as the browser holds them: the canonical, the alternates, and og:locale. Paths only: the origin the page is served from is not the public one.
function headLinks() {
  const can = document.querySelector('link[rel="canonical"]');
  const alts = [...document.querySelectorAll('link[rel="alternate"][hreflang]')].map(l => ({ hreflang: l.getAttribute('hreflang'), pathname: new URL(l.href).pathname }));
  const loc = document.querySelector('meta[property="og:locale"]');
  return { canonical: can ? new URL(can.href).pathname : null, alternates: alts, locale: loc ? loc.getAttribute('content') : null };
}
// What the head of a page must say, judged against its own address and language (the 404 page has none of its own, so no canonical and no alternates).
export function langUrlProblems(head, path, lang, file) {
  const out = [], english = englishOf(path);
  if (/(^|\/)404\.html$/.test(file)) {
    if (head.canonical !== null) out.push(`the 404 page carries a canonical link (${reportField(String(head.canonical))}); it has no address of its own`);
    if (head.alternates.length) out.push(`the 404 page carries ${head.alternates.length} alternate link(s); it has none`);
  } else {
    if (head.canonical !== path) out.push(`its canonical link is ${reportField(String(head.canonical))}, not its own address ${reportField(path)}`);
    for (const [hl, p] of [['en', english], ['th', langPath(english, 'th')], ['x-default', english]]) {
      const got = head.alternates.filter(a => a.hreflang === hl);
      if (got.length !== 1) out.push(`the ${hl} alternate link appears ${got.length} time(s), not once`);
      else if (got[0].pathname !== p) out.push(`the ${hl} alternate link points at ${reportField(got[0].pathname)}, not ${reportField(p)}`);
    }
    if (head.alternates.length !== 3) out.push(`the page carries ${head.alternates.length} alternate link(s), not three`);
  }
  const wantLocale = lang === 'th' ? 'th_TH' : 'en_US';
  if (head.locale !== wantLocale) out.push(`og:locale is ${reportField(String(head.locale))}, not ${wantLocale}`);
  return out;
}
// The m5 check, measured: the English page is scrolled to its middle at the given width, the section at the top of the window is named, the other-language link is clicked, and the same
// section, looked up on the page the click opens, must sit at the top of the window. Without the page script's fragment the browser opens the top of the page instead.
// The one shape a section id can take: the slug of its heading (sectionIds). An id read from the page is code only through this pattern (CodeQL #65).
const SECTION_ID = /^[a-z0-9][a-z0-9-]*$/;
// CodeQL #65: the id read from the page is data, and it never reaches page code as a string. Page code gets only the character codes of an id that the pattern admits
// (String.fromCharCode of numbers), so no string sanitizer is in the flow. A regex test is a check, not a sanitizer CodeQL takes.
const sectionId = id => {
  if (typeof id !== 'string' || !SECTION_ID.test(id)) return null;
  return id;
};
// CodeQL #78: a string reaches page code only as the character codes it is built from (String.fromCharCode of numbers), never as a literal, so no string sanitizer is in the flow.
// The UTF-16 code units, so an astral character (a surrogate pair) reads back whole; [...s] would keep only its high surrogate.
// The finding a read that throws becomes: the same words the header checks' boundary uses (CodeRabbit 4601272476).
const threwDetail = e => 'the check threw, so its readings are missing: ' + reportField(String(e && e.message ? e.message : e)).slice(0, 160);
async function measureFragmentSwitch(page, origin, path, width) {
  await page.setViewport(width, 800);
  await page.goto(origin + path);
  const before = await page.evaluate(`(() => { const max = document.documentElement.scrollHeight - window.innerHeight; window.scrollTo(0, Math.floor(max / 2)); const hs = [...document.querySelectorAll('main h2[id]')].filter(h => h.getBoundingClientRect().top < 1); const h = hs[hs.length - 1]; return { id: h ? h.id : null, vh: window.innerHeight, max }; })()`);
  if (before.id !== null && sectionId(before.id) === null) return { id: null, error: `the heading id ${reportField(before.id)} is not a section id (the slug of a heading), so no measurement is taken on it` };
  if (!before.id) return { id: null, error: `no section heading is above the top of the window at ${width} px, scrolled to the middle of a ${before.max} px page, so the measurement has no section to follow` };
  const id = sectionId(before.id); // not null: the checks above returned for any other id, and for no heading
  const codes = charCodesOf(id);
  await page.evaluate(`document.querySelector('a.lang-link').click()`);
  // the switch goes to the other language: from the English file to Thai, from the Thai file to English (both directions)
  const otherLang = /^\/th(\/|$)/.test(path) ? 'en' : 'th';
  const want = langPath(englishOf(path), otherLang);
  let now = null;
  for (let i = 0; i < 60 && now !== want; i++) { await pause(150); now = await page.evaluate('location.pathname'); }
  if (now !== want) return { id: before.id, error: `the other-language link did not open ${reportField(want)} (the address is ${reportField(String(now))})` };
  for (let i = 0; i < 20 && (await page.evaluate('document.readyState')) !== 'complete'; i++) await pause(150);
  await pause(200);
  const after = await page.evaluate(`(() => { const h = document.getElementById(String.fromCharCode(${codes})); return h ? h.getBoundingClientRect().top : null; })()`);
  return { id: before.id, after, vh: before.vh };
}
// A fragment landing, then the switch, in the browser. From `path#fragment` the language link is focused (the keyboard path) and activated (Enter is a click). The
// other address must carry the same fragment. The numbers say why it does not: where the target sits, and how far the page can scroll.
// `move` is a page expression run after the landing (the page grows, or the reader scrolls); `there` is then the last section heading above the top edge.
async function measureFragmentLanding(page, origin, path, width, fragment, move) {
  await page.setViewport(width, 800);
  // Leave the document first: a fragment jump within the same document fires no load event, so goto would wait for one that never comes.
  await page.goto('about:blank');
  await page.goto(origin + path + '#' + fragment);
  const before = await page.evaluate(`(() => { const h = document.getElementById(String.fromCharCode(${charCodesOf(fragment)})); const max = document.documentElement.scrollHeight - window.innerHeight; return { scrollY: window.scrollY, max, target: h ? h.getBoundingClientRect().top : null, vh: window.innerHeight }; })()`);
  let there = null;
  if (move) {
    await page.evaluate(move);
    await pause(200);
    there = await page.evaluate(`(() => { window.dispatchEvent(new Event('scroll')); return [...document.querySelectorAll('main h2[id]')].filter(h => h.getBoundingClientRect().top < 1).map(h => h.id).pop() || null; })()`);
  }
  await page.evaluate(`document.querySelector('a.lang-link').focus()`);
  await pressKey(page, 'Enter');
  const want = langPath(englishOf(path), /^\/th(\/|$)/.test(path) ? 'en' : 'th');
  let now = null;
  for (let i = 0; i < 60 && now !== want; i++) { await pause(150); now = await page.evaluate('location.pathname'); }
  if (now !== want) return { before, error: `the other-language link did not open ${reportField(want)} (the address is ${reportField(String(now))})` };
  await pause(200);
  return { before, there, hash: await page.evaluate('location.hash') };
}
// A keyboard switch from `path#compare-title` writes the section into the link; Back restores that page, and a POINTER switch at the top (a real mouse press, detail 1)
// must open the other language at its top. A stale href from the first switch would open the section instead: the check reads the address the pointer switch opens.
const waitPathname = async (page, want) => { let now = null; for (let i = 0; i < 60 && now !== want; i++) { await pause(150); now = await page.evaluate('location.pathname'); } return now === want; };
async function measureBackAfterSwitch(page, origin, path, width) {
  await page.setViewport(width, 800);
  await page.goto('about:blank');
  await page.goto(origin + path + '#compare-title');
  const other = langPath(englishOf(path), /^\/th(\/|$)/.test(path) ? 'en' : 'th');
  await page.evaluate(`window.__k181 = 'before'; document.querySelector('a.lang-link').focus()`);
  await pressKey(page, 'Enter');
  if (!(await waitPathname(page, other))) return { error: `the keyboard switch did not open ${reportField(other)}` };
  await page.evaluate('history.back()');
  if (!(await waitPathname(page, path))) return { error: `Back did not return to ${reportField(path)}` };
  // The page's own JavaScript state survived the Back only if the browser restored the page from its back-forward cache (a reload starts it afresh).
  const restored = (await page.evaluate('window.__k181')) === 'before';
  // Not restored (measured on this browser: the reload starts the page afresh), so the DOM a cache restore would have shown is set by hand: the link carries the href the keyboard switch wrote.
  if (!restored) await page.evaluate(`document.querySelector('a.lang-link').setAttribute('href', String.fromCharCode(${charCodesOf(other + '#compare-title')}))`);
  await pause(200);
  await page.evaluate('window.scrollTo(0, 0)');
  await pause(200);
  const at = await page.evaluate(`(() => { const r = document.querySelector('a.lang-link').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  await page.send('Input.dispatchMouseEvent', { type: 'mousePressed', x: at.x, y: at.y, button: 'left', clickCount: 1 });
  await page.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: at.x, y: at.y, button: 'left', clickCount: 1 });
  if (!(await waitPathname(page, other))) return { error: `the pointer switch at the top did not open ${reportField(other)}` };
  await pause(200);
  return { hash: await page.evaluate('location.hash'), restored };
}
// The pageshow reset. A persisted pageshow must strip the links' fragments, and the remembered section must become the page's own hash (none here), so a
// keyboard activation at the top adds no fragment. Both are read from the link itself. Red: the reset removed in a scratch copy of web/ (its persisted test disabled).
async function measurePageshowReset(page, origin, path, width) {
  await page.setViewport(width, 800);
  await page.goto('about:blank');
  await page.goto(origin + path);
  const other = langPath(englishOf(path), /^\/th(\/|$)/.test(path) ? 'en' : 'th');
  await page.evaluate(`document.querySelector('a.lang-link').setAttribute('href', String.fromCharCode(${charCodesOf(other + '#compare-title')}))`);
  await page.evaluate(`window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))`);
  const afterPageshow = await page.evaluate(`document.querySelector('a.lang-link').getAttribute('href')`);
  // The remembered section: scroll so a section is above (the scroll keeps it), focus the link (the focus scrolls to the top, which keeps it), then a persisted pageshow.
  await page.goto('about:blank');
  await page.goto(origin + path);
  await page.evaluate(`window.scrollTo(0, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2))`);
  await pause(200);
  await page.evaluate(`document.querySelector('a.lang-link').focus()`);
  await pause(200);
  await page.evaluate(`window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))`);
  const keptHref = await page.evaluate(`(() => { const a = document.querySelector('a.lang-link'); a.click(); return a.getAttribute('href'); })()`);
  return { afterPageshow, keptHref };
}
export async function renderedChecks({ webDir, browser, checks = ALL_CHECKS, headers = true }) {
  const failures = [], measured = [], notes = [], languageFailed = new Set(), resourceSeen = new Set();
  const server = await browser.serve(webDir, { headers }); // a real server on 127.0.0.1, or the DevTools channel, whichever the browser can reach
  // A resource asked for by host name fails (the browser resolves none): one finding per page, language and address.
  const takeResourceFailures = (p, tag) => {
    for (const rf of p.resourceFailures.splice(0)) {
      if (rf.errorText !== NAME_NOT_RESOLVED) continue;
      const key = `${tag.page} ${tag.lang} ${rf.url}`;
      if (resourceSeen.has(key)) continue;
      resourceSeen.add(key);
      failures.push({ ...tag, check: 'resources', detail: `a resource was asked for by host name and could not be reached, because the browser resolves no host name: ${reportField(rf.url.slice(0, 160))}` });
    }
  };
  // Every page and language is measured in a browser context of its own (see browser.mjs): off the record, so it sees nothing of the profile's default context and leaves nothing in it. Before
  // the context is disposed its jar is read: any cookie from outside the served origin is a failure, names and domains only.
  let page = null, pageTag = null;
  const closePage = async () => {
    if (!page) return;
    const done = page;
    page = null;
    try {
      takeResourceFailures(done, pageTag);
      const bad = foreignCookies(await done.cookies());
      if (bad.length) failures.push({ ...pageTag, check: 'cookies', detail: jarDetail(bad, 'the browser context of this page') });
    } finally { await done.close(); }
  };
  try {
    for (const file of htmlPages(webDir)) {
      const path = urlPathOf(file);
      for (const lang of [langOf(file)]) {
        const tag = { page: file, lang };
        await closePage();
        page = await browser.newPage();
        pageTag = tag;
        // A read or a load that throws is that check's finding on this page, and the other checks and pages go on: no finding already collected is lost to one throw.
        const guarded = async (check, body) => { try { await body(); } catch (e) { failures.push({ ...tag, check, detail: threwDetail(e) }); } };
        const open = async width => {
          page.logs.length = 0;
          await page.setViewport(width, 800);
          await page.goto(server.origin + path);
          // The language is the file's own: nothing is clicked. A page whose html lang is not its file's language is measured in another language, so that is said, once.
          const got = await page.evaluate('document.documentElement.lang');
          if (got !== lang && !languageFailed.has(file + ' ' + lang)) {
            languageFailed.add(file + ' ' + lang);
            failures.push({ ...tag, check: 'language', detail: `the page's html lang is "${reportField(got)}", not "${lang}" (one language per file), so the measurements of this page would be those of another language` });
          }
          takeResourceFailures(page, tag);
        };
        if (checks.includes('reflow')) await guarded('reflow', async () => {
          await open(320);
          const m = await page.evaluate(`(${measureReflow})()`);
          measured.push({ ...tag, check: 'reflow', ...m });
          if (m.scrollWidth > m.clientWidth) failures.push({ ...tag, check: 'reflow', detail: `at 320 px the page scrolls sideways: scrollWidth ${m.scrollWidth} > clientWidth ${m.clientWidth}${m.over.length ? '; wider than the viewport: ' + m.over.map(reportField).join(', ') : ''}` });
        });
        if (checks.includes('images')) await guarded('images', async () => {
          await open(320);
          const m = await page.evaluate(`(${measureImages})()`);
          measured.push({ ...tag, check: 'images', images: m.images, clientWidth: m.clientWidth });
          if (m.over.length) failures.push({ ...tag, check: 'images', detail: `at 320 px an image is wider than the page: ${m.over.map(reportField).join('; ')}` });
        });
        if (checks.includes('lang-url')) {
          await open(320);
          // a read that throws is this check's finding, and the rest of the run goes on (CodeRabbit 4601272476)
          let head = null;
          try { head = await page.evaluate(`(${headLinks})()`); }
          catch (e) { failures.push({ ...tag, check: 'lang-url', detail: threwDetail(e) }); }
          if (head) {
            measured.push({ ...tag, check: 'lang-url', alternates: head.alternates.length });
            for (const p of langUrlProblems(head, path, lang, file)) failures.push({ ...tag, check: 'lang-url', detail: p });
          }
        }
        // An old link to a section that was folded into another lands on an alias: the switch must carry the id of the section itself.
        if (checks.includes('fragment') && (file === 'terms.html' || file === 'th/terms.html')) {
          // [the address's fragment, the section's own id]: the last short section of the page cannot scroll to the top.
          // After the landing: the page grows 5 px, as it can when the fonts arrive; the reader goes to the end; the reader goes back up, far and a little (own null: the section at that place).
          const grow = `(() => { const f = document.querySelector('footer'); f.style.paddingBottom = parseFloat(getComputedStyle(f).paddingBottom) + 5 + 'px'; })()`;
          const toEnd = `window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })`;
          const up = `window.scrollBy({ top: -3000, behavior: 'instant' })`;
          // Up, but only as far as keeps the landed heading on the screen: the reader has left the place the landing put them.
          const upSome = `(() => { const h = document.getElementById('status-of-this-document'); window.scrollBy({ top: -Math.min(600, Math.floor(window.innerHeight - h.getBoundingClientRect().top - 40)), behavior: 'instant' }); })()`;
          for (const [old, own, move] of [['limits-on-keys', 'subscriptions-and-credits'], ['s-9', 'subscriptions-and-credits'], ['status-of-this-document', 'status-of-this-document'], ['s-18', 'status-of-this-document'],
            ['status-of-this-document', 'status-of-this-document', grow], ['refunds', 'retention', toEnd], ['status-of-this-document', null, up], ['status-of-this-document', null, upSome]]) {
            let r;
            try { r = await measureFragmentLanding(page, server.origin, path, 1280, old, move); }
            catch (e) { r = { error: threwDetail(e) }; }
            measured.push({ ...tag, check: 'fragment', step: 'old link', width: 1280, ...r });
            if (r.error) failures.push({ ...tag, check: 'fragment', detail: `from ${path}#${old}: ${r.error}` });
            else if (r.hash !== '#' + (own || r.there) || (!own && r.there === old)) failures.push({ ...tag, check: 'fragment', detail: `from ${path}#${old}${move === grow ? ', after the page grew 5 px' : move ? ', after a scroll' : ''}, the language switch (focus, then Enter) opens ${reportField(r.hash || 'no fragment')}, not #${own || r.there}` });
          }
        }
        if (checks.includes('fragment') && (file === 'pricing.html' || file === 'th/pricing.html')) {
          for (const width of [1280, 390]) {
            let r;
            try { r = await measureFragmentLanding(page, server.origin, path, width, 'compare-title'); }
            catch (e) { r = { error: threwDetail(e) }; }
            measured.push({ ...tag, check: 'fragment', width, ...r });
            if (r.error) failures.push({ ...tag, check: 'fragment', detail: `at ${width} px: ${r.error}` });
            else if (r.hash !== '#compare-title') failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, from ${path}#compare-title, the language switch (focus, then Enter) opens ${reportField(r.hash || 'no fragment')}, not #compare-title; before the switch the page was at ${Math.round(r.before.scrollY)} of ${Math.round(r.before.max)} px, and the target sat ${Math.round(r.before.target)} px from the top of the ${r.before.vh} px window` });
          }
        }
        if (checks.includes('fragment') && (file === 'pricing.html' || file === 'th/pricing.html')) {
          for (const width of [1280, 390]) {
            let r;
            try { r = await measureBackAfterSwitch(page, server.origin, path, width); }
            catch (e) { r = { error: threwDetail(e) }; }
            measured.push({ ...tag, check: 'fragment', step: 'back', width, ...r });
            if (r.error) failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, after Back: ${r.error}` });
            else if (r.hash !== '') failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, a keyboard switch from ${path}#compare-title, Back, then a pointer switch at the top opens ${reportField(r.hash)} (the section the first switch remembered), not the top of the page` });
          }
        }
        if (checks.includes('fragment') && (file === 'pricing.html' || file === 'th/pricing.html')) {
          for (const width of [1280, 390]) {
            let r;
            try { r = await measurePageshowReset(page, server.origin, path, width); }
            catch (e) { r = { error: threwDetail(e) }; }
            measured.push({ ...tag, check: 'fragment', step: 'pageshow', width, ...r });
            if (r.error) failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, pageshow: ${r.error}` });
            else if (typeof r.afterPageshow !== 'string' || r.afterPageshow.includes('#')) failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, a persisted pageshow left the fragment in the language link: ${reportField(String(r.afterPageshow))}` });
            else if (typeof r.keptHref !== 'string' || r.keptHref.includes('#')) failures.push({ ...tag, check: 'fragment', detail: `at ${width} px, after a persisted pageshow a keyboard activation at the top still carries the remembered section: ${reportField(String(r.keptHref))}` });
          }
        }
        if (checks.includes('m5') && (file === 'terms.html' || file === 'th/terms.html')) {
          for (const width of [1280, 390]) {
            let r;
            try { r = await measureFragmentSwitch(page, server.origin, path, width); }
            catch (e) { r = { id: null, error: threwDetail(e) }; }
            measured.push({ ...tag, check: 'm5', width, ...r });
            if (r.error) failures.push({ ...tag, check: 'm5', detail: r.error });
            else if (r.after === null) failures.push({ ...tag, check: 'm5', detail: `at ${width} px the section ${reportField(r.id)} is not on the page the other-language link opens` });
            else if (r.after < -2 || r.after > r.vh * 0.5) failures.push({ ...tag, check: 'm5', detail: `at ${width} px the section ${reportField(r.id)} that was at the top before the switch sits ${Math.round(r.after)} px from the top of the window after it (it should be at the top)` });
          }
        }
        if (READING_CHECKS.some(c => checks.includes(c))) {
          // the reading theme: per colour scheme, each emulated on its own (a prose page is light for a light device and dark for a dark one)
          for (const scheme of ['light', 'dark']) {
            await page.setColorScheme(scheme);
            await open(1280);
            const th = await page.evaluate(`(${measureTheme})()`);
            const stag = { ...tag, scheme };
            const wantBg = scheme === 'light' ? READING.light.bg : READING.dark.bg;
            // the theme is a property of the page's file, measured in that file's own language (one language per file)
            if (checks.includes('theme')) {
              measured.push({ ...stag, check: 'theme', job: th.job, image: th.image, color: th.color, colorScheme: th.scheme });
              if (th.job === 'prose') {
                if (th.image !== 'none') failures.push({ ...stag, check: 'theme', detail: `a prose page has a background image (${reportField(th.image.slice(0, 60))}): the reading theme's ground is solid` });
                const got = parseColor(th.color), want = parseColor(wantBg);
                if (!got || got.r !== want.r || got.g !== want.g || got.b !== want.b) failures.push({ ...stag, check: 'theme', detail: `in the ${scheme} scheme the ground is ${reportField(th.color)}, expected ${wantBg}` });
                if (!/light/.test(th.scheme) || !/dark/.test(th.scheme)) failures.push({ ...stag, check: 'theme', detail: `color-scheme is "${reportField(th.scheme)}", expected light and dark` });
              } else if (th.job === 'default') {
                if (/light/.test(th.scheme) && /dark/.test(th.scheme)) failures.push({ ...stag, check: 'theme', detail: 'a default page carries the color-scheme of the reading theme (light dark): the theme leaked into it' });
              } else failures.push({ ...stag, check: 'theme', detail: `the page declares no job (data-job is ${reportField(th.job)})` });
            }
            if (th.job === 'prose') {
              if (checks.includes('contrast')) {
                const m = await page.evaluate(`(${measureContrast})()`);
                measured.push({ ...stag, check: 'contrast', read: m.read, worst: m.worst });
                if (m.read < 5) failures.push({ ...stag, check: 'contrast', detail: `only ${m.read} text elements were read, so the contrast check measured too little` });
                for (const x of m.fails) failures.push({ ...stag, check: 'contrast', detail: `under the floor in the ${scheme} scheme: ${reportField(x)}${m.failCount > m.fails.length ? ` (and ${m.failCount - m.fails.length} more)` : ''}` });
              }
              if (checks.includes('measure') && scheme === 'light') {
                const m = await page.evaluate(`(${measureLines})(String.fromCharCode(${charCodesOf('main')}), String.fromCharCode(${charCodesOf(lang)}))`);
                measured.push({ ...tag, check: 'measure', ...m });
                if (m.lines < LEAST_LINES[lang]) failures.push({ ...tag, check: 'measure', detail: `only ${m.lines} lines were read` });
                if (lang === 'en' && m.max > MAX_LATIN_CHARS) failures.push({ ...tag, check: 'measure', detail: `a rendered line holds ${m.max} characters; the reading measure is at most ${MAX_LATIN_CHARS} (SC 1.4.8, as a target)` });
              }
              if (checks.includes('lineheight') && scheme === 'light') {
                const rows = await page.evaluate(`(${measureLineHeights})(String.fromCharCode(${charCodesOf('main')}))`);
                const want = LINE_HEIGHT[lang];
                const off = rows.filter(r => r.ratio === null || r.ratio < want[0] - 0.005 || r.ratio > want[1] + 0.005);
                const ratios = rows.map(r => r.ratio).filter(x => x !== null);
                measured.push({ ...tag, check: 'lineheight', read: rows.length, min: Math.min(...ratios), max: Math.max(...ratios) });
                if (rows.length < 5) failures.push({ ...tag, check: 'lineheight', detail: `only ${rows.length} text elements were read` });
                for (const r of off.slice(0, 4)) failures.push({ ...tag, check: 'lineheight', detail: `${reportField(r.tag)}${r.cls ? '.' + reportField(r.cls) : ''} has a line height of ${r.ratio === null ? 'normal' : r.ratio.toFixed(3)} times its size; the ${lang === 'th' ? 'Thai text is 1.65' : 'Latin text is at least 1.5'}` });
              }
            }
          }
          await page.setColorScheme('');
        }
        const note = (check, detail) => failures.push({ ...tag, check, detail });
        if (checks.includes('billing') && (file === 'pricing.html' || file === 'th/pricing.html')) await billingCheck(page, open, tag, note, measured);
        if (checks.includes('large-text')) await largeTextCheck(page, open, tag, note, measured);
        if (checks.includes('zoom') || checks.includes('csp')) {
          // the one load serves both checks: when it throws, each of them says so
          let loaded = true;
          try { await open(1280); } catch (e) { loaded = false; for (const c of ['csp', 'zoom'].filter(c => checks.includes(c))) failures.push({ ...tag, check: c, detail: threwDetail(e) }); }
          if (loaded && checks.includes('csp')) await guarded('csp', async () => {
            const { violations, notes: said } = classifyLogs(page.logs);
            measured.push({ ...tag, check: 'csp', violations: violations.length, notes: said.length });
            for (const l of violations) failures.push({ ...tag, check: 'csp', detail: violationDetail(l) });
            for (const n of said) notes.push({ ...tag, kind: n.kind, text: n.text });
          });
          if (loaded && checks.includes('zoom')) await guarded('zoom', async () => {
            await page.evaluate(`document.documentElement.style.setProperty('font-size', '200%', 'important')`);
            await page.evaluate('document.fonts.ready.then(() => true)');
            const m = await page.evaluate(`(${measureZoom})()`);
            const rootPx = await page.evaluate('parseFloat(getComputedStyle(document.documentElement).fontSize)');
            measured.push({ ...tag, check: 'zoom', rootPx, textElementsRead: m.read, issues: m.issues.length });
            for (const issue of m.issues) failures.push({ ...tag, check: 'zoom', detail: `at 200% text: ${reportField(issue)}` });
            if (m.read === 0) failures.push({ ...tag, check: 'zoom', detail: 'no text element was read, so the zoom check measured nothing' });
          });
        }
        if (checks.includes('glyphs')) await guarded('glyphs', async () => {
          await open(1280);
          const els = await thaiElementFaces(page);
          measured.push({ ...tag, check: 'glyphs', read: els.length });
          if (lang === 'th' && els.length === 0) failures.push({ ...tag, check: 'glyphs', detail: 'no Thai text element was read, so the glyphs check measured nothing' });
          for (const el of els) {
            if (el.error) { failures.push({ ...tag, check: 'glyphs', detail: `${reportField(el.tag)} "${reportField(el.sample)}": the browser could not read its faces: ${reportField(el.error.slice(0, 160))}` }); continue; }
            const why = glyphVerdict(el.fonts);
            if (why) failures.push({ ...tag, check: 'glyphs', detail: `${reportField(el.tag)} "${reportField(el.sample)}": ${why}` });
          }
        });
        await headerChecks(page, server.origin, path, lang, tag, checks, failures, measured);
      }
    }
  } finally { await closePage(); await server.close(); }
  // After every run: the profile's default context must hold no cookie from outside the served origin (Edge signs the computer's Microsoft account in there by itself unless it is told not to). Read, never cleared.
  const stray = foreignCookies(await browser.defaultCookies());
  if (stray.length) failures.push({ page: '(browser profile)', lang: '-', check: 'cookies', detail: jarDetail(stray, `the default context of the browser profile ${reportField(browser.profile)}`) });
  return { failures, measured, notes };
}

// ── the command line ─────────────────────────────────────────────────────────────────────────────────────────────
// The NOTE line of a run: the browser's messages about the response headers. Each message is text this run did not write, so each enters the line escaped (lib/report-field.mjs).
export function noteLine(notes) {
  const texts = [...new Set(notes.map(n => reportField(n.text.slice(0, 160))))].sort();
  return `NOTE rendered-check: the browser reported ${notes.length} message(s) about the response headers on ${new Set(notes.map(n => n.page)).size} page(s) that are not a CSP violation and do not fail this run: ${texts.join(' | ')}`;
}

// ---- The focus leg (WCAG 2.2 SC 2.4.7 and 2.5.8, the amount picker). Run only by --only focus, on a switch-on copy of the tracked tree.
// Not in ALL_CHECKS: it builds a copy and presses real keys on the picker, so a plain run does not pay for it.
export const LEG_CHECKS = ['focus'];
const LEG_PAGES = [['en', '/top-up.html'], ['th', '/th/top-up.html']];

// One line per control: FOCUS with its JSON when it passes, FAIL naming the reason when it does not.
export function focusLine(r) {
  if (r.focusVisible && r.targetOk) return 'FOCUS ' + JSON.stringify(r);
  const why = [!r.focusVisible && 'no visible focus', !r.targetOk && 'target under 24 CSS px and no spacing exception'].filter(Boolean).join('; ');
  return `FAIL focus ${r.lang} ${r.stage} ${r.control}: ${why}`;
}

// The switch-on copy: the tracked files only (as the picker tests copy them), built with KOLWEN_TOPUP=1 in the child's environment only.
// Returns the folder to remove and the web folder to serve. The caller removes the folder in its finally.
function switchOnCopy(root) {
  const dir = makeOwnFolder(osTmp(), 'kolwen-focus-leg-');
  const home = joinPath(dir, 'home');
  makeDir(home);
  writeTextFile(joinPath(home, 'empty.gitconfig'), '');
  const env = { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, GIT_CONFIG_GLOBAL: joinPath(home, 'empty.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
  const listed = spawnChildSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', timeout: 60000, env });
  if (listed.status !== 0) { removeOwnFolder(dir); throw new Error('git ls-files failed for the switch-on copy'); }
  try {
  for (const rel of listed.stdout.split('\0').filter(Boolean)) {
    const from = joinPath(root, rel);
    if (!pathExists(from)) continue;
    const to = joinPath(dir, rel);
    makeDir(dirOf(to), { recursive: true });
    copyFileTreeSync(from, to);
  }
  } catch (e) {
    removeOwnFolder(dir);
    throw e;
  }
  const buildEnv = { ...env, KOLWEN_TOPUP: '1' };
  delete buildEnv.KOLWEN_TOPUP_EU;
  const built = spawnChildSync(process.execPath, ['--max-old-space-size=512', joinPath(dir, 'scripts/legal-pages.mjs'), '--write'], { encoding: 'utf8', timeout: 120000, cwd: dir, env: buildEnv });
  if (built.status !== 0) { removeOwnFolder(dir); throw new Error('the switch-on build failed: exit ' + built.status); }
  return { dir, web: joinPath(dir, 'web') };
}

// Runs in the page: the focused element, its focused and unfocused outline and shadow, and its box.
function legFocusProbe() {
  const el = document.activeElement;
  if (!el || el === document.body) return null;
  const read = () => { const c = getComputedStyle(el); return { outlineStyle: c.outlineStyle, outlineWidth: c.outlineWidth, outlineColor: c.outlineColor, boxShadow: c.boxShadow }; };
  // The effective opacity: the product of this element's and every ancestor's computed opacity.
  let opacity = 1;
  for (let e = el; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity);
  const focused = { focusVisible: el.matches(':focus-visible'), ...read(), opacity };
  const r = el.getBoundingClientRect();
  el.blur();
  const unfocused = read();
  el.focus();
  return { id: el.id || '', tag: el.tagName.toLowerCase(), type: el.type || '', value: el.value !== undefined ? String(el.value) : '', text: (el.textContent || '').trim().slice(0, 40), action: el.getAttribute('data-action') || '', near: !!document.querySelector('[data-action="back"]') && el.parentElement === document.querySelector('[data-action="back"]').parentElement, box: { x: r.x, y: r.y, w: r.width, h: r.height }, focused, unfocused };
}

// Runs in the page: every visible control on the page's main column, and the index of the focused one, so the spacing exception drops only that control.
function legTargetsProbe() {
  const scope = document.querySelector('main') || document.body;
  const els = [...scope.querySelectorAll('input:not([type=hidden]), select, button, a[href]')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
  const boxes = els.map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  return { boxes, active: els.indexOf(document.activeElement) };
}

// Pure: the other controls, dropping only the one under test by its index (two controls on one box are still neighbours of each other).
export const othersOf = (targets, active) => targets.filter((_, i) => i !== active);


// The stops the design requires by Tab, by key, with the label a FAIL line names.
const TAB_LABEL = { country: 'country', postal: 'postal code', continue: 'Continue', confirm: 'Confirm', back: 'Back' };
const keyOf = p => (p.id === 'topup-country' ? 'country' : p.id === 'topup-postal' ? 'postal' : p.type === 'submit' ? 'continue' : p.action === 'back' ? 'back' : (p.tag === 'button' && p.near) ? 'confirm' : '');
// One page, one language: Tab to the picker's radio group, walk every radio with real ArrowDown presses, Tab through the rest of the picker and submit, then Tab through the review to Confirm and Back.
// Returns how many controls were judged. A control the arrows did not reach is a FAIL line, never a silent skip.
async function legPage(page, lang, lines, failures, path) {
  let judged = 0;
  const keys = new Set();
  const fail = line => { if (line.startsWith('FAIL')) failures.push({ page: path, lang, check: 'focus', detail: line }); };
  const record = (stage, p, boxes) => {
    const others = othersOf(boxes.boxes, boxes.active);
    const control = keyOf(p) === 'country' || keyOf(p) === 'postal' ? TAB_LABEL[keyOf(p)] : p.type === 'radio' ? 'pack ' + p.value : (p.text || p.tag);
    const r = { lang, stage, control, focusVisible: focusVisible(p.focused, p.unfocused), targetOk: targetOk(p.box, others) };
    const line = focusLine(r);
    lines.push(line);
    fail(line);
    judged++;
    keys.add(keyOf(p));
  };
  const probe = () => page.evaluate(`(${legFocusProbe.toString()})()`);
  const targets = () => page.evaluate(`(${legTargetsProbe.toString()})()`);
  const radioValues = await page.evaluate(`(${legRadioValues.toString()})()`);
  const reached = new Set();
  let grouped = false;
  // Continue opens the review only with a quote, and the static server has no quote route: the page gets a stub answer and a country that uses a postal code, so both fields are walked.
  await page.evaluate(`(${legSetPlace.toString()})()`);
  for (let i = 0; i < 30; i++) {
    await pressKey(page, 'Tab');
    const p = await probe();
    if (!p) continue;
    if (p.type === 'radio') {
      if (grouped) continue;
      grouped = true;
      reached.add(p.value);
      record('picker', p, await targets());
      // The group is one Tab stop: the arrow keys walk the rest, and each arrow press checks the radio it lands on.
      const walk = arrowWalk(radioValues, p.value);
      for (let k = 0; k < walk.presses; k++) {
        await pressKey(page, 'ArrowDown');
        const q = await probe();
        if (q && q.type === 'radio') { reached.add(q.value); record('picker', q, await targets()); }
      }
      // Leave a preset checked, so Continue can submit: when the walk ends on Other, one more press returns to the radio Tab landed on, a preset.
      if (walk.finalPress) await pressKey(page, 'ArrowDown');
      continue;
    }
    record('picker', p, await targets());
    if (p.type === 'submit' || (p.tag === 'button' && /continue/i.test(p.text))) { await pressKey(page, 'Enter'); break; }
  }
  for (const v of missingReach(radioValues, reached)) {
    const line = `FAIL focus ${lang} picker pack ${v}: not reached by the arrow keys`;
    lines.push(line);
    fail(line);
    judged++;
  }
  await pause(800);
  let confirm = false, back = false;
  for (let i = 0; i < 30 && !(confirm && back); i++) {
    await pressKey(page, 'Tab');
    const p = await probe();
    if (!p || p.tag !== 'button') continue;
    if (p.action === 'back') { if (back) continue; back = true; }
    else if (p.near) { if (confirm) continue; confirm = true; }
    else continue;
    record('review', p, await targets());
  }
  if (postalBeforeCountry(keys)) {
    const line = `FAIL focus ${lang} picker ${TAB_LABEL.postal}: reached by Tab before ${TAB_LABEL.country}`;
    lines.push(line);
    fail(line);
    judged++;
  }
  for (const k of missingTab(['country', 'postal', 'continue', 'confirm', 'back'], keys)) {
    const line = `FAIL focus ${lang} ${k === 'confirm' || k === 'back' ? 'review' : 'picker'} ${TAB_LABEL[k]}: not reached by Tab`;
    lines.push(line);
    fail(line);
    judged++;
  }
  return judged;
}

// Runs in the page: a stub quote in place of the billing service, then a country and a postal code chosen as a visitor would.
function legSetPlace() {
  window.fetch = async (url, init) => { const a = JSON.parse(init.body); return { status: 200, json: async () => ({ quote_id: 'leg', amount_minor: a.amount_minor, currency: a.currency, country: a.country, credits: a.amount_minor * 10, tax_minor: 0, total_minor: a.amount_minor, place_known: true }) }; };
  for (const [id, value] of [['topup-country', 'DE'], ['topup-postal', '10115']]) {
    const e = document.getElementById(id);
    if (!e) return;
    e.value = value;
    e.dispatchEvent(new Event('change', { bubbles: true }));
  }
}

// Pure: the expected values the arrow walk did not reach.
export const missingReach = (expected, reached) => expected.filter(v => !reached.has(v));
// Pure: the ArrowDown presses that walk one radio group from the radio Tab landed on, as the browser moves: the next radio in document order,
// wrapping from the last to the first. The presses reach every other radio once. finalPress is true when the radio the walk ends on is Other,
// so one more press returns to the landed radio, which is a preset wherever Other sits.
export function arrowWalk(values, landed) {
  const start = values.indexOf(landed);
  if (start < 0) throw new RangeError('arrowWalk: ' + landed + ' is not a radio of the group');
  const end = (start + values.length - 1) % values.length;
  return { presses: values.length - 1, finalPress: values[end] === 'other' };
}
// Pure: the required Tab stops (by key) the walk did not reach.
export const missingTab = (expected, reached) => expected.filter(k => !reached.has(k));
// reached holds the controls in the order Tab first visited them: the country comes before the postal code (section 6).
export const postalBeforeCountry = reached => {
  const order = [...reached];
  const country = order.indexOf('country'), postal = order.indexOf('postal');
  return country >= 0 && postal >= 0 && postal < country;
};

// Runs in the page: the value of every radio in the amount group, in document order.
function legRadioValues() {
  return [...document.querySelectorAll('input[type=radio][name=amount]')].map(r => r.value);
}

// ---- Typing (the typing rows of section 6 of the amount picker design): the same leg, on a fresh load of each page after its walk.
// Pure judge for the typing row that keeps focus and the caret in the amount field when typing selects Other: focus stays in the field, the caret stands
// right after the character typed (not at the end of the text), the value is what was typed, and Other is checked. Returns the reasons it fails.
export function judgeTyping34(s) {
  const fails = [];
  if (!s.focusIsField) fails.push("focus left the amount field");
  if (s.selectionStart !== s.caretAfter || s.selectionEnd !== s.caretAfter) fails.push("caret at " + s.selectionStart + "-" + s.selectionEnd + ", expected " + s.caretAfter);
  if (s.value !== s.expectedValue) fails.push("value " + JSON.stringify(s.value) + ", expected " + JSON.stringify(s.expectedValue));
  if (!s.otherChecked) fails.push("Other is not checked");
  return fails;
}
// Pure judge for the typing row that exposes Other as checked and every preset as not checked in the accessibility tree when typing selects Other.
// The reads come from the browser (Accessibility.getPartialAXTree per radio). A radio not read, or read with no checked state, is a FAIL.
export function judgeRadios41(reads, groupCount) {
  const fails = [];
  const others = reads.filter(r => r.value === "other").length;
  if (others !== 1) fails.push("exactly one radio is Other, found " + others);
  if (reads.length !== groupCount) fails.push("read " + reads.length + " radios of " + groupCount + " in the group");
  const unread = reads.filter(r => r.role !== "radio" || r.checked === undefined).length;
  if (unread) fails.push(unread + " radio(s) not read as a radio with a checked state");
  for (const r of reads) {
    if (r.checked === undefined) continue;
    if (r.value === "other" && r.checked !== true) fails.push("Other is not checked in the accessibility tree");
    if (r.value !== "other" && r.checked !== false) fails.push("preset " + r.value + " is checked in the accessibility tree");
  }
  return fails;
}
const TYPING_34 = "keeps focus and the caret in the amount field when typing selects Other";
const TYPING_41 = "exposes Other as checked and every preset as not checked in the accessibility tree when typing selects Other";
// One key press that types one character, through Input.dispatchKeyEvent, as the browser sees a key.
async function typeKey(page, ch) {
  await page.send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, text: ch, unmodifiedText: ch });
  await page.send("Input.dispatchKeyEvent", { type: "keyUp", key: ch });
}
async function typingPage(page, lang, lines, failures, path, url) {
  await page.goto(url);
  await pause(300);
  const fail = (row, why) => { const line = "FAIL focus " + lang + " typing: " + row + ": " + why.join("; "); lines.push(line); failures.push({ page: path, lang, check: "focus", detail: line }); };
  const pass = (row, state) => lines.push("FOCUS typing " + lang + " " + row + " " + JSON.stringify(state));
  const radioValues = await page.evaluate(`(${legRadioValues.toString()})()`);
  // Keeps focus and the caret in the amount field when typing selects Other: 19 typed, the preset chosen again, the caret set after the 1, then 5 typed there.
  await page.goto(url);
  await pause(300);
  await page.evaluate(`document.getElementById("amount-other").focus()`);
  await typeKey(page, "1"); await typeKey(page, "9");
  await page.evaluate(`(() => { document.querySelector('input[name=amount][value="2000"]').click(); document.getElementById("amount-other").focus(); })()`);
  await page.evaluate(`(() => { var f = document.getElementById("amount-other"); f.focus(); f.setSelectionRange(1, 1); })()`);
  await typeKey(page, "5");
  const s34 = await page.evaluate(`(() => { var f = document.getElementById("amount-other"); return { focusIsField: document.activeElement === f, selectionStart: f.selectionStart, selectionEnd: f.selectionEnd, value: f.value, otherChecked: !!document.querySelector('input[name=amount][value="other"]').checked }; })()`);
  const state34 = { ...s34, caretAfter: 2, expectedValue: "159" };
  const why34 = judgeTyping34(state34);
  if (why34.length) fail(TYPING_34, why34); else pass(TYPING_34, state34);
  // Keeps focus and the caret in the amount field when typing removes an error: Continue shows the error, then one character is typed inside the text.
  await page.goto(url);
  await pause(300);
  await page.evaluate(`document.getElementById("amount-other").focus()`);
  await typeKey(page, "1"); await typeKey(page, "9");
  await pressKey(page, "Enter");
  await pause(200);
  const errorShown = await page.evaluate(`document.getElementById("amount-error") !== null`);
  await page.evaluate(`(() => { var f = document.getElementById("amount-other"); f.focus(); f.setSelectionRange(1, 1); })()`);
  await typeKey(page, "5");
  const errorCaret = await page.evaluate(`(() => { var f = document.getElementById("amount-other"); return { focusIsField: document.activeElement === f, selectionStart: f.selectionStart, selectionEnd: f.selectionEnd, value: f.value, otherChecked: !!document.querySelector('input[name=amount][value="other"]').checked }; })()`);
  const errorCaretState = { ...errorCaret, caretAfter: 2, expectedValue: "159" };
  const errorGone = await page.evaluate(`document.getElementById("amount-error") === null`);
  const errorCaretWhy = [...judgeTyping34(errorCaretState), ...(errorShown ? [] : ["no error was on show before the 5 was typed"]), ...(errorGone ? [] : ["the error was still on show after the 5 was typed"])];
  const ERROR_CARET_ROW = "keeps focus and the caret in the amount field when typing removes an error";
  if (errorCaretWhy.length) fail(ERROR_CARET_ROW, errorCaretWhy); else pass(ERROR_CARET_ROW, errorCaretState);
  // Exposes Other as checked and every preset as not checked in the accessibility tree when typing selects Other: a fresh load, a preset chosen, typed once.
  await page.goto(url);
  await pause(300);
  await page.evaluate(`(() => { document.querySelector('input[name=amount][value="2000"]').click(); document.getElementById("amount-other").focus(); })()`);
  // Row 41: a preset chosen before, then typing selects Other; the browser reads every radio of the group.
  await typeKey(page, "1");
  const doc = await page.send("DOM.getDocument", { depth: 0 });
  const { nodeIds } = await page.send("DOM.querySelectorAll", { nodeId: doc.root.nodeId, selector: "input[type=radio][name=amount]" });
  const reads = [];
  for (const nodeId of nodeIds) {
    const { attributes } = await page.send("DOM.getAttributes", { nodeId });
    const attrs = {};
    for (let i = 0; i + 1 < attributes.length; i += 2) attrs[attributes[i]] = attributes[i + 1];
    const { nodes } = await page.send("Accessibility.getPartialAXTree", { nodeId, fetchRelatives: false });
    const node = nodes && nodes[0];
    const prop = node && (node.properties || []).find(p => p.name === "checked");
    const checked = prop ? (prop.value.value === true || prop.value.value === "true") : undefined;
    reads.push({ value: attrs.value, role: node && node.role ? node.role.value : undefined, checked });
  }
  const why41 = judgeRadios41(reads, radioValues.length);
  if (why41.length) fail(TYPING_41, why41); else pass(TYPING_41, reads);
  return { radioValues };
}
// The focus leg: a copy of the tree, served, both languages. A language that throws is one FAIL line and the other language still runs.
// The copy is removed in every case, even when the server's close rejects (the close error is rethrown after the removal).
export async function focusLeg(browser, root, { makeCopy = switchOnCopy } = {}) {
  const lines = [], failures = [];
  const { dir, web } = makeCopy(root);
  let server = null;
  try {
    server = await browser.serve(web, { headers: true });
    for (const [lang, path] of LEG_PAGES) {
      let page = null;
      try {
        page = await browser.newPage();
        await page.setViewport(1024, 800);
        await page.goto(server.origin + path);
        await pause(300);
        const judged = await legPage(page, lang, lines, failures, path);
        await typingPage(page, lang, lines, failures, path, server.origin + path);
        lines.push('COUNT focus ' + lang + ' ' + judged + ' controls judged');
      } catch (e) {
        const line = 'FAIL focus ' + lang + ' page: the leg threw, so its readings are missing: ' + reportField(String(e && e.message ? e.message : e)).slice(0, 160);
        lines.push(line);
        failures.push({ page: path, lang, check: 'focus', detail: line });
      } finally {
        if (page) await page.close().catch(() => {});
      }
    }
  } finally {
    try { if (server) await server.close(); }
    finally { removeOwnFolder(dir); }
  }
  return { lines, failures };
}

// The page checks, and the focus leg when asked for it.
export async function runChecks({ webDir, browser, checks, headers, root, focusOptions = {} }) {
  const pageChecks = checks.filter(c => !LEG_CHECKS.includes(c));
  const got = pageChecks.length ? await renderedChecks({ webDir, browser, checks: pageChecks, headers }) : { failures: [], measured: [], notes: [] };
  if (checks.some(c => LEG_CHECKS.includes(c))) {
    // A setup failure (the copy or its build) is one named focus FAIL beside the other findings, never a lost run.
    try {
      const leg = await focusLeg(browser, root, focusOptions);
      for (const l of leg.lines) console.log(l);
      got.failures.push(...leg.failures);
    } catch (e) {
      got.failures.push({ page: 'focus leg', lang: '-', check: 'focus', detail: 'the focus leg did not run: ' + reportField(String(e && e.message ? e.message : e)).slice(0, 160) });
    }
  }
  return got;
}

// One line per browser start (each attempt), on stdout, and the same rows in the step summary when GITHUB_STEP_SUMMARY names a file. A write failure is reported on stderr only.
let printedStarts = 0;
function reportStarts() {
  const recs = startTimings.slice(printedStarts);
  printedStarts = startTimings.length;
  for (const r of recs) console.log(startLine(r));
  const summary = process.env.GITHUB_STEP_SUMMARY;
  if (recs.length && summary) { try { appendFileSync(summary, startSummary(recs)); } catch (e) { console.error('rendered-check: the step summary could not be written: ' + reportField(e && e.message ? e.message : e)); } }
}

async function main() {
  const args = process.argv.slice(2);
  const take = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  if (args.includes('-h') || args.includes('--help')) { console.log('usage: node scripts/rendered-check.mjs [--web <dir>] [--only ' + [...ALL_CHECKS, ...LEG_CHECKS].join(',') + '] [--no-headers]\n  renders every page of web/ in a headless Chromium-family browser (on Windows the one inside WSL), in both languages: 320 px reflow, 200% text, no CSP violation, and the reading theme (ground, contrast per colour scheme, line heights, line length). KOLWEN_BROWSER names the binary.'); return; }
  const known = new Set(['--web', '--only', '--no-headers', '-h', '--help']);
  const bad = args.find((a, i) => a.startsWith('-') && !known.has(a));
  if (bad) { console.error('unknown argument ' + bad); process.exitCode = 2; return; }
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const webDir = resolve(take('--web') ?? resolve(root, 'web'));
  const only = take('--only');
  const checks = only ? only.split(',') : ALL_CHECKS;
  if (checks.some(c => !ALL_CHECKS.includes(c) && !LEG_CHECKS.includes(c))) { console.error('--only takes ' + [...ALL_CHECKS, ...LEG_CHECKS].join(', ')); process.exitCode = 2; return; }
  const refused = languageProblems(webDir, checks);
  if (refused.length) { for (const p of refused) console.error('FAIL rendered-check: ' + p); process.exitCode = 1; return; }
  const route = findRoute();
  if (route.kind !== 'native' && route.kind !== 'wsl') {
    const msg = `${route.why}, so the rendered checks (${checks.join(', ')}) did not run here`;
    if (process.env.CI === 'true') { console.error('FAIL rendered-check: ' + msg + '. In CI a missing browser is a failure, never a skip.'); process.exitCode = 1; } else {
      console.log(`NOT RUN HERE rendered-check: ${msg}. This is not a pass: the pass is the pull request's CI (the rendered job), or a person's own browser looking at the pages.`);
      process.exitCode = EXIT_NOT_RUN_HERE;
    }
    return;
  }
  let browser;
  try { browser = await launchBrowser({ route }); } finally { reportStarts(); }
  try {
    const { failures, measured, notes } = await runChecks({ webDir, browser, checks, headers: !args.includes('--no-headers'), root });
    for (const f of failures) console.log(failLine(f));
    if (notes.length) console.log(noteLine(notes));
    for (const m of measured.filter(x => x.check === 'fragment')) console.log('FRAGMENT ' + JSON.stringify({ page: m.page, width: m.width, hash: m.hash ?? null, error: m.error ?? null, step: m.step ?? 'landing', restored: m.restored ?? null, afterPageshow: m.afterPageshow ?? null, keptHref: m.keptHref ?? null, before: m.before && { scrollY: Math.round(m.before.scrollY), max: Math.round(m.before.max), target: m.before.target === null ? null : Math.round(m.before.target) } }));
    for (const m of measured.filter(x => x.check === 'm5')) console.log('M5 ' + JSON.stringify({ page: m.page, width: m.width, section: m.id, after_top_px: m.after === undefined ? null : Math.round(m.after * 10) / 10, window_height: m.vh, error: m.error ?? null }));
    const pages = new Set(measured.map(m => m.page)).size;
    if (failures.length) { console.error(`rendered-check FAILED: ${failures.length} finding(s) over ${pages} page(s)`); process.exitCode = 1; return; }
    console.log(`rendered-check passed: ${pages} page(s), one language per file, ${checks.join(' + ')} (${measured.length} measurements) in ${reportField(browser.label)}`);
  } finally { await browser.close(); }
}

if (isMainModule(import.meta.url)) main().catch(e => { console.error('FAIL rendered-check: ' + reportField(e && e.message ? e.message : e)); process.exitCode = 1; });
