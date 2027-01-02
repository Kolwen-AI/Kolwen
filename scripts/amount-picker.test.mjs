import vm from 'node:vm';
import { needWords } from './lib/language-words.mjs';
// Tests for the credit-pack amount picker (scripts/lib/amount-picker.mjs), written red first from docs/AMOUNT-PICKER.md section 6.
// The money is an integer count of minor units end to end: no float arithmetic, no parseFloat, no Number() on cents.
// Nothing here opens a network connection, loads a script or reads a key.
import test from 'node:test';
import { createHash } from 'node:crypto';
import { t as catalogueText } from './lib/i18n-catalogue.mjs';
import { TEXT_KEYS, PACKS, creditsText, amountText, startCheckout as startCheckoutLib } from './lib/amount-picker.mjs';
import { pickerScriptHtml } from './lib/picker-script.mjs';
import { inlineScripts, cspHash } from './lib/csp-hashes.mjs';
import { readFileSync, existsSync, mkdtempSync, rmSync, cpSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { htmlPages } from './lib/web-files.mjs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import {
  serverRefusalMessage, refusalForCode, startCheckout,
  renderPicker,
} from './lib/amount-picker.mjs';
import * as lib from './lib/amount-picker.mjs';
import { htmlTokens } from './lib/html-tokens.mjs';
import { decodeEntities } from './lib/rendered-text.mjs';
import { builtFolder } from './lib/temp-copy.mjs';


test('shows no amount as chosen before the customer chooses', () => {
  const html = renderPicker({ copy: EN, chosen: null, env: {} });
  assert.doesNotMatch(html, /\bchecked\b/);
});

test('selects one preset and clears any other choice', () => {
  const html = renderPicker({ copy: EN, chosen: { kind: 'preset', amountMinor: 5000 }, env: {} });
  assert.equal((html.match(/\bchecked\b/g) || []).length, 1);
  assert.match(html, /value="5000"[^>]*checked|checked[^>]*value="5000"/);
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


test('maps currency_not_offered to the refused message', () => {
  assert.equal(refusalForCode('currency_not_offered'), 'topup.error.refused');
});

test('maps shape_not_allowed to the refused message', () => {
  assert.equal(refusalForCode('shape_not_allowed'), 'topup.error.refused');
  assert.match(serverRefusalMessage('shape_not_allowed', EN), /We could not use this amount\. Choose again\./);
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
  const html = renderPicker({ copy: EN, chosen: null, env: {} });
  assert.doesNotMatch(html, /<select[^>]*currency|name="currency"/);
});

// Helper for the red tests: the same parse path for a minor-unit value, expressed through the text parser.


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

// Red first: the Thai build's picker carries the Thai error text from the catalogue, not the English.
const copyOf = lang => Object.fromEntries(TEXT_KEYS.map(k => [k, catalogueText(lang, k)]));
const EN = copyOf('en');

// Red first: the page script is one inline script with no src and no network call, and it runs the lib's own parse rule and stub.
test('the page script is an inline script with no src, one same-origin address, no eval and no inline handler', () => {
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.ok(script.startsWith('<script>'));
  assert.doesNotMatch(script, /<script[^>]*\bsrc\s*=/i);
  assert.deepEqual(script.match(/['"]\/[a-z-]+\/[a-z-]+['"]/g), ["'/top-up/quote'"], 'the one address it asks is on this site');
  for (const bad of [/https?:/, /XMLHttpRequest/, /\beval\s*\(/, /new Function/, /\bon[a-z]+\s*=/]) assert.doesNotMatch(script, bad);
});


// Red first: the unreviewed EU line text is in the page's data only while its switch is on.
// The line's own words: the terms sentences on the same page give the same refund whatever the switch.
const EU_TEXT = new RegExp(JSON.parse(readFileSync(join(ROOT, 'web-src/i18n/en.json'), 'utf8')).topup.eu.line.replaceAll('.', '\\.'));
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

// The picker script of the BUILT switch-on page runs in node:vm against a minimal document stub.
// The stub holds only what the script touches: the form, the radios, the field, the elements the script creates, and the replacement of the picker section by the review section.
function pickerDom(radioValue) {
  const doc = { byId: {}, inserted: [], replaced: [], focused: null };
  const mk = tag => {
    const e = { tag, attrs: {}, children: [], listeners: {}, id: '', className: '', tabIndex: 0, style: {} };
    // Writing textContent takes the children away, as it does in a browser.
    let said = '';
    Object.defineProperty(e, 'textContent', { get: () => said, set: v => { said = String(v); e.children = []; }, enumerable: true });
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
  // The radios form one group: checking one unchecks the others, as the browser does.
  let groupChecked = radioValue;
  const radios = ['2000', '5000', '10000', '20000'].map(v => ({
    value: v, name: 'amount', focus() { doc.focused = this; }, listeners: {},
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); },
    get checked() { return groupChecked === v; },
    set checked(x) { if (x) groupChecked = v; else if (groupChecked === v) groupChecked = null; },
  }));
  const fieldset = mk('fieldset');
  form.querySelector = sel => (sel === 'fieldset' ? fieldset
    : sel === 'input[name=amount]:checked' ? radios.find(r => r.checked) || null
    : null);
  form.closest = sel => (sel === 'section' ? section : null);
  section.querySelector = form.querySelector;
  doc.heading = mk('h1');
  doc.querySelector = sel => (sel === '.amount-picker form' ? form : sel === 'h1' ? doc.heading : null);
  doc.byId['amount-hint'] = mk('p');
  doc.byId['amount-hint'].id = 'amount-hint';
  const named = (tag, id, extra = {}) => { const n = Object.assign(mk(tag), { id }, extra); doc.byId[id] = n; return n; };
  const country = named('select', 'topup-country', { value: 'TH', name: 'country' });
  const postalRow = named('div', 'topup-postal-row', { hidden: true });
  const postal = named('input', 'topup-postal', { value: '', name: 'postal_code' });
  const total = named('div', 'topup-total');
  const notice = named('div', 'topup-notice');
  const button = named('button', 'topup-continue', { type: 'button' });
  const alertBox = named('div', 'amount-alert');
  return { doc, form, section, fieldset, radios, country, postalRow, postal, total, notice, button, alertBox, asked: [] };
}

// Every element under a node, depth first.
function allUnder(node, out = []) {
  out.push(node);
  for (const c of node.children) allUnder(c, out);
  return out;
}

const submit = dom => { for (const f of dom.form.listeners.submit || []) f({ preventDefault() {} }); return dom; };
// Continue asks anew, and the review opens with that answer
const go = async dom => { submit(dom); await new Promise(r => setImmediate(r)); return dom; };

// The picker script of a built page: the one inline script that holds the picker's config.
function pickerScriptBody(html) {
  const body = inlineScripts(html).find(b => b.includes('var CFG'));
  assert.ok(body, 'the built page carries the picker script');
  return body;
}

// The quote a stub service gives: a tax of one tenth on top of the amount asked for.
const quoteFor = (asked, extra = {}) => ({ quote_id: 'q_' + asked.amount_minor, amount_minor: asked.amount_minor, currency: asked.currency, country: asked.country, credits: asked.amount_minor * 10, tax_minor: asked.amount_minor / 10, total_minor: asked.amount_minor + asked.amount_minor / 10, place_known: true, ...extra });
const answering = (extra = {}, status = 200) => async (url, init) => ({ status, json: async () => quoteFor(JSON.parse(init.body), extra) });
const tick = () => new Promise(r => setImmediate(r));
const fire = (dom, target) => { for (const f of dom.form.listeners.change || []) f({ target }); };
const priced = async dom => { fire(dom, dom.country); await tick(); return dom; };
const reviewed = async (body, dom) => (await go(await priced(runPicker(body, dom))));
// Runs the served script in a context holding only the stub and a stub fetch: no network.
function runPicker(body, dom) {
  let orders = 0, clock = 0;
  const send = dom.send || answering();
  dom.now = () => clock;
  dom.window ||= {};
  vm.runInContext(body, vm.createContext({ document: dom.doc, window: dom.window, AbortSignal, setTimeout: (f, ms) => (ms === 0 ? f() : setTimeout(f, ms)), clearTimeout, performance: { now: () => ++clock }, requestAnimationFrame: f => (dom.frames ? dom.frames.push(f) : f()), crypto: { randomUUID: () => 'order-' + ++orders }, fetch: (url, init) => { dom.asked.push(JSON.parse(init.body)); return send(url, init); }, ...dom.globals }));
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


test('the built picker script goes Back to the picker, and Confirm calls the stub with nothing to send', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000'));
  const review = dom.doc.replaced[0].new;
  const find = text => allUnder(review).find(e => e.tag === 'button' && e.textContent === text);
  assert.doesNotThrow(() => find(EN['topup.review.confirm']).click(), 'Confirm runs without a fetch in the context');
  await tick(); // the hand-off settles first: Back is shut only while a purchase is sent
  find(EN['topup.review.back']).click();
  assert.equal(dom.doc.replaced[1].old, review, 'Back replaces the review');
  assert.equal(dom.doc.replaced[1].new, dom.section, 'Back restores the picker section');
});


// The review the buyer sees is the served script's review, so the EU line and the expiry line are checked there, on real builds.
const reviewLines = review => allUnder(review).filter(e => e.tag === 'li').map(e => e.textContent || e.children.map(c => c.textContent).join(' | '));
const reviewEuLines = review => allUnder(review).filter(e => e.tag === 'p' && e.className === 'eu-line');

test('the served review shows the expiry line in every build', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000'));
  assert.ok(reviewLines(dom.doc.replaced[0].new).includes(EN['topup.review.expiry']), 'the expiry line is in the review');
});

const inCountry = (code, radio = '5000') => { const dom = pickerDom(radio); dom.country.value = code; return dom; };

test('with the EU line switch on, the served review shows the EU line under the confirm button', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), inCountry('AT'));
  const review = dom.doc.replaced[0].new;
  const eu = reviewEuLines(review);
  assert.equal(eu.length, 1, 'one EU line');
  assert.equal(eu[0].textContent, EN['topup.eu.line']);
  const kids = review.children.map(c => c.tag + (c.className ? '.' + c.className : ''));
  assert.equal(kids[kids.length - 1], 'p.eu-line', 'the EU line comes last, after the Confirm and Back row: ' + kids.join(' '));
});

test('with the EU line switch off, the served review has no EU line', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), inCountry('AT'));
  assert.equal(reviewEuLines(dom.doc.replaced[0].new).length, 0);
});

test('the EU line follows the country of the quote, through Back and another choice, and the list is the 38 the page sells to', async () => {
  const { EU_LINE_COUNTRIES, COUNTRIES_SOLD } = lib;
  assert.equal(EU_LINE_COUNTRIES.join(' '), 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB GF GP MQ RE YT MF AX');
  assert.deepEqual(EU_LINE_COUNTRIES.filter(c => !COUNTRIES_SOLD.includes(c)), [], 'a country of the list that is not sold to');
  const body = pickerScriptBody(pickerScriptHtml({ copy: EN, euOn: true }));
  const dom = runPicker(body, inCountry('AT'));
  let seen = 0;
  for (const [code, shown] of [['AT', 1], ['TH', 0], ['GB', 1], ['CH', 0], ['NO', 1], ['GF', 1], ['GP', 1], ['MQ', 1], ['RE', 1], ['YT', 1], ['MF', 1], ['AX', 1], ['BL', 0]]) {
    dom.country.value = code;
    fire(dom, dom.country); // a change of country empties the postal code, so it is typed after
    dom.postal.value = '10115';
    fire(dom, dom.postal);
    await tick();
    (await go(dom));
    const review = dom.doc.replaced[seen].new;
    assert.equal(reviewEuLines(review).length, shown, code);
    const kids = review.children.map(c => c.tag);
    assert.ok(kids.indexOf('button') >= 0 && kids.lastIndexOf('button') < kids.length - shown, code + ': the line stands after the row');
    buttonOf(review, 'topup.review.back').click();
    seen += 2;
  }
  assert.ok(!pickerScriptHtml({ copy: EN, euOn: false }).includes('"euCountries"'), 'with the switch off the page data holds no list');
});


test('Continue with nothing chosen moves focus to the fieldset, which can take it', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null));
  assert.equal(dom.doc.focused, dom.fieldset, 'focus is on the fieldset');
  assert.equal(dom.fieldset.attrs.tabindex, '-1', 'the fieldset can take focus');
});

test('the review opens with focus on its heading, which can take it', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000'));
  const heading = allUnder(dom.doc.replaced[0].new).find(e => e.textContent === EN['topup.review.heading']);
  assert.ok(heading, 'the review has its heading');
  assert.equal(dom.doc.focused, heading, 'focus is on the heading');
  assert.equal(heading.tabIndex, -1, 'the heading can take focus');
});

test('Back moves focus to the choice that was made', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000'));
  allUnder(dom.doc.replaced[0].new).find(e => e.attrs['data-action'] === 'back').click();
  assert.equal(dom.doc.focused, dom.radios[1], 'focus is on the chosen preset');
});

// A preset's label is its amount in whole dollars from the review's own formatter; no label is stored and no key is added.
test('preset labels are the amount in whole dollars from the same formatter as the review, with no stored label', () => {
  assert.ok(PACKS.every(pr => !('label' in pr)), 'no pack stores a label');
  const labels = PACKS.map(pr => amountText(EN['topup.amount'], String(pr.minor)));
  assert.deepEqual(labels, ['$20', '$50', '$100', '$200']);
  const html = renderPicker({ copy: EN, chosen: null, error: null, submitting: false });
  for (const l of labels) assert.ok(html.includes(' for ' + l + '</label>'), 'the picker shows ' + l);
});

// Red first: a switch-off build removes exactly the two top-up files; a switch-off check fails while either exists.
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

