import vm from 'node:vm';
// Tests for the credit-pack amount picker (scripts/lib/amount-picker.mjs), written red first from docs/AMOUNT-PICKER.md section 6.
// The money is an integer count of minor units end to end: no float arithmetic, no parseFloat, no Number() on cents.
// Nothing here opens a network connection, loads a script or reads a key.
import test from 'node:test';
import { t as catalogueText } from './lib/i18n-catalogue.mjs';
import { TEXT_KEYS, PRESETS, amountText, parseOther as parseOtherLib, startCheckout as startCheckoutLib } from './lib/amount-picker.mjs';
import { pickerScriptHtml } from './lib/picker-script.mjs';
import { inlineScripts, cspHash } from './lib/csp-hashes.mjs';
import { readFileSync, existsSync, mkdtempSync, rmSync, cpSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  MINIMUM_MINOR, parseOther, serverRefusalMessage, refusalForCode, startCheckout,
  renderPicker,
} from './lib/amount-picker.mjs';
import * as lib from './lib/amount-picker.mjs';
import { builtFolder } from './lib/temp-copy.mjs';

const LIMIT_500 = 50000; // $500 purchase limit, minor units (an assumed value for these tests)

test('shows no amount as chosen before the customer chooses', () => {
  const html = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {} });
  assert.doesNotMatch(html, /\bchecked\b/);
});

test('selects one preset and clears any other choice', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'preset', amountMinor: 5000 }, limitMinor: null, env: {} });
  assert.equal((html.match(/\bchecked\b/g) || []).length, 1);
  assert.match(html, /value="5000"[^>]*checked|checked[^>]*value="5000"/);
});

test('keeps the minimum message visible while Other is open and empty', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '' }, limitMinor: null, env: {} });
  assert.match(html, /The minimum is \$20\./);
});

test('blocks Continue and ties the minimum error to the amount field for 1999 minor units', () => {
  const r = parseOther('19.99', { limitMinor: null });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'format');
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '19' }, limitMinor: null, env: {}, error: { code: 'below_minimum', field: 'amount' } });
  assert.match(html, /aria-describedby="amount-hint amount-minimum amount-error"/);
  assert.match(html, /id="amount-error"[^>]*>[^<]*The minimum is \$20\./);
  assert.equal(parseOther('19', { limitMinor: null }).code, 'below_minimum');
  assert.equal(MINIMUM_MINOR, 2000);
});

test('accepts a whole-dollar Other amount and sends its minor-unit value', () => {
  const r = parseOther('35', { limitMinor: null });
  assert.deepEqual(r, { ok: true, amountMinor: 3500 });
  assert.equal(typeof r.amountMinor, 'number');
  assert.equal(Number.isInteger(r.amountMinor), true);
});

test('accepts any whole-dollar Other amount of $20 or more while the purchase limit is unknown, and names no number', () => {
  assert.deepEqual(parseOther('20', { limitMinor: null }), { ok: true, amountMinor: 2000 });
  assert.deepEqual(parseOther('9999999', { limitMinor: null }), { ok: true, amountMinor: 999999900 });
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '35' }, limitMinor: null, env: {} });
  assert.doesNotMatch(html, /purchase limit is \$|\$\d{3,}\s+limit/i);
});

test('blocks Continue and ties the above-limit error to the amount field once the limit is known', () => {
  const r = parseOther('501', { limitMinor: LIMIT_500 });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'above_limit');
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '501' }, limitMinor: LIMIT_500, env: {}, error: { code: 'above_limit', field: 'amount' } });
  assert.match(html, /aria-describedby="amount-hint amount-minimum amount-error"/);
  assert.match(html, /This amount is above the purchase limit\. Choose a lower amount\./);
});


test('the checkout stub takes the order id and the quote id, sends nothing and answers not_open', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...a) => { calls.push(a); throw new Error('the stub sends nothing'); };
  try {
    assert.deepEqual(await startCheckout({ orderId: 'o1', quoteId: 'q_1' }), { ok: false, code: 'not_open' });
    assert.equal(calls.length, 0);
  } finally { globalThis.fetch = realFetch; }
});

test('keeps the picker populated and shows the refusal message when the server refuses', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '35' }, limitMinor: null, env: {}, error: { code: 'refused', field: 'form' } });
  assert.match(html, /We could not use this amount\. Choose again\./);
  assert.match(html, /value="35"/);
});

test('maps amount_below_minimum to the minimum message', () => {
  assert.equal(refusalForCode('amount_below_minimum'), 'topup.error.minimum');
  assert.match(serverRefusalMessage('amount_below_minimum', EN), /The minimum is \$20\./);
  assert.equal(parseMinorLike(1900, null).code, 'below_minimum');
});

test('maps amount_above_limit to the above-limit message', () => {
  assert.equal(refusalForCode('amount_above_limit'), 'topup.error.limit');
  assert.equal(parseMinorLike(50100, LIMIT_500).code, 'above_limit');
});

test('maps amount_not_integer to the refused message', () => {
  assert.equal(refusalForCode('amount_not_integer'), 'topup.error.refused');
  assert.equal(parseOther('1.5', { limitMinor: null }).ok, false);
});

test('maps currency_not_offered to the refused message', () => {
  assert.equal(refusalForCode('currency_not_offered'), 'topup.error.refused');
});

test('maps shape_not_allowed to the refused message', () => {
  assert.equal(refusalForCode('shape_not_allowed'), 'topup.error.refused');
  assert.match(serverRefusalMessage('shape_not_allowed', EN), /We could not use this amount\. Choose again\./);
});

test('refuses an empty Other field with the malformed-entry message', () => {
  const r = parseOther('', { limitMinor: null });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'format');
  assert.equal(r.messageKey, 'topup.error.format');
});

test('refuses a leading zero such as 05', () => {
  const r = parseOther('05', { limitMinor: null });
  assert.equal(r.ok, false);
  assert.equal(r.code, 'format');
  assert.equal(r.messageKey, 'topup.error.format');
});

test('refuses a decimal point in the Other amount', () => {
  assert.equal(parseOther('35.50', { limitMinor: null }).code, 'format');
  assert.equal(parseOther('35.50', { limitMinor: null }).messageKey, 'topup.error.format');
});

test('refuses a thousands separator in the Other amount', () => {
  assert.equal(parseOther('1,000', { limitMinor: null }).code, 'format');
  assert.equal(parseOther('1,000', { limitMinor: null }).messageKey, 'topup.error.format');
});

test('refuses a minus sign in the Other amount', () => {
  assert.equal(parseOther('-35', { limitMinor: null }).code, 'format');
  assert.equal(parseOther('-35', { limitMinor: null }).messageKey, 'topup.error.format');
});

test('refuses a digit string longer than the digits of the purchase limit plus one once the limit is known', () => {
  // $500 has 3 whole-dollar digits, so 4 digits is the bound's last allowed length; 5 digits is refused.
  assert.equal(parseOther('12345', { limitMinor: LIMIT_500 }).code, 'above_limit');
});

test('refuses a digit string longer than seven digits with the above-limit message while the purchase limit is unknown', () => {
  assert.equal(parseOther('12345678', { limitMinor: null }).code, 'above_limit');
  assert.equal(parseOther('12345678', { limitMinor: null }).messageKey, 'topup.error.limit');
  assert.equal(parseOther('1234567', { limitMinor: null }).ok, true);
});

test('builds the picker page in a test build, never deployed, when the page switch is on', () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    assert.ok(existsSync(join(dir, 'web/top-up.html')), 'web/top-up.html is built');
    assert.ok(existsSync(join(dir, 'web/th/top-up.html')), 'web/th/top-up.html is built');
    assert.match(readFileSync(join(dir, 'web/top-up.html'), 'utf8'), /<legend>Credit to buy<\/legend>/);
    assert.match(readFileSync(join(dir, 'web/th/top-up.html'), 'utf8'), /<h1>ซื้อเครดิต<\/h1>/);
    assert.equal(check(dir, { KOLWEN_TOPUP: '1' }).status, 0, 'the check passes with the switch on');
    // unannounced even when built: no page links to the top-up page, and the sitemap does not name it
    for (const f of ['web/index.html', 'web/pricing.html', 'web/th/pricing.html', 'web/sitemap.xml']) assert.doesNotMatch(readFileSync(join(dir, f), 'utf8'), /top-up/, f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('with the page switch unset, no top-up page is built and no page links to it', () => {
  const dir = copyTree();
  try {
    const built = build(dir, {});
    assert.equal(built.status, 0, built.stdout + built.stderr);
    assert.equal(existsSync(join(dir, 'web/top-up.html')), false);
    assert.equal(existsSync(join(dir, 'web/th/top-up.html')), false);
    assert.equal(check(dir, {}).status, 0, 'the check passes with the switch unset');
    for (const f of ['web/index.html', 'web/pricing.html', 'web/th/pricing.html', 'web/sitemap.xml']) assert.doesNotMatch(readFileSync(join(dir, f), 'utf8'), /top-up/, f);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});



test('offers USD only and shows no currency choice on the picker', () => {
  const html = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {} });
  assert.doesNotMatch(html, /<select[^>]*currency|name="currency"/);
});

// Helper for the red tests: the same parse path for a minor-unit value, expressed through the text parser.
function parseMinorLike(minor, limitMinor) {
  const digits = String(minor);
  const dollars = digits.slice(0, -2) || '0';
  return parseOther(dollars, { limitMinor });
}

test('accepts up to a purchase limit above $21.47M and refuses one dollar above it', () => {
  const limit = 300000000000; // $3,000,000,000 in minor units
  assert.deepEqual(parseOther('2999999999', { limitMinor: limit }), { ok: true, amountMinor: 299999999900 });
  assert.equal(parseOther('3000000001', { limitMinor: limit }).code, 'above_limit');
});

test('takes the length bound from the text of the limit, never by dividing a money value', () => {
  const src = readFileSync(new URL('./lib/amount-picker.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /limitMinor\s*\/\s*100/);
  assert.doesNotMatch(src, /\|\s*0\b/);
});


test('marks the Other field invalid with aria-invalid while it carries an error', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '19' }, limitMinor: null, env: {}, error: { code: 'below_minimum', field: 'amount' } });
  assert.match(html, /<input id="amount-other"[^>]*aria-invalid="true"/);
});

test('ties the minimum instruction to the Other field by aria-describedby', () => {
  const html = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {} });
  assert.match(html, /<p id="amount-minimum" class="instruction">The minimum is \$20\.<\/p>/);
  assert.match(html, /<input id="amount-other"[^>]*aria-describedby="amount-hint amount-minimum"/);
});


// The page build, run in a throwaway copy of this tree (the existing legal-pages test pattern: mkdtemp under the OS temp folder, removed in finally).
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Only the tracked files are copied: an ignored file (a .dev.vars, a .env, a local .claude folder) never leaves the work tree.
// The git children of these tests get their own profile and temp folder, and read no global or system git config: GIT_CONFIG_GLOBAL points at an empty file in that home, and GIT_CONFIG_NOSYSTEM is set.
function gitSandboxEnv(sandbox) {
  const home = join(sandbox, 'home');
  return { ...withoutGitNames(process.env), HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, GIT_CONFIG_GLOBAL: join(home, 'empty.gitconfig'), GIT_CONFIG_NOSYSTEM: '1' };
}
// A hook's git children inherit GIT_DIR, GIT_INDEX_FILE and friends from the caller: those would point a fixture's git at the caller's repository, so every GIT_ name is dropped, in any letter case.
function withoutGitNames(source) {
  return Object.fromEntries(Object.entries(source).filter(([name]) => !/^GIT_/i.test(name)));
}

