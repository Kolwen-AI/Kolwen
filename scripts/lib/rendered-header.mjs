// The header and keyboard checks of scripts/rendered-check.mjs (the header specs C1 to C4): moved out unchanged in logic, so the
// run file stays under its size signal. rendered-check.mjs imports them and re-exports the names it always exported.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportField } from './report-field.mjs';

// ── skip, header, keys: the header's keyboard and layout (the header specs C1 to C4, the design seat's order 2026-11-16b) ────────────────────────
// Every such check starts from a FRESH load in the language it measures: the language is put in the store and the page is loaded again, so the page script applies it on load and
// nothing is clicked (a click moves focus, which is the thing being checked). Keys go through Input.dispatchKeyEvent, so the browser's own key handling moves focus and presses.
// The catalogue strings come from web-src/i18n (the file, never a copy here); the header's names and order are read from the page.
const CATALOGUE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web-src', 'i18n');
const HEADER_CHECKS = ['skip', 'header', 'keys'];
const KEY_CODES = { Tab: { code: 'Tab', vk: 9 }, Enter: { code: 'Enter', vk: 13, text: '\r' }, Space: { code: 'Space', vk: 32, text: ' ' }, ArrowDown: { code: 'ArrowDown', vk: 40 } };
// The store is cleared first: one page holds one browser context, and a press in an earlier case saves its language there, which would otherwise greet the next "fresh" load.
async function freshLoad(page, origin, path, lang, width = 1280, height = 400) {
  await page.setViewport(width, height);
  await page.goto(origin + path);
  await page.evaluate(`(() => { try { localStorage.removeItem('kolwen-lang'); } catch (e) { /* storage may be blocked: nothing to clear */ } return true; })()`);
  await page.goto(origin + path); // the page script reads the store on this load, so it sees the cleared one
  if (lang === 'th') {
    await page.evaluate(`(() => { try { localStorage.setItem('kolwen-lang', 'th'); } catch (e) { /* storage may be blocked: the page keeps its own address's language */ } return true; })()`);
    await page.goto(origin + path);
  }
}
export async function pressKey(page, name) {
  const k = KEY_CODES[name];
  const base = { key: name === 'Space' ? ' ' : name, code: k.code, windowsVirtualKeyCode: k.vk, nativeVirtualKeyCode: k.vk };
  await page.send('Input.dispatchKeyEvent', { type: 'keyDown', ...base, ...(k.text ? { text: k.text, unmodifiedText: k.text } : {}) });
  await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
}
// What holds focus, named: a skip link by its language, the header's mark, its Pricing link, a header language button by its own language and the nav's language, or main.
function focusInfo() {
  const el = document.activeElement;
  if (!el || el === document.body) return { kind: 'body' };
  let kind = 'other:' + el.tagName.toLowerCase();
  if (el.matches('a.skip')) kind = 'skip:' + el.getAttribute('lang');
  else if (el.matches('.site-header a.hmark')) kind = 'mark';
  else if (el.matches('.site-header a:not(.lang-link)[href="/pricing"], .site-header a:not(.lang-link)[href="/th/pricing"]')) kind = 'pricing';
  else if (el.matches('.site-header a.lang-link')) kind = 'lang:' + el.getAttribute('hreflang');
  else if (el.tagName === 'MAIN') kind = 'main:' + el.id;
  const r = el.getBoundingClientRect();
  // The effective opacity: the product of the element's own and its ancestors' opacity (a focused link at opacity 0 is invisible, whatever its colour).
  let opacity = 1;
  for (let e = el; e; e = e.parentElement) opacity *= parseFloat(getComputedStyle(e).opacity);
  return { kind, opacity, rect: { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }, clip: getComputedStyle(el).clipPath, vw: document.documentElement.clientWidth, vh: window.innerHeight };
}
// Presses Tab until the focus is `kind`, and returns that focus. When it is not reached, the focus returned is the last one, and `path` names every focus the presses passed.
async function tabTo(page, kind, max = 6) {
  const path = [];
  for (let i = 0; i <= max; i++) {
    const f = await page.evaluate(`(${focusInfo})()`);
    path.push(f.kind);
    if (f.kind === kind) return { ...f, path };
    if (i < max) await pressKey(page, 'Tab');
  }
  return { ...(await page.evaluate(`(${focusInfo})()`)), path };
}
// The skip link at rest: its copies, which of them is shown, and the clip of the shown one.
function skipRest(lang) {
  const shown = document.querySelector('a.skip[lang="' + lang + '"]');
  const cs = shown ? getComputedStyle(shown) : null;
  // The hit test: at rest, the browser must not hit the link at its centre. A clip-path that clips nothing (inset(0px)) passes the clip test and fails this one.
  let restHit = false;
  if (shown) {
    const r = shown.getBoundingClientRect();
    const h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    restHit = !!h && (h === shown || shown.contains(h));
  }
  return { shown: !!shown, clip: cs ? cs.clipPath : null, display: cs ? cs.display : null, restHit };
}
// The header's visible items at the current width: the rows they sit on, whether any is outside the viewport, each link's visible text against its accessible name, and repeated names.
function measureHeader() {
  const navs = [...document.querySelectorAll('.site-header nav')].filter(n => n.getClientRects().length > 0);
  const nav = navs[0];
  if (!nav) return { navs: 0 };
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const items = [...nav.querySelectorAll('a, button')].filter(e => e.getClientRects().length > 0);
  // Rows by vertical overlap: an item joins a row when its box overlaps the row's band, so a link (44 px) and a button (34 px) centred on the same row are one row.
  const rows = [], outside = [];
  for (const e of items) {
    const r = e.getBoundingClientRect();
    const row = rows.find(w => r.top < w.b && r.bottom > w.t);
    if (row) { row.t = Math.min(row.t, r.top); row.b = Math.max(row.b, r.bottom); } else rows.push({ t: r.top, b: r.bottom });
    if (r.left < 0 || r.top < 0 || r.right > vw || r.bottom > vh) outside.push(e.tagName.toLowerCase() + (e.getAttribute('hreflang') ? '[' + e.getAttribute('hreflang') + ']' : '') + (e.classList.contains('hmark') ? '.hmark' : ''));
  }
  const norm = s => s.replace(/\s+/g, ' ').trim();
  const links = [...nav.querySelectorAll('a')].map(a => ({ name: norm(a.getAttribute('aria-label') || a.textContent), visible: norm(a.innerText || a.textContent) }));
  const notContained = links.filter(l => !l.name.includes(l.visible)).map(l => l.visible + ' is not in ' + l.name);
  const names = links.map(l => l.name);
  const dupes = names.filter((n, i) => names.indexOf(n) !== i);
  return { navs: navs.length, items: items.length, rows: rows.length, outside, notContained, dupes, vw, vh };
}
// The accessible name of a node, read through the protocol (the browser's own computation, not a re-derivation here).
async function accessibleName(page, selector) {
  await page.send('DOM.enable');
  const { root } = await page.send('DOM.getDocument', { depth: 0 });
  const { nodeId } = await page.send('DOM.querySelector', { nodeId: root.nodeId, selector });
  if (!nodeId) return null;
  const { nodes } = await page.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
  return nodes && nodes[0] && nodes[0].name ? nodes[0].name.value : '';
}
// The addresses of the two languages: English at /<page>, Thai at /th/<page> (/th/ for the home page). englishOf takes either address back to the English one.
export const langPath = (englishPath, lang) => (lang === 'th' ? (englishPath === '/' ? '/th/' : '/th' + englishPath) : englishPath);
export const englishOf = path => path.replace(/^\/th(?=\/|$)/, '') || '/';
export const pause = ms => new Promise(r => setTimeout(r, ms));
// The header checks on one page in one language. Each check runs in its own error boundary: one that throws records a finding, and the others still run.
export async function headerChecks(page, origin, path, lang, tag, checks, failures, measured) {
  const fail = (check, detail) => failures.push({ ...tag, check, detail });
  const wanted = HEADER_CHECKS.filter(c => checks.includes(c));
  if (!wanted.length) return;
  const guard = async (check, body) => {
    try { await body(); }
    catch (e) { fail(check, 'the check threw, so its readings are missing: ' + reportField(String(e && e.message ? e.message : e)).slice(0, 160)); }
  };
  if (checks.includes('skip')) await guard('skip', () => skipCheck(page, origin, path, lang, tag, fail, measured));
  if (checks.includes('header')) await guard('header', () => headerCheck(page, origin, path, lang, tag, fail, measured));
  if (checks.includes('keys')) await guard('keys', () => keysCheck(page, origin, path, lang, tag, fail, measured));
}
async function skipCheck(page, origin, path, lang, tag, fail, measured) {
  const label = JSON.parse(readFileSync(join(CATALOGUE_DIR, lang + '.json'), 'utf8')).shared.skip;
  await freshLoad(page, origin, path, lang);
  const rest = await page.evaluate(`(${skipRest})(String.fromCharCode(${charCodesOf(lang)}))`);
  measured.push({ ...tag, check: 'skip', rest: rest.shown, clip: rest.clip });
  if (!rest.shown) fail('skip', `no skip link in ${lang}`);
  else if (rest.clip === 'none' || rest.restHit) fail('skip', 'at rest the skip link is not clipped away, so it is visible before it is focused');
  const name = await accessibleName(page, `a.skip[lang="${lang}"]`);
  if (name !== label) fail('skip', `its accessible name is "${reportField(String(name))}", the catalogue string is "${reportField(label)}"`);
  await pressKey(page, 'Tab');
  const first = await page.evaluate(`(${focusInfo})()`);
  if (first.kind !== 'skip:' + lang) { fail('skip', `the first Tab from a fresh load focuses ${reportField(first.kind)}, not the skip link of ${lang}`); return; }
  const inside = first.rect.w > 0 && first.rect.h > 0 && first.rect.l >= 0 && first.rect.t >= 0 && first.rect.r <= first.vw && first.rect.b <= first.vh;
  if (!inside) fail('skip', `the focused skip link is not visible inside the viewport (${JSON.stringify(first.rect)} in ${first.vw}x${first.vh})`);
  if (first.clip !== 'none') fail('skip', `the focused skip link is still clipped (${reportField(first.clip)})`);
  if (first.opacity === 0) fail('skip', 'the focused skip link has an effective opacity of 0, so it is invisible while it holds focus');
  await pressKey(page, 'Enter');
  const after = await page.evaluate(`(${focusInfo})()`);
  if (after.kind !== 'main:main') fail('skip', `Enter on the skip link leaves focus on ${reportField(after.kind)}, not main#main`);
}
async function headerCheck(page, origin, path, lang, tag, fail, measured) {
  await freshLoad(page, origin, path, lang, 320, 400);
  const m = await page.evaluate(`(${measureHeader})()`);
  measured.push({ ...tag, check: 'header', rows: m.rows, items: m.items });
  if (!m.navs || m.items < 3) { fail('header', `the header's visible items at 320 px were ${m.items || 0}, so the header check measured too little`); return; }
  if (m.rows > 2) fail('header', `at 320 px the header items sit on ${m.rows} rows, past the two the design allows (C3's trigger: reopen the menu decision)`);
  for (const o of m.outside) fail('header', `at 320 px the header item ${reportField(o)} is outside the viewport`);
  for (const n of m.notContained) fail('header', `a header link's visible text is not in its accessible name: ${reportField(n)}`);
  for (const d of m.dupes) fail('header', `two header links share the label ${reportField(d)}`);
}
async function keysCheck(page, origin, path, lang, tag, fail, measured) {
  const other = lang === 'th' ? 'en' : 'th';
  await freshLoad(page, origin, path, lang);
  const order = [];
  for (let i = 0; i < 4; i++) {
    await pressKey(page, 'Tab');
    order.push((await page.evaluate(`(${focusInfo})()`)).kind);
  }
  const expected = ['skip:' + lang, 'mark', 'pricing', 'lang:' + other];
  measured.push({ ...tag, check: 'keys', order: order.join(' > ') });
  if (JSON.stringify(order) !== JSON.stringify(expected)) fail('keys', `Tab from a fresh load visits ${reportField(order.join(' > '))}, not ${reportField(expected.join(' > '))}`);
  // The other-language link is a plain link: Enter on it opens the page in the other language, at the other address.
  await freshLoad(page, origin, path, lang);
  const at = await tabTo(page, 'lang:' + other);
  if (at.kind !== 'lang:' + other) { fail('keys', `Tab does not reach the ${other} link from a fresh load (the focus passed ${reportField(at.path.join(' > '))})`); return; }
  await pressKey(page, 'Enter');
  // The 404 page has no address of its own: its switch goes to the other language's home, as switchHtml maps it.
  const wantPath = (path === '/404' || path === '/th/404') ? (other === 'th' ? '/th/' : '/') : langPath(englishOf(path), other);
  let now = null;
  for (let i = 0; i < 40 && now !== wantPath; i++) { await pause(150); now = await page.evaluate('location.pathname'); }
  if (now !== wantPath) { fail('keys', `Enter on the ${other} link leaves the address at ${reportField(String(now))}, not ${reportField(wantPath)}`); return; }
  const st = await page.evaluate('document.documentElement.lang');
  if (st !== other) fail('keys', `Enter on the ${other} link opens a page whose html lang is "${reportField(String(st))}"`);
  measured.push({ ...tag, check: 'keys', press: 'Enter ' + 'lang:' + other, lang: st, path: now });
  // On a small screen the billing radios are 1 px and see-through, so their label must be wholly in view when Tab reaches them.
  if (englishOf(path) !== '/pricing') return;
  await freshLoad(page, origin, path, lang, 320, 640);
  let box = null;
  for (let i = 0; i < 40 && !box; i++) {
    await pressKey(page, 'Tab');
    box = await page.evaluate(`(() => { const a = document.activeElement; if (!a || !a.matches('.bperiod > input')) return null; const r = a.nextElementSibling.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), left: Math.round(r.left), right: Math.round(r.right), vw: window.innerWidth, vh: window.innerHeight }; })()`);
  }
  measured.push({ ...tag, check: 'keys', billing: box });
  if (!box) fail('keys', 'Tab does not reach the billing choice at 320x640');
  else if (box.top < 0 || box.left < 0 || box.bottom > box.vh || box.right > box.vw) fail('keys', `at 320x640 the focused billing label is out of view (top ${box.top}, bottom ${box.bottom}, in ${box.vw}x${box.vh})`);
}

export const charCodesOf = s => s.split('').map(c => c.charCodeAt(0)).join(',');