// The git children of these tests read no developer's global git config.
test('a git child under the test sandbox reads no global user.name from the developer profile', () => {
  const dir = mkdtempSync(join(tmpdir(), 'amount-picker-git-'));
  try {
    mkdirSync(join(dir, 'home'));
    writeFileSync(join(dir, 'home', 'empty.gitconfig'), '');
    const r = spawnSync('git', ['config', '--global', '--get', 'user.name'], { encoding: 'utf8', timeout: 60000, env: gitSandboxEnv(dir) });
    assert.equal(r.status, 1, 'the sandbox sees no global user.name (exit 1 = unset): ' + r.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// Red first: the sandbox also ignores the system git config, so a system file planted through GIT_CONFIG_SYSTEM is not read.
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

// The EU-absence check and the review tests run on the Thai build too, with the Thai texts.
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
  // the Thai line's words are also how the terms under the button open their exception, so the switch-off page is judged by the key of the page data
  assert.ok(on.includes('"topup.eu.line":'), 'the switch-on page data holds the line');
  assert.ok(!off.includes('"topup.eu.line":'), 'the switch-off Thai page data holds no EU text');
});
test('the Thai review shows the Thai amount line and expiry line, and the EU line only when its switch is on', async () => {
  const dom = await reviewed(pickerScriptBody(builtThai()), pickerDom('5000'));
  const review = dom.doc.replaced[0].new;
  assert.ok(reviewLines(review).includes(TH['topup.total.pay'].replace('[amount]', '$55.00')), 'the Thai amount line');
  assert.ok(reviewLines(review).includes(TH['topup.review.expiry']), 'the Thai expiry line');
  assert.equal(reviewEuLines(review).length, 0, 'no EU line with the switch off');
  const onDom = await reviewed(pickerScriptBody(builtThai({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), inCountry('AT'));
  const eu = reviewEuLines(onDom.doc.replaced[0].new);
  assert.equal(eu.length, 1, 'one Thai EU line with the switch on');
  assert.equal(eu[0].textContent, TH['topup.eu.line']);
});

// Red first: a choice made after the empty-choice message clears the focus stop that message set.
test('a choice made after the empty-choice message clears the fieldset focus stop it set', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null));
  assert.equal(dom.fieldset.attrs.tabindex, '-1', 'the message sets the focus stop');
  dom.radios.find(r => r.value === '5000').checked = true;
  fire(dom, dom.radios[1]);
  await tick();
  (await go(dom));
  assert.equal(dom.fieldset.attrs.tabindex, undefined, 'the focus stop is cleared with the message');
  assert.equal(dom.doc.replaced.length, 1, 'the review replaces the picker');
});


// Red first: the focus leg's pure pieces, testable without a browser. The module is imported inside each test, so each fails on its own until it exists.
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

// Red first: the amount format comes from the catalogue, so a preset label takes the catalogue's currency symbol.
test('the amount format comes from the catalogue: a preset label takes its currency symbol', async () => {
  const { amountText } = await import('./lib/amount-picker.mjs');
  assert.equal(amountText('€[amount]', '2000'), '€20', 'the symbol is the catalogue\'s, the digits are whole dollars');
  const html = renderPicker({ copy: { ...EN, 'topup.amount': '€[amount]' }, chosen: null, error: null, submitting: false });
  assert.ok(html.includes(' for €20</label>'), 'the pack label uses the catalogue format');
  assert.equal(EN['topup.amount'], '$[amount]', 'the English catalogue carries the dollar format');
  assert.equal(TH['topup.amount'], '$[amount]', 'the Thai catalogue carries the dollar format');
});

// Red first: Back keeps its place in both switch states; the EU line is shown after the Confirm and Back row.
test('Back keeps its place in the review whether or not the EU line shows, and the EU line comes after the row', async () => {
  const kidsOf = review => review.children.map(c => c.tag + (c.className ? '.' + c.className : '') + ':' + c.textContent);
  const off = (await reviewed(pickerScriptBody(builtTopup()), inCountry('AT'))).doc.replaced[0].new;
  const on = (await reviewed(pickerScriptBody(builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' })), inCountry('AT'))).doc.replaced[0].new;
  const backIndex = review => review.children.findIndex(c => c.attrs['data-action'] === 'back');
  assert.equal(backIndex(on), backIndex(off), 'Back is at the same index in both states: ' + kidsOf(on).join(' | '));
  assert.equal(on.children[on.children.length - 1].className, 'eu-line', 'the EU line is the last element');
});

// Red first: one build per environment. The counter is the number of page builds; the key set is the number of distinct environments.
test('the page is built once per distinct environment, not once per test', () => {
  assert.equal(pageBuilds.count, pageBuilds.keys.size, 'builds ' + pageBuilds.count + ', distinct environments ' + pageBuilds.keys.size);
});

// Red first (the focus helper's witnesses): a focus that only removes a shadow, or paints it transparent, shows nothing.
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

// Red first: the SC 2.5.8 witnesses, boxes as x, y, w, h.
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

// Red first: the focus leg's line. A control that passes is a FOCUS line with its JSON; a control that fails is a FAIL line naming the reason.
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


// Red first, with a fake browser and a fake copy: a language that throws is one FAIL line, and the other language still runs.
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

// Red first: the server's close rejects, and the copy is still removed (the error is rethrown after).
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

// An outline that is the same focused and unfocused adds nothing, so it does not count.
test('an unchanged solid 2px blue outline and no shadow is not a visible focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const same = { outlineStyle: 'solid', outlineWidth: '2px', outlineColor: 'rgb(0, 0, 255)', boxShadow: 'none' };
  assert.equal(focusVisible({ ...same, focusVisible: true }, { ...same, focusVisible: false }), false, 'the outline did not change on focus');
});

// Red first: with the page switch off, a removal that fails is one FAIL line naming the file, and the build exits non-zero before any page is written.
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

// Red first: the picker lib is loaded through the guarded loader, so a broken one is one FAIL line and a non-zero exit.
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

// Red first: every shadow in the list counts, an inset keyword is skipped, and a comma inside rgba(...) splits nothing.
test('a shadow list shows when any of its shadows is visible, and inset is never read as a colour', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: 'none' };
  const focusedWith = boxShadow => ({ focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow });
  assert.equal(focusVisible(focusedWith('0 0 0 2px rgba(0, 0, 255, 0), 0 0 0 3px rgb(0, 0, 255)'), unfocused), true, 'the second shadow is visible');
  assert.equal(focusVisible(focusedWith('inset 0 0 0 2px transparent'), unfocused), false, 'inset is skipped, and the transparent colour does not show');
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

// Red first: the focused state must ADD a visible shadow; an unchanged visible shadow with a transparent one appended adds nothing.
test('an unchanged visible shadow with a transparent shadow appended is not a visible focus', async () => {
  const { focusVisible } = await import('./lib/focus-visible.mjs');
  const shown = '0px 0px 0px 2px rgb(0, 0, 255)';
  const unfocused = { focusVisible: false, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: shown };
  const focused = { focusVisible: true, outlineStyle: 'none', outlineWidth: '0px', outlineColor: 'rgb(0, 0, 0)', boxShadow: shown + ', 0px 0px 0px 3px rgba(0, 0, 255, 0)' };
  assert.equal(focusVisible(focused, unfocused), false, 'the visible shadow was already there, and the transparent one shows nothing');
  const added = { ...focused, boxShadow: shown + ', 0px 0px 0px 4px rgb(255, 0, 0)' };
  assert.equal(focusVisible(added, unfocused), true, 'a new visible shadow shows');
});

// Red first: the control under test is dropped by its index only, so a second control on the same box still counts as a neighbour.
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

// Red first: a focus leg whose setup throws is one named focus FAIL beside the other findings, and the run does not throw.
test('a focus leg whose setup throws keeps the other findings and adds one named focus FAIL', async () => {
  const { runChecks } = await import('./rendered-check.mjs');
  const got = await runChecks({ webDir: '.', browser: {}, checks: ['focus'], headers: true, root: '.', focusOptions: { makeCopy: () => { throw new Error('git ls-files failed for the switch-on copy'); } } });
  const legFails = got.failures.filter(f => f.check === 'focus');
  assert.equal(legFails.length, 1, 'one focus FAIL names the setup failure');
  assert.match(legFails[0].detail, /did not run: .*git ls-files failed/, 'the failure says the leg did not run and why');
});


// Red first: the removal count's sentence takes a plural by count.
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

// Red first: a stale page on the switch-off list is never read; an unreadable stale page does not stop the documents the policy governs.
test('the stale top-up page is never read by the document lister', async () => {
  const { governedDocuments } = await import('./lib/web-files.mjs');
  const reader = p => { if (p === 'web/top-up.html') throw new Error('unreadable stale page'); return 'x'; };
  const got = governedDocuments(['index.html', 'top-up.html'], ['web/top-up.html'], reader);
  assert.deepEqual(got, { 'web/index.html': 'x' });
});

// Red first: a focused control whose effective opacity is 0 (its own or an ancestor's) is not a visible focus, whatever its outline or shadow.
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


// The review's three lines, the pages that link to the top-up page, and the review with the EU line switch off.
const reviewOrder = copy => [copy['topup.pack'].replace('[credits]', '50,000').replace('[price]', '$50'), copy['topup.terms.mark'] + ' | ' + copy['topup.total.before-tax'].replace('[amount]', '$50.00'), copy['topup.total.pay'].replace('[amount]', '$55.00'), copy['topup.total.tax-included'].replace('[amount]', '$5.00'), copy['topup.total.credit'].replace('[amount]', '50,000'), copy['topup.review.expiry']];

test('shows the review page with the three figures of the quote and the expiry', async () => {
  for (const [html, copy] of [[builtTopup(), EN], [builtThai(), TH]]) {
    const dom = await reviewed(pickerScriptBody(html), pickerDom('5000'));
    assert.deepEqual(reviewLines(dom.doc.replaced[0].new), reviewOrder(copy), 'the amount, the credit and the expiry lines, in that order, from the catalogue');
  }
  // The English lines as literals, so a changed catalogue text cannot pass by matching itself.
  const english = await reviewed(pickerScriptBody(builtTopup()), pickerDom('5000'));
  assert.deepEqual(reviewLines(english.doc.replaced[0].new), ['50,000 Kolwen credits for $50', '[pending legal review] Draft, waiting for legal review | Price before tax: $50.00', 'Total to pay: $55.00', 'Tax included: $5.00', 'Credits you get: 50,000', 'Credit expires 12 months after purchase, or has no expiry date, depending on where you live; your account shows which.'], 'the English lines, as literals');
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
    for (const f of [...pages, 'sitemap.xml', '_headers', 'robots.txt', ...filesUnder(join(dir, 'web')).filter(f => f === '_redirects')]) assert.doesNotMatch(readFileSync(join(dir, 'web', f), 'utf8'), /top-up/, f + ' names the top-up page');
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
    const off = shapeOf((await reviewed(pickerScriptBody(offHtml), inCountry('AT'))).doc.replaced[0].new);
    const onRaw = (await reviewed(pickerScriptBody(onHtml), inCountry('AT'))).doc.replaced[0].new;
    assert.equal(reviewEuLines(onRaw).length, 1, 'the switch-on review carries the one EU line');
    const on = shapeOf(onRaw);
    const onMinusEu = { ...on, children: on.children.filter(c => !(c.tag === 'p' && c.className === 'eu-line')) };
    assert.deepEqual(off, onMinusEu, 'the switch-off review equals the switch-on review minus the EU line');
  }
});


// The total to pay (sections 3.6 and 4.4): the figures come from the quote as counts of cents.
const ASKED = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
const ANSWER = { quote_id: 'q_1', amount_minor: 2000, currency: 'USD', country: 'DE', credits: 20000, tax_minor: 380, total_minor: 2380, place_known: true };
const answered = (status, body) => async () => ({ status, json: async () => body });

test('shows cents by placing the point, for 5, 70, 380 and 2380', () => {
  assert.deepEqual(['5', '70', '380', '2380', '0'].map(m => lib.centsText('$[amount]', m)), ['$0.05', '$0.70', '$3.80', '$23.80', '$0.00']);
});

test('refuses a quote whose amount, currency, country or credit is not the one asked for', () => {
  assert.deepEqual(lib.readQuote(ANSWER, ASKED), ANSWER);
  const bad = [
    { amount_minor: 5000, credits: 50000 }, { currency: 'EUR' }, { country: 'FR' }, { credits: 1620 },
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
// Confirm is found by its mark: its words change while a notice stands.
const buttonOf = (review, key) => allUnder(review).find(e => e.tag === 'button' && (key === 'topup.review.confirm' ? e.attrs['data-action'] === 'confirm' : e.textContent === EN[key]));
const roleIn = (review, role) => allUnder(review).find(e => e.attrs.role === role);
const spying = answer => { const calls = []; return { calls, over: { globals: { spy: a => { calls.push({ ...a }); return answer(calls.length); } } } }; };
const spiedReview = async spy => (await go(await priced(runPicker(pickerScriptBody(bare()).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }'), Object.assign(pickerDom('2000'), spy.over)))));

test('shows the total, the tax in it and the credit on the first screen for a country outside the United States', async () => {
  const dom = await priced(run(pickerDom('2000')));
  assert.deepEqual(texts(dom.total), ['Total to pay: $22.00', 'Tax included: $2.00', 'Credits you get: 20,000']);
  assert.deepEqual(dom.asked.at(-1), { amount_minor: 2000, currency: 'USD', country: 'TH', postal_code: null });
  assert.equal(dom.button.type, 'submit', 'the script makes Continue the submit');
});

test('shows the price before tax on the first screen for the United States, and the tax and the total on the review', async () => {
  const dom = pickerDom('2000');
  dom.country.value = 'US';
  await priced(run(dom));
  dom.postal.value = '10001'; fire(dom, dom.radios[0]); await tick();
  assert.deepEqual(texts(dom.total), ['Price before tax: $20.00', 'Tax is added and shown before you pay.']);
  assert.deepEqual(reviewLines((await go(dom)).doc.replaced[0].new), ['20,000 Kolwen credits for $20', 'Price before tax: $20.00', 'Tax: $2.00', 'Total to pay: $22.00', 'Credits you get: 20,000', EN['topup.review.expiry']]);
});

// The hand-off's time limit is cut to 20 ms in these tests, so none waits for the real one.
const shortLimit = body => body.replace(/"quoteTimeoutMs":\d+/, '"quoteTimeoutMs":20');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const hangingCheckout = calls => ({ calls, globals: { spy: a => calls.push({ ...a }) } });

test('ignores Back while a purchase is being sent, and ends the sending at the time limit', async () => {
  const body = shortLimit(pickerScriptBody(bare())).replace(startCheckoutLib.toString(), 'async function (a) { spy(a); return new Promise(() => {}); }');
  const dom = Object.assign(pickerDom('2000'), hangingCheckout([]));
  await priced(runPicker(body, dom));
  (await go(dom));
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
  const late = 'async function (a) { await new Promise(r => setTimeout(r, 60)); return { code: "quote_changed", quote: { quote_id: "q_late", amount_minor: 2000, currency: "USD", country: "TH", credits: 20000, tax_minor: 1000, total_minor: 3000, place_known: true } }; }';
  const body = shortLimit(pickerScriptBody(bare())).replace(startCheckoutLib.toString(), late);
  const dom = pickerDom('2000');
  await priced(runPicker(body, dom));
  (await go(dom));
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await sleep(100);
  assert.deepEqual(texts(dom.total), [], 'the time limit dropped the quote, and the late answer writes no figure');
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], 'the time limit settled the hand-off once');
});

test('refuses a quote whose total is not the amount plus the tax', () => {
  const asked = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
  const good = { quote_id: 'q_1', amount_minor: 2000, currency: 'USD', country: 'DE', credits: 20000, tax_minor: 380, total_minor: 2380, place_known: true };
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


test('asks for a new quote after a refusal of the hand-off', async () => {
  const dom = pickerDom('2000');
  await priced(run(dom));
  (await go(dom));
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  const asked = dom.asked.length;
  (await go(dom));
  assert.equal(dom.asked.length, asked + 1, 'Continue asks the service again, not the refused quote');
});

test('empties the postal code when the country changes', async () => {
  const dom = pickerDom('2000');
  dom.country.value = 'US';
  dom.postal.value = '35001';
  await priced(run(dom));
  dom.country.value = 'ES';
  fire(dom, dom.country);
  await tick();
  assert.equal(dom.postal.value, '', 'the code typed for the last country is gone');
  assert.ok(dom.asked.every(a => a.postal_code !== '35001'), 'no quote is asked with it');
});


test('the country field names its autocomplete', async () => {
  assert.match(renderPicker({ copy: EN }), /<select id="topup-country" name="country" autocomplete="country">/);
});

// An accepted answer as the stub writes it: the id, and the quote of the choice on the screen.
const TAKEN = id => JSON.stringify({ ok: true, transactionId: id, quote: quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' }) });
// The served checkout and window opener replaced by stubs that report to the test.
const accepting = (body, answer) => body
  .replace(startCheckoutLib.toString(), 'async function (a) { spy(a); return ' + answer + '; }')
  .replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment(id) { opened(id); }');
const watching = () => {
  const calls = [], opened = [];
  return { calls, opened, globals: { spy: a => calls.push({ ...a }), opened: id => opened.push(id) } };
};
const sent = async (body, extra) => {
  const dom = Object.assign(pickerDom('2000'), extra);
  await priced(runPicker(body, dom));
  (await go(dom));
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
  const dom = pickerDom('2000');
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
  const { dom, review } = await sent(accepting(pickerScriptBody(bare()), TAKEN('txn_1')), seen);
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  assert.deepEqual(seen.calls[1], seen.calls[0], 'the same review keeps its order id and its quote id');
  const asked = dom.asked.length;
  (await go(dom));
  assert.equal(dom.asked.length, asked + 1, 'Continue asks a new quote: the accepted one is used up');
  // Back asks by itself after a refusal; an accepted hand-off closes the review itself.
  const one = await sent(pickerScriptBody(bare()), {});
  const before = one.dom.asked.length;
  buttonOf(one.review, 'topup.review.back').click();
  assert.equal(one.dom.asked.length, before + 1, 'Back asks a new quote');
});

test('asks for the postal code in the place of the total when it is what is missing', async () => {
  const dom = pickerDom('2000');
  dom.country.value = 'US';
  await priced(run(dom));
  assert.deepEqual(texts(dom.total), [EN['topup.total.enter-postal']]);
  dom.postal.value = '1';
  for (const f of dom.postal.listeners.input || []) f();
  assert.deepEqual(texts(dom.total), [], 'the place stays empty while the buyer types');
  dom.postal.value = '';
  fire(dom, dom.postal);
  assert.deepEqual(texts(dom.total), [EN['topup.total.enter-postal']]);
  const noAmount = pickerDom(null);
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
  await sent(accepting(pickerScriptBody(bare()), TAKEN('txn_1')), inTime);
  assert.deepEqual(inTime.opened, ['txn_1']);
  const late = watching();
  const lateBody = accepting(shortLimit(pickerScriptBody(bare())), 'new Promise(r => setTimeout(() => r(' + TAKEN('txn_2') + '), 60))');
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
  const body = accepting(pickerScriptBody(bare()), TAKEN('txn_1'));
  const dom = Object.assign(pickerDom('2000'), seen);
  // the clock passes the limit before the answer is handled; the 10 second timer never gets a turn
  Object.assign(dom.globals, { performance: { now: () => ++clock }, spy: () => { clock = 100000; } });
  await priced(runPicker(body, dom));
  (await go(dom));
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
  const dom = pickerDom('2000');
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
  const dom = await priced(run(pickerDom('2000'), { send }));
  assert.deepEqual(texts(dom.total), [EN['topup.total.failed']]);
  assert.equal(dom.doc.byId['postal-error'], undefined, 'nothing is written to the hidden field');
  assert.equal(dom.postal.attrs['aria-invalid'], undefined);
  const asked = dom.asked.length;
  (await go(dom));
  assert.equal(dom.asked.length, asked + 1);
});


test('asks for the country, and for the postal code only where one is used', async () => {
  const dom = pickerDom('2000');
  dom.country.value = '';
  (await go(run(dom)));
  assert.equal(dom.doc.byId['country-error'].textContent, EN['topup.error.country']);
  assert.equal(dom.doc.focused, dom.country);
  dom.country.value = 'DE';
  await priced(dom);
  assert.equal(dom.postalRow.hidden, false);
  (await go(dom));
  assert.equal(dom.doc.byId['postal-error'].textContent, EN['topup.error.postal']);
  assert.equal(dom.doc.focused, dom.postal);
  assert.equal(dom.asked.length, 0, 'nothing is asked without a whole place');
  dom.country.value = 'TH';
  await priced(dom);
  assert.equal(dom.postalRow.hidden, true);
});

test('shows no figure while the quote is being worked out, when it fails, and when its place is not known', async () => {
  const waiting = await priced(run(pickerDom('2000'), { send: () => new Promise(() => {}) }));
  assert.deepEqual(texts(waiting.total), [EN['topup.total.working']]);
  for (const send of [answering({}, 404), answering({ place_known: false })]) {
    const dom = await priced(run(pickerDom('2000'), { send }));
    assert.deepEqual(texts(dom.total), [EN['topup.total.failed']]);
  }
});

test('drops the answer to an earlier choice', async () => {
  const held = [];
  const dom = run(pickerDom('2000'), { send: (url, init) => new Promise(done => held.push(() => answering()(url, init).then(done))) });
  fire(dom, dom.country);
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  held[1](); await tick();
  held[0](); await tick();
  assert.equal(texts(dom.total)[0], 'Total to pay: $55.00');
});

test('opens no review without a quote for the choice on the screen', async () => {
  const dom = await reviewed(pickerScriptBody(bare()), Object.assign(pickerDom('2000'), { send: answering({}, 500) }));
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
  (await go(dom)); await tick(); // a refused quote is asked again on Continue; the second Continue opens the review
  (await go(dom));
  buttonOf(dom.doc.replaced[2].new, 'topup.review.confirm').click();
  assert.deepEqual(spy.calls, [{ orderId: 'order-1', quoteId: 'q_2000' }, { orderId: 'order-1', quoteId: 'q_2000' }, { orderId: 'order-2', quoteId: 'q_2000' }]);
});

test('opens nothing for an ok whose quote is missing or does not read as this choice', async () => {
  const good = quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' });
  const bad = { 'no quote': undefined, 'another currency': { ...good, currency: 'EUR' }, 'another amount': { ...good, amount_minor: 5000, tax_minor: 0, total_minor: 5000 }, 'another country': { ...good, country: 'DE' }, 'a broken sum': { ...good, total_minor: 2199 } };
  for (const [name, quote] of Object.entries(bad)) {
    const seen = watching();
    const { review } = await sent(accepting(pickerScriptBody(bare()), JSON.stringify({ ok: true, transactionId: 'txn_1', quote })), seen);
    assert.deepEqual(seen.opened, [], name);
    assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], name);
  }
});


test('the review says the currency, the price before tax under a draft mark, and the charge of a bank', async () => {
  for (const copy of [EN, TH]) {
    const dom = (await go(await priced(runPicker(pickerScriptBody(pickerScriptHtml({ copy, euOn: false })), pickerDom('2000')))));
    const review = dom.doc.replaced[0].new;
    assert.ok(review.children.some(c => c.textContent === copy['topup.currency'] && c.className !== 'draft'));
    assert.equal(reviewLines(review)[1], copy['topup.terms.mark'] + ' | ' + copy['topup.total.before-tax'].replace('[amount]', '$20.00'));
    assert.ok(review.children.find(c => c.className === 'draft').children.some(c => c.textContent === copy['topup.review.bank-charge']));
  }
});

test('the country field carries its marked line in both languages', () => {
  for (const copy of [EN, TH]) assert.ok(renderPicker({ copy }).includes('<div class="draft" role="group" aria-label="' + copy['topup.terms.label'] + '">\n      <p>' + copy['topup.terms.mark'] + '</p>\n      <p>' + copy['topup.country-note'] + '</p>'));
});

// A browser restores a form's values after a reload and sends no change event, so an answer on its way may be for another pack than the one now checked.
test('a late answer for a pack that is no longer the checked one is not shown beside it', async () => {
  const held = [];
  const dom = pickerDom('2000');
  dom.send = (url, init) => new Promise(answer => held.push(() => answer({ status: 200, json: async () => quoteFor(JSON.parse(init.body)) })));
  runPicker(pickerScriptBody(bare()), dom);
  fire(dom, dom.country);
  dom.radios[1].checked = true;
  held[0](); await tick();
  assert.doesNotMatch(texts(dom.total).join(' | '), /22\.00/);
  assert.equal(dom.asked.at(-1).amount_minor, 5000);
});



test('does nothing on Continue before the script runs, and says why when scripts are off', () => {
  const html = renderPicker({ copy: EN });
  assert.match(html, /<button id="topup-continue" type="button">/);
  assert.doesNotMatch(html, /type="submit"|disabled/);
  assert.ok(html.includes('<div id="topup-total" role="status"><p>' + EN['topup.no-script'] + '</p></div>'));
  assert.ok(html.indexOf('<select id="topup-country"') < html.indexOf('<fieldset'), 'the country stands first');
  assert.doesNotMatch(html, /selected/);
  assert.match(html, /<div id="topup-postal-row" hidden>/);
  assert.match(html, /<div id="topup-total" role="status">/);
  assert.match(html, /<div id="amount-alert" role="alert"><\/div>/);
});


for (const lang of ['en', 'th']) {
  for (const [code, id, key] of [['country_not_offered', 'country', 'topup.error.country-refused'], ['postal_code_unknown', 'postal', 'topup.error.postal-refused']]) {
    test(`announces ${code} once without moving focus, and Continue then goes to the field (${lang})`, async () => {
      const copy = copyOf(lang);
      const dom = pickerDom('2000');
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
      (await go(dom));
      assert.equal(dom.doc.focused, dom[id]);
      assert.equal(dom.doc.byId[id + '-error'].textContent, copy[key]);
      assert.deepEqual(texts(dom.alertBox), [], 'not said a second time');
      assert.equal(dom.asked.length, asked, 'the refused place is not asked again');
    });
  }
}

// The packs: fixed prices, whole credits from the one constant.
test('the packs are four fixed prices, each with 1,000 whole credits for a dollar', () => {
  assert.deepEqual(PACKS.map(p => [p.minor, p.credits]), [[2000, 20000], [5000, 50000], [10000, 100000], [20000, 200000]]);
  assert.equal(creditsText(200000), '200,000');
});

test('readQuote takes the credits of the chosen pack and refuses anything else', () => {
  const asked = { amount_minor: 5000, currency: 'USD', country: 'DE', postal_code: '10115' };
  const good = quoteFor(asked);
  assert.equal(lib.readQuote(good, asked), good);
  for (const credits of [undefined, 0, -50000, 50000.5, '50000', 49999, 20000, 5000, Number.MAX_SAFE_INTEGER + 1]) assert.equal(lib.readQuote({ ...good, credits }, asked), null, String(credits));
  assert.equal(lib.readQuote({ ...good, credits: undefined, credit_minor: 5000 }, asked), null, 'the old field');
});

test('readQuote refuses an amount that is no pack\'s price', () => {
  const asked = { amount_minor: 7000, currency: 'USD', country: 'DE', postal_code: '10115' };
  assert.equal(lib.readQuote({ ...quoteFor(asked), credit_minor: 7000 }, asked), null);
});

test('the picker lists each pack in credits with its price, and has no field for an amount', () => {
  const html = renderPicker({ copy: EN });
  assert.equal((html.match(/type="radio"/g) || []).length, 4);
  assert.match(html, /20,000 Kolwen credits for \$20/);
  assert.match(html, /200,000 Kolwen credits for \$200/);
  assert.doesNotMatch(html, /type="text" inputmode|value=.other./);
});

test('the reach list names each radio the arrow keys did not reach', async () => {
  const { missingReach } = await import('./rendered-check.mjs');
  assert.equal(typeof missingReach, 'function', 'rendered-check exports missingReach');
  assert.deepEqual(missingReach(['2000', 'other'], new Set(['2000'])), ['other'], 'the Other radio was not reached');
  assert.deepEqual(missingReach(['2000'], new Set(['2000'])), [], 'a full reach names nothing');
});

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


// A fingerprint holds the draft terms sentences, so that nobody changes one unseen, and so that the exemption below cannot grow or drift.
const TERMS_FP = { en: '0f865561dd25b3bf', th: 'd86e4dc143a22674' };
const termsOf = copyLang => JSON.parse(readFileSync(join(ROOT, 'web-src/i18n/' + copyLang + '.json'), 'utf8')).topup.terms;
test('a fingerprint holds the draft terms sentences', () => {
  for (const lang of ['en', 'th']) {
    const t = termsOf(lang);
    const text = [t.s1, t.s2, t.s3, t.s4, t.s5, t.s6, t.s7, t.estimate, t.chargeback].join('\n');
    assert.equal(createHash('sha256').update(text).digest('hex').slice(0, 16), TERMS_FP[lang], lang);
  }
});

const BANNED = [/1 credit\s*=/i, /\bworth\b/i, /value of/i, /wallet|deposit|\bfunds\b/i, /กระเป๋าเงิน|ยอดเงิน|เงินฝาก|เติมเงิน/, /below zero|negative balance|running request/i, /(keep|continue|still)[^.]{0,40}\b(use|using)\b[^.]{0,60}charged back/i, /ติดลบ|ต่ำกว่าศูนย์|คำขอที่กำลังทำงาน|(เรียกเงินคืน|chargeback)[^.]{0,60}ใช้ต่อได้/];
const bannedIn = (page, lang) => {
  const t = termsOf(lang);
  const heading = JSON.parse(readFileSync(join(ROOT, 'web-src/i18n/' + lang + '.json'), 'utf8')).topup.heading;
  let rest = page;
  for (const s of [t.chargeback, t.s1, t.s2, t.s3, t.s4, t.s5, t.s6, t.s6.replace('[top-up page]', heading), t.s7, t.floor]) rest = rest.split(s).join('');
  return BANNED.filter(re => re.test(rest)).map(String);
};
test('the built top-up page says none of the money words outside the draft terms sentences', () => {
  for (const [lang, page] of [['en', builtTopup()], ['th', builtThai()]]) {
    assert.deepEqual(bannedIn(page, lang), [], lang);
    assert.ok(page.includes(termsOf(lang).s1), lang + ': the terms block is on the page');
    assert.ok(!page.includes(termsOf(lang).estimate), lang + ': the held estimate is not printed');
    assert.notDeepEqual(bannedIn(page + (lang === 'en' ? 'your wallet' : 'กระเป๋าเงิน'), lang), [], lang + ': a planted word is caught');
  }
});

// Restored: what the page still does.
test('keeps the picker populated and shows the refusal message when the server refuses', () => {
  const html = renderPicker({ copy: EN, chosen: { amountMinor: 5000 }, error: { code: 'refused' } });
  assert.match(html, /We could not use this amount\. Choose again\./);
  assert.match(html, /value="5000" checked/);
});

test('every refusal code of the server maps to the refused message', () => {
  for (const code of ['amount_below_minimum', 'amount_above_limit', 'amount_not_integer', 'currency_not_offered', 'shape_not_allowed']) {
    assert.equal(refusalForCode(code), 'topup.error.refused', code);
    assert.equal(serverRefusalMessage(code, EN), EN['topup.error.refused'], code);
  }
});

test('the page script runs the lib quote rule and stub, serialised from the source the tests import', () => {
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.ok(script.includes(lib.readQuote.toString()), 'the served readQuote is the lib source');
  assert.ok(script.includes(startCheckoutLib.toString()), 'the served startCheckout is the lib stub');
});

test('with the page switch on, the built top-up page runs the picker script, each inline script hashed in the CSP', () => {
  const dir = copyTree();
  try {
    const built = build(dir, { KOLWEN_TOPUP: '1' });
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const html = readFileSync(join(dir, 'web/top-up.html'), 'utf8');
    const headers = readFileSync(join(dir, 'web/_headers'), 'utf8');
    assert.ok(html.includes(lib.readQuote.toString()), 'the built page runs the lib quote rule');
    assert.doesNotMatch(html, /<script[^>]*\bsrc\s*=/i, 'no script loads from a src');
    const bodies = inlineScripts(html);
    assert.ok(bodies.length >= 2, 'the site script and the picker script');
    for (const body of bodies) assert.ok(headers.includes(cspHash(body)), 'the CSP names the hash of an inline script');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the built picker script reaches the review for the $50 pack, showing 50,000 credits', async () => {
  const body = pickerScriptBody(builtTopup());
  for (const radio of ['5000']) {
    const dom = await reviewed(body, pickerDom(radio));
    const review = dom.doc.replaced[0].new;
    assert.equal(review.className, 'review', 'the review replaces the picker');
    const lines = allUnder(review).filter(e => e.tag === 'li').map(e => e.textContent);
    assert.ok(lines.some(l => l === EN['topup.total.credit'].replace('[amount]', '50,000')), 'the credit line: ' + lines.join(' | '));
  }
});

test('the vm harness fails on a broken embedding: a picker script that lost its PACKS constant opens no review', async () => {
  const whole = pickerScriptBody(builtTopup());
  const broken = whole.replace(/var PACKS = CFG\.packs;\r?\n/, '');
  assert.notEqual(broken, whole, 'the broken copy differs');
  assert.equal((await reviewed(whole, pickerDom('2000'))).doc.replaced.length, 1, 'the whole script opens the review');
  assert.equal((await reviewed(broken, pickerDom('2000'))).doc.replaced.length, 0);
});

test('the nothing-chosen state is one markup: the element and id the served script uses, inside the fieldset', () => {
  const html = renderPicker({ copy: EN, chosen: null, error: { code: 'nothing_chosen' }, submitting: false });
  assert.match(html, /<p id="amount-choose-error" class="error">/, 'the lib names the same id the script does');
  assert.match(html, /<fieldset aria-invalid="true" aria-describedby="amount-choose-error">/, 'the fieldset names it');
  assert.ok(!html.includes('id="amount-error"'), 'no second markup for the same state');
});

test('the fieldset is described by the error only while nothing is chosen', async () => {
  const normal = renderPicker({ copy: EN, chosen: null, env: {} });
  assert.match(normal, /<fieldset>/, 'server markup: the group is described by the minimum');
  const choose = renderPicker({ copy: EN, chosen: null, env: {}, error: { code: 'nothing_chosen' } });
  assert.match(choose, /<fieldset aria-invalid="true" aria-describedby="amount-choose-error">/, 'server markup: the minimum and the error describe the group');
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null));
  assert.equal(dom.fieldset.attrs['aria-describedby'], 'amount-choose-error', 'served script: the error describes the group');
  dom.radios.find(r => r.value === '5000').checked = true;
  (await go(dom));
  assert.equal(dom.fieldset.attrs['aria-describedby'] ?? null, null, 'served script: a choice clears the error');
});

test('a pack chosen after the choose error clears it, and the review shows that pack', async () => {
  const dom = (await go(runPicker(pickerScriptBody(bare()), pickerDom(null))));
  assert.ok(dom.doc.byId['amount-choose-error'], 'the choose error is shown first');
  dom.radios[1].checked = true;
  for (const f of dom.form.listeners.change || []) f({ target: Object.assign(dom.radios[1], { name: 'amount' }) });
  assert.equal(dom.doc.byId['amount-choose-error'] ?? null, null, 'the error goes with the choice');
  assert.equal(dom.fieldset.attrs['aria-invalid'] ?? null, null, 'the group is no longer marked invalid');
  await priced(dom);
  (await go(dom));
  assert.ok(reviewLines(dom.doc.replaced[0].new).includes('Total to pay: $55.00'));
});

test('asks for an amount in the place of the total when a country is chosen and no amount is', async () => {
  const dom = pickerDom(null);
  dom.country.value = 'TH';
  await priced(run(dom));
  assert.deepEqual(texts(dom.total), [EN['topup.total.choose-amount']]);
});

test('asks for the total again when the postal field is left as it was before the typing', async () => {
  const leave = node => { for (const f of node.listeners.blur || []) f(); };
  const dom = await priced(run(pickerDom('5000')));
  const asked = dom.asked.length;
  for (const f of dom.postal.listeners.input || []) f();
  assert.deepEqual(texts(dom.total), [], 'typing a code empties the total');
  leave(dom.postal);
  await tick();
  assert.equal(dom.asked.length, asked + 1, 'the total is asked again');
  assert.equal(texts(dom.total)[0], 'Total to pay: $55.00');
  const refused = pickerDom('2000');
  refused.country.value = 'US';
  await priced(run(refused, { send: refusing({ 99999: 'postal_code_unknown' }) }));
  await typeCode(refused, '99999');
  const before = refused.asked.length;
  leave(refused.postal);
  assert.equal(refused.asked.length, before, 'a refused place is not asked again by leaving a field');
});

test('names every field in error on Continue and moves focus to the first', async () => {
  const dom = pickerDom(null);
  dom.country.value = '';
  (await go(run(dom)));
  assert.equal(dom.doc.byId['country-error'].textContent, EN['topup.error.country']);
  assert.equal(dom.doc.byId['amount-choose-error'].textContent, EN['topup.error.choose']);
  assert.equal(dom.doc.focused, dom.country);
  const unchosen = pickerDom(null);
  unchosen.country.value = 'DE';
  (await go(run(unchosen)));
  assert.equal(unchosen.doc.byId['postal-error'].textContent, EN['topup.error.postal']);
  assert.ok(unchosen.doc.byId['amount-choose-error'], 'the missing choice is named too');
  assert.equal(unchosen.doc.focused, unchosen.postal);
});

test('Continue with nothing chosen shows the choice message, tied to the fieldset, with the error state', async () => {
  const dom = await reviewed(pickerScriptBody(builtTopup()), pickerDom(null));
  assert.equal(dom.fieldset.attrs['aria-invalid'], 'true');
  assert.equal(dom.fieldset.attrs['aria-describedby'], 'amount-choose-error');
  const msg = dom.fieldset.children.find(c => c.id === 'amount-choose-error');
  assert.ok(msg, 'the message sits in the fieldset');
  assert.equal(msg.textContent, EN['topup.error.choose']);
  assert.equal(dom.doc.replaced.length, 0, 'no review without a choice');
});


const reviewDraft = async (extra = {}) => {
  const dom = (await go(await priced(runPicker(pickerScriptBody(bare()), Object.assign(pickerDom('2000'), { send: async (url, init) => ({ status: 200, json: async () => quoteFor(JSON.parse(init.body), extra) }) })))));
  const review = dom.doc.replaced[0].new;
  const draft = review.children.find(c => c.className === 'draft');
  assert.ok(review.children.indexOf(draft) < review.children.findIndex(c => c.className.startsWith('keygroup')), 'the draft stands above Confirm');
  return draft.children.map(c => c.textContent);
};

test('a planted word about going below zero, or on using credits after a charge-back, is caught', () => {
  assert.notDeepEqual(bannedIn('A running request cannot take your balance below zero.', 'en'), []);
  assert.notDeepEqual(bannedIn('You can keep using your credits after a payment is charged back.', 'en'), []);
  assert.notDeepEqual(bannedIn('ยอดไม่ติดลบ', 'th'), []);
  assert.notDeepEqual(bannedIn('เมื่อถูกเรียกเงินคืน คุณยังใช้ต่อได้', 'th'), []);
  assert.notDeepEqual(bannedIn('เมื่อมี chargeback คุณยังใช้ต่อได้', 'th'), []);
});

test('every slot of the review is filled, for each pack in both languages', async () => {
  for (const copy of [EN, TH]) for (const minor of ['2000', '5000', '10000', '20000']) {
    const body = pickerScriptBody(pickerScriptHtml({ copy, euOn: false }));
    const dom = (await go(await priced(runPicker(body, pickerDom(minor)))));
    const text = allUnder(dom.doc.replaced[0].new).map(e => e.textContent).join('\n').split(copy['topup.terms.mark']).join('');
    assert.doesNotMatch(text, /\[/, minor);
  }
});

test('the block of the review carries the draft mark', async () => {
  assert.ok((await reviewDraft()).includes(EN['topup.terms.mark']));
});


test('the Thai picker shows the Thai choose-a-pack error', async () => {
  const dom = (await go(runPicker(pickerScriptBody(pickerScriptHtml({ copy: TH, euOn: false })), pickerDom(null))));
  assert.equal(dom.doc.byId['amount-choose-error'].textContent, TH['topup.error.choose']);
});

// The typing leg of the rendered check names elements by id; each must be one the built page has.
test('the typing leg of the rendered check names no element the built page does not have', async () => {
  const source = readFileSync(join(ROOT, 'scripts/rendered-check.mjs'), 'utf8');
  const leg = source.slice(source.indexOf('async function typingPage'), source.indexOf('// The focus leg:'));
  const ids = [...new Set([...leg.matchAll(/getElementById\("([^"]+)"\)/g)].map(m => m[1]))];
  assert.ok(ids.length >= 2, 'the leg names elements');
  const page = renderPicker({ copy: EN });
  const script = pickerScriptHtml({ copy: EN, euOn: false });
  assert.deepEqual(ids.filter(id => !page.includes('id="' + id + '"') && !script.includes('"' + id + '"')), []);
});

// A customer who was told the postal code is missing, then types: what the typing must leave alone.
const toldThenTyping = async () => {
  const dom = pickerDom('2000');
  dom.country.value = 'DE';
  (await go(run(dom)));
  assert.ok(dom.doc.byId['postal-error'], 'shown first');
  const said = () => [dom.alertBox, dom.total].map(n => allUnder(n).map(e => e.textContent).join(''));
  const type = text => { dom.postal.value = text; for (const f of dom.postal.listeners.input || []) f(); };
  return { dom, said, type };
};

test('typing that removes the postal code error adds no text to a live region', async () => {
  const { said, type } = await toldThenTyping();
  const before = said();
  type('1');
  assert.deepEqual(said().filter((t, i) => t !== '' && t !== before[i]), []);
});

test('typing that removes the postal code error keeps focus in the field and leaves the text as typed', async () => {
  const { dom, type } = await toldThenTyping();
  assert.equal(dom.doc.focused, dom.postal, 'Continue put focus on the field');
  let moved = 0;
  dom.postal.setSelectionRange = () => { moved += 1; };
  type('1');
  assert.equal(dom.doc.focused, dom.postal);
  assert.equal(dom.postal.value, '1');
  assert.equal(moved, 0, 'the caret is not moved');
});

test('typing the postal code alone shows no error before Continue', () => {
  const dom = run(pickerDom('2000'));
  dom.country.value = 'DE';
  for (const text of ['1', '10', '']) {
    dom.postal.value = text;
    for (const f of dom.postal.listeners.input || []) f();
    assert.equal(dom.doc.byId['postal-error'] ?? null, null, JSON.stringify(text));
  }
});

test('the error of the postal code goes while the buyer types', async () => {
  const dom = pickerDom('2000');
  dom.country.value = 'DE';
  (await go(run(dom)));
  assert.ok(dom.doc.byId['postal-error'], 'shown first');
  dom.postal.value = '1';
  for (const f of dom.postal.listeners.input || []) f();
  assert.equal(dom.doc.byId['postal-error'] ?? null, null);
});

// A charged-back payment takes from its own pack only, so no text of the page says another payment reduces a pack.
const REDUCED = [/other purchases|earlier payment|taken from this pack|from this pack first|from your (next|new) pack/i, /ครั้งก่อน|การซื้อครั้งอื่น|หักจากแพ็กนี้|แพ็กถัดไป/];
const saysReduced = text => REDUCED.filter(re => re.test(text)).map(String);
test('no text of the page says a pack is reduced because of another payment, in either language', async () => {
  for (const [copy, page] of [[EN, builtTopup()], [TH, builtThai()]]) {
    const dom = (await go(await priced(runPicker(pickerScriptBody(pickerScriptHtml({ copy, euOn: false })), pickerDom('2000')))));
    const review = allUnder(dom.doc.replaced[0].new).map(e => e.textContent).join('\n');
    // The line on a payment Paddle is checking names an earlier payment to say that it is being looked at, and that nothing of it is lost: those signed sentences are left out.
    let rest = [page, review, Object.values(copy).join('\n')].join('\n');
    for (const signed of [copy['topup.notice-booking'], copy['topup.payment-held'], copy['topup.payment-under-way']]) for (const form of [signed, JSON.stringify(signed).slice(1, -1), signed.replaceAll("'", '\\u0027')]) rest = rest.split(form).join('');
    assert.deepEqual(saysReduced(rest), []);
  }
  assert.notDeepEqual(saysReduced('Credits owed from an earlier payment: 5,000. They are taken from this pack first.'), []);
  assert.notDeepEqual(saysReduced('we remove the same number of credits from your balance, including credits from other purchases.'), []);
  assert.notDeepEqual(saysReduced('เครดิตที่ค้างจากการชำระครั้งก่อน'), []);
});

test('a whole quote with an extra code field shows its total; an answer that is neither a quote nor a refusal shows no number', async () => {
  const asked = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
  const answer = body => async () => ({ status: 200, json: async () => body });
  assert.deepEqual(await lib.getQuote(asked, answer(quoteFor(asked, { code: 'country_not_offered' }))), quoteFor(asked));
  for (const code of ['country_not_offered', 'postal_code_unknown']) assert.deepEqual(await lib.getQuote(asked, answer({ code })), { code });
  for (const body of [{}, { code: 'amount_below_minimum' }, { total_minor: 2380 }]) assert.equal(await lib.getQuote(asked, answer(body)), null, JSON.stringify(body));
});

test('a quote with a field the page does not know is read as before, and the review says nothing of it', async () => {
  const lines = await reviewDraft({ credits_owed: 5000 });
  assert.deepEqual(lines, await reviewDraft());
  assert.ok(lines.includes(EN['topup.terms.chargeback']));
});

// Every sentence that waits for a legal reading, and where it stands.
const WAITING = { first: ['s1', 's3', 's4', 's5', 'floor', 's6', 's7', 'counted-use'], review: ['s2', 'chargeback'], held: ['estimate'], outside: ['topup.review.expiry', 'topup.review.estimate', 'topup.eu.line'] };
// The text and attribute values of a built page, read from its tokens: a script's body is not in it. With `dropDraft`, the draft block is left out too.
const shownText = (html, dropDraft = false) => {
  const tokens = htmlTokens(html);
  let depth = 0;
  let out = '';
  for (const [i, t] of tokens.entries()) {
    if (t.type === 'raw' && t.name === 'script' && !(tokens[i + 1]?.closing && tokens[i + 1].name === 'script')) throw new Error('a script element has no end');
    if (dropDraft && t.name === 'div' && (depth || (!t.closing && t.attrs.get('class') === 'draft'))) { depth += t.closing ? -1 : 1; continue; }
    if (depth) continue;
    if (t.type === 'text') out += t.text;
    else if (t.attrs) out += ' ' + [...t.attrs.values()].join(' ') + ' ';
  }
  return decodeEntities(out);
};
const outsideBlock = (html, sentence) => shownText(html, true).includes(sentence);
// The mark, the label and the held line are the block's own furniture, not sentences that wait.
const FURNITURE = ['mark', 'label', 'held'];
test('every sentence that waits for a legal reading stands under a draft mark, or is marked DRAFT in the source', async () => {
  const listed = [...new Set([...FURNITURE, ...WAITING.first, ...WAITING.review, ...WAITING.held])].sort();
  for (const lang of ['en', 'th']) assert.deepEqual(Object.keys(termsOf(lang)).sort(), listed, lang + ': a key of topup.terms that the list does not name');
  const page = builtTopup();
  const terms = termsOf('en');
  for (const [lang, built, copy] of [['en', page, EN], ['th', builtThai(), TH]]) {
    for (const k of WAITING.first) {
      const sentence = termsOf(lang)[k].replace('[top-up page]', copy['topup.heading']);
      assert.ok(shownText(built).includes(sentence), lang + ' ' + k + ' is on the page');
      assert.ok(!outsideBlock(built, sentence), lang + ' ' + k + ' stands outside the block');
      assert.ok(outsideBlock(built + '<p>' + sentence + '</p>', sentence), lang + ' ' + k + ': a planted sentence out of the block is caught');
    }
  }
  const draft = await reviewDraft();
  assert.ok(draft.includes(EN['topup.terms.chargeback']));
  assert.ok(draft.some(t => t.startsWith(terms.s2.split('[N]')[0])));
  for (const k of WAITING.held) assert.ok(!page.includes(terms[k]), k + ' is held');
  const src = readFileSync(join(ROOT, 'scripts/lib/amount-picker.mjs'), 'utf8');
  const marked = src.split('\n').filter(l => l.includes('DRAFT, waiting for a legal reading')).join(' ');
  for (const word of ['the expiry line', 'the estimate', 'the EU line']) assert.ok(marked.includes(word), word);
});

test('refuses a quote for another amount than the one asked for, although its figures add up', () => {
  const asked = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
  assert.equal(lib.readQuote(quoteFor(asked, { amount_minor: 5000, tax_minor: 950, total_minor: 5950 }), asked), null);
});

test('refuses a quote with a tax below zero, although its figures add up', () => {
  const asked = { amount_minor: 2000, currency: 'USD', country: 'DE', postal_code: '10115' };
  assert.equal(lib.readQuote(quoteFor(asked, { tax_minor: -380, total_minor: 1620 }), asked), null);
});

// ── the languages these rules have words for (scripts/lib/language-words.mjs) ──
test('every language of the site has its words in the rules of this file', () => {
  needWords({
    'the top-up pages that are built and removed': ['en', 'th'],
    'the words of the picker and its review': { en: EN, th: TH },
  });
});

test('the block of the first screen carries the draft mark, in both languages', () => {
  for (const [lang, html, copy] of [['en', builtTopup(), EN], ['th', builtThai(), TH]]) {
    const block = html.match(/<div class="draft"[\s\S]*?<\/div>/g).at(-1);
    assert.ok(block.includes(`<p>${copy['topup.terms.mark']}</p>`), lang + ': the draft sentences stand with no mark a reader sees');
  }
});

test('the country list is never wider than a narrow page', () => {
  for (const [lang, html] of [['en', builtTopup()], ['th', builtThai()]]) {
    const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
    const own = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, names]) => names.split(',').some(n => n.trim() === 'select'));
    assert.ok(own.some(([, , rule]) => /(?:^|;)\s*max-width:\s*100%/.test(rule)), lang + ': the longest country name sets the width of the list, so the page scrolls sideways at 320 px');
  }
});

// Every figure in money that the page itself writes is a pack's price, and every one on a screen with a total comes from its quote or is that price again.
const moneyIn = text => (text.match(/(?:US)?[$฿€£]\s?\d[\d.,]*\d|(?:US)?[$฿€£]\s?\d|\bUSD\s?\d[\d.,]*\d|\d[\d.,]*\s?(?:ดอลลาร์|บาท|dollars?\b|cents?\b)/gi) || []).map(m => m.replace(/[^\d.]/g, '').replace(/\.$/, ''));
test('the built page names no money but the four prices, takes no amount and has nothing chosen', () => {
  for (const [lang, html] of [['en', builtTopup()], ['th', builtThai()]]) {
    const main = html.match(/<main[\s\S]*<\/main>/)[0];
    assert.deepEqual(moneyIn(shownText(main)), ['20', '50', '100', '200'], lang + ': a figure in money that is no pack\'s price');
    const fields = htmlTokens(main).filter(t => ['input', 'textarea', 'select'].includes(t.name) && !t.closing).map(t => [t.name, t.attrs.get('type') ?? '', t.attrs.get('name'), t.attrs.has('checked')].join(' '));
    assert.deepEqual(fields, ['select  country false', 'input text postal_code false', ...Array(4).fill('input radio amount false')], lang + ': a field for an amount of one\'s own, or a choice made for the buyer');
  }
});

test('the review names no money but the price of the pack and the figures of its quote, in both languages', async () => {
  for (const copy of [EN, TH]) for (const [i, minor] of ['2000', '5000', '10000', '20000'].entries()) {
    const dom = (await go(await priced(runPicker(pickerScriptBody(pickerScriptHtml({ copy, euOn: true })), pickerDom(minor)))));
    const price = ['20', '50', '100', '200'][i];
    const text = allUnder(dom.doc.replaced[0].new).map(e => e.textContent).join('\n');
    const inDraft = copy === EN ? [price, price] : [price];
    assert.deepEqual(moneyIn(text), [price, price + '.00', ['22.00', '55.00', '110.00', '220.00'][i], ['2.00', '5.00', '10.00', '20.00'][i], ...inDraft], minor);
  }
});

test('a changed quote for another pack, or one whose figures do not add up, is a refusal: its figures are never shown', async () => {
  for (const bad of [{ amount_minor: 5000, credits: 50000, tax_minor: 500, total_minor: 5500 }, { tax_minor: 380, total_minor: 2000 }, { country: 'FR' }]) {
    const quote = quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' }, { quote_id: 'q_bad', ...bad });
    const dom = await spiedReview(spying(async () => ({ ok: false, code: 'quote_changed', quote })));
    const review = dom.doc.replaced[0].new;
    const before = reviewLines(review);
    buttonOf(review, 'topup.review.confirm').click(); await tick();
    assert.deepEqual(reviewLines(review), before, JSON.stringify(bad));
    assert.equal(roleIn(review, 'alert').textContent, EN['topup.error.checkout'], JSON.stringify(bad));
  }
});

test('a changed quote stands on the first screen too, so Back shows the figures the buyer was last shown', async () => {
  const newer = quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' }, { quote_id: 'q_new', tax_minor: 300, total_minor: 2300 });
  const dom = await spiedReview(spying(async () => ({ ok: false, code: 'quote_changed', quote: newer })));
  const review = dom.doc.replaced[0].new;
  buttonOf(review, 'topup.review.confirm').click(); await tick();
  buttonOf(review, 'topup.review.back').click();
  assert.deepEqual(texts(dom.total), ['Total to pay: $23.00', 'Tax included: $3.00', 'Credits you get: 20,000']);
});

test('refuses a quote with a part of a cent, although its figures add up', () => {
  assert.equal(lib.readQuote({ ...ANSWER, tax_minor: 380.5, total_minor: 2380.5 }, ASKED), null);
});

test('Continue asks nothing more while the total is being worked out, and a code is sent without the spaces around it', async () => {
  const waiting = await priced(run(pickerDom('2000'), { send: () => new Promise(() => {}) }));
  (await go(waiting)); (await go(waiting));
  assert.equal(waiting.asked.length, 1);
  const dom = pickerDom('2000');
  dom.country.value = 'DE';
  await priced(run(dom));
  await typeCode(dom, ' 10115 ');
  assert.equal(dom.asked.at(-1).postal_code, '10115');
});

test('the review keeps its parts in the order the design gives, its draft block named, and the page script stores nothing', async () => {
  const review = (await reviewed(pickerScriptBody(bare()), pickerDom('2000'))).doc.replaced[0].new;
  const name = c => (c.tag === 'button' ? c.textContent : c.className || c.attrs.role || (c.textContent === EN['topup.review.estimate'] ? 'estimate' : c.tag));
  assert.deepEqual(review.children.map(name), ['h1', 'p', 'ul', 'draft', 'estimate', 'div', 'keygroup', 'Back', 'status', 'alert']);
  const draft = review.children.find(c => c.className === 'draft');
  assert.deepEqual([draft.attrs.role, draft.attrs['aria-label']], ['group', EN['topup.terms.label']]);
  assert.doesNotMatch(bare(), /localStorage|sessionStorage|indexedDB|document\.cookie|\bcaches\b|history\.(push|replace)State/);
});

test('the fields of the first screen keep their labels and their autocomplete names, and the held line stands in the draft block', () => {
  for (const [lang, html, copy] of [['en', builtTopup(), EN], ['th', builtThai(), TH]]) {
    for (const [id, key, auto] of [['topup-country', 'topup.country', 'country'], ['topup-postal', 'topup.postal', 'postal-code']]) {
      assert.ok(html.includes(`<label for="${id}">${copy[key]}</label>`), lang + ': no label for ' + id);
      const field = htmlTokens(html).find(t => t.attrs?.get('id') === id);
      assert.equal(field.attrs.get('autocomplete'), auto, lang + ': ' + id);
    }
    assert.ok(html.match(/<div class="draft"[\s\S]*?<\/div>/g).at(-1).includes(copy['topup.terms.held']), lang + ': the held line is gone');
  }
});

test('the countries stand under the names of the page\'s language, in that language\'s order, and none is chosen', () => {
  for (const [lang, copy] of [['en', EN], ['th', TH]]) {
    const dom = pickerDom(null);
    dom.doc.documentElement = { lang };
    runPicker(pickerScriptBody(pickerScriptHtml({ copy, euOn: false })), dom);
    const names = new Intl.DisplayNames([lang], { type: 'region' });
    const want = lib.COUNTRIES_SOLD.map(c => [names.of(c), c]).sort((a, b) => a[0].localeCompare(b[0], lang));
    assert.deepEqual(dom.country.children.map(o => [o.textContent, o.value]), want, lang);
    assert.ok(dom.country.children.every(o => !o.selected), lang);
  }
});

test('a refused place is said once in the alert region by a copy that is not seen twice', async () => {
  const dom = await priced(run(pickerDom('2000'), { send: async () => ({ status: 400, json: async () => ({ code: 'country_not_offered' }) }) }));
  assert.deepEqual(dom.alertBox.children.map(c => [c.className, c.textContent]), [['unseen', EN['topup.error.country-refused']]]);
});

test('the place of the total says that the page needs its script, until the script has run', () => {
  for (const [lang, html, copy] of [['en', builtTopup(), EN], ['th', builtThai(), TH]]) {
    assert.equal(html.match(/<div id="topup-total" role="status"><p>([^<]*)<\/p><\/div>/)[1], copy['topup.no-script'], lang + ': a visitor whose script did not run is told to choose a country from an empty list');
    const dom = pickerDom(null);
    dom.country.value = '';
    runPicker(pickerScriptBody(html), dom);
    assert.deepEqual(texts(dom.total), [copy['topup.total.choose']], lang);
  }
});

test('before the page script runs, the form can send nothing, by a press or by Enter', () => {
  for (const [lang, html] of [['en', builtTopup()], ['th', builtThai()]]) {
    const form = htmlTokens(html.match(/<main[\s\S]*<\/main>/)[0]).find(t => t.name === 'form' && !t.closing);
    assert.equal(form.attrs.get('method'), 'dialog', lang + ': a browser posts this form on Enter although it has no submit button');
  }
});

test('the list of what is done before the page switch is turned on names the draft sentences and the privacy page', () => {
  const list = readFileSync(join(ROOT, 'docs/AMOUNT-PICKER.md'), 'utf8').split('Before the page switch is turned on')[1].split('\n## ')[0];
  const points = [...list.matchAll(/^\d+\. \*\*(.+?)\*\*/gm)].map(m => m[1].toLowerCase());
  for (const point of ['draft sentences', 'privacy page']) assert.ok(points.some(p => p.includes(point)), 'no point on the ' + point);
});

// A quote that ran out is answered with a fresh one. Its figures may be the ones on the screen, and then no total has changed.
test('a fresh quote whose figures did not move is said to have expired, not to have changed, and nothing is sent by itself', async () => {
  for (const [copy, same] of [[EN, 'The total is the same, but your quote had expired. Confirm again.'], [TH, 'ยอดที่ต้องจ่ายเท่าเดิม แต่ราคาที่เสนอไว้หมดอายุแล้ว กรุณายืนยันอีกครั้ง']]) {
    const asked = { amount_minor: 2000, currency: 'USD', country: 'TH' };
    // the quote runs out twice
    const fresh = [{ quote_id: 'q_2' }, { quote_id: 'q_3' }].map(x => quoteFor(asked, x));
    const spy = spying(async n => ({ ok: false, code: 'quote_changed', quote: fresh[n - 1] }));
    const body = pickerScriptBody(pickerScriptHtml({ copy, euOn: false })).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }');
    const review = (await go(await priced(runPicker(body, Object.assign(pickerDom('2000'), spy.over))))).doc.replaced[0].new;
    const confirm = allUnder(review).find(e => e.tag === 'button' && e.textContent === copy['topup.review.confirm']);
    const before = reviewLines(review);
    const said = [];
    for (const n of [1, 2]) {
      confirm.click(); await tick();
      said.push(roleIn(review, 'alert').textContent);
      assert.equal(spy.calls.length, n, 'one press, one hand-off');
      assert.deepEqual(reviewLines(review), before, 'no figure moved');
    }
    assert.deepEqual(said, [same, same]);
    assert.deepEqual(spy.calls.map(c => c.quoteId), ['q_2000', 'q_2'], 'each press sends the quote on the screen');
  }
});

test('one line above the packs says that the prices are in US dollars, in both languages, and no label of a pack changes', async () => {
  for (const [lang, html, line, labels] of [
    ['en', builtTopup(), 'Prices are in US dollars.', ['20,000 Kolwen credits for $20', '50,000 Kolwen credits for $50', '100,000 Kolwen credits for $100', '200,000 Kolwen credits for $200']],
    ['th', builtThai(), 'ราคาเป็นดอลลาร์สหรัฐ', ['20,000 เครดิต Kolwen ราคา $20', '50,000 เครดิต Kolwen ราคา $50', '100,000 เครดิต Kolwen ราคา $100', '200,000 เครดิต Kolwen ราคา $200']],
  ]) {
    const group = html.match(/<fieldset>[\s\S]*?<\/fieldset>/)[0];
    assert.deepEqual([...group.matchAll(/<label><input type="radio"[^>]*> ([^<]*)<\/label>/g)].map(m => m[1]), labels, lang);
    const above = group.slice(0, group.indexOf('<label>'));
    assert.deepEqual([...above.matchAll(/<p[^>]*>([^<]*)<\/p>/g)].map(m => m[1]), [line], lang + ': "$" is also the sign of other dollars, some of them of countries in the list');
  }
});

// The page's clock, held by the test: a timer runs only when the test moves the clock past it.
const heldClock = () => {
  let now = 0;
  const timers = [];
  return {
    globals: { setTimeout: (f, ms) => timers.push({ f, at: now + ms }), clearTimeout: id => { if (id) timers[id - 1].f = null; } },
    forward: async ms => {
      now += ms;
      for (const t of timers.filter(t => t.f && t.at <= now)) { const f = t.f; t.f = null; f(); }
      await tick();
    },
  };
};
// One key pressed on the country list, and the country it moved to.
const byKey = (dom, code) => {
  for (const f of dom.country.listeners.keydown || []) f({ target: dom.country, key: 'ArrowDown' });
  dom.country.value = code;
  fire(dom, dom.country);
};
const PASSED = ['AF', 'AX', 'AL', 'DZ', 'AS', 'AD', 'AO', 'AI', 'AG', 'AR', 'AM', 'AW'];

test('a walk through the country list by the keyboard asks for the total of the country it ends on, once, half a second after the last change', async () => {
  const clock = heldClock();
  const dom = run(pickerDom('2000'), { globals: clock.globals });
  for (const code of PASSED) { byKey(dom, code); await clock.forward(400); }
  assert.deepEqual(dom.asked.map(a => a.country), [], 'a country only passed by is asked for');
  await clock.forward(lib.COUNTRY_WAIT_MS - 401);
  assert.equal(dom.asked.length, 0, 'the wait counts from the last change');
  await clock.forward(1);
  assert.deepEqual(dom.asked.map(a => a.country), ['AW']);
  assert.equal(texts(dom.total)[0], 'Total to pay: $22.00');
  await clock.forward(60000);
  assert.equal(dom.asked.length, 1, 'no timer of a country passed by asks later');
  assert.equal(lib.COUNTRY_WAIT_MS, 500);
});

test('while the page waits after a key on the country list, no old figure stands, Continue opens and asks nothing, and a pack chosen meanwhile is asked for at once', async () => {
  const clock = heldClock();
  const dom = await priced(run(pickerDom('2000'), { globals: clock.globals }));
  assert.equal(texts(dom.total)[0], 'Total to pay: $22.00');
  byKey(dom, 'SG');
  assert.deepEqual(texts(dom.total), [EN['topup.total.working']], 'the figures of the last country go at once');
  await tick();
  (await go(dom)); await tick();
  assert.deepEqual(dom.asked.map(a => a.country), ['TH'], 'nothing is asked while the page waits');
  assert.equal(dom.doc.replaced.length, 0, 'no review opens without a quote');
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  assert.deepEqual(dom.asked.slice(1).map(a => [a.country, a.amount_minor]), [['SG', 5000]]);
  await clock.forward(60000);
  assert.equal(dom.asked.length, 2, 'the wait that the pack overtook asks nothing more');
});

test('a country chosen with the pointer is asked for at once, also after the keyboard was used on the list', async () => {
  const clock = heldClock();
  const dom = run(pickerDom('2000'), { globals: clock.globals });
  byKey(dom, 'DZ');
  for (const f of dom.country.listeners.pointerdown || []) f({ target: dom.country });
  dom.country.value = 'SG';
  fire(dom, dom.country);
  assert.deepEqual(dom.asked.map(a => a.country), ['SG']);
  await clock.forward(60000);
  assert.equal(dom.asked.length, 1);
});

test('the Terms give the minimum top-up as the smallest pack, in both languages', () => {
  const pack = PACKS[0];
  assert.equal(pack.minor, Math.min(...PACKS.map(p => p.minor)), 'the first pack is not the smallest');
  const terms = readFileSync(join(ROOT, 'TERMS.md'), 'utf8').split(/\r?\n/);
  const credits = creditsText(pack.credits), dollars = pack.minor / 100;
  for (const [title, sentence] of [
    ['**Minimum top-up.**', `The smallest pack is ${credits} credits, at USD ${dollars} before tax.`],
    ['**ยอดเติมขั้นต่ำ**', `แพ็กที่เล็กที่สุดคือ ${credits} เครดิต ราคา ${dollars} ดอลลาร์สหรัฐ ก่อนภาษี`],
  ]) {
    const passage = terms.filter(l => l.includes(title));
    assert.equal(passage.length, 1, `TERMS.md has no single passage headed ${title}`);
    assert.ok(passage[0].includes(sentence), `TERMS.md ${title} does not say: ${sentence}`);
  }
});

test('the page waits half a second for a country passed by, as docs/AMOUNT-PICKER.md says', () => {
  assert.equal(lib.COUNTRY_WAIT_MS, 500);
  assert.match(readFileSync(join(ROOT, 'docs/AMOUNT-PICKER.md'), 'utf8'), /asks only when half a second has passed/);
});

test('the passage of the Terms that the charged-back line sends the buyer to is there under its name, in both languages', () => {
  const terms = readFileSync(join(ROOT, 'TERMS.md'), 'utf8').replaceAll('\r\n', '\n');
  for (const [lang, copy] of [['en', EN], ['th', TH]]) {
    const names = [...copy['topup.terms.chargeback'].matchAll(/"([^"]+)"/g)].map(m => m[1]);
    assert.ok(names.length >= 2, `${lang}: the line names ${names.length} places`);
    for (const name of names) assert.ok(terms.includes(`\n## ${name}\n`) || terms.includes(`**${name}.**`) || terms.includes(`**${name}**`), `${lang}: TERMS.md has no passage "${name}"`);
  }
});

// The line has no "unless" clause, so it is never shown beside a box that takes the request to begin at once: the page builds none and sends none.
test('with the EU line switch on, the page builds no box, field or setting that asks for an immediate start, and the hand-off carries none', async () => {
  const html = builtTopup({ KOLWEN_TOPUP: '1', KOLWEN_TOPUP_EU: '1' });
  const fields = htmlTokens(html.match(/<main[\s\S]*<\/main>/)[0]).filter(t => ['input', 'textarea', 'select'].includes(t.name) && !t.closing).map(t => [t.name, t.attrs.get('type') ?? '', t.attrs.get('name')].join(' '));
  assert.deepEqual(fields, ['select  country', 'input text postal_code', ...Array(4).fill('input radio amount')]);
  const calls = [], opened = [];
  const body = pickerScriptBody(html)
    .replace(startCheckoutLib.toString(), 'async function (a) { spy(a); return { ok: true, transactionId: "t", quote: asked }; }')
    .replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment() { opened([].slice.call(arguments)); }');
  const dom = inCountry('AT');
  dom.send = answering();
  dom.globals = { spy: a => calls.push(Object.keys(a).sort()), opened: a => opened.push(a), asked: quoteFor({ amount_minor: 5000, currency: 'USD', country: 'AT' }) };
  const review = (await reviewed(body, dom)).doc.replaced[0].new;
  assert.equal(reviewEuLines(review).length, 1, 'the line is on this review');
  assert.deepEqual(allUnder(review).filter(e => ['input', 'select', 'textarea'].includes(e.tag)).map(e => e.tag), [], 'a box or field on the review');
  buttonOf(review, 'topup.review.confirm').click();
  await tick();
  assert.deepEqual(calls, [['orderId', 'quoteId']], 'the hand-off carries the order and the quote, and no setting');
  assert.ok(opened.every(args => args.length === 1), 'the payment window is opened with the transaction and no setting');
  assert.equal(opened.length, 1);
});

// The draft texts about a payment: shown under the mark, in both languages, and the notice only where the quote's answer says so.
const noticeText = dom => allUnder(dom.notice).map(e => e.textContent).filter(Boolean);

test('a switch-on build shows the draft texts on a payment in both languages, under the draft mark; a switch-off build holds none', () => {
  const keys = ['topup.one-pack', 'topup.terms.floor', 'topup.terms.counted-use'], served = ['topup.notice-booking', 'topup.notice-open', 'topup.payment-held', 'topup.payment-under-way', 'topup.payment-unknown', 'topup.order-paid', 'topup.held-press'];
  const dir = copyTree();
  try {
    assert.equal(build(dir, { KOLWEN_TOPUP: '1' }).status, 0);
    for (const [lang, file] of [['en', 'web/top-up.html'], ['th', 'web/th/top-up.html']]) {
      const html = readFileSync(join(dir, file), 'utf8'), copy = copyOf(lang);
      for (const k of keys) assert.ok(renderPicker({ copy }).includes(copy[k].replaceAll("'", '&#39;')) || renderPicker({ copy }).includes(copy[k]), lang + ' ' + k);
      assert.ok(renderPicker({ copy }).includes('<p>' + copy['topup.terms.mark'] + '</p>\n        <p>' + copy['topup.one-pack'] + '</p>'), lang + ': one pack under the mark, by the choice');
      for (const k of served) assert.ok(html.includes(JSON.stringify(copy[k]).slice(1, -1)), lang + ' ' + k + ': in the page data');
      assert.ok(!html.split('<script>')[0].includes(copy['topup.notice-booking']), lang + ': no notice stands in the built page');
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const off = copyTree();
  try {
    assert.equal(build(off, {}).status, 0);
    const pages = readdirSync(join(off, 'web'), { recursive: true }).map(String).filter(f => f.endsWith('.html') || f.endsWith('.json') || f.endsWith('.js'));
    assert.ok(pages.length > 8);
    for (const f of pages) {
      const body = readFileSync(join(off, 'web', f), 'utf8');
      for (const copy of [copyOf('en'), copyOf('th')]) for (const k of [...keys, ...served]) assert.ok(!body.includes(copy[k]), f + ' holds ' + k + ' with the switch off');
    }
  } finally { rmSync(off, { recursive: true, force: true }); }
});

test('the notice above the choice comes only from the quote answer: each value, no value, a value nobody knows; it is written once and moves no focus', async () => {
  const body = pickerScriptBody(builtTopup());
  const show = async extra => { const dom = pickerDom('2000'); dom.send = answering(extra); await priced(runPicker(body, dom)); return dom; };
  const booking = await show({ notice: 'payment_booking' });
  assert.deepEqual(noticeText(booking), [EN['topup.terms.mark'], EN['topup.notice-booking'], EN['topup.notice-replace-above']]);
  const open = await show({ notice: 'payment_open' });
  assert.deepEqual(noticeText(open), [EN['topup.terms.mark'], EN['topup.notice-open']]);
  for (const extra of [{}, { notice: 'no_funds' }, { notice: '<b>x</b>' }, { notice: ['payment_booking'] }, { notice: null }, { notice: true }, { notice: '__proto__' }]) {
    const dom = await show(extra);
    assert.deepEqual(noticeText(dom), [], JSON.stringify(extra));
    const said = dom.total.children.map(c => c.textContent);
    if ('notice' in extra) assert.deepEqual(said, [EN['topup.total.failed']], JSON.stringify(extra) + ': an answer with a value nobody knows cannot be read');
    else assert.equal(said.length > 1, true, 'the figures stand');
  }
  // an answer that stands is written once, so a screen reader is told once: the same choice asks nothing and writes nothing
  const node = booking.notice.children[0];
  fire(booking, booking.country);
  await tick();
  assert.equal(booking.notice.children[0], node);
  assert.equal(booking.doc.focused, null);
  // a request that fails puts no notice up
  const failed = pickerDom('2000');
  failed.send = async () => { throw new Error('down'); };
  await priced(runPicker(body, failed));
  assert.deepEqual(noticeText(failed), []);
});

test('the notice goes with the figures of its own answer: another choice that hangs, fails or is refused, and an emptied choice, leave none; it is told again where the place was emptied', async () => {
  const body = pickerScriptBody(builtTopup());
  const noticed = answering({ notice: 'payment_booking' });
  const second = {
    'hangs': () => new Promise(() => {}),
    'throws': async () => { throw new Error('down'); },
    'refused place': async () => ({ status: 422, json: async () => ({ code: 'country_not_offered' }) }),
  };
  for (const [name, answer] of Object.entries(second)) {
    const dom = pickerDom('2000');
    dom.send = (url, init) => (JSON.parse(init.body).amount_minor === 2000 ? noticed(url, init) : answer(url, init));
    await priced(runPicker(body, dom));
    assert.equal(noticeText(dom).length, 3, name);
    dom.radios[1].checked = true;
    fire(dom, dom.radios[1]);
    assert.deepEqual(noticeText(dom), [], name + ': gone while the new quote is on its way');
    await tick();
    assert.deepEqual(noticeText(dom), [], name);
    assert.equal(dom.doc.focused, null, name);
    if (name === 'refused place') continue;
    dom.radios[0].checked = true;
    fire(dom, dom.radios[0]);
    await tick();
    assert.equal(noticeText(dom).length, 3, name + ': told again for an answer that stands');
  }
  const emptied = pickerDom('2000');
  emptied.send = noticed;
  await priced(runPicker(body, emptied));
  emptied.country.value = '';
  fire(emptied, emptied.country);
  assert.deepEqual(noticeText(emptied), []);
});

const shownIn = node => allUnder(node).map(e => e.textContent).filter(Boolean);
const noticed = (notice, extra = {}) => quoteFor({ amount_minor: 2000, currency: 'USD', country: 'TH' }, notice ? { notice, ...extra } : extra);
const handOff = async (first, answers, window) => {
  const opened = [], spy = spying(async () => answers[Math.min(spy.calls.length, answers.length) - 1]);
  spy.over.globals.opened = id => { if (window === 'throw') throw new Error('no window'); opened.push(id); };
  const body = pickerScriptBody(bare()).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }').replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment(id) { opened(id); }');
  const dom = Object.assign(pickerDom('2000'), spy.over, { send: async () => ({ status: 200, json: async () => dom.next || first }) });
  const review = (await go(await priced(runPicker(body, dom)))).doc.replaced[0].new;
  const confirm = buttonOf(review, 'topup.review.confirm');
  return { dom, review, opened, calls: spy.calls, press: async () => { confirm.click(); await tick(); } };
};

test('the notice stands on the review above Confirm, under the draft mark', async () => {
  const { review } = await handOff(noticed('payment_open'), [null]);
  const said = shownIn(review);
  assert.ok(said.includes(EN['topup.notice-open']));
  const at = review.children.findIndex(c => shownIn(c).includes(EN['topup.notice-open']));
  assert.ok(at >= 0 && at < review.children.findIndex(c => c.className.startsWith('keygroup')), 'above Confirm');
  assert.equal(review.children[at].getAttribute('aria-live'), 'polite');
});

test('Back from a review whose quote changed shows that quote\'s notice on the first screen', async () => {
  const changed = await handOff(noticed(), [{ ok: false, code: 'quote_changed', quote: noticed('payment_booking', { quote_id: 'q_new' }) }]);
  await changed.press();
  buttonOf(changed.review, 'topup.review.back').click();
  await tick();
  assert.ok(noticeText(changed.dom).includes(EN['topup.notice-booking']));
});

// The sentences that ask to check or confirm again, and what stays of each once a notice was told.
const CUT = ['topup.total.changed', 'topup.total.same'];
const UNTRUE = { en: /nothing has been charged|try again|confirm again|confirm the|continue to check/i, th: /ยังไม่มีการเรียกเก็บเงิน|ลองอีกครั้ง|ยืนยันอีกครั้ง|กดดำเนินการต่อ/ };

test('what a told buyer reads of a failure or a change is the same sentence with the untrue part left out, in both languages', () => {
  for (const lang of ['en', 'th']) {
    const copy = copyOf(lang);
    for (const key of CUT) {
      const full = copy[key], short = copy[key + '-noticed'];
      assert.ok(full.startsWith(short) && short.length < full.length, lang + ' ' + key + ': a beginning of the sentence, nothing new');
      assert.match(full, UNTRUE[lang], lang + ' ' + key);
      assert.doesNotMatch(short, UNTRUE[lang], lang + ' ' + key);
    }
  }
});

test('once a notice was told, no failure or change says that nothing was charged or asks to try again; before it, the sentences stand whole', async () => {
  const fail = [null], changedAt = notice => ({ ok: false, code: 'quote_changed', quote: noticed(notice, { quote_id: 'q2', tax_minor: 300, total_minor: 2300 }) });
  const sameAt = notice => ({ ok: false, code: 'quote_changed', quote: noticed(notice, { quote_id: 'q2' }) });
  for (const [notice, suffix] of [['payment_booking', '-noticed'], [undefined, '']]) {
    for (const [answer, key] of [[fail[0], 'topup.error.checkout'], [changedAt(notice), 'topup.total.changed'], [sameAt(notice), 'topup.total.same']]) {
      const h = await handOff(noticed(notice), [answer]);
      await h.press();
      // a moved total closes the review and is told on the first screen; the others are told under the key
      if (key === 'topup.total.changed') assert.deepEqual(backSaid(h.dom), [EN['topup.review.closed'], EN[key + suffix]], key + ' ' + notice);
      else assert.equal(roleIn(h.review, 'alert').textContent, EN[CUT.includes(key) ? key + suffix : key], key + ' ' + notice);
      if (notice) assert.ok((key === 'topup.total.changed' ? noticeText(h.dom) : shownIn(h.review)).includes(EN['topup.notice-booking']), key + ': the notice stands');
    }
  }
  // the first screen: a buyer told on one pack, whose quote for another then fails
  const body = pickerScriptBody(builtTopup());
  for (const [notice, key] of [['payment_booking', 'topup.total.failed'], [undefined, 'topup.total.failed']]) {
    const dom = pickerDom('2000');
    const ok = answering(notice ? { notice } : {});
    dom.send = (url, init) => (JSON.parse(init.body).amount_minor === 2000 ? ok(url, init) : Promise.reject(new Error('down')));
    await priced(runPicker(body, dom));
    dom.radios[1].checked = true;
    fire(dom, dom.radios[1]);
    await tick();
    assert.deepEqual(dom.total.children.map(c => c.textContent), [EN[key]], String(notice));
  }
});

test('only a repeated Enter or Space is refused on Confirm, with or without a modifier: a held Tab or arrow keeps its default', async () => {
  const h = await handOff(noticed(), [null]);
  const confirm = buttonOf(h.review, 'topup.review.confirm');
  const refused = keys => {
    let no = false;
    for (const f of confirm.listeners.keydown || []) f({ repeat: true, ...keys, preventDefault() { no = true; } });
    return no;
  };
  for (const key of ['Enter', ' ']) for (const mod of ['', 'shiftKey', 'ctrlKey', 'altKey', 'metaKey']) assert.equal(refused({ key, ...(mod ? { [mod]: true } : {}) }), true, JSON.stringify(key) + ' ' + mod);
  assert.equal(refused({ key: 'Enter', repeat: false }), false);
  for (const keys of [{ key: 'Tab' }, { key: 'Tab', shiftKey: true }, { key: 'ArrowDown' }, { key: 'ArrowUp' }, { key: 'Escape' }]) assert.equal(refused(keys), false, JSON.stringify(keys));
});

// DRAFT texts: while a notice on an earlier payment stands, the confirm button says that it buys one more pack.
const moreWord = (copy, minor) => copy['topup.review.buy-more'].replace('[amount]', () => copy['topup.amount'].replace('[amount]', () => (minor / 100).toFixed(2)));
const accept = quote => ({ ok: true, transactionId: 'txn_1', quote });
const changedTo = quote => ({ ok: false, code: 'quote_changed', quote });
const keyOf = review => buttonOf(review, 'topup.review.confirm');
const groupOf = review => review.children.find(c => c.className.startsWith('keygroup'));
const toldIn = review => allUnder(review.children.find(c => c.attrs['aria-live'])).filter(e => e.tag === 'p' && e.className === 'unseen').map(e => e.textContent);
const emit = (node, type, event = {}) => { for (const f of node.listeners[type] || []) f({ preventDefault() {}, ...event }); };

test('(a)(b)(e) a review that opens with a notice has the other words from the start, with the very total of the review, and tells no change', async () => {
  const plain = await handOff(noticed(), [null]);
  assert.equal(keyOf(plain.review).textContent, EN['topup.review.confirm']);
  for (const notice of ['payment_booking']) {
    const { review } = await handOff(noticed(notice), [null]);
    assert.equal(keyOf(review).textContent, moreWord(EN, 2200), notice);
    assert.ok(shownIn(review).includes(EN['topup.total.pay'].replace('[amount]', () => '$22.00')) , 'the total on the review');
    assert.ok(keyOf(review).textContent.endsWith('$22.00'));
    assert.deepEqual(toldIn(review), []);
  }
  assert.ok(moreWord(TH, 2200).startsWith('ซื้อเพิ่มอีกหนึ่งแพ็ก ') && !moreWord(TH, 2200).includes('['));
  const dom = pickerDom('2000');
  dom.send = answering({ notice: 'payment_booking' });
  const th = (await go(await priced(runPicker(pickerScriptBody(pickerScriptHtml({ copy: TH, euOn: false })), dom)))).doc.replaced[0].new;
  assert.equal(allUnder(th).find(e => e.attrs['data-action'] === 'confirm').textContent, moreWord(TH, 2200));
  assert.ok(shownIn(th).includes(TH['topup.notice-booking']) && shownIn(th).includes(TH['topup.notice-replace']));
});

test('(h) case 2: another pack has its own words, by its own quote alone', async () => {
  const dom = pickerDom('2000'), body = pickerScriptBody(bare());
  dom.send = (url, init) => { const asked = JSON.parse(init.body); return Promise.resolve({ status: 200, json: async () => quoteFor(asked, asked.amount_minor === 2000 ? { notice: 'payment_booking' } : {}) }); };
  const first = (await go(await priced(runPicker(body, dom)))).doc.replaced[0].new;
  assert.equal(keyOf(first).textContent, moreWord(EN, 2200));
  buttonOf(first, 'topup.review.back').click();
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  await tick();
  const second = (await go(dom)).doc.replaced.at(-1).new;
  assert.equal(keyOf(second).textContent, EN['topup.review.confirm']);
});

test('(f) the press held back says that the window was not opened and to read the notice first, and names no key', () => {
  assert.equal(EN['topup.held-press'], 'The payment window has not been opened. Read the notice above before you press the button.');
  assert.equal(TH['topup.held-press'], 'ยังไม่ได้เปิดหน้าชำระเงิน อ่านข้อความด้านบนก่อนกดปุ่ม');
  for (const copy of [EN, TH]) assert.ok(!copy['topup.held-press'].includes(copy['topup.review.confirm']));
});

test('(d) above the choice the last sentence says a second purchase; the key there keeps its word', async () => {
  const dom = pickerDom('2000');
  dom.send = answering({ notice: 'payment_booking' });
  await priced(runPicker(pickerScriptBody(builtTopup()), dom));
  assert.ok(noticeText(dom).includes(EN['topup.notice-replace-above']) && !noticeText(dom).includes(EN['topup.notice-replace']));
  assert.ok(builtTopup().includes('>' + EN['topup.continue'] + '<'));
});

const DRAFT_WORDS = [EN, TH].flatMap(copy => ['topup.review.buy-more', 'topup.review.closed', 'topup.notice-booking', 'topup.notice-open', 'topup.payment-held', 'topup.payment-under-way', 'topup.payment-unknown', 'topup.order-paid', 'topup.notice-replace', 'topup.notice-replace-above', 'topup.held-press'].map(k => copy[k].split('[amount]')[0]));
const draftWordsIn = pages => Object.entries(pages).flatMap(([name, html]) => DRAFT_WORDS.filter(w => html.includes(w)).map(w => name + ': ' + w.slice(0, 30)));

test('with the page switch off, no page the builder names holds a word of the draft key or its notice', () => {
  const names = htmlPages(join(ROOT, 'web'));
  assert.ok(names.length > 10, 'the pages were not listed');
  const pages = Object.fromEntries(names.map(f => [f, readFileSync(join(ROOT, 'web', f), 'utf8')]));
  assert.deepEqual(draftWordsIn(pages), []);
  // the same reading finds the words planted in any one of them
  for (const word of [DRAFT_WORDS[0], DRAFT_WORDS.at(-1)]) assert.equal(draftWordsIn({ ...pages, [names[1]]: pages[names[1]] + word }).length, 1, word);
  assert.ok(!names.some(f => f.endsWith('top-up.html')), 'the page itself is not built');
});

// WCAG 2.2 SC 1.4.3. The key keeps the browser's own button colours, and this site's dark pages get Chrome's dark ones (read in a real browser): white on #6b6b6b.
test('a draft paragraph is as quiet as before', () => {
  const page = builtTopup();
  const css = [...page.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]).join('\n');
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*color:var\(--quiet\) !important[^{}]*)\}/g)].flatMap(m => m[1].split(',')).map(s => s.trim()).filter(s => s.includes('.draft'));
  assert.ok(rules.includes('.draft'), 'a draft is quiet');
  const inside = rules.filter(s => /^\.draft\s+\*/.test(s));
  assert.equal(inside.length, 1, 'one rule for what stands inside a draft');
});

// THE REVIEW NEVER CHANGES: what is new closes it, and the first screen tells it under Continue.
const backNode = dom => dom.doc.inserted.find(x => x.on === dom.button).n;
function backSaid(dom) { return shownIn(backNode(dom)).filter(t => t !== EN['topup.terms.mark']); }
const shape = review => JSON.stringify(allUnder(review).filter(e => e.attrs.role !== 'alert' && e.attrs.role !== 'status').map(e => [e.tag, e.textContent, e.className]));
const moved = (notice, extra = {}) => noticed(notice, { quote_id: 'q_new', tax_minor: 300, total_minor: 2300, ...extra });
const closed = h => h.dom.doc.replaced.length === 2 && h.dom.doc.replaced[1].new === h.dom.section;

test('anything new closes the review: nothing on it moves or changes, the first screen tells it once, and Continue asks anew for the next review', async () => {
  for (const [name, first, answer, said] of [
    ['a moved total', noticed(), changedTo(moved()), ['topup.review.closed', 'topup.total.changed']],
    ['a moved total, accepted', noticed(), accept(moved()), ['topup.review.closed', 'topup.total.changed']],
    ['a new notice', noticed(), accept(noticed('payment_booking')), ['topup.held-press']],
    ['one notice for another', noticed('payment_booking'), changedTo(noticed('payment_open')), ['topup.held-press']],
    ['a new notice and a moved total', noticed(), changedTo(moved('payment_booking')), ['topup.total.changed-noticed', 'topup.held-press']],
    ['a notice gone', noticed('payment_booking'), changedTo(noticed()), ['topup.review.closed', 'topup.total.same-noticed']],
  ]) {
    const h = await handOff(first, [answer]);
    const before = shape(h.review);
    await h.press();
    assert.ok(closed(h), name);
    assert.deepEqual(h.opened, [], name);
    assert.equal(shape(h.review), before, name + ': the review was not rewritten');
    assert.deepEqual(backSaid(h.dom), said.map(k => EN[k]), name);
    assert.equal(h.dom.doc.focused, h.dom.doc.heading, name);
    assert.equal(backNode(h.dom).getAttribute('role'), 'status', name);
    h.dom.next = moved('payment_booking');
    const asked = h.dom.asked.length;
    const next = (await go(h.dom)).doc.replaced.at(-1).new;
    assert.equal(h.dom.asked.length, asked + 1, name + ': Continue asked anew');
    assert.notEqual(next, h.review, name);
    assert.equal(keyOf(next).textContent, moreWord(EN, 2300), name);
    assert.ok(reviewLines(next).includes('Total to pay: $23.00'), name);
    assert.deepEqual(backSaid(h.dom), [], name + ': the message is gone');
  }
});

test('accepted with nothing new closes the review and then opens the window, once; a notice gone is nothing new', async () => {
  for (const [first, next] of [[noticed(), noticed()], [noticed('payment_booking'), noticed('payment_booking')], [noticed('payment_booking'), noticed()]]) {
    const h = await handOff(first, [accept(next)]);
    await h.press();
    assert.ok(closed(h));
    assert.deepEqual(h.opened, ['txn_1']);
    assert.deepEqual(backSaid(h.dom), []);
  }
});

test('the ear is told once that the review closed, only where no window opened and the message does not say so already; the words are the drafts', async () => {
  for (const [lang, copy] of [['en', EN], ['th', TH]]) assert.ok(copy['topup.review.closed'] && copy['topup.total.changed'], lang);
  assert.equal(EN['topup.total.changed'], 'The total has changed. Continue to check the new total.');
  assert.equal(EN['topup.review.closed'], 'The review has closed and the payment window has not been opened.');
  assert.equal(TH['topup.total.changed'], 'ยอดที่ต้องจ่ายเปลี่ยนไป กดดำเนินการต่อเพื่อตรวจสอบยอดใหม่');
  assert.equal(TH['topup.review.closed'], 'ปิดหน้าตรวจสอบแล้ว และยังไม่ได้เปิดหน้าชำระเงิน');
  for (const [answer, times] of [[changedTo(moved()), 1], [changedTo(noticed('payment_booking')), 0], [accept(noticed()), 0]]) {
    const h = await handOff(noticed(), [answer]);
    await h.press();
    const ear = allUnder(backNode(h.dom)).filter(e => e.className === 'unseen').map(e => e.textContent);
    assert.deepEqual(ear, times ? [EN['topup.review.closed']] : []);
    assert.equal(allUnder(backNode(h.dom)).some(e => e.className === 'draft' && e.children[0].textContent === EN['topup.terms.mark']), !h.opened.length);
  }
});

test('a window that cannot be opened is told on the first screen, and nothing there says that nothing was charged', async () => {
  for (const notice of [undefined, 'payment_booking']) {
    const h = await handOff(noticed(notice), [accept(noticed(notice))], 'throw');
    await h.press();
    assert.deepEqual(backSaid(h.dom), [EN['topup.error.checkout']], String(notice));
    assert.ok(![...shownIn(backNode(h.dom)), ...shownIn(h.dom.total), ...noticeText(h.dom)].some(t => t.includes('Nothing has been charged')), String(notice));
  }
});

test('a refused or missing answer and a quote that changes nothing leave the review standing', async () => {
  for (const [answer, key] of [[{ ok: false, code: 'not_open' }, 'topup.error.checkout'], [null, 'topup.error.checkout'], [changedTo(noticed(undefined, { quote_id: 'q2' })), 'topup.total.same']]) {
    const h = await handOff(noticed(), [answer]);
    const before = shape(h.review);
    await h.press();
    assert.ok(!closed(h), key);
    assert.equal(shape(h.review), before, key);
    assert.equal(roleIn(h.review, 'alert').textContent, EN[key], key);
  }
});

test('Continue opens no payment window and always asks anew; a second Continue while one is out asks nothing; a choice changed while it is out opens no review', async () => {
  const waiting = [];
  const dom = pickerDom('2000');
  dom.send = (url, init) => new Promise(r => waiting.push(() => r({ status: 200, json: async () => quoteFor(JSON.parse(init.body)) })));
  runPicker(pickerScriptBody(bare()), dom);
  fire(dom, dom.country);
  waiting.shift()();
  await tick();
  submit(dom);
  submit(dom);
  assert.equal(waiting.length, 1, 'one asking for the two presses, with a quote already in hand');
  assert.equal(dom.doc.replaced.length, 0, 'no review before the answer');
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  for (const answer of waiting.splice(0)) answer();
  await tick();
  assert.equal(dom.doc.replaced.length, 0);
});

test('a choice changed puts the plain sentence in place of the message', async () => {
  const h = await handOff(noticed(), [changedTo(moved())]);
  await h.press();
  assert.notDeepEqual(backSaid(h.dom), []);
  h.dom.radios[1].checked = true;
  fire(h.dom, h.dom.radios[1]);
  assert.deepEqual(backSaid(h.dom), [EN['topup.review.closed']], 'the total it spoke of was the other pack\'s');
  await go(h.dom);
  assert.deepEqual(backSaid(h.dom), [], 'the next Continue takes it away');
});

test('where the message points at a notice and another pack takes the notice away, it says that the review closed, seen and once', async () => {
  const h = await handOff(noticed(), [changedTo(noticed('payment_booking', { quote_id: 'q2' }))]);
  await h.press();
  assert.deepEqual(backSaid(h.dom), [EN['topup.held-press']]);
  h.dom.radios[1].checked = true;
  fire(h.dom, h.dom.radios[1]);
  assert.deepEqual(backSaid(h.dom), [EN['topup.review.closed']]);
  assert.ok(allUnder(backNode(h.dom)).every(e => e.className !== 'unseen'), 'seen');
  assert.ok(shownIn(backNode(h.dom)).includes(EN['topup.terms.mark']));
  const node = backNode(h.dom).children[0];
  fire(h.dom, h.dom.radios[1]);
  assert.equal(backNode(h.dom).children[0], node, 'not written again');
});

test('one review opens at most one window: two presses before the answer, and after it no key of the review stands', async () => {
  let answer;
  const h = await handOff(noticed(), [new Promise(r => { answer = r; })]);
  await h.press();
  await h.press();
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.opened, []);
  answer(accept(noticed()));
  await tick();
  assert.deepEqual(h.opened, ['txn_1']);
  assert.ok(closed(h), 'the review, with its key, is off the page');
});