test('the git children of these tests get no git name from the caller, and TMPDIR inside the sandbox', () => {
  const sandbox = join(tmpdir(), 'amount-picker-env-probe');
  const saved = { GIT_DIR: process.env.GIT_DIR, GIT_INDEX_FILE: process.env.GIT_INDEX_FILE, GIT_WORK_TREE: process.env.GIT_WORK_TREE };
  process.env.GIT_DIR = 'caller-dir';
  process.env.GIT_INDEX_FILE = 'caller-index';
  process.env.GIT_WORK_TREE = 'caller-tree';
  try {
    const env = gitSandboxEnv(sandbox);
    assert.deepEqual(Object.keys(env).filter(k => /^GIT_/i.test(k)).sort(), ['GIT_CONFIG_GLOBAL', 'GIT_CONFIG_NOSYSTEM']);
    assert.equal(env.TMPDIR, join(sandbox, 'home'));
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
});

function copyTree(root = ROOT) {
  return builtFolder(tmpdir(), 'amount-picker-', dir => {
    mkdirSync(join(dir, 'home'));
    writeFileSync(join(dir, 'home', 'empty.gitconfig'), '');
    const listed = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', timeout: 60000, env: gitSandboxEnv(dir) });
    if (listed.status !== 0) throw new Error('git ls-files failed in the copy root');
    for (const rel of listed.stdout.split('\0').filter(Boolean)) {
      const from = join(root, rel);
      if (!existsSync(from)) continue; // a tracked file deleted in the work tree is not copied
      const to = join(dir, rel);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
    }
  });
}
// Each child gets its own home and temp folder inside the copy, so nothing it writes reaches the machine's profile; the heap is capped.
const envWith = (dir, extra) => {
  const e = { ...withoutGitNames(process.env), HOME: join(dir, 'home'), USERPROFILE: join(dir, 'home'), TEMP: join(dir, 'home'), TMP: join(dir, 'home'), TMPDIR: join(dir, 'home'), ...extra };
  if (!('KOLWEN_TOPUP' in extra)) delete e.KOLWEN_TOPUP;
  if (!('KOLWEN_TOPUP_EU' in extra)) delete e.KOLWEN_TOPUP_EU;
  return e;
};
const childOf = (dir, extra, args) => spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/legal-pages.mjs'), ...args], { encoding: 'utf8', timeout: 120000, cwd: dir, env: envWith(dir, extra) });
const build = (dir, extra) => childOf(dir, extra, ['--write']);
const check = (dir, extra) => childOf(dir, extra, ['--check']);

test('the test copy carries only the tracked files: an ignored file planted in the root is left out', () => {
  const root = mkdtempSync(join(tmpdir(), 'amount-picker-fixture-'));
  let sandbox;
  try {
    sandbox = builtFolder(tmpdir(), 'amount-picker-git-', dir => {
      mkdirSync(join(dir, 'home'));
      writeFileSync(join(dir, 'home', 'empty.gitconfig'), '');
    });
    const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8', timeout: 60000, env: gitSandboxEnv(sandbox) });
    assert.equal(git(['init', '-q']).status, 0, 'git init');
    writeFileSync(join(root, '.gitignore'), '.dev.vars\n');
    writeFileSync(join(root, 'tracked.txt'), 'ok');
    writeFileSync(join(root, '.dev.vars'), 'SECRET=1');
    assert.equal(git(['add', '.gitignore', 'tracked.txt']).status, 0, 'git add');
    const dir = copyTree(root);
    try {
      assert.equal(existsSync(join(dir, 'tracked.txt')), true, 'a tracked file is copied');
      assert.equal(existsSync(join(dir, '.dev.vars')), false, 'an ignored file is not copied');
    } finally { rmSync(dir, { recursive: true, force: true }); }
  } finally { rmSync(root, { recursive: true, force: true }); if (sandbox) rmSync(sandbox, { recursive: true, force: true }); }
});

// Item A (red first): the Thai build's picker carries the Thai error text from the catalogue, not the English.
const copyOf = lang => Object.fromEntries(TEXT_KEYS.map(k => [k, catalogueText(lang, k)]));
const EN = copyOf('en');
test('the Thai picker shows the Thai minimum error from the catalogue, never the English', () => {
  const th = catalogueText('th', 'topup.error.minimum');
  assert.notEqual(th, 'The minimum is $20.', 'the Thai file carries its own text');
  const html = renderPicker({ chosen: { kind: 'other', text: '19' }, error: { code: 'below_minimum' }, copy: copyOf('th') });
  assert.ok(html.includes(th), 'the Thai error text is in the markup');
  assert.doesNotMatch(html, /The minimum is/);
});

// Item B (red first): the page script is one inline script with no src and no network call, and it runs the lib's own parse rule and stub.
test('the page script is an inline script with no src, one same-origin address, no eval and no inline handler', () => {
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.ok(script.startsWith('<script>'));
  assert.doesNotMatch(script, /<script[^>]*\bsrc\s*=/i);
  assert.deepEqual(script.match(/['"]\/[a-z-]+\/[a-z-]+['"]/g), ["'/top-up/quote'"], 'the one address it asks is on this site');
  for (const bad of [/https?:/, /XMLHttpRequest/, /\beval\s*\(/, /new Function/, /\bon[a-z]+\s*=/]) assert.doesNotMatch(script, bad);
});

test('the page script runs the lib parse rule and stub, serialised from the source the tests import', () => {
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.ok(script.includes(parseOtherLib.toString()), 'the served parseOther is the lib source');
  assert.ok(script.includes(startCheckoutLib.toString()), 'the served startCheckout is the lib stub');
});

test('with the page switch on, the built top-up page runs the picker script, each inline script hashed in the CSP', () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const html = readFileSync(join(dir, 'web/top-up.html'), 'utf8');
    const headers = readFileSync(join(dir, 'web/_headers'), 'utf8');
    assert.ok(html.includes(parseOtherLib.toString()), 'the built page runs the lib parse rule');
    assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'no script loads from a src');
    const bodies = inlineScripts(html);
    assert.ok(bodies.length >= 2, 'the site script and the picker script');
    for (const body of bodies) assert.ok(headers.includes(cspHash(body)), 'the CSP names the hash of an inline script');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Item 1 (R3, red first): the unreviewed EU line text is in the page's data only while its switch is on.
const EU_TEXT = /full refund within 14 days/;
test('with the EU line switch unset, the built top-up page source carries no EU line text', () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    assert.doesNotMatch(readFileSync(join(dir, 'web/top-up.html'), 'utf8'), EU_TEXT, 'the switch-off page holds no EU text');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('with the EU line switch on, the built top-up page carries the EU line text', async () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    assert.match(readFileSync(join(dir, 'web/top-up.html'), 'utf8'), EU_TEXT, 'the switch-on page holds the EU text');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Item 2 (R1): the picker script of the BUILT switch-on page runs in node:vm against a minimal document stub.
// The stub holds only what the script touches: the form, the radios, the field, the elements the script creates, and the replacement of the picker section by the review section.
function pickerDom(radioValue, fieldValue) {
  const doc = { byId: {}, inserted: [], replaced: [], focused: null };
  const mk = tag => {
    const e = { tag, attrs: {}, children: [], listeners: {}, textContent: '', id: '', className: '', tabIndex: 0 };
    e.setAttribute = (k, v) => { e.attrs[k] = String(v); };
    e.getAttribute = k => (k in e.attrs ? e.attrs[k] : null);
    e.removeAttribute = k => { delete e.attrs[k]; };
    e.addEventListener = (t, f) => { (e.listeners[t] ||= []).push(f); };
    e.appendChild = c => { c.parent = e; e.children.push(c); if (c.id) doc.byId[c.id] = c; return c; };
    e.replaceChildren = (...kids) => { for (const c of [...e.children]) c.remove(); e.children = []; for (const c of kids) e.appendChild(c); };
    e.focus = () => { doc.focused = e; };
    e.remove = () => { if (doc.byId[e.id] === e) delete doc.byId[e.id]; if (e.parent) e.parent.children = e.parent.children.filter(x => x !== e); };
    e.replaceWith = n => { doc.replaced.push({ old: e, new: n }); };
    e.insertAdjacentElement = (pos, n) => { doc.inserted.push({ pos, n, on: e }); if (n.id) doc.byId[n.id] = n; return n; };
    e.click = () => { for (const f of e.listeners.click || []) f({ preventDefault() {} }); };
    return e;
  };
  doc.createElement = tag => mk(tag);
  doc.getElementById = id => doc.byId[id] || null;
  const section = mk('section');
  section.className = 'amount-picker';
  const form = mk('form');
  const field = mk('input');
  field.id = 'amount-other';
  field.value = fieldValue;
  // The radios form one group: checking one unchecks the others, as the browser does.
  let groupChecked = radioValue;
  const radios = ['2000', '5000', '10000', '20000', 'other'].map(v => ({
    value: v, name: 'amount', focus() { doc.focused = this; }, listeners: {},
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
    get checked() { return groupChecked === v; },
    set checked(x) { if (x) groupChecked = v; else if (groupChecked === v) groupChecked = null; },
  }));
  const fieldset = mk('fieldset');
  form.querySelector = sel => (sel === 'fieldset' ? fieldset
    : sel === 'input[name=amount]:checked' ? radios.find(r => r.checked) || null
    : sel === 'input[name=amount][value="other"]' ? radios.find(r => r.value === 'other') || null
    : null);
  form.closest = sel => (sel === 'section' ? section : null);
  section.querySelector = form.querySelector;
  doc.querySelector = sel => (sel === '.amount-picker form' ? form : null);
  doc.byId['amount-other'] = field;
  doc.byId['amount-hint'] = mk('p');
  doc.byId['amount-hint'].id = 'amount-hint';
  const named = (tag, id, extra = {}) => { const n = Object.assign(mk(tag), { id }, extra); doc.byId[id] = n; return n; };
  const country = named('select', 'topup-country', { value: 'TH', name: 'country' });
  const postalRow = named('div', 'topup-postal-row', { hidden: true });
  const postal = named('input', 'topup-postal', { value: '', name: 'postal_code' });
  const total = named('div', 'topup-total');
  const button = named('button', 'topup-continue', { type: 'button' });
  const alertBox = named('div', 'amount-alert');
  return { doc, form, field, section, fieldset, radios, country, postalRow, postal, total, button, alertBox, asked: [] };
}

// Every element under a node, depth first.
function allUnder(node, out = []) {
  out.push(node);
  for (const c of node.children) allUnder(c, out);
  return out;
}

const submit = dom => { for (const f of dom.form.listeners.submit || []) f({ preventDefault() {} }); return dom; };

// The picker script of a built page: the one inline script that holds the picker's config.
function pickerScriptBody(html) {
  const body = inlineScripts(html).find(b => b.includes('var CFG'));
  assert.ok(body, 'the built page carries the picker script');
  return body;
}

// The quote a stub service gives: a tax of one tenth on top of the amount asked for.
const quoteFor = (asked, extra = {}) => ({ quote_id: 'q_' + asked.amount_minor, amount_minor: asked.amount_minor, currency: asked.currency, country: asked.country, credit_minor: asked.amount_minor, tax_minor: asked.amount_minor / 10, total_minor: asked.amount_minor + asked.amount_minor / 10, place_known: true, ...extra });
const answering = (extra = {}, status = 200) => async (url, init) => ({ status, json: async () => quoteFor(JSON.parse(init.body), extra) });
const tick = () => new Promise(r => setImmediate(r));
const fire = (dom, target) => { for (const f of dom.form.listeners.change || []) f({ target }); };
const priced = async dom => { fire(dom, dom.country); await tick(); return dom; };
const reviewed = async (body, dom) => submit(await priced(runPicker(body, dom)));
// Runs the served script in a context holding only the stub and a stub fetch: no network.
function runPicker(body, dom) {
  let orders = 0;
  const send = dom.send || answering();
  vm.runInContext(body, vm.createContext({ document: dom.doc, AbortSignal, setTimeout, clearTimeout, performance, crypto: { randomUUID: () => 'order-' + ++orders }, fetch: (url, init) => { dom.asked.push(JSON.parse(init.body)); return send(url, init); }, ...dom.globals }));
  return dom;
}

// A switch-on build in a copy: returns the built English top-up page.
// Counts: every real build (pageBuilds.count) and every environment a page is asked for (pageBuilds.keys).
const pageBuilds = { count: 0, keys: new Set() };
const envKey = (lang, extra) => lang + JSON.stringify(Object.entries(extra).sort());
// One build per distinct environment: a page is built the first time its environment is asked for, then reused.
const topupCache = new Map();
function builtTopup(extra = { KOLWEN_TOPUP: '1' }) {
  const k = envKey('en', extra);
  pageBuilds.keys.add(k);
  if (!topupCache.has(k)) topupCache.set(k, builtTopupBuild(extra));
  return topupCache.get(k);
}
function builtTopupBuild(extra = { KOLWEN_TOPUP: '1' }) {
  pageBuilds.count++;
  const dir = copyTree();
  try {
    const built = build(dir, extra);
    assert.equal(built.status, 0, built.stdout + built.stderr);
    return readFileSync(join(dir, 'web/top-up.html'), 'utf8');
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

test('the built picker script shows the minimum error, tied to the field, for Other 19', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('other', '19'));
  assert.equal(dom.field.attrs['aria-invalid'], 'true');
  assert.equal(dom.doc.byId['amount-error'].textContent, EN['topup.error.minimum']);
  assert.equal(dom.field.attrs['aria-describedby'], 'amount-hint amount-minimum amount-error');
  assert.equal(dom.doc.replaced.length, 0, 'no review while the amount is refused');
});

test('the built picker script reaches the review for Other 50 and for the $50 preset, showing $50', async () => {
  const body = pickerScriptBody(builtTopup());
  for (const [radio, text] of [['other', '50'], ['5000', '']]) {
    const dom = await reviewed(body, pickerDom(radio, text));
    const review = dom.doc.replaced[0].new;
    assert.equal(review.className, 'review', 'the review replaces the picker');
    const lines = allUnder(review).filter(e => e.tag === 'li').map(e => e.textContent);
    assert.ok(lines.some(l => l === EN['topup.total.credit'].replace('[amount]', '$50.00')), 'the credit line: ' + lines.join(' | '));
  }
});

test('the built picker script goes Back to the picker, and Confirm calls the stub with nothing to send', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  const review = dom.doc.replaced[0].new;
  const find = text => allUnder(review).find(e => e.tag === 'button' && e.textContent === text);
  assert.doesNotThrow(() => find(EN['topup.review.confirm']).click(), 'Confirm runs without a fetch in the context');
  await tick(); // the hand-off settles first: Back is shut only while a purchase is sent
  find(EN['topup.review.back']).click();
  assert.equal(dom.doc.replaced[1].old, review, 'Back replaces the review');
  assert.equal(dom.doc.replaced[1].new, dom.section, 'Back restores the picker section');
});

test('the vm harness fails on a broken embedding: a picker script that lost its MINIMUM_MINOR constant throws', () => {
  const broken = pickerScriptBody(builtTopup()).replace(/var MINIMUM_MINOR = CFG\.minimumMinor;\n/, '');
  assert.notEqual(broken, pickerScriptBody(builtTopup()), 'the broken copy differs');
  assert.throws(() => submit(runPicker(broken, pickerDom('other', '19'))), e => e.name === 'ReferenceError');
});

// Item 2 (R1): the review the buyer sees is the served script's review, so the EU line and the expiry line are checked there, on real builds.
const reviewLines = review => allUnder(review).filter(e => e.tag === 'li').map(e => e.textContent);
const reviewEuLines = review => allUnder(review).filter(e => e.tag === 'p' && e.className === 'eu-line');

test('the served review shows the 12-month expiry line in every build', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  assert.ok(reviewLines(dom.doc.replaced[0].new).includes(EN['topup.review.expiry']), 'the expiry line is in the review');
});

test('with the EU line switch on, the served review shows the EU line under the confirm button', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), pickerDom('5000', ''));
  const review = dom.doc.replaced[0].new;
  const eu = reviewEuLines(review);
  assert.equal(eu.length, 1, 'one EU line');
  assert.equal(eu[0].textContent, EN['topup.eu.line']);
  const kids = review.children.map(c => c.tag + (c.className ? '.' + c.className : ''));
  assert.equal(kids[kids.length - 1], 'p.eu-line', 'the EU line comes last, after the Confirm and Back row: ' + kids.join(' '));
});

test('with the EU line switch off, the served review has no EU line', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  assert.equal(reviewEuLines(dom.doc.replaced[0].new).length, 0);
});

// Item 3 (R4, SC 3.3.1): Continue with nothing chosen says so, tied to the fieldset, and sets the error state.
test('Continue with nothing chosen shows the choice message, tied to the fieldset, with the error state', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null, ''));
  assert.equal(dom.fieldset.attrs['aria-invalid'], 'true');
  assert.equal(dom.fieldset.attrs['aria-describedby'], 'amount-minimum amount-choose-error');
  const msg = dom.fieldset.children.find(c => c.id === 'amount-choose-error');
  assert.ok(msg, 'the message sits in the fieldset');
  assert.equal(msg.textContent, EN['topup.error.choose']);
  assert.equal(dom.doc.replaced.length, 0, 'no review without a choice');
});

