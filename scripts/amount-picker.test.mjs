// Tests for the credit-pack amount picker (scripts/lib/amount-picker.mjs), written red first from docs/AMOUNT-PICKER.md section 6.
// The money is an integer count of minor units end to end: no float arithmetic, no parseFloat, no Number() on cents.
// Nothing here opens a network connection, loads a script or reads a key.
import test from 'node:test';
import { t as catalogueText } from './lib/i18n-catalogue.mjs';
import { TEXT_KEYS, parseOther as parseOtherLib, startCheckout as startCheckoutLib } from './lib/amount-picker.mjs';
import { pickerScriptHtml } from './lib/picker-script.mjs';
import { inlineScripts, cspHash } from './lib/csp-hashes.mjs';
import { readFileSync, existsSync, mkdtempSync, rmSync, cpSync, writeFileSync, mkdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  MINIMUM_MINOR, parseOther, serverRefusalMessage, refusalForCode, startCheckout,
  pageSwitchOn, euLineSwitchOn, renderPicker, renderReview,
} from './lib/amount-picker.mjs';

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
  assert.match(html, /aria-describedby="amount-minimum amount-error"/);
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
  assert.match(html, /aria-describedby="amount-minimum amount-error"/);
  assert.match(html, /This amount is above the purchase limit\. Choose a lower amount\./);
});

test('shows the review page with "Amount: $50 (before any tax)", the credit granted and the 12-month expiry', () => {
  const html = renderReview({ copy: EN, amountMinor: 5000, env: {} });
  assert.match(html, /Amount: \$50 \(before any tax\)/);
  assert.match(html, /Credit expires 12 months after purchase\./);
  assert.match(html, />Confirm</);
});

test('calls startCheckout with the integer minor units and "USD" when confirm is pressed', async () => {
  const calls = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (...a) => { calls.push(a); throw new Error('no network in this unit'); };
  try {
    const out = await startCheckout(2000, 'USD');
    assert.equal(out.sent, false);
    assert.equal(out.status, 'stub');
    assert.equal(calls.length, 0);
  } finally { globalThis.fetch = realFetch; }
});

test('disables Continue and announces the sending status while submitting', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'preset', amountMinor: 2000 }, limitMinor: null, env: {}, submitting: true });
  assert.match(html, /<button[^>]*disabled[^>]*>/);
  assert.match(html, /role="status"[^>]*>[^<]*Sending your choice\./);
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
    assert.match(readFileSync(join(dir, 'web/top-up.html'), 'utf8'), /<legend>Amount<\/legend>/);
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

test('shows the EU line under the confirm button when the EU line switch is on', () => {
  assert.equal(euLineSwitchOn({ KOLWEN_TOPUP_EU: '1' }), true);
  const html = renderReview({ copy: EN, amountMinor: 2000, env: { KOLWEN_TOPUP_EU: '1' } });
  assert.match(html, /If you are in the European Union, you can have a full refund within 14 days\./);
  assert.doesNotMatch(html, /DRAFT, pending legal review:/);
});

test('leaves the review page whole, with no other element moved, when the EU line switch is off', () => {
  assert.equal(euLineSwitchOn({}), false);
  const off = renderReview({ copy: EN, amountMinor: 2000, env: {} });
  const on = renderReview({ copy: EN, amountMinor: 2000, env: { KOLWEN_TOPUP_EU: '1' } });
  assert.equal(on.replace(/\s*<p class="eu-line"[^]*?<\/p>/, ''), off);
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

test('refuses a review amount that is not a whole dollar', () => {
  assert.throws(() => renderReview({ copy: EN, amountMinor: 2050, env: {} }), /whole dollar/);
});

test('marks the Other field invalid with aria-invalid while it carries an error', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '19' }, limitMinor: null, env: {}, error: { code: 'below_minimum', field: 'amount' } });
  assert.match(html, /<input id="amount-other"[^>]*aria-invalid="true"/);
});