test('random histories: the confirm button stands on a review that was whole when it opened, and nothing on it moves or changes while it stands', async () => {
  let seed = 7;
  const pick = list => list[(seed = (seed * 48271) % 2147483647) % list.length];
  const seen = { closed: 0, stayed: 0, opened: 0 };
  for (let history = 0; history < 200; history++) {
    const make = () => {
      const tax = pick([200, 300, 450]), id = 'q' + pick([11, 23, 47]) + '_' + history;
      return noticed(pick([undefined, 'payment_booking', 'payment_open']), { quote_id: id, tax_minor: tax, total_minor: 2000 + tax });
    };
    const first = make(), answer = make(), kind = pick([accept, changedTo, () => ({ ok: false, code: 'x' }), () => null]);
    const h = await handOff(first, [kind(answer)]);
    const trace = JSON.stringify([history, first, kind(answer)]);
    const before = shape(h.review);
    const total = 'Total to pay: $' + (first.total_minor / 100).toFixed(2);
    assert.ok(reviewLines(h.review).includes(total), trace);
    assert.equal(keyOf(h.review).textContent, first.notice === 'payment_booking' ? moreWord(EN, first.total_minor) : EN['topup.review.confirm'], trace);
    await h.press();
    assert.equal(shape(h.review), before, trace);
    seen[closed(h) ? 'closed' : 'stayed']++;
    if (!h.opened.length) continue;
    seen.opened++;
    // a window opens only for the total the review showed, with no notice it did not show
    assert.equal(answer.total_minor, first.total_minor, trace);
    assert.ok(!answer.notice || answer.notice === first.notice, trace);
    assert.ok(closed(h), trace);
  }
  assert.ok(seen.closed > 20 && seen.stayed > 20 && seen.opened > 5, JSON.stringify(seen));
});

