// One promise has three faces: what a customer reads (a document), what is shown while the system runs (a page, an answer, a mail) and what runs (the code, a setting).
// Each test takes the figure from what runs, or where nothing runs from the Terms or the price shown, and asks for it in the other faces.
// Where the site has a Thai text for a promise held here, that text is read too. The plan multiples stand in the catalogue only: moved all together, nothing here sees it; the plan prices moved all together in every place pass as well.
// Read-only: no file is written, nothing reaches the network, no mail is sent. Run: node --test scripts/three-faces.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { flatten } from './lib/i18n-catalogue.mjs';
import { COUNTRIES_POSTAL, COUNTRIES_SOLD, CREDITS_PER_DOLLAR, EU_LINE_COUNTRIES, PACKS, creditsText, euLineSwitchOn, getQuote, pageSwitchOn, readQuote, renderPicker } from './lib/amount-picker.mjs';
import { pickerScriptHtml } from './lib/picker-script.mjs';
import { BANNER, PAGES, REFUND_ROWS, TEXT_TWINS } from './lib/legal-page-text.mjs';
import { VETO_DAYS, validateState } from './lib/legal-state.mjs';
import worker, { PATHS, WORKER_ROUTES, composeAlert, monitor } from '../worker/index.mjs';
import { addressesIn } from './address-check.mjs';
import { reEscape } from './lib/re-escape.mjs';
import { htmlTokens } from './lib/html-tokens.mjs';
import { decodeEntities } from './lib/rendered-text.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const flatText = f => read(f).replace(/\n/g, ' ');
const LANGS = ['en', 'th'];
const TEXT = Object.fromEntries(LANGS.map(l => [l, flatten(JSON.parse(read(`web-src/i18n/${l}.json`)))]));

// A passage that is gone fails here, so no test below passes on nothing. A catalogue passage is named by its file and key, so the message says what to mend.
const named = where => where.replace(/^(en|th) (?=\S)/, 'web-src/i18n/$1.json ');
const says = (where, text, sentence) => assert.ok(typeof text === 'string' && text.includes(sentence), `${named(where)} no longer says: ${sentence}`);
const found = (where, text, pattern) => {
  const m = typeof text === 'string' && pattern.exec(text);
  assert.ok(m, `${named(where)} has no passage matching ${pattern}`);
  return m;
};
const lineOf = (file, start) => {
  const line = read(file).split('\n').find(l => l.includes(start));
  assert.ok(line, `${file} has no line with: ${start}`);
  return line;
};
const page = start => {
  const twin = TEXT_TWINS.find(x => x.en.startsWith(start));
  assert.ok(twin, `no page passage starts with: ${start}`);
  return twin;
};
const listed = a => a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
// A shown dollar amount, whole, as an integer count of cents.
const DOLLARS = /\$(\d[\d,]*(?:\.\d+)?)/g;
const cents = (figure, where) => {
  const [d, c = ''] = figure.replace(/,/g, '').split('.');
  assert.ok(c.length <= 2, `${where}: $${figure} has more than two decimals`);
  return Number(d) * 100 + Number(c.padEnd(2, '0'));
};
// Each sentence the design document quotes, one mark over its English and Thai as last read together. A change in either is read again, then its mark is renewed.
const QUOTED_MARKS = {
  'topup.country': 'cff310be45',
  'topup.country-note': 'b50c95ddad',
  'topup.currency': '0070caecec',
  'topup.error.checkout': '808582d77c',
  'topup.error.country': 'a2aba6fc62',
  'topup.error.country-refused': '5b7184b8b3',
  'topup.error.postal': 'b4b3d8e9fb',
  'topup.error.postal-refused': 'bc76f9b532',
  'topup.error.refused': 'd1e3e942a0',
  'topup.eu.line': 'c1ebebc862',
  'topup.no-script': 'e8dcc5b6e1',
  'topup.pack': 'b20a895292',
  'topup.postal': '882efb3f2b',
  'topup.review.buy-more': 'a15aed65ef',
  'topup.review.confirm': '909e5e7170',
  'topup.review.estimate': '3c52d46065',
  'topup.review.expiry': 'd2cbca395d',
  'topup.status.sending': '18839841a4',
  'topup.total.before-tax': '2a75252da9',
  'topup.total.changed': 'd46ae2710a',
  'topup.total.choose': 'ab7d10b1b7',
  'topup.total.choose-amount': '1f70ef5dc5',
  'topup.total.credit': '2ce0acdc4b',
  'topup.total.enter-postal': 'dea7998cda',
  'topup.total.failed': '855bc47227',
  'topup.total.pay': 'cbdf554e5d',
  'topup.total.same': '53a890f77e',
  'topup.total.tax': '8f4e57ed65',
  'topup.total.tax-included': '5e13098b99',
  'topup.total.tax-later': '870f6434f7',
  'topup.total.working': 'b8926832a9',
};

test('the credit page: packs, rate and currency in the design document, on the page and in what the page sends', () => {
  const doc = read('docs/AMOUNT-PICKER.md');
  const dollars = PACKS.map(p => p.minor / 100), credits = dollars.map(d => creditsText(d * CREDITS_PER_DOLLAR));
  says('docs/AMOUNT-PICKER.md', doc, `Four packs at fixed prices: ${listed(dollars.map(d => '$' + d))}.`);
  says('docs/AMOUNT-PICKER.md', doc, `Each pack gives ${creditsText(CREDITS_PER_DOLLAR)} Kolwen credits for a dollar (${credits[0]} to ${credits.at(-1)})`);
  says('docs/AMOUNT-PICKER.md', doc, 'The picker shows and charges USD only.');
  says('docs/AMOUNT-PICKER.md', doc, 'Currency is USD only.');
  says('docs/AMOUNT-PICKER.md', doc, `Each reads "${credits[0]} Kolwen credits for $${dollars[0]}"`);
  const label = { en: (c, d) => `${c} Kolwen credits for $${d}`, th: (c, d) => `${c} เครดิต Kolwen ราคา $${d}` };
  for (const lang of LANGS) {
    const shown = renderPicker({ copy: TEXT[lang] });
    assert.equal(TEXT[lang]['topup.amount'], '$[amount]', `${lang}: a price is shown as its whole dollars`);
    dollars.forEach((d, i) => says(`the page (${lang})`, shown, label[lang](credits[i], d)));
  }
  says('en topup.currency', TEXT.en['topup.currency'], 'US dollars');
  says('th topup.currency', TEXT.th['topup.currency'], 'ดอลลาร์สหรัฐ');
  says('the page script', pickerScriptHtml({ copy: TEXT.en }), 'currency: "USD", country');
});