test('ties the minimum instruction to the Other field by aria-describedby', () => {
  const html = renderPicker({ copy: EN, chosen: null, limitMinor: null, env: {} });
  assert.match(html, /<p id="amount-minimum" class="instruction">The minimum is \$20\.<\/p>/);
  assert.match(html, /<input id="amount-other"[^>]*aria-describedby="amount-minimum"/);
});

test('offers a Back control on the review step', () => {
  const html = renderReview({ copy: EN, amountMinor: 5000, env: {} });
  assert.match(html, /<button type="button" data-action="back">Back<\/button>/);
});

// The page build, run in a throwaway copy of this tree (the existing legal-pages test pattern: mkdtemp under the OS temp folder, removed in finally).
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Only the tracked files are copied: an ignored file (a .dev.vars, a .env, a local .claude folder) never leaves the work tree.
function copyTree(root = ROOT) {
  const dir = mkdtempSync(join(tmpdir(), 'amount-picker-'));
  const listed = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8', timeout: 60000 });
  if (listed.status !== 0) throw new Error('git ls-files failed in the copy root');
  for (const rel of listed.stdout.split('\0').filter(Boolean)) {
    const from = join(root, rel);
    if (!existsSync(from)) continue; // a tracked file deleted in the work tree is not copied
    const to = join(dir, rel);
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, to);
  }
  mkdirSync(join(dir, 'home'));
  return dir;
}
// Each child gets its own home and temp folder inside the copy, so nothing it writes reaches the machine's profile; the heap is capped.
const envWith = (dir, extra) => {
  const e = { ...process.env, HOME: join(dir, 'home'), USERPROFILE: join(dir, 'home'), TEMP: join(dir, 'home'), TMP: join(dir, 'home'), ...extra };
  if (!('KOLWEN_TOPUP' in extra)) delete e.KOLWEN_TOPUP;
  if (!('KOLWEN_TOPUP_EU' in extra)) delete e.KOLWEN_TOPUP_EU;
  return e;
};
const childOf = (dir, extra, args) => spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/legal-pages.mjs'), ...args], { encoding: 'utf8', timeout: 120000, cwd: dir, env: envWith(dir, extra) });
const build = (dir, extra) => childOf(dir, extra, ['--write']);
const check = (dir, extra) => childOf(dir, extra, ['--check']);

test('the test copy carries only the tracked files: an ignored file planted in the root is left out', () => {
  const root = mkdtempSync(join(tmpdir(), 'amount-picker-fixture-'));
  try {
    const git = args => spawnSync('git', args, { cwd: root, encoding: 'utf8', timeout: 60000 });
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
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// Item A (red first): the Thai build's picker carries the Thai error text from the catalogue, not the English.
const copyOf = lang => Object.fromEntries(TEXT_KEYS.map(k => [k, catalogueText(lang, k)]));
const EN = copyOf('en');
test('the Thai picker shows the Thai minimum error from the catalogue, never the English', () => {
  const th = catalogueText('th', 'topup.error.minimum');
  assert.notEqual(th, 'The minimum is $20.', 'the Thai file carries its own text');
  const html = renderPicker({ copy: EN, chosen: { kind: 'other', text: '19' }, error: { code: 'below_minimum' }, copy: copyOf('th') });
  assert.ok(html.includes(th), 'the Thai error text is in the markup');
  assert.doesNotMatch(html, /The minimum is/);
});

// Item B (red first): the page script is one inline script with no src and no network call, and it runs the lib's own parse rule and stub.
test('the page script is an inline script with no src, no network call, no eval and no inline handler', () => {
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.match(script, /^<script>/);
  assert.doesNotMatch(script, /<script[^>]*\bsrc\s*=/i);
  for (const bad of [/\bfetch\s*\(/, /XMLHttpRequest/, /\beval\s*\(/, /new Function/, /\bon[a-z]+\s*=/]) assert.doesNotMatch(script, bad);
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

test('with the EU line switch on, the built top-up page carries the EU line text', () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    assert.match(readFileSync(join(dir, 'web/top-up.html'), 'utf8'), EU_TEXT, 'the switch-on page holds the EU text');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