test('the key never opens nearer to where Continue stood, when pressed or since, than its own height: room is set above the key', async () => {
  // Continue's top on the screen at the press and after the answer, the key's top as laid out, and the room expected; a key is 40 high.
  for (const [pressedAt, since, keyAt, room] of [[500, 500, 700, undefined], [500, 500, 300, undefined], [500, 500, 520, '60px'], [500, 500, 490, '90px'], [700, 500, 520, '260px'], [500, 700, 520, '260px']]) {
    const dom = pickerDom('2000'), rect = top => ({ top, bottom: top + 40, height: 40 });
    const make = dom.doc.createElement;
    dom.doc.createElement = tag => Object.assign(make(tag), tag === 'button' ? { getBoundingClientRect: () => rect(keyAt) } : {});
    let reads = 0;
    dom.button.getBoundingClientRect = () => rect(reads++ ? since : pressedAt);
    const review = (await go(await priced(runPicker(pickerScriptBody(bare()), dom)))).doc.replaced[0].new;
    assert.equal(groupOf(review).style.marginTop, room, [pressedAt, since, keyAt].join(' '));
  }
});

test('every place Continue was pressed at since the first screen came counts, and the place is read before the press takes its lines away', async () => {
  const dom = pickerDom('2000'), rect = top => ({ top, bottom: top + 40, height: 40 });
  const make = dom.doc.createElement;
  dom.doc.createElement = tag => Object.assign(make(tag), tag === 'button' ? { getBoundingClientRect: () => rect(520) } : {});
  let at = 500, fail = true;
  dom.button.getBoundingClientRect = () => rect(shownIn(dom.total).includes(EN['topup.total.working']) ? 100 : at);
  dom.send = async (url, init) => { if (fail) throw new Error('down'); return { status: 200, json: async () => quoteFor(JSON.parse(init.body)) }; };
  await priced(runPicker(pickerScriptBody(bare()), dom));
  await go(dom);
  assert.equal(dom.doc.replaced.length, 0);
  at = 300;
  fail = false;
  await go(dom);
  assert.equal(groupOf(dom.doc.replaced[0].new).style.marginTop, '60px', 'clear of the first press too, at 500');
});

