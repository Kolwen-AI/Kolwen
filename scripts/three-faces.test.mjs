// One promise has three faces: what a customer reads (a document), what is shown while the system runs (a page, an answer, a mail) and what runs (the code, a setting).
// Each test takes the figure from what runs, or where nothing runs from the Terms or the price shown, and asks for it in the other faces.
// Where the site has a Thai text for a promise held here, that text is read too. The plan multiples stand in the catalogue only: moved all together, nothing here sees it.
// Read-only: no file is written, nothing reaches the network, no mail is sent. Run: node --test scripts/three-faces.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { flatten } from './lib/i18n-catalogue.mjs';
import { COUNTRIES_POSTAL, COUNTRIES_SOLD, CREDITS_PER_DOLLAR, PACKS, creditsText, euLineSwitchOn, pageSwitchOn, readQuote, renderPicker } from './lib/amount-picker.mjs';
import { pickerScriptHtml } from './lib/picker-script.mjs';
import { BANNER, PAGES, REFUND_ROWS, TEXT_TWINS } from './lib/legal-page-text.mjs';
import { VETO_DAYS, validateState } from './lib/legal-state.mjs';
import worker, { PATHS, composeAlert, monitor } from '../worker/index.mjs';

const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const flatText = f => read(f).replace(/\n/g, ' ');
const LANGS = ['en', 'th'];
const TEXT = Object.fromEntries(LANGS.map(l => [l, flatten(JSON.parse(read(`web-src/i18n/${l}.json`)))]));