// Where focus lands after each step: a keyboard or screen-reader user goes on from there.
test('Continue with a wrong Other amount moves focus to the amount field', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('other', '5'));
  assert.equal(dom.doc.focused, dom.field, 'focus is on the amount field');
});

test('Continue with nothing chosen moves focus to the fieldset, which can take it', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null, ''));
  assert.equal(dom.doc.focused, dom.fieldset, 'focus is on the fieldset');
  assert.equal(dom.fieldset.attrs.tabindex, '-1', 'the fieldset can take focus');
});

test('the review opens with focus on its heading, which can take it', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  const heading = allUnder(dom.doc.replaced[0].new).find(e => e.textContent === EN['topup.review.heading']);
  assert.ok(heading, 'the review has its heading');
  assert.equal(dom.doc.focused, heading, 'focus is on the heading');
  assert.equal(heading.tabIndex, -1, 'the heading can take focus');
});

test('Back moves focus to the choice that was made', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  allUnder(dom.doc.replaced[0].new).find(e => e.attrs['data-action'] === 'back').click();
  assert.equal(dom.doc.focused, dom.radios[1], 'focus is on the chosen preset');
});

// Item 4a (outside finding 1): a preset's label is its amount in whole dollars from the review's own formatter; no label is stored and no key is added.
test('preset labels are the amount in whole dollars from the same formatter as the review, with no stored label', () => {
  assert.ok(PRESETS.every(pr => !('label' in pr)), 'no preset stores a label');
  const labels = PRESETS.map(pr => amountText(EN['topup.amount'], String(pr.minor)));
  assert.deepEqual(labels, ['$20', '$50', '$100', '$200']);
  const html = renderPicker({ copy: EN, chosen: null, error: null, submitting: false });
  for (const l of labels) assert.ok(html.includes('> ' + l + '</label>'), 'the picker shows ' + l);
});