test('the message that points at the notice is put right in the step that takes the notice away, typing a postal code too, and once', async () => {
  for (const [name, take] of [['typing', dom => emit(dom.postal, 'input')], ['another pack', dom => { dom.radios[1].checked = true; fire(dom, dom.radios[1]); }]]) {
    const h = await handOff(noticed(), [changedTo(noticed('payment_booking', { quote_id: 'q2' }))]);
    await h.press();
    take(h.dom);
    assert.deepEqual(noticeText(h.dom), [], name);
    assert.deepEqual(backSaid(h.dom), [EN['topup.review.closed']], name);
    const node = backNode(h.dom).children[0];
    take(h.dom);
    take(h.dom);
    assert.equal(backNode(h.dom).children[0], node, name + ': not written again');
  }
});

// An earlier payment, as the service names it (docs/AMOUNT-PICKER.md 4.4): three stops at the quote, a fourth name at Confirm, two notices beside a total.
const WORDS = {
  en: {
    'topup.payment-held': 'Paddle is still checking an earlier payment for this pack, and its credits are added only if the payment passes that check. You need to do nothing for it now; if you hear nothing more about it, write to support@kolwen.com with the date and time you tried to pay and the email address you used for the payment.',
    'topup.payment-under-way': 'An earlier payment for this pack has not finished yet; you can buy this pack again only after it has. If nothing changes, write to support@kolwen.com with the date and time you tried to pay and the email address you used for the payment.',
    'topup.payment-unknown': 'We cannot say at the moment how a payment for this pack stands, so no total is shown. Press Continue to check again. If you have tried to pay and it stays like this, write to support@kolwen.com with the date and time you tried and the email address you used for the payment.',
    'topup.order-paid': 'This order has already been paid, so nothing new was opened and nothing more was bought. Its credits may not be in your balance yet. Do not pay again to replace it.',
    'topup.notice-open': "A payment you started has not reached us yet. You can pay here. If your bank's app shows it as approved, write to support@kolwen.com with the date and time you tried to pay and the email address you used for the payment.",
  },
  th: {
    'topup.payment-held': 'Paddle กำลังตรวจสอบการชำระเงินครั้งก่อนสำหรับแพ็กนี้อยู่ เครดิตจากรายการนั้นจะเพิ่มให้ก็ต่อเมื่อรายการผ่านการตรวจสอบเท่านั้น ตอนนี้คุณไม่ต้องทำอะไรกับรายการนั้น หากไม่ทราบความคืบหน้าใด ๆ เพิ่มเติม โปรดเขียนถึง support@kolwen.com พร้อมวันและเวลาที่พยายามชำระ และอีเมลที่ใช้ตอนชำระ',
    'topup.payment-under-way': 'การชำระเงินครั้งก่อนสำหรับแพ็กนี้ยังไม่จบ คุณจะซื้อแพ็กนี้ได้อีกก็ต่อเมื่อรายการนั้นจบแล้วเท่านั้น หากไม่มีอะไรเปลี่ยนแปลง โปรดเขียนถึง support@kolwen.com พร้อมวันและเวลาที่พยายามชำระ และอีเมลที่ใช้ตอนชำระ',
    'topup.payment-unknown': 'ตอนนี้เรายังบอกไม่ได้ว่าการชำระเงินสำหรับแพ็กนี้อยู่ในสถานะใด จึงยังไม่แสดงยอด กด “ดำเนินการต่อ” เพื่อตรวจสอบอีกครั้ง หากคุณพยายามชำระแล้วและยังเป็นแบบนี้อยู่ โปรดเขียนถึง support@kolwen.com พร้อมวันและเวลาที่พยายามชำระ และอีเมลที่ใช้ตอนชำระ',
    'topup.order-paid': "รายการนี้ชำระแล้ว จึงไม่ได้เปิดรายการใหม่ และไม่มีการซื้อเพิ่ม เครดิตของรายการนี้อาจยังไม่เข้ายอดคงเหลือ กรุณาอย่าชำระใหม่แทนรายการเดิม",
    'topup.notice-open': "การชำระเงินที่คุณเริ่มไว้รายการหนึ่งยังมาไม่ถึงเรา คุณชำระได้ที่นี่ หากแอปธนาคารของคุณแสดงว่าอนุมัติรายการนั้นแล้ว โปรดเขียนถึง support@kolwen.com พร้อมวันและเวลาที่พยายามชำระ และอีเมลที่ใช้ตอนชำระ",
    'topup.notice-replace': "กรุณาอย่าชำระใหม่แทนรายการเดิม ปุ่มด้านล่างคือการซื้อเพิ่มอีกหนึ่งแพ็ก ชำระแยกต่างหาก",
    'topup.notice-replace-above': "กรุณาอย่าชำระใหม่แทนรายการเดิม การซื้อแพ็กนี้ตอนนี้คือการซื้อเพิ่มอีกหนึ่งครั้ง ชำระแยกต่างหาก",
  },
};
const COPY = { en: EN, th: TH };
const STOPS = ['payment_held', 'payment_under_way', 'payment_unknown'];
const keyFor = code => 'topup.' + code.replaceAll('_', '-');
const stopSaid = (lang, code) => [COPY[lang]['topup.terms.mark'], WORDS[lang][keyFor(code)]];
const bodyIn = lang => pickerScriptBody(pickerScriptHtml({ copy: COPY[lang], euOn: false }));
const sending = (status, body) => async () => ({ status, json: async () => body });
const asked2000 = { amount_minor: 2000, currency: 'USD', country: 'TH', postal_code: null };
const quoteShown = async (lang, send) => { const dom = pickerDom('2000'); dom.send = send; await priced(runPicker(bodyIn(lang), dom)); return dom; };
const unmarkedField = dom => [dom.country, dom.postal].every(n => !n.getAttribute('aria-invalid')) && !shownIn(dom.alertBox).length;
const confirmed = async (lang, first, answer) => {
  const opened = [], spy = spying(async () => answer);
  spy.over.globals.opened = id => opened.push(id);
  const body = bodyIn(lang).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }').replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment(id) { opened(id); }');
  const dom = Object.assign(pickerDom('2000'), spy.over, { send: sending(200, first) });
  const review = (await go(await priced(runPicker(body, dom)))).doc.replaced[0].new;
  const asks = dom.asked.length;
  allUnder(review).find(e => e.attrs['data-action'] === 'confirm').click();
  await tick();
  return { dom, review, opened, asks };
};