// A passage that is gone fails here, so no test below passes on nothing.
const says = (where, text, sentence) => assert.ok(typeof text === 'string' && text.includes(sentence), `${where} no longer says: ${sentence}`);
const found = (where, text, pattern) => {
  const m = typeof text === 'string' && pattern.exec(text);
  assert.ok(m, `${where} has no passage matching ${pattern}`);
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
const cents = figure => { const [d, c = ''] = figure.replace(/,/g, '').split('.'); return Number(d) * 100 + Number(c.padEnd(2, '0')); };
// The Thai of each sentence the design document quotes, as it was last read beside its English. A change here is read again, then its mark is renewed.
const THAI_QUOTED = {
  'topup.country': 'c056f50a75',
  'topup.currency': 'a31088e914',
  'topup.error.checkout': 'c0326156d9',
  'topup.error.country': '6e629236e6',
  'topup.error.country-refused': '5b458a90fe',
  'topup.error.postal': 'a15cb1e0e5',
  'topup.error.postal-refused': '84b85ce6d8',
  'topup.error.refused': '27be227934',
  'topup.eu.line': '97c5657b3f',
  'topup.no-script': '27acad07cf',
  'topup.pack': 'aaca577e0b',
  'topup.postal': 'abe65bd6f9',
  'topup.review.confirm': '8a8eaab548',
  'topup.review.estimate': '5544df6bf4',
  'topup.review.expiry': 'ae1bd97a58',
  'topup.status.sending': '4aadb2ddb4',
  'topup.total.before-tax': '676a0fa688',
  'topup.total.changed': '0391069c52',
  'topup.total.choose': 'dd38c98e3d',
  'topup.total.choose-amount': '9d6e63cbd6',
  'topup.total.credit': '558d84f230',
  'topup.total.enter-postal': '8268e613f9',
  'topup.total.failed': '20975b9d0d',
  'topup.total.pay': 'b50d5b3dfa',
  'topup.total.same': '878eb01c4c',
  'topup.total.tax': 'd9b32b8b95',
  'topup.total.tax-included': '28a24fb20d',
  'topup.total.tax-later': '44fe6b6628',
  'topup.total.working': 'd5d26afbe3',
};

test('the credit page: packs, rate and currency in the design document, on the page and in what the page sends', () => {
  const doc = read('docs/AMOUNT-PICKER.md');
  const dollars = PACKS.map(p => p.minor / 100), credits = dollars.map(d => creditsText(d * CREDITS_PER_DOLLAR));
  says('docs/AMOUNT-PICKER.md', doc, `Four packs at fixed prices: ${listed(dollars.map(d => '$' + d))}.`);
  says('docs/AMOUNT-PICKER.md', doc, `Each pack gives ${creditsText(CREDITS_PER_DOLLAR)} Kolwen credits for a dollar (${credits[0]} to ${credits.at(-1)})`);
  says('docs/AMOUNT-PICKER.md', doc, 'The picker shows and charges USD only.');
  says('docs/AMOUNT-PICKER.md', doc, 'Currency is USD only.');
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
  const shape = s => s.replace(/\[(?:amount|credits|price)\]|\$?\b\d[\d,]*(?:\.\d+)?/g, '#');
  const shown = new Set(Object.entries(TEXT.en).filter(([k]) => k.startsWith('topup.')).map(([, v]) => shape(v)));
  assert.deepEqual(quoted.filter(q => !shown.has(shape(q))), [], 'quoted in the design document and not on the page');
  const keys = Object.keys(TEXT.en).filter(k => k.startsWith('topup.') && quoted.some(q => shape(q) === shape(TEXT.en[k])));
  const mark = k => createHash('sha256').update(TEXT.th[k] ?? '').digest('hex').slice(0, 10);
  assert.deepEqual(keys.filter(k => THAI_QUOTED[k] !== mark(k)), [], 'the Thai of a quoted sentence changed, or has no mark yet');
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
  says('docs/AMOUNT-PICKER.md', doc, 'without Japan, where nothing is offered');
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

  says('docs/AMOUNT-PICKER.md', doc, '| In the United States | "Price before tax: $20.00", "Tax is added and shown before you pay."');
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
});

test('the status record, the alert mail and the closed subscriber store are what the notice says', async t => {
  const store = () => { const m = new Map(); return { m, get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } }; };
  const mails = [], EMAIL = { send: async m => { mails.push(m); } }, now = new Date('2027-01-01T00:00:00Z');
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
  both("The status record holds only the time, each page check's result, and which result the owner was last told of.", 'บันทึกสถานะเก็บเพียงเวลา ผลการตรวจของแต่ละหน้า และผลที่เจ้าของได้รับแจ้งครั้งล่าสุด');
  assert.deepEqual([...STATUS.m.keys()], ['state']);
  const record = JSON.parse(STATUS.m.get('state'));
  assert.deepEqual(Object.keys(record), ['checked', 'notified', 'probes']);
  for (const p of record.probes) assert.deepEqual(Object.keys(p), ['path', 'status', 'ms', 'ok']);
  assert.deepEqual(await (await ask('/status.json', { STATUS })).json(), record, '/status.json shows the record and nothing else');

  assert.equal(mails.length, 1, 'all passing to a failure is one mail');
  both("with each failed check's path, HTTP status or error (a timeout or a network error), timing and content-type result, the number of failed checks and the UTC time", 'โดยระบุพาธ สถานะ HTTP หรือข้อผิดพลาดของแต่ละรายการที่ล้มเหลว (เวลาหมดหรือข้อผิดพลาดของเครือข่าย) เวลาที่ใช้ ผลประเภทเนื้อหา จำนวนรายการที่ล้มเหลว และเวลา UTC');
  both('no visitor data is in either mail', 'อีเมลทั้งสองแบบไม่มีข้อมูลของผู้เข้าชม');
  const lines = composeAlert([{ path: '/x', status: 503, ms: 4, typeOk: false, ok: false }], now).text.split('\n');
  assert.deepEqual(lines, [`1 of 1 page checks failed at ${now.toISOString()} (UTC).`, '/x: HTTP 503, 4 ms, content type not text/html', '',
    'The probe details above contain only the paths, the HTTP status or error, the timings and the content-type result; no response body or response header is included.']);

  both('A subscriber store is built and switched off: while it is switched off, no address can be stored, and no mail goes to a subscriber in this build.', 'ระบบเก็บผู้สมัครรับข่าวสารถูกสร้างไว้แต่ปิดอยู่ ขณะที่ปิด ไม่มีที่อยู่ใดถูกเก็บ และไม่มีอีเมลส่งถึงผู้สมัครในการสร้างนี้');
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
      en: /(\d+)-day refund|[Ww]ithin (\d+) days|no (\d+)-day limit|After (\d+) days unused/g, th: /ภายใน (\d+) วัน|ไม่มีกำหนด (\d+) วัน|หลัง (\d+) วันเครดิต/g,
      places: ['terms:1', 'terms:2', 'refund', 'refund-note', 'pricing.buy.credits', 'topup.terms.s7', 'topup.eu.line'],
    },
    'days of warning before expiry': {
      en: /(\d+) days and (\d+) days before/g, th: /ล่วงหน้า (\d+) วันและ (\d+) วันก่อน|เตือนก่อนเครดิตหมดอายุ (\d+) วันและ (\d+) วัน/g,
      places: ['terms:0', 'pricing.buy.credits', 'topup.terms.s3'],
    },
  };
  for (const [period, p] of Object.entries(periods)) {
    const given = new Map();
    for (const lang of LANGS) {
      for (const place of p.places) {
        const text = place.startsWith('terms:') ? lineOf('TERMS.md', terms[lang][+place.slice(6)]) : place === 'refund' ? refundRow[lang] : place === 'refund-note' ? refundNote[lang] : TEXT[lang][place];
        const figures = [...(text ?? '').matchAll(p[lang])].map(m => m.slice(1).filter(Boolean).join('/'));
        assert.ok(figures.length > 0, `${place} (${lang}) no longer gives the ${period}`);
        for (const f of figures) given.set(f, [...(given.get(f) ?? []), `${place} (${lang})`]);
      }
    }
    assert.equal(given.size, 1, `one figure for the ${period}: ${JSON.stringify([...given])}`);
  }
});