test('the credit page: every sentence the design document quotes for the page is in the English catalogue', () => {
  const doc = read('docs/AMOUNT-PICKER.md');
  const part = (from, to) => found('docs/AMOUNT-PICKER.md', doc, new RegExp(`\\n### ${from}[\\s\\S]*?\\n### ${to}`))[0];
  // Section 3.2 quotes in bold; the table of section 3.6 quotes plainly, in its rows.
  const quoted = [
    ...[...part('3\\.2 Copy', '3\\.3 ').matchAll(/\*\*"([^"]+)"\*\*/g)].map(m => m[1]),
    ...part('3\\.6 ', '3\\.7 ').split('\n').filter(l => l.startsWith('| ')).flatMap(l => [...l.matchAll(/"([^"]+)"/g)].map(m => m[1])),
  ];
  assert.ok(quoted.length > 30, `the quoted sentences are read (${quoted.length})`);
  // Only prices and counts of credits are examples; a period (14 days, 12 months) stays as written.
  const shape = s => s.replace(/\[(?:amount|credits|price)\]|\$\d[\d,]*(?:\.\d+)?|\b\d{1,3}(?:,\d{3})+\b/g, '#');
  const shown = new Set(Object.entries(TEXT.en).filter(([k]) => k.startsWith('topup.')).map(([, v]) => shape(v)));
  assert.deepEqual(quoted.filter(q => !shown.has(shape(q))), [], 'quoted in the design document and not on the page');
  const keys = Object.keys(TEXT.en).filter(k => k.startsWith('topup.') && quoted.some(q => shape(q) === shape(TEXT.en[k])));
  const mark = k => createHash('sha256').update(`${TEXT.en[k]}\n${TEXT.th[k] ?? ''}`).digest('hex').slice(0, 10);
  const moved = keys.filter(k => QUOTED_MARKS[k] !== mark(k)).map(k => `'${k}': '${mark(k)}',`);
  assert.deepEqual(moved, [], 'web-src/i18n/en.json or th.json: a quoted sentence changed, or has no mark yet. Read the Thai beside its English, then set these lines in QUOTED_MARKS of scripts/three-faces.test.mjs');
});

test('the credit page: tax, places, the second press and the two switches are as the design document says', () => {
  const doc = read('docs/AMOUNT-PICKER.md'), script = pickerScriptHtml({ copy: TEXT.en });
  const asked = { amount_minor: PACKS[0].minor, currency: 'USD', country: 'DE' };
  const quote = { ...asked, quote_id: 'q', credits: PACKS[0].credits, tax_minor: 380, total_minor: PACKS[0].minor + 380, place_known: true };
  says('docs/AMOUNT-PICKER.md', doc, 'Tax, where there is any, is on top of it. Kolwen never takes the tax out of the credits.');
  assert.ok(readQuote(quote, asked), 'the price plus the tax is a total');
  assert.equal(readQuote({ ...quote, total_minor: PACKS[0].minor }, asked), null, 'a tax taken out of the price is no total');
  says('docs/AMOUNT-PICKER.md', doc, 'The page does no float arithmetic on a money value.');

  const name = c => new Intl.DisplayNames(['en'], { type: 'region' }).of(c);
  const postal = found('docs/AMOUNT-PICKER.md', doc, /uses one: ([^.]+)\. It changes the tax/)[1].split(/, | and /).map(s => s.replace(/^the /, ''));
  assert.deepEqual(postal.sort(), COUNTRIES_POSTAL.map(name).sort(), 'the countries that use a postal code');
  says('docs/AMOUNT-PICKER.md', doc, 'without Japan, where credit is not sold');
  assert.ok(!COUNTRIES_SOLD.includes('JP'), 'Japan is not offered');
  says('the page script', script, `"sold":${JSON.stringify(COUNTRIES_SOLD)}`);
  says('the page script', script, `"postal":${JSON.stringify(COUNTRIES_POSTAL)}`);
  assert.match(script, /\nCFG\.sold\.map\(/, 'the page offers that list as it stands');
  says('docs/AMOUNT-PICKER.md', doc, 'The page does not look up an address, guess from one or keep the answer after the visit. No country is preselected.');
  assert.doesNotMatch(script, /country\.value = |localStorage|sessionStorage|document\.cookie|geolocation/, 'nothing chooses, guesses or keeps a country');
  assert.ok(renderPicker({ copy: TEXT.en }).includes(`<option value="">${TEXT.en['topup.country-choose']}</option></select>`), 'the only option built in names no country');
  says('en topup.country-choose', TEXT.en['topup.country-choose'], 'Choose a country');
  says('th topup.country-choose', TEXT.th['topup.country-choose'], 'เลือกประเทศ');

  says('docs/AMOUNT-PICKER.md', doc, 'The second press is ignored instead');
  says('docs/AMOUNT-PICKER.md', doc, 'Back is ignored too while a purchase is being sent');
  assert.match(script, /confirm\.addEventListener\("click", function \(\) \{\n\s*if \(sending\) return;/, 'a second press ends at once');
  assert.match(script, /back\.addEventListener\("click", function \(\) \{\n\s*if \(sending\) return;/, 'Back waits too');

  const smallest = (PACKS[0].minor / 100).toFixed(2);
  says('docs/AMOUNT-PICKER.md', doc, `| In the United States | "Price before tax: $${smallest}", "Tax is added and shown before you pay." | "Price before tax: $${smallest}",`);
  // The example figures: a total is a pack's price plus its tax.
  const examples = doc.split('\n').filter(l => l.includes('"Total to pay: $'));
  assert.equal(examples.length, 3, 'docs/AMOUNT-PICKER.md has its three lines of example totals');
  const amounts = (l, label) => [...l.matchAll(new RegExp(`"${label}: \\$([^"]*)"`, 'g'))].map(m => cents(m[1], 'docs/AMOUNT-PICKER.md'));
  for (const l of examples) {
    const taxes = amounts(l, 'Tax(?: included)?'), totals = amounts(l, 'Total to pay');
    assert.ok(totals.length > 0 && taxes.length === totals.length, `docs/AMOUNT-PICKER.md: each total has its tax in: ${l}`);
    totals.forEach((total, i) => assert.ok(PACKS.some(p => p.minor === total - taxes[i]), `docs/AMOUNT-PICKER.md: total less tax is no pack price in: ${l}`));
    for (const before of amounts(l, 'Price before tax')) assert.ok(totals.every((total, i) => total - taxes[i] === before), `docs/AMOUNT-PICKER.md: a price before tax is not the total less tax of every example in: ${l}`);
  }
  says('docs/AMOUNT-PICKER.md', examples.find(l => l.startsWith('| Outside')), `"Credits you get: ${creditsText(PACKS[0].credits)}"`);
  assert.match(script, /if \(q\.country !== "US"\) return \[pay, /, 'every other country sees the total on the first screen');

  says('docs/AMOUNT-PICKER.md', doc, 'Both switches are off by default.');
  says('docs/AMOUNT-PICKER.md', doc, '`KOLWEN_TOPUP`. It is on only when set to `1`');
  says('docs/AMOUNT-PICKER.md', doc, '`KOLWEN_TOPUP_EU`, on only when set to `1`');
  for (const env of [{}, { KOLWEN_TOPUP: '', KOLWEN_TOPUP_EU: '' }, { KOLWEN_TOPUP: 'true', KOLWEN_TOPUP_EU: '0' }]) assert.deepEqual([pageSwitchOn(env), euLineSwitchOn(env)], [false, false], JSON.stringify(env));
  assert.deepEqual([pageSwitchOn({ KOLWEN_TOPUP: '1' }), euLineSwitchOn({ KOLWEN_TOPUP_EU: '1' })], [true, true]);
  assert.ok(!script.includes(TEXT.en['topup.eu.line']), 'the EU line is in no page while its switch is off');
});

test('nothing is on sale: the Terms, the pricing page in both languages, its buttons and the served pages say so together', () => {
  says('TERMS.md', read('TERMS.md'), 'There is no service to buy, no account to open');
  says('en pricing.intro', TEXT.en['pricing.intro'], 'Nothing here can be bought yet.');
  says('th pricing.intro', TEXT.th['pricing.intro'], 'ตอนนี้ยังซื้ออะไรไม่ได้');
  says('en pricing.buy.shapes', TEXT.en['pricing.buy.shapes'], 'Neither can be bought yet.');
  says('th pricing.buy.shapes', TEXT.th['pricing.buy.shapes'], 'ตอนนี้ยังซื้อไม่ได้สักแบบ');
  for (const k of ['pricing.meta.description', 'pricing.meta.og-description']) {
    says(`en ${k}`, TEXT.en[k], 'Nothing can be bought yet: every buy button is disabled');
    says(`th ${k}`, TEXT.th[k], 'ตอนนี้ยังซื้ออะไรไม่ได้ ปุ่มซื้อทุกปุ่มปิดไว้');
  }
  says('en pricing.meta.title', TEXT.en['pricing.meta.title'], 'none can be bought yet');
  says('th pricing.meta.title', TEXT.th['pricing.meta.title'], 'ยังซื้อไม่ได้ในตอนนี้');
  for (const [where, shown, words] of [['the draft banner', BANNER.en, 'nothing is for sale'], ['the Thai draft banner', BANNER.th, 'ยังไม่มีสินค้าให้ซื้อ'], ['the terms description', PAGES.terms.descEn, 'Nothing is for sale'], ['the Thai terms description', PAGES.terms.descTh, 'ยังไม่มีสินค้าให้ซื้อ']]) says(where, shown, words);
  for (const file of ['web-src/pages/pricing.html', 'web/pricing.html', 'web/th/pricing.html']) {
    const buttons = read(file).match(/<button\b[^>]*>/g) ?? [];
    assert.ok(buttons.length > 0, `${file} has its buy buttons`);
    assert.deepEqual(buttons.filter(b => !/ disabled>$/.test(b)), [], `${file}: a button that can be pressed`);
  }
  assert.equal(pageSwitchOn({}), false, 'the credit page is not built unless it is asked for');
  assert.throws(() => read('web/top-up.html'), { code: 'ENOENT' }, 'no credit page is committed');
});

test('the page checks: how often and how many are the clock and the list of the Worker, in the notice, the logging record and the status page', () => {
  const minutes = found('wrangler.jsonc', read('wrangler.jsonc'), /"crons": \["\*\/(\d+) \* \* \* \*"\]/)[1];
  const thai = PATHS.filter(p => p.startsWith('/th/')).length;
  assert.equal(thai * 2, PATHS.length, 'each page has its Thai twin');
  const WORDS = { 7: ['seven', 'เจ็ด'], 8: ['eight', 'แปด'], 9: ['nine', 'เก้า'], 14: ['fourteen', 'สิบสี่'], 16: ['sixteen', 'สิบหก'], 18: ['eighteen', 'สิบแปด'] };
  const word = n => WORDS[n] ?? assert.fail(`add the words for ${n}`);
  const [en, th] = word(PATHS.length), [each, thaiEach] = word(thai);
  for (const k of ['status.intro', 'status.meta.description', 'status.meta.og-description']) {
    says(`en ${k}`, TEXT.en[k], `checks the ${en} pages in its sitemap every ${minutes} minutes`);
    says(`th ${k}`, TEXT.th[k], `ตรวจ${th}หน้าที่อยู่ในแผนผังเว็บไซต์ (sitemap) ทุก ${minutes} นาที`);
  }
  const served = page('Static pages, served by a Cloudflare Worker.');
  const sentence = `every ${minutes} minutes it requests ${en} of our own addresses, the ${each} pages in English and the same ${each} in Thai`;
  says('PRIVACY.md', read('PRIVACY.md'), sentence);
  says('the privacy page', served.en, sentence);
  says('the Thai privacy page', served.th, `ทุก ${minutes} นาที Worker ขอที่อยู่ของเรา${th}รายการ คือ${thaiEach}หน้าภาษาอังกฤษและ${thaiEach}หน้าชุดเดียวกันในภาษาไทย`);
  says('governance/logging.md', flatText('governance/logging.md'), `${en} addresses every ${minutes} minutes`);
  // Every copy of the clock in the two records, not only the first.
  for (const file of ['governance/continuity.md', 'governance/incident-response.md']) {
    const given = [...flatText(file).matchAll(/every (\d+) minutes/g)].map(m => m[1]);
    assert.ok(given.length > 0 && given.every(n => n === minutes), `${file} no longer says "every ${minutes} minutes" in each place (read: ${given})`);
  }
});

test('the status record, the alert mail and the closed subscriber store are what the notice says', async t => {
  const store = () => { const m = new Map(); return { m, get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } }; };
  const mails = [], EMAIL = { send: async m => { mails.push(m); } }, now = new Date(); // the Worker answers by the real clock
  const ask = (path, env, init) => worker.fetch(new Request('https://kolwen.com' + path, init), env);
  const notices = [['PRIVACY.md', read('PRIVACY.md')], ['the privacy page', page('Static pages, served by a Cloudflare Worker.').en]];
  const thaiNotice = page('Static pages, served by a Cloudflare Worker.').th;
  const both = (sentence, thai) => {
    for (const [where, text] of notices) says(where, text, sentence);
    says('the Thai privacy page', thaiNotice, thai);
  };
  t.mock.method(console, 'log', () => {});

  const STATUS = store();
  await monitor({ STATUS, EMAIL, ALERT_TO: 'owner@example.test' }, { now, fetchImpl: async () => { throw new TypeError('no route'); } });
  both("The status record holds only the time, each page check's result, and which result Kolwen was last told of, or that this is not known.", 'บันทึกสถานะเก็บเพียงเวลา ผลการตรวจของแต่ละหน้า และผลที่ Kolwen ได้รับแจ้งครั้งล่าสุด หรือข้อความว่าไม่ทราบ');
  assert.deepEqual([...STATUS.m.keys()], ['state']);
  const record = JSON.parse(STATUS.m.get('state'));
  assert.deepEqual(Object.keys(record), ['checked', 'notified', 'probes']);
  for (const p of record.probes) assert.deepEqual(Object.keys(p), ['path', 'status', 'ms', 'ok']);
  assert.deepEqual(await (await ask('/status.json', { STATUS })).json(), { checked: record.checked, probes: record.probes }, '/status.json shows the time and the checks, and nothing else of the record');

  assert.equal(mails.length, 1, 'all passing to a failure is one mail');
  both("with each failed check's path, HTTP status or error (a timeout or a network error), timing and content-type result, the number of failed checks and the UTC time", 'โดยระบุพาธ สถานะ HTTP หรือข้อผิดพลาดของแต่ละรายการที่ล้มเหลว (เวลาหมดหรือข้อผิดพลาดของเครือข่าย) เวลาที่ใช้ ผลประเภทเนื้อหา จำนวนรายการที่ล้มเหลว และเวลา UTC');
  both('no visitor data is in either mail', 'อีเมลทั้งสองแบบไม่มีข้อมูลของผู้เข้าชม');
  const lines = composeAlert([{ path: '/x', status: 503, ms: 4, typeOk: false, ok: false }], now).text.split('\n');
  assert.deepEqual(lines, [`1 of 1 page checks failed at ${now.toISOString()} (UTC).`, '/x: HTTP 503, 4 ms, content type not text/html', '',
    'The probe details above contain only the paths, the HTTP status or error, the timings and the content-type result; no response body or response header is included.']);

  both('A subscriber store is built and switched off: while it is switched off, no address can be stored, and no mail goes to a subscriber in this build.', 'ระบบเก็บผู้สมัครรับข่าวสารถูกสร้างไว้แต่ปิดอยู่ ขณะที่ปิด ไม่มีที่อยู่ใดถูกเก็บ และในเว็บไซต์รุ่นนี้ไม่มีอีเมลส่งถึงผู้สมัคร');
  assert.doesNotMatch(read('wrangler.jsonc'), /"SUBSCRIBE"|"SUBSCRIBERS"/, 'the settings leave the store off');
  const form = () => ({ method: 'POST', body: new URLSearchParams({ email: 'a@example.test' }) });
  const SUBSCRIBERS = store(), before = mails.length;
  const off = await ask('/subscribe', { SUBSCRIBERS, EMAIL }, form());
  assert.deepEqual([off.status, SUBSCRIBERS.m.size], [404, 0], 'switched off');
  const on = await ask('/subscribe', { SUBSCRIBERS, EMAIL, SUBSCRIBE: 'on' }, form());
  assert.deepEqual([on.status, SUBSCRIBERS.m.size, mails.length - before], [200, 1, 0], 'switched on: stored, and no mail');
});

test('browser storage, the visit counter and invocation logs: the notice, the page script and the settings agree', () => {
  const privacy = flatText('PRIVACY.md');
  const kept = "The site itself writes nothing to your browser's storage and sets no cookie.";
  const counts = 'The site uses Cloudflare Web Analytics, which counts visits without cookies and without browser storage.';
  says('PRIVACY.md', privacy, kept);
  says('the privacy page', page('The site itself writes nothing').en, kept);
  says('the Thai privacy page', page('The site itself writes nothing').th, 'ตัวเว็บไซต์เองไม่เขียนสิ่งใดลงในที่เก็บข้อมูลของเบราว์เซอร์ของคุณ และไม่ตั้งคุกกี้');
  const measured = page('Measured on 2026-11-18: in web/');
  says('the privacy page, the measurement', measured.en, 'no page sets a cookie');
  says('the Thai privacy page, the measurement', measured.th, 'ไม่มีหน้าใดตั้งคุกกี้');
  says('PRIVACY.md', privacy, counts);
  says('the privacy page', page('Analytics.').en, counts);
  says('the Thai privacy page', page('Analytics.').th, 'เว็บไซต์ใช้ Cloudflare Web Analytics ซึ่งนับการเข้าชมโดยไม่ใช้คุกกี้และไม่เก็บข้อมูลในเบราว์เซอร์');
  says('en shared.page.note', TEXT.en['shared.page.note'], 'this site stores nothing in your browser');
  says('th shared.page.note', TEXT.th['shared.page.note'], 'เว็บไซต์ไม่เก็บข้อมูลใดไว้ในเบราว์เซอร์ของคุณ');
  says('en subprocessors.row1.data', TEXT.en['subprocessors.row1.data'], 'Cloudflare Web Analytics, which counts visits without cookies and without browser storage');
  says('th subprocessors.row1.data', TEXT.th['subprocessors.row1.data'], 'Cloudflare Web Analytics ซึ่งนับการเข้าชมโดยไม่ใช้คุกกี้และไม่เก็บข้อมูลในเบราว์เซอร์');
  const writes = [...read('scripts/lib/legal-render.mjs').matchAll(/(?:local|session)Storage\.\w+\([^)]*\)|document\.cookie\s*=|indexedDB/g)].map(m => m[0]);
  assert.deepEqual(writes, ["localStorage.removeItem('kolwen-lang')"], 'the page script only removes the old key');
  const policy = found('web/_headers', read('web/_headers'), /\n {2}Content-Security-Policy: ([^\n]*)/)[1];
  says('web/_headers', policy, "script-src 'self' https://static.cloudflareinsights.com/beacon.min.js/ ");
  says('PRIVACY.md', privacy, 'Invocation logs are switched off');
  says('governance/logging.md', flatText('governance/logging.md'), 'Invocation logs are switched off');
  assert.deepEqual(read('wrangler.jsonc').match(/"invocation_logs": \w+/g), ['"invocation_logs": false']);
});

test('the periods of the credit are one in the Terms, on the refund and pricing pages and on the credit page, in both languages', () => {
  const refundRow = REFUND_ROWS.find(r => r.en?.includes('buying credit with money'));
  assert.ok(refundRow, 'the refund page has its row on credit');
  const refundNote = REFUND_ROWS.find(r => r.en?.includes("Paddle's refund policy and the"));
  assert.ok(refundNote, "the refund page has its row on Paddle's policy");
  const terms = { en: ['**When credit expires.**', '**Credit you bought with money: a refund you ask for.**', '**Credit you bought with money: a refund Kolwen owes.**'], th: ['**เครดิตหมดอายุเมื่อใด**', '**เครดิตที่คุณซื้อด้วยเงิน: การคืนเงินที่คุณขอ**', '**เครดิตที่คุณซื้อด้วยเงิน: การคืนเงินที่ Kolwen ต้องจ่าย**'] };
  // Each period: the sentence that carries it, and every place that gives it.
  const periods = {
    'months until credit expires': {
      en: /(?:expires?|expiry)\b[^.]*?\b(\d+) months after/g, th: /หมดอายุเมื่อครบ (\d+) เดือน/g,
      places: ['terms:0', 'pricing.buy.credits', 'topup.review.expiry', 'topup.terms.s3'],
    },
    'days to ask for a refund': {
      en: /(\d+)-day refund|[Ww]ithin (\d+) days|[Yy]ou have (\d+) days from buying|no (\d+)-day limit|After (\d+) days unused/g, th: /ภายใน (\d+) วัน|ไม่มีกำหนด (\d+) วัน|หลัง (\d+) วันเครดิต/g,
      places: ['terms:1', 'terms:2', 'refund', 'refund-note', 'pricing.buy.credits', 'topup.terms.s7', 'topup.eu.line'],
    },
    'days of warning before expiry': {
      en: /(\d+) days and (\d+) days before/g, th: /ล่วงหน้า (\d+) วันและ (\d+) วันก่อน|เตือนก่อนเครดิตหมดอายุ (\d+) วันและ (\d+) วัน/g,
      places: ['terms:0', 'pricing.buy.credits', 'topup.terms.s3'],
    },
  };
  const where = (place, lang) => place.startsWith('terms:') ? `TERMS.md ${terms[lang][+place.slice(6)]}` : place.startsWith('refund') ? `scripts/lib/legal-page-text.mjs REFUND_ROWS (${lang})` : `web-src/i18n/${lang}.json ${place}`;
  for (const [period, p] of Object.entries(periods)) {
    const given = new Map();
    for (const lang of LANGS) {
      for (const place of p.places) {
        const text = place.startsWith('terms:') ? lineOf('TERMS.md', terms[lang][+place.slice(6)]) : place === 'refund' ? refundRow[lang] : place === 'refund-note' ? refundNote[lang] : TEXT[lang][place];
        const figures = [...(text ?? '').matchAll(p[lang])].map(m => m.slice(1).filter(Boolean).join('/'));
        assert.ok(figures.length > 0, `${where(place, lang)} no longer gives the ${period}`);
        for (const f of figures) given.set(f, [...(given.get(f) ?? []), where(place, lang)]);
      }
    }
    assert.equal(given.size, 1, `one figure for the ${period}: ${JSON.stringify([...given])}`);
  }
});

test('a pack\'s last day: the draft sentences on a moved day stand in the Terms and, for the warning mail, in every place that names 30 and 7 days, and the pricing page promises no mail about a day it does not say can move', () => {
  const moved = { en: "If, before a pack has expired, you ask for a refund of it in your account or by email, or we ask for a refund of its payment or hear of a chargeback of it, its last day moves later for the whole pack: for your request, by the time from when you ask until it has been answered in full (where we pass any of it on to Paddle, it is not answered until we have recorded how the last of that ended); for a refund we ask for, by the time until we have recorded how it ended; for a chargeback, by the time until we hear how it ended; time that any of these share counts once, and for a chargeback whose end we never hear, the time stops at a limit. A pause of billing and use while we check our records also moves the last day: when the pause ends, we add its length. Your account shows the day as it then stands.", th: "หากก่อนแพ็กหมดอายุ คุณขอคืนเงินของแพ็กนั้นในบัญชีของคุณหรือทางอีเมล หรือเรายื่นคำขอคืนเงินของการชำระเงินสำหรับแพ็กนั้น หรือได้รับแจ้ง chargeback (ขอเงินคืนผ่านธนาคารผู้ออกบัตร) ของการชำระเงินนั้น วันสุดท้ายของทั้งแพ็กจะเลื่อนออกไป กรณีคุณขอ เท่ากับเวลาตั้งแต่คุณขอจนกว่าคำขอนั้นจะได้คำตอบครบทั้งหมด (ถ้าเราส่งคำขอนั้นต่อให้ Paddle ไม่ว่าทั้งหมดหรือบางส่วน ถือว่ายังไม่ได้คำตอบจนกว่าเราจะบันทึกผลของส่วนสุดท้ายที่ส่งไป) กรณีเรายื่นคำขอคืนเงิน เท่ากับเวลาตั้งแต่นั้นจนกว่าเราจะบันทึกผล กรณี chargeback เท่ากับเวลาตั้งแต่นั้นจนกว่าเราจะทราบผล ช่วงเวลาที่ซ้อนกันของกรณีเหล่านี้นับครั้งเดียว ส่วน chargeback ที่เราไม่ได้ทราบผลเลย จะหยุดนับเวลาเมื่อถึงเพดาน การหยุดคิดเงินและการใช้งานชั่วคราวระหว่างที่เราตรวจสอบบันทึกของเรา ก็ทำให้วันสุดท้ายเลื่อนด้วย เมื่อการหยุดสิ้นสุด เราจะบวกระยะเวลาที่หยุดเข้าไป บัญชีของคุณแสดงวันสุดท้ายตามที่เป็นอยู่ในขณะนั้น" };
  const late = { en: "; where a day that moved leaves less time than that, we email you when it stops moving.", th: "หากวันสุดท้ายเลื่อนแล้วเหลือเวลาน้อยกว่านั้น เราจะส่งอีเมลแจ้งเมื่อวันนั้นหยุดเลื่อน" };
  const movedDay = { en: 'a day that moved', th: 'วันสุดท้ายเลื่อน' };
  const heading = { en: '**When credit expires.**', th: '**เครดิตหมดอายุเมื่อใด**' };
  for (const lang of LANGS) {
    const terms = lineOf('TERMS.md', heading[lang]);
    says('TERMS.md ' + heading[lang], terms, moved[lang]);
    says('TERMS.md ' + heading[lang], terms, late[lang]);
    says(lang + ' topup.terms.s3', TEXT[lang]['topup.terms.s3'], late[lang]);
    says(lang + ' topup.terms.s3', TEXT[lang]['topup.terms.s3'], movedDay[lang]);
    const pricing = TEXT[lang]['pricing.buy.credits'];
    assert.ok(pricing.includes(moved[lang]) || !pricing.includes(movedDay[lang]), lang + ' pricing.buy.credits speaks of a moved day and nowhere says that a day can move');
  }
});

test('the plans: the multiples are one everywhere they stand, and a year costs ten times the month', () => {
  const plans = ['Lite', 'Standard', 'Premium', 'Exclusive'];
  says('governance/OWNER-RULINGS.md', flatText('governance/OWNER-RULINGS.md'), 'a yearly price of ten times the monthly one');
  says('en pricing.plans.billing', TEXT.en['pricing.plans.billing'], 'pay for ten months, get twelve');
  says('th pricing.plans.billing', TEXT.th['pricing.plans.billing'], 'จ่ายสิบเดือน ได้ใช้สิบสองเดือน');
  says('en pricing.yearly.explain', TEXT.en['pricing.yearly.explain'], 'Yearly costs ten times the monthly price, so two months are not charged.');
  says('th pricing.yearly.explain', TEXT.th['pricing.yearly.explain'], 'รายปีมีราคาสิบเท่าของราคารายเดือน จึงไม่คิดเงินสองเดือน');
  // The sentence on the year, built from the monthly price; only Lite repeats the price before "twelve months".
  const yearly = {
    en: (plan, y, m, two, twelve) => `${plan}: ${y} a year, where two months at ${m} is ${two} and twelve months(?: at ${m})? is ${twelve}\\.(?!\\d)`,
    th: (plan, y, m, two, twelve) => `${plan}: ${y} ต่อปี สองเดือนที่ ${m} เท่ากับ ${two} และสิบสองเดือน(?:ที่ ${m} )?เท่ากับ ${twelve}(?![\\d,.])`,
  };
  const shown = c => reEscape('$' + (c / 100).toLocaleString('en-US'));
  const prices = {};
  for (const lang of LANGS) {
    const T = TEXT[lang], at = k => `web-src/i18n/${lang}.json ${k}`;
    const dollars = (k) => {
      const figures = [...found(at(k), T[k], /.*/)[0].matchAll(DOLLARS)];
      assert.equal(figures.length, 1, `${at(k)}: one amount`);
      return cents(figures[0][1], at(k));
    };
    for (const plan of plans) {
      const k = `pricing.${plan.toLowerCase()}`, month = dollars(`${k}.price-monthly`), year = dollars(`${k}.price-yearly`);
      assert.equal(year, month * 10, `${at(k + '.price-yearly')}: the year is ten times ${k}.price-monthly`);
      (prices[plan] ??= {})[lang] = [month, year];
      found(at('pricing.yearly.explain'), T['pricing.yearly.explain'], new RegExp(yearly[lang](plan, shown(year), shown(month), shown(month * 2), shown(month * 12))));

      const multiple = reEscape(found(at(`pricing.multiple.${plan.toLowerCase()}`), T[`pricing.multiple.${plan.toLowerCase()}`], /[\d.]+/)[0]);
      found(at(`${k}.quota`), T[`${k}.quota`], new RegExp(`(?<![\\d.])${multiple}(?:x| เท่า)`));
      found(at('pricing.setting.axis'), T['pricing.setting.axis'], new RegExp(`${plan}(?: carries| ได้)? ${multiple}(?:x| เท่า)`));
    }
  }
  for (const plan of plans) assert.deepEqual(prices[plan].th, prices[plan].en, `web-src/i18n/th.json and en.json pricing.${plan.toLowerCase()}.price-monthly and price-yearly: the same prices in both languages (cents)`);
});

test('the veto days are one in legal/README.md, in the check and in what the check answers', () => {
  const readme = flatText('legal/README.md'), day = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
  says('legal/README.md', readme, `for ${VETO_DAYS} calendar days after the crossing`);
  says('legal/README.md', readme, `inside the ${VETO_DAYS} days after \`crossedOn\``);
  const veto = n => validateState({ schema: 1, sellerType: 'natural-person', incorporated: { on: null }, directMarketingRegistered: { on: null }, revenueThreshold: { crossedOn: day(0), vetoedOn: day(n) } });
  assert.deepEqual(veto(VETO_DAYS), [], 'the last day counts');
  assert.match(veto(VETO_DAYS + 1).join('\n'), new RegExp(`within ${VETO_DAYS} calendar days after crossedOn`));
});

test('the published versions are named alike in SECURITY.md and web/llms.txt, and no package is behind them', () => {
  const npm = JSON.parse(read('npm/package.json')).version;
  const pypi = found('py/pyproject.toml', read('py/pyproject.toml'), /^version = "([^"]+)"/m)[1];
  const [onPypi, onNpm] = flatText('SECURITY.md').split('On npm, the first upload');
  // What is published is what SECURITY.md says was published. A package may be ahead of it (not published yet), never behind it.
  // No registry is asked (no network), so a release that is done and not yet written into SECURITY.md and web/llms.txt is not seen here.
  const order = (a, b) => { const [x, y] = [a, b].map(v => v.split('.').map(Number)); return Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] || 0) - (y[i] || 0)).find(d => d) ?? 0; };
  const newest = (where, text) => {
    const all = [...(text ?? '').matchAll(/`kolwen` (\d+(?:\.\d+)*) was published by the workflow/g)].map(m => m[1]);
    assert.ok(all.length > 0, `${where} no longer says which version was published`);
    return all.sort(order).at(-1);
  };
  const out = { PyPI: newest('SECURITY.md, PyPI', onPypi), npm: newest('SECURITY.md, npm', onNpm) };
  for (const [registry, file, packaged] of [['PyPI', 'py/pyproject.toml', pypi], ['npm', 'npm/package.json', npm]]) {
    assert.match(packaged, /^\d+\.\d+\.\d+$/, `${file} has the version ${packaged}, which is not three plain numbers with points`);
    assert.ok(order(out[registry], packaged) <= 0, `SECURITY.md says ${out[registry]} was published on ${registry}, and ${file} is only at ${packaged}`);
  }
  says('web/llms.txt', read('web/llms.txt'), `(kolwen ${out.PyPI} on PyPI, kolwen ${out.npm} on npm)`);
  says('py/src/kolwen/__init__.py', read('py/src/kolwen/__init__.py'), `__version__ = "${pypi}"`);
});

test('every address the site, the Terms, the Privacy notice or the security policy publishes has its row in the table of addresses', () => {
  const pages = readdirSync(new URL('../web/', import.meta.url), { recursive: true }).map(f => 'web/' + f.replaceAll('\\', '/')).filter(f => f.endsWith('.html'));
  assert.ok(pages.length > 1, 'no page read');
  const published = addressesIn([...pages, 'TERMS.md', 'PRIVACY.md', 'SECURITY.md'].map(read).join('\n'));
  assert.ok(published.length > 1, 'no address read');
  const rows = read('governance/addresses.md').split('\n').map(l => /^\| `([^`\s]+@kolwen\.com)` \|/i.exec(l)?.[1].toLowerCase());
  assert.deepEqual(published.filter(a => !rows.includes(a)), [], 'published and without a row in governance/addresses.md');
});

// The Terms say that credits a counted use has cost are used before the month's line is taken. That may be shown only when the buyer can see the running use on a page of the account, and no such page exists yet.
// A page is read as it is shown: the attribute on a real element, and its text with the comments and the draft blocks taken out and the references decoded.
const showsRunningUse = html => htmlTokens(html).some(t => !t.closing && Boolean(t.attrs?.has('data-running-use')));
// Comments are cut from "<!--" to the next "-->": the malformed "<!-->", which a browser ends at once, is not read as a browser reads it, and no page holds one.
const finishedText = html => decodeEntities(html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<div class="draft"[\s\S]*?<\/div>/g, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ');

test('what a page shows is read as elements and text, not as words of its source', () => {
  assert.equal(showsRunningUse('<p data-running-use>x</p>'), true);
  for (const html of ['<p>write data-running-use here</p>', '<!-- <p data-running-use> -->', '<p title="a data-running-use b">x</p>']) assert.equal(showsRunningUse(html), false, html);
  assert.ok(finishedText('<p>c&#111;st</p>').includes('cost'), 'a character reference is the character');
  assert.ok(finishedText('<!-- <div class="draft"> --><p>shown</p><div></div>').includes('shown'), 'a draft tag in a comment hides nothing');
  assert.ok(!finishedText('<div class="draft"><p>held</p></div>').includes('held'));
});

test('counted use as used credit: the passage keeps its mark until a page of the account shows the running use', () => {
  const must = 'first web/account.html (Thai: web/th/account.html) must show the running use, in an element marked data-running-use';
  const passage = { en: ['Credits that your counted use has already cost', '[pending legal review] '], th: ['เครดิตที่เป็นค่าใช้งานซึ่งนับไว้แล้ว', '> [รอที่ปรึกษากฎหมาย] '] };
  const pages = readdirSync(new URL('../web/', import.meta.url), { recursive: true }).map(f => String(f).replace(/\\/g, '/')).filter(f => f.endsWith('.html'));
  assert.ok(pages.includes('terms.html') && pages.includes('th/terms.html'), 'the pages under web/ were not read');
  // Watched: the first words of the passage in each language. Its later sentences, or the same thing said in other words, are not.
  const shows = f => pages.includes(f) && showsRunningUse(read('web/' + f));
  for (const lang of LANGS) {
    if (shows(lang === 'en' ? 'account.html' : 'th/account.html')) continue;
    const [words, mark] = passage[lang];
    assert.ok(lineOf('TERMS.md', words).startsWith(mark + words), `TERMS.md: the ${lang} passage on counted use stands without its mark; ${must}`);
    for (const f of pages) {
      // what stands in a draft block is shown as a draft; the rest of a page is finished text
      const finished = finishedText(read('web/' + f));
      assert.ok(!finished.includes(words), `web/${f} shows the ${lang} passage on counted use as finished text; ${must}`);
    }
  }
});

test('the 14 days by where you live: the Terms, /refund, /pricing, the credit page, its line and the list name the same places, in both languages', () => {
  const places = { en: 'the European Union, another state of the European Economic Area or the United Kingdom', th: 'สหภาพยุโรป รัฐอื่นในเขตเศรษฐกิจยุโรป หรือสหราชอาณาจักร' };
  const sentence = { en: /[Ii]f you live in (.+?),? you have \d+ days from buying(?: credit| a pack| it)? to ask for a full refund/, th: /หากคุณอาศัยอยู่ใน(.+?) (?:ภายใน \d+ วัน )?คุณ/ };
  const days = { en: /you have (\d+) days from buying/, th: /ภายใน (\d+) วัน/ };
  const unless = { en: 'unless at the checkout you asked us to start at once', th: 'เว้นแต่ตอนชำระเงินคุณได้ขอให้เราเริ่ม' };
  const full = { en: 'a full refund', th: 'เต็มจำนวน' };
  const tax = { en: 'tax included', th: 'รวมภาษี' };
  // the one form that stands for "used credit is included"
  const used = { en: ['including the credit you have used'], th: ['รวมถึงเครดิตส่วนที่ใช้ไปแล้ว'] };
  const known = { en: 'and acknowledged that you then lose the refund of what you use', th: 'และรับทราบว่าจะไม่ได้เงินคืนสำหรับส่วนที่ใช้ไป' };
  const bullet = { en: '**Credit you bought with money: a refund you ask for.**', th: '**เครดิตที่คุณซื้อด้วยเงิน: การคืนเงินที่คุณขอ**' };
  const given = new Set();
  for (const lang of LANGS) {
    const texts = {
      'TERMS.md': lineOf('TERMS.md', bullet[lang]),
      'the refund page (scripts/lib/legal-page-text.mjs)': REFUND_ROWS.find(r => r[lang]?.includes(places[lang].slice(0, 12)) && sentence[lang].test(r[lang]))?.[lang],
      [lang + ' pricing.buy.credits']: TEXT[lang]['pricing.buy.credits'],
      [lang + ' topup.terms.s7']: TEXT[lang]['topup.terms.s7'],
      [lang + ' topup.eu.line']: TEXT[lang]['topup.eu.line'],
    };
    for (const [where, text] of Object.entries(texts)) {
      const at = found(where, text, sentence[lang]);
      assert.equal(at[1], places[lang], `${named(where)} names other places`);
      const after = text.slice(at.index);
      given.add(found(where, after, days[lang])[1]);
      // the line under the pay button is the short form: it carries no "unless" clause
      if (where.endsWith('topup.eu.line')) { says(where, after, full[lang]); continue; }
      says(where, after, unless[lang]);
      says(where, after, known[lang]);
      const exception = after.slice(0, after.indexOf(known[lang]));
      says(where, exception, full[lang]);
      says(where, exception, tax[lang]);
      assert.ok(used[lang].some(w => exception.includes(w)), `${named(where)} no longer says that used credit is included`);
    }
  }
  assert.deepEqual([...given], ['14'], 'one count of days in every text');
  assert.equal(EU_LINE_COUNTRIES.join(' '), 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB GF GP MQ RE YT MF AX', 'scripts/lib/amount-picker.mjs: the list of the line');
});

test('one payment, one pack: the credit page says it in both languages, and what the page sends holds one choice and no quantity', () => {
  const said = { en: 'Each payment buys one credit pack. To get two packs, pay twice.', th: 'การชำระเงินหนึ่งครั้งซื้อเครดิตได้หนึ่งแพ็ก ถ้าต้องการสองแพ็ก ให้ชำระสองครั้ง' };
  for (const lang of ['en', 'th']) {
    const html = renderPicker({ copy: TEXT[lang] });
    says(lang + ' credit page', html, '<p>' + said[lang] + '</p>');
    // one choice of one pack: radios of one name, and no field that could count or list
    const inputs = [...html.matchAll(/<input [^>]*>/g)].map(m => m[0]).filter(i => !i.includes('name="postal_code"'));
    assert.equal(inputs.length, PACKS.length, lang);
    for (const i of inputs) assert.match(i, /^<input type="radio" name="amount" /, lang);
  }
  const script = pickerScriptHtml({ copy: TEXT.en });
  // the order is one quote, and the quote is asked for one pack's price
  assert.deepEqual(script.match(/startCheckout\(\{[^}]*\}\)/g).filter(c => c.includes(':')), ['startCheckout({ orderId: orderId, quoteId: current.quote_id })']);
  assert.doesNotMatch(script, /quantity|line_items|\bqty\b/);
});

test('a refund of the unused part includes the tax paid on that part: the Terms, /refund, /pricing and the credit page, in both languages', () => {
  const price = { en: /at the price you paid(?: for (?:it|them))?/g, th: /ตามราคาที่(?:คุณ)?จ่าย/g };
  const tax = { en: /^, including the tax paid on that part/, th: /^(?: สำหรับ\S+)? รวมภาษีที่จ่ายสำหรับส่วนนั้น/ };
  const bullets = { en: ['**Credit you bought with money: a refund you ask for.**', '**Credit you bought with money: a refund Kolwen owes.**'], th: ['**เครดิตที่คุณซื้อด้วยเงิน: การคืนเงินที่คุณขอ**', '**เครดิตที่คุณซื้อด้วยเงิน: การคืนเงินที่ Kolwen ต้องจ่าย**'] };
  const row = REFUND_ROWS.find(r => r.en?.includes('at the price you paid'));
  assert.ok(row, 'the refund page has its row on credit');
  for (const lang of LANGS) {
    const texts = {
      ...Object.fromEntries(bullets[lang].map(b => ['TERMS.md ' + b, lineOf('TERMS.md', b)])),
      ['the refund page (scripts/lib/legal-page-text.mjs ' + lang + ')']: row[lang],
      [lang + ' pricing.buy.credits']: TEXT[lang]['pricing.buy.credits'],
      [lang + ' topup.terms.s7']: TEXT[lang]['topup.terms.s7'],
    };
    for (const [where, text] of Object.entries(texts)) {
      const at = [...text.matchAll(price[lang])];
      // the refund page and the price page name the price twice: the refund asked for, and the refund owed
      const times = where.includes('the refund page') || where.endsWith('pricing.buy.credits') ? 2 : 1;
      assert.ok(at.length >= times, `${named(where)} no longer gives the price a refund is paid at in ${times} place(s)`);
      for (const m of at) assert.match(text.slice(m.index + m[0].length), tax[lang], `${named(where)} gives the price paid without the tax paid on that part`);
    }
  }
});

test('a dark refund row is kept in the source and stands on no page', () => {
  const rows = REFUND_ROWS.filter(r => r.dark);
  assert.ok(rows.length, 'no dark row left: this test holds nothing');
  const pages = readdirSync(new URL('../web/', import.meta.url), { recursive: true }).map(String).filter(f => f.endsWith('.html'));
  for (const r of rows) for (const lang of LANGS) for (const f of pages) assert.ok(!read('web/' + f.replace(/\\/g, '/')).includes(r[lang].slice(-40)), `web/${f} shows refund row ${r.id}`);
});

test('the design note of the credit page says which notice changes the confirm button, what a code beside a quote does and what takes a message away, as the page has it', async () => {
  const file = 'docs/AMOUNT-PICKER.md', asked = { amount_minor: 2000, currency: 'USD', country: 'TH', postal_code: null };
  const whole = { quote_id: 'q', ...asked, credits: PACKS[0].credits, tax_minor: 140, total_minor: 2140, place_known: true };
  assert.ok(readQuote(whole, asked), 'the quote is whole');
  // The page: the codes it knows, from its own list; a stop among them wins over a whole quote; one notice of two changes the button; a stop empties the message.
  const known = found('getQuote', getQuote.toString(), /\[((?:'\w+'(?:, )?)+)\]\.indexOf\(body\.code\)/)[1].match(/\w+/g);
  const stops = known.filter(c => c.startsWith('payment_'));
  assert.ok(stops.length > 0 && stops.length < known.length, 'the page knows stops and places');
  for (const code of stops) assert.deepEqual(await getQuote(asked, async () => new Response(JSON.stringify({ ...whole, code }))), { code }, 'a stop beside a whole quote');
  const script = pickerScriptHtml({ copy: TEXT.en });
  says('the page script', script, 'if (current.notice === "payment_booking") {');
  assert.match(script, /function showStop\(code\) \{[^}]*\btellBack\(\[\]\);/, 'a stop takes the message of a closed review away');
  // The note: every line that is wrong is named at once.
  const wrong = [];
  const holds = (start, words, why) => { if (!lineOf(file, start).includes(words)) wrong.push(`${start} ... : ${why}`); };
  for (const start of ['| Review shown |', '- Confirm button: **"Confirm"**', '- The confirm button (its word is "Confirm"']) holds(start, 'hile the `payment_booking` notice stands', 'beside payment_open the button keeps "Confirm"');
  holds('- A repeat of a held Enter or Space', 'it stays until the next Continue or a stop on a payment', 'a stop takes the message away too');
  holds('- An answer has one of two shapes', '`code` is read as the paragraph on a stop says', 'a code beside a quote is read');
  if (/a `code` among them, is not read/.test(lineOf(file, '- An answer has one of two shapes'))) wrong.push('- An answer has one of two shapes ... : it also says that a code beside a quote is not read');
  holds('- A repeat of a held Enter or Space', 'A change of the choice', 'a change of the choice puts other words in the message\'s place');
  for (const code of known) holds('- A refusal is `{ "code"', '`' + code + '`', `the page knows ${code}`);
  assert.deepEqual(wrong, [], file + ' says what the page does not do');
});

test('what the draft sentences of the credit page promise is on the list of what is built before the page switch is turned on', () => {
  const item = lineOf('docs/AMOUNT-PICKER.md', '6. **The draft sentences.**');
  // Each promise: its key, its words on the page, and its words on the list. A row whose words the page no longer has is named; a promise new to the page is not found here.
  const promises = [
    ['topup.terms.s3', 'Your account shows the expiry date', 'the account shows the expiry date'],
    ['topup.terms.s3', 'We email you 30 days and 7 days', 'the two emails before expiry are sent, at 30 days and at 7 days'],
    ['topup.terms.s3', 'we email you when it stops moving', 'one more is sent when a day that moved stops moving'],
    ['topup.terms.s3', 'The credits closest to expiry are used first', 'the credits closest to expiry are used first'],
    ['topup.terms.s7', 'Refunded credits are removed from your balance', 'refunded credits are removed from the balance'],
    ['topup.terms.floor', 'Your balance never goes below zero', 'the balance never goes below zero'],
    ['topup.terms.counted-use', 'We show you what we counted', 'what was counted is shown'],
    ['topup.terms.chargeback', 'we remove the unused credits', 'charged-back pack are removed'],
  ];
  const reworded = promises.filter(([key, said]) => !TEXT.en[key].includes(said)).map(([key, said]) => `${key} no longer says "${said}": give its row the page's new words`);
  const unlisted = promises.filter(([, , listed]) => !item.includes(listed)).map(([key, said]) => `${key} promises "${said}", and it is not on the list`);
  assert.deepEqual([...reworded, ...unlisted], []);
});

test('the draft money sentences of the Terms stand, in both languages, and the page that gives the same rule says it too', () => {
  const terms = flatText('TERMS.md');
  // Each rule: its words in the Terms, and where a page says it too, the key and the words there. A rule with no Thai here has its English held only.
  const rules = [
    ['the price in force', 'A request is charged at the price in force when the request starts, even if the price changes before it ends.', 'คำขอแต่ละรายการคิดตามราคาที่ใช้อยู่ตอนที่คำขอนั้นเริ่ม แม้ราคาจะเปลี่ยนก่อนคำขอนั้นจบ', 'topup.terms.estimate'],
    ['the balance', 'Your credit balance never goes below zero.', 'ยอดเครดิตคงเหลือของคุณไม่มีวันติดลบ', 'topup.terms.floor', 'Your balance never goes below zero: if a request uses more than you have, the extra is our cost, and nothing is taken from your next purchase.', 'ยอดคงเหลือของคุณไม่มีวันติดลบ ถ้าคำขอใดใช้เกินยอดที่มี ส่วนที่เกินเป็นค่าใช้จ่ายของเรา และเราไม่หักจากการซื้อครั้งถัดไป'],
    ['counted use', "Credits that your counted use has already cost are used, even before that month's line is taken.", 'เครดิตที่เป็นค่าใช้งานซึ่งนับไว้แล้ว ถือว่าใช้แล้ว แม้ยังไม่ได้หักเป็นรายการประจำเดือน', 'topup.terms.counted-use', "this month's use that we have counted but not yet charged counts as used", 'การใช้ของเดือนนี้ที่เรานับแล้วแต่ยังไม่ได้หัก ถือว่าใช้แล้ว'],
    ['the tax in a refund you ask for', 'you can ask for a refund of the part you have not used, at the price you paid for it, including the tax paid on that part.', 'คุณขอคืนเงินส่วนที่ยังไม่ได้ใช้ได้ ตามราคาที่คุณจ่าย รวมภาษีที่จ่ายสำหรับส่วนนั้น', 'topup.terms.s7', 'at the price you paid for them, including the tax paid on that part.', 'ตามราคาที่คุณจ่าย รวมภาษีที่จ่ายสำหรับส่วนนั้น'],
    ['the tax in a refund Kolwen owes', 'Kolwen refunds the part you have not used, at the price you paid, including the tax paid on that part, when Kolwen closes your account', 'Kolwen คืนเงินส่วนที่ยังไม่ได้ใช้ ตามราคาที่คุณจ่าย รวมภาษีที่จ่ายสำหรับส่วนนั้น เมื่อ Kolwen ปิดบัญชีของคุณ'],
    ['when a refund is owed', 'when Kolwen closes your account, ends the contract when you are not at fault or shuts the service down', 'เมื่อ Kolwen ปิดบัญชีของคุณ ยุติสัญญาโดยที่คุณไม่ได้เป็นฝ่ายผิด หรือปิดบริการ', 'pricing.buy.credits'],
    ['the whole payment', 'it is everything you paid for that credit, tax included, less anything already returned to you from it, by refund or by chargeback.', null],
    ['a credit paid back', 'A credit that a refund of that payment has paid back is never recorded as owed, whether you had used it or not', null],
    ['the pause', 'Apart from that, we may pause billing and use while we check our records.', null],
  ];
  for (const [rule, en, th, key, enPage = en, thPage = th] of rules) {
    says('TERMS.md, ' + rule, terms, en);
    if (th) says('TERMS.md, ' + rule + ', in Thai', terms, th);
    if (key) { says('en ' + key, TEXT.en[key], enPage); says('th ' + key, TEXT.th[key], thPage); }
  }
  for (const key of ['pricing.tax-note', 'pricing.faq.tax-a', 'pricing.setting.tax']) { says('en ' + key, TEXT.en[key], 'US prices in US dollars, before tax'); says('th ' + key, TEXT.th[key], 'ดอลลาร์สหรัฐ ก่อนภาษี'); }
  for (const key of ['pricing.faq.tax-a', 'pricing.setting.regional']) { says('en ' + key, TEXT.en[key], 'A credit pack costs the same in US dollars in every country where we sell it, before tax.'); says('th ' + key, TEXT.th[key], 'แพ็กเครดิตมีราคาเป็นดอลลาร์สหรัฐเท่ากันทุกประเทศที่เราขาย ก่อนภาษี'); }
  says('en pricing.faq.limit-a', TEXT.en['pricing.faq.limit-a'], 'usage allowance first, then the credits you hold');
  says('th pricing.faq.limit-a', TEXT.th['pricing.faq.limit-a'], 'แล้วจึงใช้เครดิตที่คุณมีอยู่');
});

// Promises about time, money and visitor data that stand in more than one place: each row names a promise and the places it holds to it. A figure moved in a named place and a named passage that is gone both fail.
// A figure as written, in digits or in a word this file knows. Another word is named as unknown, never read as another figure.
const WORDS = { one: '1', seven: '7', หนึ่ง: '1' };
const figure = (word, where) => /^\d+$/.test(word) ? word : WORDS[word] ?? assert.fail(`${named(where)} gives a number as "${word}", a word this test does not know: add it to WORDS`);

test('a figure promised in more than one place is one figure in all of them', () => {
  const P = 'PRIVACY.md', T = 'TERMS.md', S = 'SECURITY.md', A = 'governance/addresses.md', I = 'governance/incident-response.md';
  const papers = ['governance/person-requests.md', 'governance/retention-deletion.md', A];
  const text = where => /^(en|th) /.test(where) ? TEXT[where.slice(0, 2)][where.slice(3)] : read(where).replace(/\s+/g, ' ');
  const rows = [
    ['days to answer a request about personal data', [[P, /We answer within (\d+) days of receiving your request/g], [P, /เราตอบภายใน (\d+) วันนับจากวันที่ได้รับคำขอ/g], ...papers.map(f => [f, /"Your rights"[^;]{0,40} says within (\d+) days of receiving/g])]],
    ['calendar months to answer it at the latest', [[P, /never later than (\w+) calendar months? after/g], [P, /ไม่ช้ากว่า(หนึ่ง|\S+?)เดือนปฏิทิน/g], ...papers.map(f => [f, /never later than (\w+) calendar months? after/g])]],
    ['days evidence is kept after a matter closes', [[P, /until the matter is closed and (\d+) days after/g], [P, /จนกว่าเรื่องจะจบและต่ออีก (\d+) วัน/g], [T, /until the matter is closed and (\d+) days after/g], [T, /จนกว่าเรื่องจะจบและต่ออีก (\d+) วัน/g]]],
    ['days the Worker\'s own log lines are kept', [[P, /own log lines, are kept for (\w+) days by default/g], ['en subprocessors.row1.retention', /own log lines, are kept for (\w+) days by default/g], ['th subprocessors.row1.retention', /เก็บไว้ (\d+) วันตามค่าเริ่มต้น/g], [I, /Workers Free plan, (\w+) days at most/g], [I, /Observability \| kept (\w+) days at most/g]]],
    ['days of notice of a price rise', [[T, /at least \*\*(\d+) days' notice\*\*, by email/g], [T, /the day the (\d+) days' notice ends/g]]],
    ['days of notice of a changed term, a refund rule included', [[T, /Kolwen gives \*\*(\d+) days' notice\*\* of a material change/g], [T, /"Changes to these Terms" sets, (\d+) days by email/g], [T, /"Changes to these Terms" กำหนด คือ (\d+) วัน ทางอีเมล/g]]],
    ['days until a security report is acknowledged', [[S, /acknowledge a report within (\d+) days/g], [A, /acknowledged within (\d+) days/g]]],
    ['days until it is assessed', [[S, /send an assessment within (\d+) days/g], [A, /assessed within (\d+) days/g]]],
    ['days until it is disclosed at the latest', [[S, /at (\d+) days at most/g], [S, /still unfixed at (\d+) days/g], [S, /advisory at (\d+) days when no patch/g], [A, /disclosed at (\d+) days at most/g], ['governance/incident-response.md', /or at (\d+) days at most/g]]],
    ['months a browser feature has been everywhere', [['en accessibility.prereq', /for at least (\d+) months/g], ['th accessibility.prereq', /อย่างน้อย (\d+) เดือน/g]]],
  ];
  const held = {};
  for (const [promise, places] of rows) {
    const given = {};
    for (const [where, pattern] of places) {
      const figures = [...(text(where) ?? '').matchAll(pattern)].map(m => figure(m[1], where));
      assert.ok(figures.length > 0, `${named(where)} no longer gives the ${promise} (${pattern})`);
      for (const f of figures) (given[f] ??= []).push(named(where));
    }
    assert.equal(Object.keys(given).length, 1, `one figure for the ${promise}: ${JSON.stringify(given)}`);
    held[promise] = Object.keys(given)[0];
  }
  // Which limits start again after an absence is its own rule: the same set in both files, each one a limit that a step has.
  const steps = ['acknowledged', 'assessed', 'disclosed at the latest'].map(step => held[rows.find(([p]) => p.endsWith(step))[0]]);
  const [here, there] = [S, A].map(f => {
    // only the figures that count from the first day back, never another number in the sentence (the length of an absence)
    const counted = /\bthe (\d+(?: days?|-day)?(?: limits?)?(?:(?:,? and |, )(?:the )?\d+(?: days?|-day)?(?: limits?)?)*) count from the first day back/.exec(text(f))?.[1] ?? '';
    const days = (counted.match(/\d+/g) ?? []).sort((a, b) => a - b);
    assert.ok(days.length > 0, `${f} no longer says which limits start again after an absence`);
    return days;
  });
  assert.deepEqual(there, here, `the limits that start again after an absence are one set in ${S} and ${A}`);
  for (const d of here) assert.ok(steps.includes(d), `${d} days count from the first day back, and no step has that limit`);
});

// A rule without a figure: the sentence that carries it, in every place that gives it. A place that says something else fails by its name.
test('a rule given in more than one place, or in two languages, stands in all of them', () => {
  const at = where => /^(en|th) /.test(where) ? TEXT[where.slice(0, 2)][where.slice(3)] : read(where).replace(/^> ?/gm, '').replace(/\s+/g, ' ');
  const T = 'TERMS.md', P = 'PRIVACY.md';
  const rules = [
    ['We tell you when we pause, and why.', [T]],
    ['เราจะแจ้งให้คุณทราบเมื่อเราหยุด พร้อมเหตุผล', [T]],
    ['cannot be moved to anyone else', [T, 'en pricing.buy.credits']],
    ['Credits are never resold or transferred, with or without that authorisation.', [T]],
    ['ส่วนเครดิตขายต่อหรือโอนไม่ได้ ไม่ว่าจะได้รับอนุญาตเช่นนั้นหรือไม่', [T]],
    ['first the credit that has an expiry date, the nearest date first, then the credit that has none, the oldest purchase first.', [T]],
    ['It uses the credit nearest its expiry date first. Credit with no expiry date is used after that, the oldest purchase first.', ['en pricing.faq.limit-a']],
    ['เครดิตที่ใกล้หมดอายุที่สุดจะถูกใช้ก่อน', ['th pricing.faq.limit-a']],
    ['The credits closest to expiry are used first.', ['en topup.terms.s3']],
    ['no reply goes out unless the maintainer says so.', [P, 'en subprocessors.row6.purpose']],
    ['No reply goes out unless the person in charge says so.', ['governance/person-requests.md']],
    ['ไม่มีการตอบกลับใดส่งออกโดยที่ผู้ดูแลไม่ได้สั่ง', ['th subprocessors.row6.purpose']],
    ['No decision about you is made by automated means alone.', [P]],
    ['การตัดสินใจเกี่ยวกับคุณไม่มีเรื่องใดที่ทำด้วยวิธีอัตโนมัติเพียงอย่างเดียว', [P]],
    ['There will be no advertising cookie and no advertising tracker.', [P]],
    ['No advertising cookies, no advertising trackers, one necessary cookie so chat works.', [P]],
    ['ไม่มีคุกกี้โฆษณา ไม่มีตัวติดตามเพื่อการโฆษณา', [P]],
    ['is also published as a GitHub security advisory, unless its impact is limited or it reaches a niche configuration only.', ['SECURITY.md']],
    ['for your name to be taken out; copies others have already made are not removed by this', ['SECURITY.md']],
    ['for their name to be taken out of a credit; copies others have already made are not removed by this', ['governance/addresses.md']],
    ['Contributions are accepted case by case, under a separate agreement.', ['CONTRIBUTING.md']],
  ];
  for (const [rule, places] of rules) for (const where of places) assert.ok((at(where) ?? '').toLowerCase().includes(rule.toLowerCase()), `${named(where)} no longer says: ${rule}`);
  for (const path of WORKER_ROUTES) for (const f of [P, 'THREAT_MODEL.md', 'docs/DEPLOY.md']) says(f, read(f), path);
  says(P, lineOf(P, 'invocation logs are switched on, Cloudflare Workers Logs will record'), `answers with code of ours (${WORKER_ROUTES.slice(0, -1).join(', ')} and ${WORKER_ROUTES.at(-1)}`);
});

// How long a price is held is not decided yet. What is held is that the places agree: all still open, or all the same number of months.
test('how long a price is held reads the same in every place that gives it, open or set', () => {
  const EN = /a live subscription keeps its old price for (?:some time at least; how long is not set yet|at least (\S+) months?)\./;
  const TH = /การสมัครสมาชิกที่ยังมีผลอยู่จะยังใช้ราคาเดิมต่อไปอย่างน้อย(?:ระยะหนึ่ง ระยะเวลานั้นยังไม่ได้กำหนด| ?(\S+?) ?เดือน)/;
  const TERMS = /An existing subscriber keeps the price they pay for at least \*\*(?:\[N months\]|(\S+) months?)\*\*, and no price rise takes effect before that hold ends\./;
  const places = [['TERMS.md', TERMS, read('TERMS.md').replace(/\s+/g, ' ')], ...['pricing.lite.price-lock', 'pricing.tax-note', 'pricing.setting.keeps'].flatMap(k => [['en ' + k, EN, TEXT.en[k]], ['th ' + k, TH, TEXT.th[k]]])];
  const given = {};
  for (const [where, pattern, text] of places) {
    const m = pattern.exec(text ?? '');
    assert.ok(m, `${named(where)} no longer says how long a price is held`);
    (given[m[1] === undefined ? 'not set yet' : figure(m[1], where)] ??= []).push(named(where));
  }
  assert.equal(Object.keys(given).length, 1, `how long a price is held is an open value, and all ${places.length} places move together: ${JSON.stringify(given)}`);
});

// The provider list gives periods that only the provider sets: nothing here can read the provider, so the two languages hold each other.
test('every number of the provider list and of the accessibility statement is the same in English and Thai', () => {
  const MONTHS = ['January มกราคม', 'February กุมภาพันธ์', 'March มีนาคม', 'April เมษายน', 'May พฤษภาคม', 'June มิถุนายน', 'July กรกฎาคม', 'August สิงหาคม', 'September กันยายน', 'October ตุลาคม', 'November พฤศจิกายน', 'December ธันวาคม'];
  // A date is read as year, month and day in either writing, a Thai year as its common year; "seven" as 7.
  const plain = s => MONTHS.reduce((t, m, i) => t.replace(new RegExp(`(\\d+) (?:${m.replace(' ', '|')}) (\\d{4})`, 'g'), (_, d, y) => `${y > 2400 ? y - 543 : y}-${String(i + 1).padStart(2, '0')}-${d.padStart(2, '0')}`), s.replace(/https?:\S+|\{[^}]*\}/g, '').replace(/\bseven\b/g, '7'));
  // A period spelt in a word this test does not read would look like a missing figure, so it is named first.
  const SPELT = { en: /\b(?:one|two|three|four|five|six|eight|nine|ten|eleven|twelve|fourteen|fifteen|twenty|thirty|sixty|ninety)(?=[ -](?:day|week|month|year|hour|minute)s?\b)/i, th: /(?:สอง|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ[^ ]{0,4}?) ?(?=วัน|สัปดาห์|เดือน|ปี|ชั่วโมง|นาที)/ };
  for (const key of Object.keys(TEXT.en).filter(k => /^(subprocessors|accessibility)\./.test(k))) {
    const [en, th] = LANGS.map(l => {
      const t = plain(TEXT[l][key]), spelt = SPELT[l].exec(t);
      assert.equal(spelt, null, `${named(l + ' ' + key)} gives a number as "${spelt?.[0].trim()}", a word this test does not read: write it in digits or teach the test the word`);
      return t.match(/\d+(?:[-.,]\d+)*/g) ?? [];
    });
    const order = String([...th].sort()) === String([...en].sort()) ? 'the same numbers as the English, only the order differs' : 'its numbers beside the English';
    assert.deepEqual(th, en, `${named('th ' + key)}: ${order}`);
  }
});