test('a stop at the quote shows its own marked words and no total, at any status and beside a whole quote; no field is in error and Continue opens no review', async () => {
  for (const lang of ['en', 'th']) for (const code of STOPS) {
    for (const [status, body] of [[200, { code }], [409, { code }], [200, quoteFor(asked2000, { code })]]) {
      const dom = await quoteShown(lang, sending(status, body)), trace = `${lang} ${code} ${status} ${JSON.stringify(body)}`;
      assert.deepEqual(shownIn(dom.total), stopSaid(lang, code), trace);
      assert.ok(unmarkedField(dom), trace);
      await go(dom);
      assert.equal(dom.doc.replaced.length, 0, trace);
      assert.deepEqual(shownIn(dom.total), stopSaid(lang, code), trace + ' told again');
    }
  }
});

test('a stop or a paid order at Confirm closes the review, opens nothing, asks nothing by itself, and stands once on the first screen with the heading focused', async () => {
  const txn = { ok: true, transactionId: 'txn_1' };
  for (const lang of ['en', 'th']) for (const code of [...STOPS, 'order_paid']) {
    for (const answer of [{ ok: false, code }, { ...txn, code, quote: noticed() }, { ok: false, code: 'quote_changed', quote: noticed(undefined, { code }) }, { ...txn, quote: noticed(undefined, { code }) }]) {
      const h = await confirmed(lang, noticed(), answer), trace = `${lang} ${code} ${JSON.stringify(answer)}`;
      assert.ok(closed(h), trace);
      assert.deepEqual(h.opened, [], trace);
      assert.equal(h.dom.asked.length, h.asks, trace);
      assert.deepEqual(shownIn(h.dom.total), stopSaid(lang, code), trace);
      assert.deepEqual(shownIn(backNode(h.dom)), [], trace);
      assert.equal(h.dom.doc.focused, h.dom.doc.heading, trace);
    }
  }
});