// Item 4b (outside finding 2, red first): a switch-off build removes exactly the two top-up files; a switch-off check fails while either exists.
const TOPUP_FILES = ['web/top-up.html', 'web/th/top-up.html'];
test('a switch-off build removes exactly the two top-up files, and the check fails while either is put back', () => {
  const dir = copyTree();
  try {
    assert.equal(build(dir, { KOLWEN_TOPUP: '1' }).status, 0, 'the switch-on build');
    for (const f of TOPUP_FILES) assert.ok(existsSync(join(dir, f)), f + ' is built with the switch on');
    writeFileSync(join(dir, 'web/top-up.txt'), 'not a top-up page: must survive the switch-off build');
    const indexBefore = readFileSync(join(dir, 'web/index.html'), 'utf8');
    const off = build(dir, {});
    assert.equal(off.status, 0, off.stdout + off.stderr);
    for (const f of TOPUP_FILES) assert.equal(existsSync(join(dir, f)), false, f + ' is removed by the switch-off build');
    assert.equal(existsSync(join(dir, 'web/top-up.txt')), true, 'a file that is not one of the two is left alone');
    assert.equal(readFileSync(join(dir, 'web/index.html'), 'utf8'), indexBefore, 'the other pages are unchanged');
    assert.equal(check(dir, {}).status, 0, 'the switch-off check passes after the build');
    for (const f of TOPUP_FILES) {
      writeFileSync(join(dir, f), '<!doctype html><title>stale</title>');
      const r = check(dir, {});
      assert.equal(r.status, 1, f + ' put back: the switch-off check must fail');
      assert.match(r.stdout + r.stderr, /top-up/, 'the failure names the top-up page');
      rmSync(join(dir, f));
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Item 4c (outside finding 3): the git children of these tests read no developer's global git config.
test('a git child under the test sandbox reads no global user.name from the developer profile', () => {
  const dir = mkdtempSync(join(tmpdir(), 'amount-picker-git-'));
  try {
    mkdirSync(join(dir, 'home'));
    writeFileSync(join(dir, 'home', 'empty.gitconfig'), '');
    const r = spawnSync('git', ['config', '--global', '--get', 'user.name'], { encoding: 'utf8', timeout: 60000, env: gitSandboxEnv(dir) });
    assert.equal(r.status, 1, 'the sandbox sees no global user.name (exit 1 = unset): ' + r.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// L1 (red first): the sandbox also ignores the system git config, so a system file planted through GIT_CONFIG_SYSTEM is not read.
test('a git child under the test sandbox reads no system git config', () => {
  const dir = mkdtempSync(join(tmpdir(), 'amount-picker-git-'));
  try {
    mkdirSync(join(dir, 'home'));
    writeFileSync(join(dir, 'home', 'empty.gitconfig'), '');
    const system = join(dir, 'system.gitconfig');
    writeFileSync(system, '[test]\n\tplanted = yes\n');
    const env = { ...gitSandboxEnv(dir), GIT_CONFIG_SYSTEM: system };
    const r = spawnSync('git', ['config', '--get', 'test.planted'], { encoding: 'utf8', timeout: 60000, env });
    assert.equal(r.status, 1, 'the sandbox reads a planted system config (exit 0 = set): ' + r.stdout);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// L2: the EU-absence check and the review tests run on the Thai build too, with the Thai texts.
const TH = copyOf('th');
const thaiCache = new Map();
const builtThai = (extra = { KOLWEN_TOPUP: '1' }) => {
  const k = envKey('th', extra);
  pageBuilds.keys.add(k);
  if (!thaiCache.has(k)) thaiCache.set(k, builtThaiBuild(extra));
  return thaiCache.get(k);
};
const builtThaiBuild = (extra = { KOLWEN_TOPUP: '1' }) => {
  pageBuilds.count++;
  const dir = copyTree();
  try {
    const built = build(dir, extra);
    assert.equal(built.status, 0, built.stdout + built.stderr);
    return readFileSync(join(dir, 'web/th/top-up.html'), 'utf8');
  } finally { rmSync(dir, { recursive: true, force: true }); }
};
test('the Thai page shows its EU line only while the EU switch is on', () => {
  const on = builtThai({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' });
  assert.ok(on.includes(TH['topup.eu.line']), 'the switch-on Thai page holds its EU text');
  const off = builtThai({ KOLWEN_TOPUP: '1' });
  assert.ok(!off.includes(TH['topup.eu.line']), 'the switch-off Thai page holds no EU text');
});
test('the Thai picker shows the Thai minimum error for Other 19', async () => {
  const dom = await reviewed(pickerScriptBody(builtThai()), pickerDom('other', '19'));
  assert.equal(dom.doc.byId['amount-error'].textContent, TH['topup.error.minimum']);
});
test('the Thai review shows the Thai amount line and expiry line, and the EU line only when its switch is on', async () => {
  const dom = await reviewed(pickerScriptBody(builtThai()), pickerDom('5000', ''));
  const review = dom.doc.replaced[0].new;
  assert.ok(reviewLines(review).includes(TH['topup.total.pay'].replace('[amount]', '$55.00')), 'the Thai amount line');
  assert.ok(reviewLines(review).includes(TH['topup.review.expiry']), 'the Thai expiry line');
  assert.equal(reviewEuLines(review).length, 0, 'no EU line with the switch off');
  const onDom = await reviewed(pickerScriptBody(builtThai({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), pickerDom('5000', ''));
  const eu = reviewEuLines(onDom.doc.replaced[0].new);
  assert.equal(eu.length, 1, 'one Thai EU line with the switch on');
  assert.equal(eu[0].textContent, TH['topup.eu.line']);
});

// N1 (red first): a choice made after the empty-choice message clears the focus stop that message set.
test('a choice made after the empty-choice message clears the fieldset focus stop it set', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null, ''));
  assert.equal(dom.fieldset.attrs.tabindex, '-1', 'the message sets the focus stop');
  dom.radios.find(r => r.value === '5000').checked = true;
  fire(dom, dom.radios[1]);
  await tick();
  submit(dom);
  assert.equal(dom.fieldset.attrs.tabindex, undefined, 'the focus stop is cleared with the message');
  assert.equal(dom.doc.replaced.length, 1, 'the review replaces the picker');
});

// N2 (red first): the lib's nothing-chosen state and the served script's use the same element and id, inside the fieldset.
test('the nothing-chosen state is one markup: the element and id the served script uses, inside the fieldset', () => {
  const html = renderPicker({ copy: EN, chosen: null, error: { code: 'nothing_chosen' }, submitting: false });
  assert.match(html, /<p id="amount-choose-error" class="error">/, 'the lib names the same id the script does');
  assert.match(html, /<fieldset aria-invalid="true" aria-describedby="amount-minimum amount-choose-error">/, 'the fieldset names it');
  assert.ok(!html.includes('id="amount-error"'), 'no second markup for the same state');
});

// Item 4 (red first): the focus leg's pure pieces, testable without a browser. The module is imported inside each test, so each fails on its own until it exists.
test('a control shows visible focus when :focus-visible matches and its outline or shadow shows, and not otherwise', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const plain = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', boxShadow: 'none' };
  const outlined = { focusVisible: true, outlineStyle: 'solid', outlineWidth: '2px', boxShadow: 'none' };
  const shadowed = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', boxShadow: '0 0 0 2px blue' };
  const bare = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', boxShadow: 'none' };
  assert.equal(focusVisible(outlined, plain), true, 'an outline shows');
  assert.equal(focusVisible(shadowed, plain), true, 'a shadow that differs from the unfocused state shows');
  assert.equal(focusVisible(bare, plain), false, 'no outline and no shadow: not visible');
  assert.equal(focusVisible({ ...outlined, focusVisible: false }, plain), false, 'without :focus-visible it does not count');
});

test('an undersized target passes the spacing exception only when every other centre is at least 24 CSS px away', async () => {
  const { targetOk } = await import('./lib/focus-visible.mjs');
  const big = { x: 0, y: 0, w: 24, h: 24 };
  const small = { x: 0, y: 0, w: 16, h: 16 };
  assert.equal(targetOk(big, []), true, 'a 24 by 24 target needs no spacing');
  assert.equal(targetOk(small, [{ x: 30, y: 0, w: 16, h: 16 }]), true, 'a centre 30 px away passes');
  assert.equal(targetOk(small, [{ x: 20, y: 0, w: 16, h: 16 }]), false, 'a centre 20 px away fails');
  assert.equal(targetOk(small, [{ x: 30, y: 0, w: 16, h: 16 }, { x: 0, y: 10, w: 16, h: 16 }]), false, 'every other target counts, not only the first');
});

// Item 1 (red first): the amount format comes from the catalogue, so a preset label takes the catalogue's currency symbol.
test('the amount format comes from the catalogue: a preset label takes its currency symbol', async () => {
  const { amountText } = await import('./lib/amount-picker.mjs');
  assert.equal(amountText('€[amount]', '2000'), '€20', 'the symbol is the catalogue\'s, the digits are whole dollars');
  const html = renderPicker({ copy: { ...EN, 'topup.amount': '€[amount]' }, chosen: null, error: null, submitting: false });
  assert.ok(html.includes('> €20</label>'), 'the preset label uses the catalogue format');
  assert.equal(EN['topup.amount'], '$[amount]', 'the English catalogue carries the dollar format');
  assert.equal(TH['topup.amount'], '$[amount]', 'the Thai catalogue carries the dollar format');
});

// Item 2 (red first): Back keeps its place in both switch states; the EU line is shown after the Confirm and Back row.
test('Back keeps its place in the review whether or not the EU line shows, and the EU line comes after the row', async () => {
  const kidsOf = review => review.children.map(c => c.tag + (c.className ? '.' + c.className : '') + ':' + c.textContent);
  const off = (await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''))).doc.replaced[0].new;
  const on = (await reviewed(pickerScriptBody(builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), pickerDom('5000', ''))).doc.replaced[0].new;
  const backIndex = review => review.children.findIndex(c => c.attrs['data-action'] === 'back');
  assert.equal(backIndex(on), backIndex(off), 'Back is at the same index in both states: ' + kidsOf(on).join(' | '));
  assert.equal(on.children[on.children.length - 1].className, 'eu-line', 'the EU line is the last element');
});

// Item 5 (red first): one build per environment. The counter is the number of page builds; the key set is the number of distinct environments.
test('the page is built once per distinct environment, not once per test', () => {
  assert.equal(pageBuilds.count, pageBuilds.keys.size, 'builds ' + pageBuilds.count + ', distinct environments ' + pageBuilds.keys.size);
});

// Step 1 (red first, the focus helper's witnesses): a focus that only removes a shadow, or paints it transparent, shows nothing.
test('a focus that only removes or fades a shadow, or paints a transparent outline, shows no focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const plainShadow = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: '0 0 0 2px rgb(0, 0, 255)' };
  const removed = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' };
  const faded = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: '0 0 0 2px rgba(0, 0, 255, 0)' };
  const clearOutline = { focusVisible: true, outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgba(0, 0, 0, 0)', boxShadow: 'none' };
  assert.equal(focusVisible(removed, plainShadow), false, 'a focus that removes the shadow shows nothing');
  assert.equal(focusVisible(faded, plainShadow), false, 'a transparent shadow shows nothing');
  assert.equal(focusVisible(clearOutline, { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' }), false, 'a transparent outline shows nothing');
});

// Step 1 (red first): the SC 2.5.8 witnesses, boxes as x, y, w, h.
test('target size: the reviewer case fails, 24 px centres pass, 20 px centres fail', async () => {
  const { targetOk } = await import('./lib/focus-visible.mjs');
  const tiny = { x: 0, y: 0, w: 16, h: 16 };
  const button = { x: 10, y: 0, w: 200, h: 40 };
  assert.equal(targetOk(tiny, [button]), false, 'a 16 by 16 target beside a button at x 10 fails');
  const a = { x: 0, y: 0, w: 16, h: 16 };
  assert.equal(targetOk(a, [{ x: 24, y: 0, w: 16, h: 16 }]), true, 'two 16 by 16 targets 24 px apart centre to centre pass');
  assert.equal(targetOk(a, [{ x: 20, y: 0, w: 16, h: 16 }]), false, 'two 16 by 16 targets 20 px apart centre to centre fail');
  assert.equal(targetOk({ x: 0, y: 0, w: 24, h: 24 }, []), true, 'a 24 by 24 target needs no spacing');
});

// Step 2 (red first): the focus leg's line. A control that passes is a FOCUS line with its JSON; a control that fails is a FAIL line naming the reason.
test('the focus leg prints one FOCUS line per passing control and one FAIL line naming the reason per failing one', async () => {
  const { focusLine } = await import('./rendered-check.mjs');
  assert.equal(typeof focusLine, 'function', 'rendered-check exports focusLine');
  const ok = focusLine({ lang: 'en', stage: 'picker', control: 'radio 1', focusVisible: true, targetOk: true });
  assert.match(ok, /^FOCUS \{.*"targetOk":true/, 'a pass is a FOCUS line');
  const bad = focusLine({ lang: 'en', stage: 'picker', control: 'radio 1', focusVisible: false, targetOk: true });
  assert.match(bad, /^FAIL focus en picker radio 1: no visible focus/, 'a missing focus is a FAIL line naming it');
  const small = focusLine({ lang: 'th', stage: 'review', control: 'Back', focusVisible: true, targetOk: false });
  assert.match(small, /^FAIL focus th review Back: .*24 CSS px/, 'an undersized target is named');
});

// Item (a), red first: the arrow walk over the radio group must name every expected control it did not reach.
test('the reach list names each radio the arrow keys did not reach', async () => {
  const { missingReach } = await import('./rendered-check.mjs');
  assert.equal(typeof missingReach, 'function', 'rendered-check exports missingReach');
  assert.deepEqual(missingReach(['2000', 'other'], new Set(['2000'])), ['other'], 'the Other radio was not reached');
  assert.deepEqual(missingReach(['2000'], new Set(['2000'])), [], 'a full reach names nothing');
});

// Item (b), red first, with a fake browser and a fake copy: a language that throws is one FAIL line, and the other language still runs.
test('a language whose page throws is one FAIL line, and the other language still runs, and the copy is removed', async () => {
  const { focusLeg } = await import('./rendered-check.mjs');
  const { makeOwnFolder } = await import('./lib/temp-copy.mjs');
  const { existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = makeOwnFolder(tmpdir(), 'focus-fake-');
  const visited = [];
  const fakePage = () => ({
    setViewport: async () => {}, close: async () => {}, send: async () => {},
    goto: async url => { visited.push(url); if (!url.includes('/th/')) throw new Error('goto refused'); },
    evaluate: async () => null,
  });
  const browser = { serve: async () => ({ origin: 'http://127.0.0.1:1', close: async () => {} }), newPage: async () => fakePage() };
  const out = await focusLeg(browser, '.', { makeCopy: () => ({ dir, web: dir }) });
  assert.ok(visited.some(u => u.endsWith('/th/top-up.html')), 'the Thai page still ran');
  assert.ok(out.lines.some(l => /^FAIL focus en page: /.test(l)), 'the English failure is one FAIL line');
  assert.ok(out.failures.some(f => f.lang === 'en'), 'the English failure is counted');
  assert.equal(existsSync(dir), false, 'the copy is removed');
});

// Item (c), red first: the server's close rejects, and the copy is still removed (the error is rethrown after).
test('the copy is removed even when the server close rejects', async () => {
  const { focusLeg } = await import('./rendered-check.mjs');
  const { makeOwnFolder } = await import('./lib/temp-copy.mjs');
  const { existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const dir = makeOwnFolder(tmpdir(), 'focus-fake-');
  const browser = { serve: async () => ({ origin: 'http://127.0.0.1:1', close: async () => { throw new Error('close refused'); } }), newPage: async () => ({ close: async () => {} }) };
  await assert.rejects(focusLeg(browser, '.', { makeCopy: () => ({ dir, web: dir }) }), /close refused/);
  assert.equal(existsSync(dir), false, 'the copy is removed although close rejected');
});

// Item (d), the reviewer's N1: an outline that is the same focused and unfocused adds nothing, so it does not count.
test('an unchanged solid 2px blue outline and no shadow is not a visible focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const same = { outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgb(0, 0, 255)', boxShadow: 'none' };
  assert.equal(focusVisible({ ...same, focusVisible: true }, { ...same, focusVisible: false }), false, 'the outline did not change on focus');
});

// Item (e1), red first: with the page switch off, a removal that fails is one FAIL line naming the file, and the build exits non-zero before any page is written.
test('a switch-off removal that fails names its file, and the build writes no page', async () => {
  const { join } = await import('node:path');
  const { mkdirSync: mk } = await import('node:fs');
  const dir = copyTree();
  try {
    mk(join(dir, 'web', 'top-up.html'), { recursive: true }); // a directory where the page would be: its removal fails
    const r = childOf(dir, {}, ['--write']);
    assert.equal(r.status, 1, 'the build exits 1');
    assert.match(r.stderr, /^FAIL web\/top-up\.html: /m, 'the failed removal is one FAIL line naming the file');
    assert.match(r.stderr, /1 removal failed; nothing was written/, 'the failed count is printed');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Item (e3), red first: the picker lib is loaded through the guarded loader, so a broken one is one FAIL line and a non-zero exit.
test('a broken scripts/lib/amount-picker.mjs is one FAIL line from the page check', async () => {
  const { join } = await import('node:path');
  const { rmSync: rm } = await import('node:fs');
  const dir = copyTree();
  try {
    writeFileSync(join(dir, 'scripts', 'lib', 'amount-picker.mjs'), 'export const broken = ;\n');
    const r = childOf(dir, {}, ['--check']);
    assert.equal(r.status, 1, 'the check exits 1');
    assert.match(r.stderr, /^FAIL scripts\/lib\/amount-picker\.mjs could not be loaded \(/m, 'one FAIL line names the lib');
  } finally { rm(dir, { recursive: true, force: true }); }
});

// Item (f), red first: every shadow in the list counts, an inset keyword is skipped, and a comma inside rgba(...) splits nothing.
test('a shadow list shows when any of its shadows is visible, and inset is never read as a colour', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' };
  const focusedWith = boxShadow => ({ focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow });
  assert.equal(focusVisible(focusedWith('0 0 0 2px rgba(0, 0, 255, 0), 0 0 0 3px rgb(0, 0, 255)'), unfocused), true, 'the second shadow is visible');
  assert.equal(focusVisible(focusedWith('inset 0 0 0 2px transparent'), unfocused), false, 'inset is skipped, and the transparent colour does not show');
});

// Item (e2): Confirm calls the checkout stub with the chosen amount and currency. The served script declares its own startCheckout inside its IIFE,
// so no global spy reaches it: the test swaps the stub's declaration text in the BUILT script for a recorder, then clicks through the real handler.
test('a required Tab stop the walk did not reach is named', async () => {
  const { missingTab } = await import('./rendered-check.mjs');
  assert.equal(typeof missingTab, 'function', 'rendered-check exports missingTab');
  assert.deepEqual(missingTab(['other', 'continue'], new Set(['continue'])), ['other'], 'the amount field was not reached');
  assert.deepEqual(missingTab(['other', 'continue'], new Set(['other', 'continue'])), [], 'a full walk names nothing');
});

test('a Tab walk that first reaches the postal code before the country is a fault', async () => {
  const { postalBeforeCountry } = await import('./rendered-check.mjs');
  assert.equal(typeof postalBeforeCountry, 'function', 'rendered-check exports postalBeforeCountry');
  assert.equal(postalBeforeCountry(new Set(['postal', 'country', 'other'])), true);
  assert.equal(postalBeforeCountry(new Set(['country', 'postal', 'other'])), false);
  assert.equal(postalBeforeCountry(new Set(['other'])), false, 'a control the walk never reached is named elsewhere');
});

// Item (b), red first: a shadow paints only if it has an offset, a blur or a positive spread; a negative spread with no offset and no blur paints nothing.
test('an outer shadow with a negative spread and no offset or blur is not a visible focus; a positive spread and a visible inset still are', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' };
  const focusedWith = boxShadow => ({ focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow });
  assert.equal(focusVisible(focusedWith('0px 0px 0px -2px rgb(0, 0, 255)'), unfocused), false, 'a negative spread with no offset and no blur paints nothing');
  assert.equal(focusVisible(focusedWith('0px 0px 0px 2px rgb(0, 0, 255)'), unfocused), true, 'a positive spread paints');
  assert.equal(focusVisible(focusedWith('inset 0px 0px 0px 2px rgb(0, 0, 255)'), unfocused), true, 'a visible inset shadow counts');
});

// Item (c), red first: the focused state must ADD a visible shadow; an unchanged visible shadow with a transparent one appended adds nothing.
test('an unchanged visible shadow with a transparent shadow appended is not a visible focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const shown = '0px 0px 0px 2px rgb(0, 0, 255)';
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: shown };
  const focused = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: shown + ', 0px 0px 0px 3px rgba(0, 0, 255, 0)' };
  assert.equal(focusVisible(focused, unfocused), false, 'the visible shadow was already there, and the transparent one shows nothing');
  const added = { ...focused, boxShadow: shown + ', 0px 0px 0px 4px rgb(255, 0, 0)' };
  assert.equal(focusVisible(added, unfocused), true, 'a new visible shadow shows');
});

// Item (d), red first: the control under test is dropped by its index only, so a second control on the same box still counts as a neighbour.
test('two 16 by 16 controls on one box both fail, because each sees the other', async () => {
  const { othersOf } = await import('./rendered-check.mjs');
  const { targetOk } = await import('./lib/focus-visible.mjs');
  assert.equal(typeof othersOf, 'function', 'rendered-check exports othersOf');
  const same = { x: 0, y: 0, w: 16, h: 16 };
  const targets = [same, { ...same }];
  assert.equal(othersOf(targets, 0).length, 1, 'only the control under test is dropped');
  assert.equal(targetOk(targets[0], othersOf(targets, 0)), false, 'the first control sees the second on the same box');
  assert.equal(targetOk(targets[1], othersOf(targets, 1)), false, 'the second control sees the first on the same box');
});

// Item (e), red first: a focus leg whose setup throws is one named focus FAIL beside the other findings, and the run does not throw.
test('a focus leg whose setup throws keeps the other findings and adds one named focus FAIL', async () => {
  const { runChecks } = await import('./rendered-check.mjs');
  const got = await runChecks({ webDir: '.', browser: {}, checks: ['focus'], headers: true, root: '.', focusOptions: { makeCopy: () => { throw new Error('git ls-files failed for the switch-on copy'); } } });
  const legFails = got.failures.filter(f => f.check === 'focus');
  assert.equal(legFails.length, 1, 'one focus FAIL names the setup failure');
  assert.match(legFails[0].detail, /did not run: .*git ls-files failed/, 'the failure says the leg did not run and why');
});

// Item (g), red first (design 3.3.2): the minimum is tied to the GROUP (the fieldset) in the normal state, and the nothing-chosen state ties both the minimum and the error.
test('the fieldset is described by the minimum, and by the minimum and the error when nothing is chosen', async () => {
  const normal = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {} });
  assert.match(normal, /<fieldset aria-describedby="amount-minimum">/, 'server markup: the group is described by the minimum');
  const choose = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {}, error: { code: 'nothing_chosen' } });
  assert.match(choose, /<fieldset aria-invalid="true" aria-describedby="amount-minimum amount-choose-error">/, 'server markup: the minimum and the error describe the group');
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null, ''));
  assert.equal(dom.fieldset.attrs['aria-describedby'], 'amount-minimum amount-choose-error', 'served script: the minimum and the error describe the group');
  dom.radios.find(r => r.value === '5000').checked = true;
  submit(dom);
  assert.equal(dom.fieldset.attrs['aria-describedby'], 'amount-minimum', 'served script: a choice clears the error and keeps the minimum on the group');
});

// Item (h1), red first: the removal count's sentence takes a plural by count.
test('two failed removals say "2 removals failed"', async () => {
  const { join } = await import('node:path');
  const { mkdirSync: mk } = await import('node:fs');
  const dir = copyTree();
  try {
    mk(join(dir, 'web', 'top-up.html'), { recursive: true });
    mk(join(dir, 'web', 'th', 'top-up.html'), { recursive: true });
    const r = childOf(dir, {}, ['--write']);
    assert.equal(r.status, 1, 'the build exits 1');
    assert.match(r.stderr, /2 removals failed; nothing was written/, 'the plural is by count');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Item (a), red first: a stale page on the switch-off list is never read; an unreadable stale page does not stop the documents the policy governs.
test('the stale top-up page is never read by the document lister', async () => {
  const { governedDocuments } = await import('./lib/web-files.mjs');
  const reader = p => { if (p === 'web/top-up.html') throw new Error('unreadable stale page'); return 'x'; };
  const got = governedDocuments(['index.html', 'top-up.html'], ['web/top-up.html'], reader);
  assert.deepEqual(got, { 'web/index.html': 'x' });
});

// Item (b), red first: a focused control whose effective opacity is 0 (its own or an ancestor's) is not a visible focus, whatever its outline or shadow.
test('a focused control at effective opacity 0 is not a visible focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' };
  const hidden = { focusVisible: true, outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgb(0, 0, 255)', boxShadow: 'none', opacity: 0 };
  assert.equal(focusVisible(hidden, unfocused), false, 'an outline at opacity 0 is not seen');
  assert.equal(focusVisible({ ...hidden, opacity: 1 }, unfocused), true, 'the same outline at full opacity is seen');
});

// The focus opacity floor (WCAG 2.2 SC 1.4.11, 3:1): the test re-derives the number from the contrast formula, never from a typed copy of it.
const srgbLinear = c => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const relLuminance = (r, g, b) => 0.2126 * srgbLinear(r) + 0.7152 * srgbLinear(g) + 0.0722 * srgbLinear(b);
const contrastOf = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
// The least alpha at which some grey indicator I over some grey backdrop B reaches 3:1 once painted as a*I + (1-a)*B per sRGB channel. Bisection.
function derivedFloor() {
  const reaches = a => {
    for (let B = 0; B <= 255; B++) {
      const lb = relLuminance(B, B, B);
      for (let I = 0; I <= 255; I++) {
        const p = a * I + (1 - a) * B;
        if (contrastOf(relLuminance(p, p, p), lb) >= 3) return true;
      }
    }
    return false;
  };
  let lo = 0, hi = 1;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (reaches(mid)) hi = mid; else lo = mid; }
  return hi;
}

test('the focus opacity floor is the least opacity at which any grey indicator reaches 3:1, re-derived from the formula', async () => {
  const { MIN_FOCUS_OPACITY } = await import('./lib/focus-visible.mjs');
  const derived = derivedFloor();
  assert.equal(typeof MIN_FOCUS_OPACITY, 'number', 'the constant is exported');
  assert.ok(MIN_FOCUS_OPACITY >= derived, 'the constant ' + MIN_FOCUS_OPACITY + ' is below the derived floor ' + derived);
  assert.ok(Math.abs(MIN_FOCUS_OPACITY - derived) < 0.0001, 'the constant ' + MIN_FOCUS_OPACITY + ' drifted from the derived floor ' + derived);
});

test('a focused control below the opacity floor is not visibly focused, and one at 0.33 is', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(255, 255, 255)', boxShadow: 'none' };
  const at = opacity => ({ focusVisible: true, opacity, outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgb(255, 255, 255)', boxShadow: 'none' });
  assert.equal(focusVisible(at(0.32), unfocused), false, 'opacity 0.32 is below the floor: refused');
  assert.equal(focusVisible(at(0.33), unfocused), true, 'opacity 0.33 passes the floor, and the outline counts as today');
  assert.equal(focusVisible(at(0.01), unfocused), false, 'opacity 0.01 is refused');
});

// Section 6, rows 24 to 27: the digits. Full-width and Thai digits read as their ASCII value; nothing else is mapped.
test('accepts full-width digits in the Other amount as whole dollars', () => {
  assert.deepEqual(parseOtherLib('\uFF13\uFF15', { limitMinor: null }), { ok: true, amountMinor: 3500 });
});

test('accepts Thai digits in the Other amount as whole dollars', () => {
  assert.deepEqual(parseOtherLib('\u0E53\u0E55', { limitMinor: null }), { ok: true, amountMinor: 3500 });
});

test('accepts a mix of ASCII and full-width digits in the Other amount', () => {
  assert.deepEqual(parseOtherLib('3\uFF15', { limitMinor: null }), { ok: true, amountMinor: 3500 });
});

test('refuses a full-width character that is not a digit with the malformed-entry message', () => {
  const r = parseOtherLib('\uFF13\uFF21', { limitMinor: null });
  assert.equal(r.ok, false);
  assert.equal(r.messageKey, 'topup.error.format');
});

// Section 6, rows 33 to 43 (the ones written here): typing in the amount field selects Other, on the built script in the stub.
const typeInto = (dom, text, extra = {}) => {
  dom.field.value = text;
  for (const f of dom.field.listeners.input || []) f({ inputType: 'insertText', isComposing: false, ...extra });
  return dom;
};
const pickerRunFor = (radioValue, fieldValue) => runPicker(pickerScriptBody(pickerScriptHtml({ copy: EN, euOn: false })), pickerDom(radioValue, fieldValue));
const otherChecked = dom => dom.radios.find(r => r.value === 'other').checked;

test('selects Other and clears the preset when the customer types into the amount field', () => {
  const dom = typeInto(pickerRunFor('2000', ''), '3');
  assert.equal(otherChecked(dom), true, 'Other is selected');
  assert.equal(dom.radios[0].checked, false, 'the preset is cleared');
});

test('selects nothing when the amount field only receives focus', () => {
  const dom = pickerRunFor(null, '');
  for (const f of dom.field.listeners.focus || []) f({});
  assert.equal(dom.radios.some(r => r.checked), false, 'no radio is checked by focus alone');
});

test('keeps Other selected when the customer empties the amount field', () => {
  const dom = typeInto(typeInto(pickerRunFor(null, ''), '3'), '');
  assert.equal(otherChecked(dom), true, 'Other stays selected after the field is emptied');
});

test('selects Other on paste and on the first input of a composition', () => {
  assert.equal(otherChecked(typeInto(pickerRunFor(null, ''), '35', { inputType: 'insertFromPaste' })), true, 'paste selects Other');
  assert.equal(otherChecked(typeInto(pickerRunFor(null, ''), '3', { inputType: 'insertCompositionText', isComposing: true })), true, 'the first composition input selects Other');
});

test('keeps the typed text, removes its error and sends the preset when a preset is chosen', async () => {
  const dom = submit(pickerRunFor('other', '5'));
  assert.ok(dom.doc.byId['amount-error'], 'the minimum error is shown first');
  const preset = dom.radios[1];
  preset.checked = true;
  for (const f of dom.form.listeners.change || []) f({ target: preset });
  assert.equal(dom.doc.byId['amount-error'] ?? null, null, 'the field error is removed when a preset is chosen');
  assert.equal(dom.field.value, '5', 'the typed text is kept');
  await tick();
  submit(dom);
  const review = lineOfReview(dom);
  assert.ok(review.includes('Total to pay: $55.00'), 'the review shows the preset amount');
  assert.ok(review.includes('Credit you get: $50.00'), 'the review grants the preset credit');
  assert.ok(!review.some(l => /\$5\.50|you get: \$5\.00/.test(l)), 'the review shows no text with the typed amount');
});

test('a valid typed amount does not win over a preset chosen after it: the review says the preset amount', async () => {
  const dom = typeInto(pickerRunFor(null, ''), '35');
  const preset = dom.radios[1];
  preset.checked = true;
  for (const f of dom.form.listeners.change || []) f({ target: preset });
  await tick();
  submit(dom);
  const review = lineOfReview(dom);
  assert.ok(review.includes('Credit you get: $50.00'), 'the review says $50');
  assert.ok(!review.some(l => /\$35\b/.test(l)), 'the review does not say $35');
});

test('an amount equal to the purchase limit passes, and one dollar more is refused', () => {
  assert.deepEqual(parseOther('500', { limitMinor: LIMIT_500 }), { ok: true, amountMinor: 50000 });
  assert.equal(parseOther('501', { limitMinor: LIMIT_500 }).code, 'above_limit');
  assert.equal(parseOther('501', { limitMinor: LIMIT_500 }).messageKey, 'topup.error.limit');
});

// The review lines the picker last put on the page, from the page's own replace call.
const lineOfReview = dom => reviewLines(dom.doc.replaced[0].new);

test('adds no text to any live region when the customer types into the amount field', () => {
  const dom = typeInto(pickerRunFor(null, ''), '3');
  assert.equal(dom.doc.inserted.length, 0, 'nothing is inserted into the page');
  assert.equal(dom.doc.replaced.length, 0, 'nothing is replaced on the page');
});

// Section 6, rows 39 and 40: choosing Other with kept text shows the parser's error, without moving focus.
const chooseOtherRadio = dom => {
  dom.radios[4].checked = true;
  for (const f of dom.form.listeners.change || []) f({ target: dom.radios[4] });
  return dom;
};

test('shows the field error again when the customer chooses Other with kept text that fails the parser', () => {
  const dom = chooseOtherRadio(pickerRunFor('2000', '19'));
  const err = dom.doc.byId['amount-error'];
  assert.ok(err, 'the field error is shown');
  assert.equal(err.textContent, EN['topup.error.minimum'], 'the message is the one for the kept text');
  assert.equal(dom.field.attrs['aria-invalid'], 'true', 'the field is marked invalid');
  assert.equal(dom.field.attrs['aria-describedby'], 'amount-hint amount-minimum amount-error', 'the error is tied to the field');
  assert.equal(dom.doc.focused, null, 'choosing Other does not move focus to the field');
});

test('shows no field error when the customer chooses Other with kept text that parses', () => {
  const dom = chooseOtherRadio(pickerRunFor('2000', '50'));
  assert.equal(dom.doc.byId['amount-error'] ?? null, null, 'no error for text that parses');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid');
});

test('shows no field error when the customer chooses Other with an empty field', () => {
  const dom = chooseOtherRadio(pickerRunFor('2000', ''));
  assert.equal(dom.doc.byId['amount-error'] ?? null, null, 'an empty field shows no error');
});

test('shows no field error when the customer is still composing an amount with an input method', () => {
  const dom = pickerRunFor(null, '');
  typeInto(dom, '1', { inputType: 'insertCompositionText', isComposing: true });
  typeInto(dom, '19', { inputType: 'insertCompositionText', isComposing: true });
  assert.equal(dom.doc.byId['amount-error'] ?? null, null, 'no error while composing');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid while composing');
  assert.equal(otherChecked(dom), true, 'Other is selected by the composition');
});

// Section 6, row 42: the hint is visible text under the amount field, in the field's description first.
test('includes the topup.other-hint copy in the amount field description when the page loads', () => {
  const html = renderPicker({ copy: EN });
  const hint = EN['topup.other-hint'];
  assert.equal(typeof hint, 'string', 'the catalogue carries topup.other-hint');
  assert.ok(html.includes(`<p id="amount-hint" class="instruction">${hint}</p>`), 'the hint is a paragraph under the field');
  assert.ok(html.indexOf('id="amount-hint"') > html.indexOf('id="amount-other"'), 'the hint comes after the field');
  assert.match(html, /<input id="amount-other"[^>]*aria-describedby="amount-hint amount-minimum"/, 'the hint id is first in the field description');
  const dom = chooseOtherRadio(pickerRunFor('2000', '19'));
  assert.equal(dom.field.attrs['aria-describedby'], 'amount-hint amount-minimum amount-error', 'the served script keeps the hint first while an error shows');
  assert.equal(texts(dom.alertBox).length, 1, 'the announced error goes into the alert region, under the hint');
});

test('the Thai hint holds the value of topup.other, with the same no-break space and the Thai quotation marks', () => {
  const hint = TH['topup.other-hint'];
  assert.ok(hint.includes(TH['topup.other']), 'the Thai hint contains the value of topup.other');
  assert.equal(hint, 'พิมพ์จำนวนเงินเป็นดอลลาร์ ไม่มีทศนิยม เพื่อเลือก “อื่น\u00a0ๆ”', 'the Thai hint is the line of the design');
});

// The review's three lines, the pages that link to the top-up page, and the review with the EU line switch off.
const reviewOrder = copy => [copy['topup.total.pay'].replace('[amount]', '$55.00'), copy['topup.total.tax-included'].replace('[amount]', '$5.00'), copy['topup.total.credit'].replace('[amount]', '$50.00'), copy['topup.review.expiry']];

test('shows the review page with the three figures of the quote and the 12-month expiry', async () => {
  for (const [html, copy] of [[builtTopup(), EN], [builtThai(), TH]]) {
    const dom = await reviewed(pickerScriptBody(html), pickerDom('5000', ''));
    assert.deepEqual(reviewLines(dom.doc.replaced[0].new), reviewOrder(copy), 'the amount, the credit and the expiry lines, in that order, from the catalogue');
  }
  // The English lines as literals, so a changed catalogue text cannot pass by matching itself.
  const english = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000', ''));
  assert.deepEqual(reviewLines(english.doc.replaced[0].new), ['Total to pay: $55.00', 'Tax included: $5.00', 'Credit you get: $50.00', 'Credit expires 12 months after purchase.'], 'the English lines, as literals');
});

// Every file under a folder, relative to it, from the folder's own listing.
const filesUnder = dir => readdirSync(dir, { recursive: true, withFileTypes: false }).map(String).filter(f => statSync(join(dir, f)).isFile());

test('builds no page, serves none and links to none from any page when the page switch is off', () => {
  const dir = copyTree();
  try {
    const built = build(dir, {});
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const pages = filesUnder(join(dir, 'web')).filter(f => f.endsWith('.html'));
    assert.ok(pages.includes('pricing.html') && pages.includes(join('th', 'pricing.html')), 'the walk read both languages\' pricing pages: ' + pages.length + ' pages');
    for (const f of [...pages, 'sitemap.xml']) assert.doesNotMatch(readFileSync(join(dir, 'web', f), 'utf8'), /top-up/, f + ' names the top-up page');
    assert.equal(filesUnder(join(dir, 'web')).some(f => f.includes('top-up')), false, 'no top-up file is served');
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const on = copyTree();
  try {
    const built = build(on, { KOLWEN_TOPUP: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const named = filesUnder(join(on, 'web')).filter(f => f.endsWith('.html') && /top-up/.test(readFileSync(join(on, 'web', f), 'utf8')));
    assert.deepEqual(named.sort(), [join('th', 'top-up.html'), 'top-up.html'].sort(), 'with the switch on, only the two top-up pages name the path');
  } finally { rmSync(on, { recursive: true, force: true }); }
});

// A review element as a plain shape: tag, class, id, attributes, tab stop, text and children, in order.
const shapeOf = el => ({ tag: el.tag, className: el.className, id: el.id, attrs: { ...el.attrs }, tabIndex: el.tabIndex, text: el.textContent, children: el.children.map(shapeOf) });

test('leaves the review page whole, with no other element moved, when the EU line switch is off', async () => {
  for (const [offHtml, onHtml] of [[builtTopup(), builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })], [builtThai(), builtThai({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })]]) {
    const off = shapeOf((await reviewed(pickerScriptBody(offHtml), pickerDom('5000', ''))).doc.replaced[0].new);
    const onRaw = (await reviewed(pickerScriptBody(onHtml), pickerDom('5000', ''))).doc.replaced[0].new;
    assert.equal(reviewEuLines(onRaw).length, 1, 'the switch-on review carries the one EU line');
    const on = shapeOf(onRaw);
    const onMinusEu = { ...on, children: on.children.filter(c => !(c.tag === 'p' && c.className === 'eu-line')) };
    assert.deepEqual(off, onMinusEu, 'the switch-off review equals the switch-on review minus the EU line');
  }
});

// Errors while typing: the error on show goes at the first change of the amount text, and typing never shows one.
const errorShown = dom => dom.doc.byId['amount-error'] ?? null;

test('shows no error when the customer types the first digits of an amount below the minimum', () => {
  const dom = pickerRunFor(null, '');
  typeInto(dom, '5');
  assert.equal(errorShown(dom), null, 'no error for the first digit');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid');
  assert.equal(otherChecked(dom), true, 'Other is selected by typing');
});

test('removes the error Continue showed when the customer changes the amount text', () => {
  const dom = submit(pickerRunFor('other', '19'));
  assert.ok(errorShown(dom), 'Continue shows the minimum error');
  typeInto(dom, '190');
  assert.equal(errorShown(dom), null, 'the error text is gone');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid');
  assert.equal(dom.field.attrs['aria-describedby'], 'amount-hint amount-minimum', 'the description holds the hint and the minimum, not the error');
});

test('shows no error before Continue when the changed amount text still fails the rules', () => {
  const dom = submit(pickerRunFor('other', '19'));
  assert.ok(errorShown(dom), 'Continue shows the minimum error');
  typeInto(dom, '18');
  assert.equal(errorShown(dom), null, 'no error for the changed text that still fails');
  assert.equal(otherChecked(dom), true, 'Other stays selected');
});

test('removes the error that choosing Other showed when the customer changes the amount text', () => {
  const dom = chooseOtherRadio(pickerRunFor('2000', '19'));
  assert.ok(errorShown(dom), 'choosing Other shows the error');
  typeInto(dom, '1');
  assert.equal(errorShown(dom), null, 'the error goes at the key');
});

test('removes the error Continue showed on the first input of a composition', () => {
  const dom = submit(pickerRunFor('other', '19'));
  assert.ok(errorShown(dom), 'Continue shows the minimum error');
  typeInto(dom, '19x', { inputType: 'insertCompositionText', isComposing: true });
  assert.equal(errorShown(dom), null, 'no error during the composition');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid during the composition');
});

test('shows no error when a composition ends on text that fails the rules', () => {
  const dom = pickerRunFor(null, '');
  typeInto(dom, '1', { inputType: 'insertCompositionText', isComposing: true });
  typeInto(dom, '19', { inputType: 'insertCompositionText', isComposing: true });
  for (const f of dom.field.listeners.compositionend || []) f({});
  assert.equal(errorShown(dom), null, 'no error when the composition ends');
  assert.equal(dom.field.attrs['aria-invalid'] ?? null, null, 'the field is not marked invalid when it ends');
});

test('removes the error when the customer pastes, cuts or deletes text in the amount field', () => {
  const rows = [
    { action: 'paste', inputType: 'insertFromPaste', text: '190' },
    { action: 'cut', inputType: 'deleteByCut', text: '1' },
    { action: 'delete', inputType: 'deleteContentBackward', text: '' },
  ];
  for (const row of rows) {
    const dom = submit(pickerRunFor('other', '19'));
    assert.ok(errorShown(dom), `${row.action}: Continue shows the minimum error`);
    typeInto(dom, row.text, { inputType: row.inputType });
    assert.equal(errorShown(dom), null, `${row.action}: the error goes`);
  }
});

test('removes the choose-an-amount error when typing selects Other', () => {
  const dom = submit(pickerRunFor(null, ''));
  const group = () => dom.fieldset.children.find(c => c.id === 'amount-choose-error');
  assert.ok(group(), 'Continue with nothing chosen shows the group error');
  typeInto(dom, '5');
  assert.equal(group() ?? null, null, 'the group error goes when typing selects Other');
  assert.equal(dom.fieldset.attrs['aria-invalid'] ?? null, null, 'the group is no longer marked invalid');
  assert.equal(otherChecked(dom), true, 'Other is selected by typing');
});

test('adds no text to any live region when typing removes an error', () => {
  const dom = submit(pickerRunFor('other', '19'));
  const textsOf = d => Object.fromEntries(Object.entries(d.doc.byId).filter(([k]) => k !== 'amount-error' && k !== 'amount-choose-error').map(([k, e]) => [k, e.textContent]));
  const before = textsOf(dom), inserted = dom.doc.inserted.length;
  typeInto(dom, '190');
  assert.deepEqual(textsOf(dom), before, 'no text changes in any element on the page');
  assert.equal(dom.doc.inserted.length, inserted, 'no node is added to the page');
});

// The caret is read in the browser by the focus leg, which carries this row's caret; this stub has no caret.
test('keeps focus and the caret in the amount field when typing removes an error', () => {
  const dom = submit(pickerRunFor('other', '19'));
  dom.doc.focused = dom.field;
  typeInto(dom, '190');
  assert.equal(dom.doc.focused, dom.field, 'focus stays in the amount field');
  assert.equal(dom.field.value, '190', 'the text is kept as typed');
});

// The total to pay (sections 3.6 and 4.4): the figures come from the quote as counts of cents.
const ASKED = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
const ANSWER = { quote_id: 'q_1', amount_minor: 2000, currency: 'USD', country: 'DE', credit_minor: 2000, tax_minor: 380, total_minor: 2380, place_known: true };
const answered = (status, body) => async () => ({ status, json: async () => body });

test('shows cents by placing the point, for 5, 70, 380 and 2380', () => {
  assert.deepEqual(['5', '70', '380', '2380', '0'].map(m => lib.centsText('$[amount]', m)), ['$0.05', '$0.70', '$3.80', '$23.80', '$0.00']);
});

test('refuses a quote whose amount, currency, country or credit is not the one asked for', () => {
  assert.deepEqual(lib.readQuote(ANSWER, ASKED), ANSWER);
  const bad = [
    { amount_minor: 5000, credit_minor: 5000 }, { currency: 'EUR' }, { country: 'FR' }, { credit_minor: 1620 },
    { place_known: false }, { place_known: 'true' }, { quote_id: 1 }, { quote_id: '' },
    { tax_minor: -1 }, { tax_minor: '380' }, { total_minor: 23.8 }, { total_minor: 2 ** 53 }, { total_minor: undefined },
  ];
  for (const change of bad) assert.equal(lib.readQuote({ ...ANSWER, ...change }, ASKED), null, JSON.stringify(change));
  for (const none of [null, undefined, 'x', 3, []]) assert.equal(lib.readQuote(none, ASKED), null);
});

test('asks for the quote with a POST to the same origin, under a time limit, and gives no quote on any failure', async () => {
  const sent = [];
  const got = await lib.getQuote(ASKED, async (url, init) => { sent.push([url, init]); return { status: 200, json: async () => ANSWER }; });
  assert.deepEqual(got, ANSWER);
  assert.equal(sent[0][0], '/top-up/quote');
  assert.equal(sent[0][1].method, 'POST');
  assert.deepEqual(JSON.parse(sent[0][1].body), ASKED);
  assert.ok(sent[0][1].signal instanceof AbortSignal);
  assert.equal(lib.QUOTE_TIMEOUT_MS, 10000);
  assert.equal(await lib.getQuote(ASKED, answered(404, ANSWER)), null);
  assert.equal(await lib.getQuote(ASKED, async () => ({ status: 200, json: async () => { throw new SyntaxError('bad'); } })), null);
  assert.equal(await lib.getQuote(ASKED, async () => { throw new TypeError('offline'); }), null);
  for (const code of ['country_not_offered', 'postal_code_unknown']) assert.deepEqual(await lib.getQuote(ASKED, answered(400, { code })), { code });
  assert.equal(await lib.getQuote(ASKED, answered(400, { code: 'amount_above_limit' })), null);
});

test('lists the countries open to sales without Japan, and those that use a postal code among them', async () => {
  assert.ok(lib.COUNTRIES_SOLD.includes('TH') && lib.COUNTRIES_SOLD.includes('US'));
  assert.equal(lib.COUNTRIES_SOLD.includes('JP'), false);
  assert.deepEqual(lib.COUNTRIES_POSTAL, ['AU', 'CA', 'DE', 'ES', 'FR', 'GB', 'IN', 'IT', 'NL', 'US']);
  for (const c of lib.COUNTRIES_POSTAL) assert.ok(lib.COUNTRIES_SOLD.includes(c), c);
});

// The total on the first screen, and one press for one purchase (sections 3.6 and 3.7).
const bare = () => pickerScriptHtml({ copy: EN, euOn: false });
const run = (dom, over = {}) => runPicker(pickerScriptBody(bare()), Object.assign(dom, over));
const texts = node => node.children.map(c => c.textContent);
const buttonOf = (review, key) => allUnder(review).find(e => e.tag === 'button' && e.textContent === EN[key]);
const roleIn = (review, role) => allUnder(review).find(e => e.attrs.role === role);
const spying = answer => { const calls = []; return { calls, over: { globals: { spy: a => { calls.push({ ...a }); return answer(calls.length); } } } }; };
const spiedReview = async spy => submit(await priced(runPicker(pickerScriptBody(bare()).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }'), Object.assign(pickerDom('2000', ''), spy.over))));

test('shows the total, the tax in it and the credit on the first screen for a country outside the United States', async () => {
  const dom = await priced(run(pickerDom('2000', '')));
  assert.deepEqual(texts(dom.total), ['Total to pay: $22.00', 'Tax included: $2.00', 'Credit you get: $20.00']);
  assert.deepEqual(dom.asked.at(-1), { amount_minor: 2000, currency: 'USD', country: 'TH', postal_code: null });
  assert.equal(dom.button.type, 'submit', 'the script makes Continue the submit');
});

test('shows the price before tax on the first screen for the United States, and the tax and the total on the review', async () => {
  const dom = pickerDom('2000', '');
  dom.country.value = 'US';
  await priced(run(dom));
  dom.postal.value = '10001'; fire(dom, dom.radios[0]); await tick();
  assert.deepEqual(texts(dom.total), ['Price before tax: $20.00', 'Tax is added and shown before you pay.']);
  assert.deepEqual(reviewLines(submit(dom).doc.replaced[0].new), ['Price before tax: $20.00', 'Tax: $2.00', 'Total to pay: $22.00', 'Credit you get: $20.00', EN['topup.review.expiry']]);
});

// The hand-off's time limit is cut to 20 ms in these tests, so none waits for the real one.
const shortLimit = body => body.replace(/"quoteTimeoutMs":\d+/, '"quoteTimeoutMs":20');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hangingCheckout = calls => ({ calls, globals: { spy: a => calls.push({ ...a }) } });

test('ignores Back while a purchase is being sent, and ends the sending at the time limit', async () => {
  const body = shortLimit(pickerScriptBody(bare())).replace(startCheckoutLib.toString(), 'async function (a) { spy(a); return new Promise(() => {}); }');
  const dom = Object.assign(pickerDom('2000', ''), hangingCheckout([]));
  await priced(runPicker(body, dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  buttonOf(review, 'topup.review.confirm').click();
  buttonOf(review, 'topup.review.back').click();
  assert.equal(dom.calls.length, 1, 'one hand-off, from the first press');
  assert.equal(dom.doc.replaced.length, 1, 'Back did not go to the picker while the purchase is sent');
  await sleep(60);
  assert.equal(roleIn(review, 'status').textContent, '', 'the sending ends at the time limit');
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout']);
  buttonOf(review, 'topup.review.back').click();
  assert.equal(dom.doc.replaced.length, 2, 'Back works once the limit has passed');
});

test('drops an answer to the hand-off that comes after the time limit', async () => {
  const late = 'async function (a) { await new Promise(r => setTimeout(r, 60)); return { code: "quote_changed", quote: { quote_id: "q_late", amount_minor: 2000, currency: "USD", country: "TH", credit_minor: 2000, tax_minor: 1000, total_minor: 3000, place_known: true } }; }';
  const body = shortLimit(pickerScriptBody(bare())).replace(startCheckoutLib.toString(), late);
  const dom = pickerDom('2000', '');
  await priced(runPicker(body, dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await sleep(100);
  assert.deepEqual(texts(dom.total), [], 'the time limit dropped the quote, and the late answer writes no figure');
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], 'the time limit settled the hand-off once');
});

test('refuses a quote whose total is not the amount plus the tax', () => {
  const asked = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
  const good = { quote_id: 'q_1', amount_minor: 2000, currency: 'USD', country: 'DE', credit_minor: 2000, tax_minor: 380, total_minor: 2380, place_known: true };
  assert.deepEqual(lib.readQuote(good, asked), good);
  for (const bad of [{ tax_minor: 380, total_minor: 2000 }, { tax_minor: 0, total_minor: 0 }, { tax_minor: 380, total_minor: 9999 }]) {
    assert.equal(lib.readQuote({ ...good, ...bad }, asked), null, JSON.stringify(bad));
  }
});

test('shows the refusal again when a second press is refused too', async () => {
  let release;
  const spy = spying(n => (n === 1 ? Promise.resolve({ ok: false, code: 'not_open' }) : new Promise(r => { release = r; })));
  const review = (await spiedReview(spy)).doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  buttonOf(review, 'topup.review.confirm').click();
  assert.equal(roleIn(review, 'alert').textContent, '', 'the second press empties the alert');
  release({ ok: false, code: 'not_open' });
  await tick();
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], 'the second refusal is written too');
});

test('shows the figures of a quote_changed answer after a refusal, in the review', async () => {
  const dom = pickerDom('2000', '');
  const calls = [];
  const replies = 'async function (a) { return spy(a) === 1 ? { ok: false, code: "not_open" } : { code: "quote_changed", quote: { quote_id: "q_late", amount_minor: 2000, currency: "USD", country: "TH", credit_minor: 2000, tax_minor: 1000, total_minor: 3000, place_known: true } }; }';
  const body = pickerScriptBody(bare()).replace(startCheckoutLib.toString(), replies);
  Object.assign(dom, { globals: { spy: a => calls.push({ ...a }) } });
  await priced(runPicker(body, dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.total.changed']);
  assert.ok(reviewLines(review).includes('Total to pay: $30.00'), 'the review shows the new figures');
});

test('asks for a new quote after a refusal of the hand-off', async () => {
  const dom = pickerDom('2000', '');
  await priced(run(dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  const asked = dom.asked.length;
  submit(dom);
  assert.equal(dom.asked.length, asked + 1, 'Continue asks the service again, not the refused quote');
});

test('empties the postal code when the country changes', async () => {
  const dom = pickerDom('2000', '');
  dom.country.value = 'US';
  dom.postal.value = '35001';
  await priced(run(dom));
  dom.country.value = 'ES';
  fire(dom, dom.country);
  await tick();
  assert.equal(dom.postal.value, '', 'the code typed for the last country is gone');
  assert.ok(dom.asked.every(a => a.postal_code !== '35001'), 'no quote is asked with it');
});

test('asks for an amount in the place of the total when a country is chosen and no amount is, and typing keeps it empty', async () => {
  const dom = pickerDom(null, '');
  dom.country.value = 'TH';
  await priced(run(dom));
  assert.deepEqual(texts(dom.total), [EN['topup.total.choose-amount']]);
  typeInto(dom, '5');
  assert.deepEqual(texts(dom.total), [], 'the place stays empty while the buyer types');
});

test('the country field names its autocomplete', () => {
  assert.match(renderPicker({ copy: EN }), /<select id="topup-country" name="country" autocomplete="country">/);
});

// The served checkout and window opener replaced by stubs that report to the test.
const accepting = (body, answer) => body
  .replace(startCheckoutLib.toString(), 'async function (a) { spy(a); return ' + answer + '; }')
  .replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment(id) { opened(id); }');
const watching = () => {
  const calls = [], opened = [];
  return { calls, opened, globals: { spy: a => calls.push({ ...a }), opened: id => opened.push(id) } };
};
const sent = async (body, extra) => {
  const dom = Object.assign(pickerDom('2000', ''), extra);
  await priced(runPicker(body, dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  return { dom, review };
};

test('says a refused place once when a second place is refused, and nothing once a place is accepted', async () => {
  const send = async (url, init) => {
    const asked = JSON.parse(init.body);
    const bad = asked.postal_code === '99999' || asked.postal_code === '88888';
    return { status: bad ? 400 : 200, json: async () => (bad ? { code: 'postal_code_unknown' } : quoteFor(asked)) };
  };
  const dom = pickerDom('2000', '');
  dom.country.value = 'US';
  await priced(run(dom, { send }));
  // the postal field's own change, as the browser sends it: it clears no error by itself
  const code = async value => { dom.postal.value = value; fire(dom, dom.postal); await tick(); };
  await code('99999');
  assert.deepEqual(texts(dom.alertBox), [EN['topup.error.postal-refused']]);
  await code('88888');
  assert.deepEqual(texts(dom.alertBox), [EN['topup.error.postal-refused']], 'one copy, not two');
  await code('10001');
  assert.deepEqual(texts(dom.alertBox), [], 'nothing is left beside a total');
  await code('99999');
  dom.country.value = 'TH';
  fire(dom, dom.country);
  await tick();
  assert.deepEqual(texts(dom.alertBox), [], 'a change of country takes the copy with the error');
});

test('asks for a new quote on Back after a refusal, and after a hand-off that was accepted', async () => {
  const seen = watching();
  const { dom, review } = await sent(accepting(pickerScriptBody(bare()), '{ ok: true, transactionId: "txn_1" }'), seen);
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  assert.deepEqual(seen.calls[1], seen.calls[0], 'the same review keeps its order id and its quote id');
  const asked = dom.asked.length;
  submit(dom);
  assert.equal(dom.asked.length, asked + 1, 'Continue asks a new quote: the accepted one is used up');
  // Back asks by itself, after a refusal and after an accepted hand-off.
  for (const [body, extra] of [[pickerScriptBody(bare()), {}], [accepting(pickerScriptBody(bare()), '{ ok: true, transactionId: "txn_1" }'), watching()]]) {
    const one = await sent(body, extra);
    const before = one.dom.asked.length;
    buttonOf(one.review, 'topup.review.back').click();
    assert.equal(one.dom.asked.length, before + 1, 'Back asks a new quote');
  }
});

test('asks for the postal code in the place of the total when it is what is missing', async () => {
  const dom = pickerDom('2000', '');
  dom.country.value = 'US';
  await priced(run(dom));
  assert.deepEqual(texts(dom.total), [EN['topup.total.enter-postal']]);
  dom.postal.value = '1';
  for (const f of dom.postal.listeners.input || []) f();
  assert.deepEqual(texts(dom.total), [], 'the place stays empty while the buyer types');
  dom.postal.value = '';
  fire(dom, dom.postal);
  assert.deepEqual(texts(dom.total), [EN['topup.total.enter-postal']]);
  const noAmount = pickerDom(null, '');
  noAmount.country.value = 'US';
  await priced(run(noAmount));
  assert.deepEqual(texts(noAmount.total), [EN['topup.total.choose-amount']], 'the amount is asked before the code');
});

test('marks Confirm and Back as disabled to a screen reader while a purchase is being sent', async () => {
  const body = shortLimit(pickerScriptBody(bare())).replace(startCheckoutLib.toString(), 'async function (a) { return new Promise(() => {}); }');
  const { review } = await sent(body, {});
  const marks = () => ['topup.review.confirm', 'topup.review.back'].map(k => buttonOf(review, k).attrs['aria-disabled']);
  assert.deepEqual(marks(), ['true', 'true']);
  await sleep(60);
  assert.deepEqual(marks(), [undefined, undefined], 'the marks go when the sending ends');
});

test('opens the payment once for an answer in time, and never for an answer after the limit', async () => {
  const inTime = watching();
  await sent(accepting(pickerScriptBody(bare()), '{ ok: true, transactionId: "txn_1" }'), inTime);
  assert.deepEqual(inTime.opened, ['txn_1']);
  const late = watching();
  const lateBody = accepting(shortLimit(pickerScriptBody(bare())), 'new Promise(r => setTimeout(() => r({ ok: true, transactionId: "txn_2" }), 60))');
  await sent(lateBody, late);
  await sleep(100);
  assert.deepEqual(late.opened, [], 'the time limit settled the hand-off first');
  const noId = watching();
  const { review } = await sent(accepting(pickerScriptBody(bare()), '{ ok: true }'), noId);
  assert.deepEqual(noId.opened, []);
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], 'an ok with no transaction id is a refusal');
});

test('treats an answer handled after the limit as late, even when the timer has not run', async () => {
  let clock = 0;
  const seen = watching();
  const body = accepting(pickerScriptBody(bare()), '{ ok: true, transactionId: "txn_1" }');
  const dom = Object.assign(pickerDom('2000', ''), seen);
  // the clock passes the limit before the answer is handled; the 10 second timer never gets a turn
  Object.assign(dom.globals, { performance: { now: () => clock }, spy: () => { clock = 10001; } });
  await priced(runPicker(body, dom));
  submit(dom);
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  assert.deepEqual(seen.opened, [], 'no payment opens for a late answer');
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout']);
});

// A quote service that refuses by postal code: the code names the refusal.
const refusing = codes => async (url, init) => {
  const asked = JSON.parse(init.body);
  const code = codes[asked.postal_code];
  return { status: code ? 400 : 200, json: async () => (code ? { code } : quoteFor(asked)) };
};
const typeCode = async (dom, value) => {
  dom.postal.value = value;
  for (const f of dom.postal.listeners.input || []) f();
  fire(dom, dom.postal);
  await tick();
};

test('clears the error of one field when the service then refuses the other', async () => {
  const dom = pickerDom('2000', '');
  dom.country.value = 'US';
  await priced(run(dom, { send: refusing({ 11111: 'country_not_offered', 22222: 'postal_code_unknown' }) }));
  for (const code of ['11111', '22222', '33333']) await typeCode(dom, code);
  for (const [id, node] of [['country-error', dom.country], ['postal-error', dom.postal]]) {
    assert.equal(dom.doc.byId[id], undefined, id);
    assert.equal(node.attrs['aria-invalid'], undefined, id);
  }
});

test('shows no total, and asks again on Continue, when the service refuses a code the country does not use', async () => {
  const send = async () => ({ status: 400, json: async () => ({ code: 'postal_code_unknown' }) });
  const dom = await priced(run(pickerDom('2000', ''), { send }));
  assert.deepEqual(texts(dom.total), [EN['topup.total.failed']]);
  assert.equal(dom.doc.byId['postal-error'], undefined, 'nothing is written to the hidden field');
  assert.equal(dom.postal.attrs['aria-invalid'], undefined);
  const asked = dom.asked.length;
  submit(dom);
  assert.equal(dom.asked.length, asked + 1);
});

test('asks for the total again when a field is left as it was before the typing', async () => {
  const leave = node => { for (const f of node.listeners.blur || []) f(); };
  const dom = await priced(run(pickerDom('other', '50')));
  const asked = dom.asked.length;
  typeInto(dom, '500');
  typeInto(dom, '50');
  leave(dom.field);
  await tick();
  assert.equal(dom.asked.length, asked + 1, 'the total is asked again');
  assert.equal(texts(dom.total)[0], 'Total to pay: $55.00');
  const refused = pickerDom('2000', '');
  refused.country.value = 'US';
  await priced(run(refused, { send: refusing({ 99999: 'postal_code_unknown' }) }));
  await typeCode(refused, '99999');
  const before = refused.asked.length;
  leave(refused.field);
  leave(refused.postal);
  assert.equal(refused.asked.length, before, 'a refused place is not asked again by leaving a field');
});

test('asks for the country, and for the postal code only where one is used', async () => {
  const dom = pickerDom('2000', '');
  dom.country.value = '';
  submit(run(dom));
  assert.equal(dom.doc.byId['country-error'].textContent, EN['topup.error.country']);
  assert.equal(dom.doc.focused, dom.country);
  dom.country.value = 'DE';
  await priced(dom);
  assert.equal(dom.postalRow.hidden, false);
  submit(dom);
  assert.equal(dom.doc.byId['postal-error'].textContent, EN['topup.error.postal']);
  assert.equal(dom.doc.focused, dom.postal);
  assert.equal(dom.asked.length, 0, 'nothing is asked without a whole place');
  dom.country.value = 'TH';
  await priced(dom);
  assert.equal(dom.postalRow.hidden, true);
});

test('shows no figure while the quote is being worked out, when it fails, and when its place is not known', async () => {
  const waiting = await priced(run(pickerDom('2000', ''), { send: () => new Promise(() => {}) }));
  assert.deepEqual(texts(waiting.total), [EN['topup.total.working']]);
  for (const send of [answering({}, 404), answering({ place_known: false })]) {
    const dom = await priced(run(pickerDom('2000', ''), { send }));
    assert.deepEqual(texts(dom.total), [EN['topup.total.failed']]);
  }
});

test('drops the answer to an earlier choice', async () => {
  const held = [];
  const dom = run(pickerDom('2000', ''), { send: (url, init) => new Promise(done => held.push(() => answering()(url, init).then(done))) });
  fire(dom, dom.country);
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  held[1](); await tick();
  held[0](); await tick();
  assert.equal(texts(dom.total)[0], 'Total to pay: $55.00');
});

test('opens no review without a quote for the choice on the screen', async () => {
  const dom = await reviewed(pickerScriptBody(bare()), Object.assign(pickerDom('2000', ''), { send: answering({}, 500) }));
  await tick();
  assert.equal(dom.doc.replaced.length, 0);
  assert.equal(dom.asked.length, 2, 'Continue asks again');
});

test('ignores a second press, keeps Confirm enabled and announces the status while sending', async () => {
  const spy = spying(() => new Promise(() => {}));
  const review = (await spiedReview(spy)).doc.replaced[0].new;
  const confirm = buttonOf(review, 'topup.review.confirm');
  confirm.click(); confirm.click();
  assert.equal(spy.calls.length, 1);
  assert.equal(confirm.disabled, undefined);
  assert.equal(confirm.attrs.disabled, undefined);
  assert.equal(roleIn(review, 'status').textContent, EN['topup.status.sending']);
});

test('sends one order id for every press of one review, and a new one for the next review', async () => {
  const spy = spying(async () => ({ ok: false, code: 'not_open' }));
  const dom = await spiedReview(spy);
  const first = dom.doc.replaced[0].new;
  const confirm = buttonOf(first, 'topup.review.confirm');
  confirm.click(); await tick(); confirm.click(); await tick();
  assert.equal(roleIn(first, 'alert').textContent, EN['topup.error.checkout']);
  buttonOf(first, 'topup.review.back').click();
  submit(dom); await tick(); // a refused quote is asked again on Continue; the second Continue opens the review
  submit(dom);
  buttonOf(dom.doc.replaced[2].new, 'topup.review.confirm').click();
  assert.deepEqual(spy.calls, [{ orderId: 'order-1', quoteId: 'q_2000' }, { orderId: 'order-1', quoteId: 'q_2000' }, { orderId: 'order-2', quoteId: 'q_2000' }]);
});

test('shows the new figures when the total has changed, and sends nothing by itself', async () => {
  const newer = quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' }, { quote_id: 'q_new', tax_minor: 300, total_minor: 2300 });
  const spy = spying(async n => (n === 1 ? { ok: false, code: 'quote_changed', quote: newer } : { ok: true }));
  const review = (await spiedReview(spy)).doc.replaced[0].new;
  const confirm = buttonOf(review, 'topup.review.confirm');
  confirm.click(); await tick();
  assert.equal(reviewLines(review)[0], 'Total to pay: $23.00');
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.total.changed']);
  assert.equal(spy.calls.length, 1);
  confirm.click();
  assert.equal(spy.calls[1].quoteId, 'q_new');
});

test('announces the error that choosing Other shows over kept text', () => {
  const dom = run(pickerDom('5000', '5'));
  dom.radios[4].checked = true;
  fire(dom, dom.radios[4]);
  assert.deepEqual(texts(dom.alertBox), [EN['topup.error.minimum']]);
  assert.equal(dom.doc.focused, null, 'focus stays');
  submit(dom);
  assert.deepEqual(texts(dom.alertBox), [], 'the error Continue shows is not announced twice');
  assert.equal(dom.doc.byId['amount-error'].textContent, EN['topup.error.minimum']);
});

test('does nothing on Continue before the script runs, and says why when scripts are off', () => {
  const html = renderPicker({ copy: EN });
  assert.match(html, /<button id="topup-continue" type="button">/);
  assert.doesNotMatch(html, /type="submit"|disabled/);
  assert.ok(html.includes('<noscript><p>' + EN['topup.no-script'] + '</p></noscript>'));
  assert.ok(html.indexOf('<select id="topup-country"') < html.indexOf('<fieldset'), 'the country stands first');
  assert.doesNotMatch(html, /selected/);
  assert.match(html, /<div id="topup-postal-row" hidden>/);
  assert.match(html, /<div id="topup-total" role="status">/);
  assert.match(html, /<div id="amount-alert" role="alert"><\/div>/);
});

test('names every field in error on Continue and moves focus to the first', () => {
  const dom = pickerDom('other', '19');
  dom.country.value = '';
  submit(run(dom));
  assert.equal(dom.doc.byId['country-error'].textContent, EN['topup.error.country']);
  assert.equal(dom.doc.byId['amount-error'].textContent, EN['topup.error.minimum']);
  assert.equal(dom.doc.focused, dom.country);
  const unchosen = pickerDom(null, '');
  unchosen.country.value = 'DE';
  submit(run(unchosen));
  assert.equal(unchosen.doc.byId['postal-error'].textContent, EN['topup.error.postal']);
  assert.ok(unchosen.doc.byId['amount-choose-error'], 'the missing choice is named too');
  assert.equal(unchosen.doc.focused, unchosen.postal);
});

for (const lang of ['en', 'th']) {
  for (const [code, id, key] of [['country_not_offered', 'country', 'topup.error.country-refused'], ['postal_code_unknown', 'postal', 'topup.error.postal-refused']]) {
    test(`announces ${code} once without moving focus, and Continue then goes to the field (${lang})`, async () => {
      const copy = copyOf(lang);
      const dom = pickerDom('2000', '');
      dom.country.value = 'DE';
      const body = pickerScriptBody(pickerScriptHtml({ copy, euOn: false }));
      await priced(runPicker(body, Object.assign(dom, { send: answering({ code }, 400) })));
      // the postal code is typed after the country, so the country change does not clear it
      dom.postal.value = '10115'; fire(dom, dom.radios[0]); await tick();
      assert.deepEqual(texts(dom.alertBox), [copy[key]], 'the alert region says it');
      assert.equal(dom.doc.focused, null, 'focus stays');
      assert.equal(dom[id].attrs['aria-invalid'], 'true');
      assert.equal(dom[id].attrs['aria-describedby'], id + '-error');
      assert.equal(dom.doc.byId[id + '-error'].textContent, copy[key]);
      const asked = dom.asked.length;
      submit(dom);
      assert.equal(dom.doc.focused, dom[id]);
      assert.equal(dom.doc.byId[id + '-error'].textContent, copy[key]);
      assert.deepEqual(texts(dom.alertBox), [], 'not said a second time');
      assert.equal(dom.asked.length, asked, 'the refused place is not asked again');
    });
  }
}