test('the plans: the multiples are one everywhere they stand, and a year costs ten times the month', () => {
  const plans = ['Lite', 'Standard', 'Premium', 'Exclusive'];
  says('governance/OWNER-RULINGS.md', flatText('governance/OWNER-RULINGS.md'), 'a yearly price of ten times the monthly one');
  says('en pricing.plans.billing', TEXT.en['pricing.plans.billing'], 'pay for ten months, get twelve');
  says('th pricing.plans.billing', TEXT.th['pricing.plans.billing'], 'จ่ายสิบเดือน ได้ใช้สิบสองเดือน');
  says('en pricing.yearly.explain', TEXT.en['pricing.yearly.explain'], 'Yearly costs ten times the monthly price, so two months are not charged.');
  says('th pricing.yearly.explain', TEXT.th['pricing.yearly.explain'], 'รายปีมีราคาสิบเท่าของราคารายเดือน จึงไม่คิดเงินสองเดือน');
  for (const lang of LANGS) {
    const T = TEXT[lang];
    const dollars = (k) => {
      const figures = [...found(`${lang} ${k}`, T[k], /.*/)[0].matchAll(DOLLARS)];
      assert.equal(figures.length, 1, `${lang} ${k}: one amount`);
      return cents(figures[0][1]);
    };
    const explain = T['pricing.yearly.explain'].split(/(?=(?:Lite|Standard|Premium|Exclusive):)/);
    for (const plan of plans) {
      const k = `pricing.${plan.toLowerCase()}`, month = dollars(`${k}.price-monthly`), year = dollars(`${k}.price-yearly`);
      assert.equal(year, month * 10, `${lang} ${plan}: the year is ten months`);
      const part = explain.find(s => s.startsWith(plan + ':'));
      assert.ok(part, `${lang}: the sentence on the year names ${plan}`);
      const sums = [...part.matchAll(DOLLARS)].map(m => cents(m[1]));
      // the year, then "two months at P is 2P" and "twelve months (at P) is 12P"
      assert.equal(sums[0], year, `${lang} ${plan}: the year in the sentence`);
      assert.ok(sums.includes(month * 2) && sums.includes(month * 12), `${lang} ${plan}: two and twelve months in the sentence (${sums})`);

      const multiple = found(`${lang} multiple ${plan}`, T[`pricing.multiple.${plan.toLowerCase()}`], /[\d.]+/)[0].replace('.', '\\.');
      found(`${lang} ${k}.quota`, T[`${k}.quota`], new RegExp(`(?<![\\d.])${multiple}(?:x| เท่า)`));
      found(`${lang} pricing.setting.axis`, T['pricing.setting.axis'], new RegExp(`${plan}(?: carries| ได้)? ${multiple}(?:x| เท่า)`));
    }
  }
});

test('the veto days are one in legal/README.md, in the check and in what the check answers', () => {
  const readme = flatText('legal/README.md'), day = n => new Date(Date.UTC(2027, 0, 1 + n)).toISOString().slice(0, 10);
  says('legal/README.md', readme, `for ${VETO_DAYS} calendar days after the crossing`);
  says('legal/README.md', readme, `inside the ${VETO_DAYS} days after \`crossedOn\``);
  const veto = n => validateState({ schema: 1, sellerType: 'natural-person', incorporated: { on: null }, directMarketingRegistered: { on: null }, revenueThreshold: { crossedOn: day(0), vetoedOn: day(n) } });
  assert.deepEqual(veto(VETO_DAYS), [], 'the last day counts');
  assert.match(veto(VETO_DAYS + 1).join('\n'), new RegExp(`within ${VETO_DAYS} calendar days after crossedOn`));
});

test('the package versions are one in the packages, SECURITY.md and web/llms.txt', () => {
  const npm = JSON.parse(read('npm/package.json')).version;
  const pypi = found('py/pyproject.toml', read('py/pyproject.toml'), /^version = "([^"]+)"/m)[1];
  const [onPypi, onNpm] = flatText('SECURITY.md').split('On npm, the first upload');
  says('SECURITY.md, PyPI', onPypi, `\`kolwen\` ${pypi} was published by the workflow`);
  says('SECURITY.md, npm', onNpm, `\`kolwen\` ${npm} was published by the workflow`);
  says('web/llms.txt', read('web/llms.txt'), `(kolwen ${pypi} on PyPI, kolwen ${npm} on npm)`);
  says('py/src/kolwen/__init__.py', read('py/src/kolwen/__init__.py'), `__version__ = "${pypi}"`);
});

test('every address the site, the Terms, the Privacy notice or the security policy publishes has its row in the table of addresses', () => {
  const pages = readdirSync(new URL('../web/', import.meta.url), { recursive: true }).map(f => 'web/' + f.replaceAll('\\', '/')).filter(f => f.endsWith('.html'));
  assert.ok(pages.length > 1, 'no page read');
  const published = new Set([...pages, 'TERMS.md', 'PRIVACY.md', 'SECURITY.md'].flatMap(f => read(f).match(/[a-z]+@kolwen\.com/g) ?? []));
  assert.ok(published.size > 1, 'no address read');
  const rows = read('governance/addresses.md').split('\n').map(l => /^\| `([a-z]+@kolwen\.com)` \|/.exec(l)?.[1]);
  assert.deepEqual([...published].filter(a => !rows.includes(a)), []);
});