test('a name the page does not know, and a paid order named at the quote, give the short sentence and no word of a payment; nothing opens', async () => {
  for (const lang of ['en', 'th']) {
    for (const extra of [{ code: 'order_paid' }, { code: 'payment_no_pack' }, { code: 'zz' }, { notice: 'payment_checking' }, { notice: 'payment_no_pack' }]) {
      for (const body of [extra, quoteFor(asked2000, extra)]) {
        if (!('notice' in body) && !('code' in body)) continue;
        const dom = await quoteShown(lang, sending(200, body));
        assert.deepEqual(shownIn(dom.total), [COPY[lang]['topup.total.failed']], lang + ' ' + JSON.stringify(body));
        assert.deepEqual(noticeText(dom), []);
      }
    }
    for (const answer of [{ ok: false, code: 'payment_no_pack' }, { ok: true, transactionId: 'txn_1', code: 'zz', quote: noticed() }]) {
      const h = await confirmed(lang, noticed(), answer);
      assert.deepEqual(h.opened, [], JSON.stringify(answer));
      assert.equal(roleIn(h.review, 'alert').textContent, COPY[lang]['topup.error.checkout'], JSON.stringify(answer));
    }
  }
});

test('after a stop, leaving the postal field asks nothing, a change of the choice takes the words away at once, and a good answer opens the review', async () => {
  const stop = { code: 'payment_unknown' };
  for (const [name, change] of [['pack', dom => { dom.radios[1].checked = true; fire(dom, dom.radios[1]); }], ['country', dom => { dom.country.value = 'GB'; fire(dom, dom.country); }], ['letter', dom => { dom.postal.value = '1'; for (const f of dom.postal.listeners.input || []) f({}); }]]) {
    const dom = await quoteShown('en', sending(200, stop));
    for (const f of dom.postal.listeners.blur || []) f({});
    assert.equal(dom.asked.length, 1, name + ': leaving the field asks nothing');
    dom.send = () => new Promise(() => {});
    change(dom);
    assert.ok(!shownIn(dom.total).includes(WORDS.en['topup.payment-unknown']), name);
    assert.equal(dom.asked.length, name === 'pack' ? 2 : 1, name + ': the request that is out');
    assert.equal(dom.doc.replaced.length, 0, name + ': nothing opened');
  }
  let next = stop;
  const dom = await quoteShown('en', async (url, init) => ({ status: 200, json: async () => next || quoteFor(JSON.parse(init.body)) }));
  next = null;
  await go(dom);
  assert.equal(dom.asked.length, 2, 'one asking anew');
  assert.equal(dom.doc.replaced.length, 1, 'the review opens');
  assert.ok(!shownIn(dom.total).includes(WORDS.en['topup.payment-unknown']));
});

test('a late answer for an earlier choice shows no stop', async () => {
  let late;
  const dom = pickerDom('2000');
  dom.send = (url, init) => (JSON.parse(init.body).amount_minor === 2000 ? new Promise(r => { late = r; }) : answering()(url, init));
  await priced(runPicker(bodyIn('en'), dom));
  dom.radios[1].checked = true;
  fire(dom, dom.radios[1]);
  await tick();
  late({ status: 200, json: async () => ({ code: 'payment_held' }) });
  await tick();
  assert.ok(!shownIn(dom.total).includes(WORDS.en['topup.payment-held']));
});

test('payment_open stands beside the total with its own words alone, keeps the word Confirm, and closes a review only where it is new', async () => {
  for (const lang of ['en', 'th']) {
    const copy = COPY[lang], words = [copy['topup.terms.mark'], WORDS[lang]['topup.notice-open']];
    const dom = await quoteShown(lang, answering({ notice: 'payment_open' }));
    assert.deepEqual(noticeText(dom), words, lang);
    await go(dom);
    const review = dom.doc.replaced[0].new;
    const key = allUnder(review).find(e => e.attrs['data-action'] === 'confirm');
    assert.equal(key.textContent, copy['topup.review.confirm'], lang);
    assert.ok(shownIn(review).includes(words[1]), lang);
    assert.ok(![copy['topup.notice-replace'], copy['topup.notice-replace-above']].some(t => shownIn(review).includes(t)), lang);
  }
  for (const [first, next, shuts] of [[noticed(), noticed('payment_open'), true], [noticed('payment_booking'), noticed('payment_open'), true], [noticed('payment_open'), noticed('payment_open'), false]]) {
    const h = await confirmed('en', first, { ok: true, transactionId: 'txn_1', quote: next });
    assert.deepEqual(h.opened, shuts ? [] : ['txn_1'], JSON.stringify([first.notice, next.notice]));
  }
});

test('after a stop or payment_open, a changed and an unchanged total are told in their short forms', async () => {
  let next = { code: 'payment_held' };
  const spy = spying(async () => ({ ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2' }) }));
  const dom = Object.assign(pickerDom('2000'), spy.over, { send: async (url, init) => ({ status: 200, json: async () => next || quoteFor(JSON.parse(init.body)) }) });
  await priced(runPicker(bodyIn('en').replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }'), dom));
  next = null;
  const review = (await go(dom)).doc.replaced[0].new;
  allUnder(review).find(e => e.attrs['data-action'] === 'confirm').click();
  await tick();
  assert.equal(roleIn(review, 'alert').textContent, EN['topup.total.same-noticed']);
  const h = await confirmed('en', noticed('payment_open'), { ok: false, code: 'quote_changed', quote: noticed('payment_open', { quote_id: 'q2' }) });
  assert.equal(roleIn(h.review, 'alert').textContent, EN['topup.total.same-noticed']);
});

test('no text of the page says that nothing was charged or asks to try again, in either language, and the keys that went are in no catalogue', () => {
  for (const lang of ['en', 'th']) {
    const copy = copyOf(lang);
    for (const [key, value] of Object.entries(copy)) assert.doesNotMatch(value, /nothing has been charged|try again|ยังไม่มีการเรียกเก็บเงิน|ลองอีกครั้ง/i, lang + ' ' + key);
    for (const key of ['topup.notice-checking', 'topup.notice-ask', 'topup.notice-others', 'topup.total.failed-noticed', 'topup.error.checkout-noticed']) assert.ok(!(key in copy), lang + ' ' + key);
    for (const [key, value] of Object.entries(WORDS[lang])) assert.equal(copy[key], value, lang + ' ' + key);
  }
});

// A sitting at the page: quotes come from `quote(asked)`, the hand-off answers one by one from `hands`.
const sitting = async (lang, quote, hands = []) => {
  const opened = [], spy = spying(async n => hands[n - 1]);
  spy.over.globals.opened = id => { opened.push(id); if (h.blocked) throw new Error('blocked'); };
  const body = bodyIn(lang).replace(startCheckoutLib.toString(), 'async function (a) { return spy(a); }').replace(/function openPayment\([^)]*\) \{[^}]*\}/, 'function openPayment(id) { opened(id); }');
  const dom = Object.assign(pickerDom('2000'), spy.over, { send: async (url, init) => { const asked = JSON.parse(init.body); return { status: 200, json: async () => quote(asked) }; } });
  const h = { dom, opened, blocked: false };
  h.review = () => dom.doc.replaced.at(-1).new;
  h.said = () => roleIn(h.review(), 'alert').textContent;
  h.cont = async () => { await go(dom); return h; };
  h.press = async () => { allUnder(h.review()).find(e => e.attrs['data-action'] === 'confirm').click(); await tick(); };
  h.pack = async i => { dom.radios[i].checked = true; fire(dom, dom.radios[i]); await tick(); };
  await priced(runPicker(body, dom));
  return h;
};
const good = asked => quoteFor(asked);
const yes = quote => ({ ok: true, transactionId: 'txn_1', quote });

test('an acceptance that names a notice or a code beside its quote, or whose yes is not true or whose id is spaces, opens nothing', async () => {
  const answers = [{ ...yes(noticed()), notice: 'payment_booking' }, { ...yes(noticed()), notice: 'payment_zz' }, { ...yes(noticed()), code: '' }, { ...yes(noticed()), ok: 'false' }, { ...yes(noticed()), ok: 1 }, { ...yes(noticed()), transactionId: ' ' }];
  for (const lang of ['en', 'th']) for (const answer of answers) {
    const h = await (await sitting(lang, good, [answer])).cont();
    await h.press();
    assert.deepEqual(h.opened, [], lang + ' ' + JSON.stringify(answer));
    assert.equal(h.said(), COPY[lang]['topup.error.checkout'], lang + ' ' + JSON.stringify(answer));
  }
});

test('after a refused place, a stop or an unreadable answer for another pack leaves no field in error, and Continue asks again', async () => {
  for (const lang of ['en', 'th']) for (const [second, said] of [[{ code: 'payment_unknown' }, stopSaid(lang, 'payment_unknown')], [{}, [COPY[lang]['topup.total.failed']]]]) {
    const h = await sitting(lang, asked => (asked.amount_minor === 2000 ? { code: 'country_not_offered' } : second));
    await h.pack(1);
    assert.deepEqual(shownIn(h.dom.total), said, lang);
    assert.ok(unmarkedField(h.dom), lang);
    const asks = h.dom.asked.length;
    await h.cont();
    assert.equal(h.dom.asked.length, asks + 1, lang + ' ' + JSON.stringify(second));
  }
});

test('after a refused place on one pack, Continue on another before its answer opens the review', async () => {
  let release;
  const h = await sitting('en', asked => (asked.amount_minor === 2000 ? { code: 'country_not_offered' } : new Promise(r => { release = () => r(quoteFor(asked)); })));
  await h.pack(1);
  await h.cont();
  release();
  await tick();
  assert.equal(h.dom.doc.replaced.length, 1);
});

test('a place refused twice for one pack is not asked about again', async () => {
  const h = await sitting('en', () => ({ code: 'country_not_offered' }));
  const asks = h.dom.asked.length;
  await h.cont();
  await h.cont();
  assert.equal(h.dom.asked.length, asks);
  assert.equal(h.dom.country.getAttribute('aria-invalid'), 'true');
});

test('a stop stands alone: the message of a closed review goes, after a moved total and after a window that did not open', async () => {
  for (const lang of ['en', 'th']) for (const [answer, blocked] of [[{ ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2', tax_minor: 300, total_minor: 2300 }) }, false], [yes(noticed()), true]]) {
    const h = await (await sitting(lang, asked => (asked.amount_minor === 2000 ? quoteFor(asked) : { code: 'payment_held' }), [answer])).cont();
    h.blocked = blocked;
    await h.press();
    assert.notDeepEqual(shownIn(backNode(h.dom)), [], lang);
    await h.pack(1);
    assert.deepEqual(shownIn(h.dom.total), stopSaid(lang, 'payment_held'), lang);
    assert.deepEqual(shownIn(backNode(h.dom)), [], lang);
  }
});

test('after a window was opened, or a Confirm went unanswered, an expired quote asks nobody to confirm again; at a first press it does', async () => {
  const same = { ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2' }) };
  for (const lang of ['en', 'th']) {
    const first = await (await sitting(lang, good, [same])).cont();
    await first.press();
    assert.equal(first.said(), COPY[lang]['topup.total.same'], lang);
    const after = await (await sitting(lang, good, [yes(noticed()), same])).cont();
    await after.press();
    assert.deepEqual(after.opened, ['txn_1'], lang);
    await after.cont();
    await after.press();
    assert.equal(after.said(), COPY[lang]['topup.total.same-noticed'], lang + ' after a window');
    for (const none of [null, { ok: true }]) {
      const h = await (await sitting(lang, good, [none, same])).cont();
      await h.press();
      allUnder(h.review()).find(e => e.attrs['data-action'] === 'back').click();
      await tick();
      await h.cont();
      await h.press();
      assert.equal(h.said(), COPY[lang]['topup.total.same-noticed'], lang + ' after ' + JSON.stringify(none));
    }
  }
});

test('a refused postal code typed away and taken back shows its error again on leaving the field, and asks nothing', async () => {
  for (const lang of ['en', 'th']) {
    const h = await sitting(lang, asked => (asked.country === 'US' ? { code: 'postal_code_unknown' } : quoteFor(asked)));
    const { dom } = h;
    dom.country.value = 'US';
    fire(dom, dom.country);
    const type = value => { dom.postal.value = value; for (const f of dom.postal.listeners.input || []) f({}); };
    type('99999');
    fire(dom, dom.postal);
    await tick();
    assert.equal(dom.postal.getAttribute('aria-invalid'), 'true', lang);
    const asks = dom.asked.length;
    type('9999');
    type('99999');
    assert.equal(dom.postal.getAttribute('aria-invalid'), null, lang);
    for (const f of dom.postal.listeners.blur || []) f({});
    await tick();
    assert.equal(dom.postal.getAttribute('aria-invalid'), 'true', lang + ': shown again');
    assert.equal(dom.asked.length, asks, lang);
  }
});

test('the two short sentences of a failure stand whole, in both languages', () => {
  assert.deepEqual([EN['topup.total.failed'], EN['topup.error.checkout']], ['We could not work out the total.', 'We could not open the payment.']);
  assert.deepEqual([TH['topup.total.failed'], TH['topup.error.checkout']], ['คำนวณยอดที่ต้องจ่ายไม่ได้', 'เปิดหน้าชำระเงินไม่ได้']);
});

test('an answer that is two things at once opens nothing, reads the short sentence, and no later answer bids him confirm again', async () => {
  const same = { ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2' }) };
  const moved = noticed(undefined, { quote_id: 'q2', tax_minor: 300, total_minor: 2300 });
  const both = [
    yes(noticed(undefined, { code: 'country_not_offered' })), yes(noticed(undefined, { code: 'postal_code_unknown' })),
    { ...same, ok: true, transactionId: 'txn_1' }, { ...same, ok: true }, { ok: true, transactionId: 'txn_1', code: 'quote_changed', quote: moved },
    { code: 'quote_changed', transactionId: 'txn_1', quote: same.quote }, { ...same, transactionId: 'txn_1' },
  ];
  for (const lang of ['en', 'th']) for (const answer of both) {
    const h = await (await sitting(lang, good, [answer, same])).cont();
    const what = lang + ' ' + JSON.stringify(answer);
    await h.press();
    assert.deepEqual(h.opened, [], what);
    assert.equal(h.said(), COPY[lang]['topup.error.checkout'], what);
    allUnder(h.review()).find(e => e.attrs['data-action'] === 'back').click();
    await tick();
    await h.cont();
    await h.press();
    assert.equal(h.said(), COPY[lang]['topup.total.same-noticed'], what);
  }
});

test('after a window that opened and then threw, an expired quote asks for no second Confirm', async () => {
  const same = { ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2' }) };
  for (const lang of ['en', 'th']) {
    const h = await (await sitting(lang, good, [yes(noticed()), same])).cont();
    h.blocked = true;
    await h.press();
    assert.deepEqual(h.opened, ['txn_1'], lang);
    await h.cont();
    await h.press();
    assert.equal(h.said(), COPY[lang]['topup.total.same-noticed'], lang);
  }
});

test('a yes that carries inside its quote the notice the buyer has read opens one window', async () => {
  for (const lang of ['en', 'th']) for (const notice of ['payment_booking', 'payment_open']) {
    const h = await (await sitting(lang, () => noticed(notice), [yes(noticed(notice))])).cont();
    await h.press();
    assert.deepEqual(h.opened, ['txn_1'], lang + ' ' + notice);
  }
});

test('a stop named anywhere wins over an answer that is two things at once', async () => {
  const stopped = noticed(undefined, { code: 'payment_held' });
  const inPlace = noticed(undefined, { code: 'country_not_offered' });
  const answers = [
    { ok: true, transactionId: 'txn_1', code: 'quote_changed', quote: stopped },
    { ok: true, transactionId: 'txn_1', code: 'payment_held', quote: inPlace },
    { ok: false, code: 'quote_changed', transactionId: 'txn_1', quote: stopped },
  ];
  for (const lang of ['en', 'th']) for (const answer of answers) {
    const h = await (await sitting(lang, good, [answer])).cont();
    await h.press();
    assert.deepEqual(h.opened, [], lang);
    assert.deepEqual(shownIn(h.dom.total), stopSaid(lang, 'payment_held'), lang + ' ' + JSON.stringify(answer));
  }
});

test('the quote changed with a transaction id of null is the quote changed, and a first press is asked to confirm again', async () => {
  const same = { ok: false, code: 'quote_changed', transactionId: null, quote: noticed(undefined, { quote_id: 'q2' }) };
  for (const lang of ['en', 'th']) {
    const h = await (await sitting(lang, good, [same])).cont();
    await h.press();
    assert.equal(h.said(), COPY[lang]['topup.total.same'], lang);
  }
});

// Two parts of the page that a reader who does not see the screen, or whose hand is on Continue, rests on.
test('the notice above the choice is an empty status region of the built page, and the message of a closed review is told in one that stands after Continue', async () => {
  for (const [lang, html] of [['en', builtTopup()], ['th', builtThai()]]) {
    assert.match(html, /<div id="topup-notice" role="status"><\/div>/, lang + ': the notice region is there before the script writes in it');
    const h = await (await sitting(lang, good, [{ ok: false, code: 'quote_changed', quote: noticed(undefined, { quote_id: 'q2', tax_minor: 300, total_minor: 2300 }) }])).cont();
    await h.press();
    const at = h.dom.doc.inserted.filter(x => x.on === h.dom.button);
    assert.deepEqual(at.map(x => [x.pos, x.n.attrs.role]), [['afterend', 'status']], lang + ': the one element put beside Continue');
    assert.ok(shownIn(at[0].n).includes(COPY[lang]['topup.total.changed']), lang + ': the message is told there');
  }
});

test('CI walks the focus leg of the credit page, and the three papers that say so say it still', () => {
  const text = f => readFileSync(join(ROOT, f), 'utf8').replace(/\r\n/g, '\n');
  const job = /\n  rendered:\n[\s\S]*?(?=\n  [\w-]+:\n)/.exec(text('.github/workflows/ci.yml'))?.[0] ?? '';
  const step = job.split(/\n(?= {6}- )/).filter(s => /^(?: {6}- | {8})run: node (?:--max-old-space-size=\d+ )?scripts\/rendered-check\.mjs --only focus$/m.test(s));
  assert.equal(step.length, 1, 'the rendered job of ci.yml has one step for the focus leg');
  assert.doesNotMatch(step[0], /^(?: {6}- | {8})(?:if|continue-on-error):/m, 'nothing lets that step be passed over');
  for (const [file, words] of [
    ['CONTRIBUTING.md', '`rendered` job, which runs the rendered check in a headless Chrome on the runner, and then the check of its `focus` leg'],
    ['docs/DEPLOY.md', 'A further step runs `--only focus` on a copy with the credit page switched on.'],
    ['docs/AMOUNT-PICKER.md', 'The `rendered` job of CI runs that leg, `node scripts/rendered-check.mjs --only focus`'],
  ]) assert.ok(text(file).includes(words), file + ' no longer says: ' + words);
});
