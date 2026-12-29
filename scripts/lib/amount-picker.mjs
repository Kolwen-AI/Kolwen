// The credit-pack amount picker's pure parts (docs/AMOUNT-PICKER.md sections 3.3 and 4.2 to 4.4). No key, no script load; the one request is getQuote's, to this site.
// Money is an integer count of minor units (USD cents).
// Every string a page shows comes from the catalogue's topup group: the caller passes `copy`, a map from each key in TEXT_KEYS to its text.

// WORKING values behind the page switch: the packs' prices and the credits for a dollar.
// NOT DECIDED: how many credits a dollar gives (so every pack's credits); whether a buyer may ever type an amount of their own (today: no); how a use worth a part of a credit is counted (the page says nothing on it).
export const CREDITS_PER_DOLLAR = 1000;
export const PACKS = [2000, 5000, 10000, 20000].map(minor => ({ minor, credits: (minor / 100) * CREDITS_PER_DOLLAR }));
// Whole credits as text, grouped in threes. No currency sign: a credit is not money.
export const creditsText = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

// Every catalogue key the picker and the review page show (section 3.2). `[amount]` in a review line is replaced by the dollar amount.
export const TEXT_KEYS = [
  'topup.amount', 'topup.heading', 'topup.legend', 'topup.currency', 'topup.pack', 'topup.continue',
  'topup.country', 'topup.country-choose', 'topup.postal', 'topup.no-script',
  'topup.error.refused', 'topup.error.choose',
  'topup.error.country', 'topup.error.postal', 'topup.error.country-refused', 'topup.error.postal-refused', 'topup.error.checkout', 'topup.status.sending',
  'topup.total.choose', 'topup.total.choose-amount', 'topup.total.enter-postal', 'topup.total.working', 'topup.total.failed', 'topup.total.changed', 'topup.total.same', 'topup.total.pay', 'topup.total.tax-included',
  'topup.total.credit', 'topup.total.before-tax', 'topup.total.tax', 'topup.total.tax-later',
  // DRAFT, waiting for a legal reading, outside the marked block: the expiry line and the estimate of the review, and the EU line below (also behind its own switch).
  'topup.review.heading', 'topup.review.expiry', 'topup.review.estimate', 'topup.review.confirm', 'topup.review.back', 'topup.review.buy-more', 'topup.review.closed',
  'topup.eu.line',
  // DRAFT, waiting for a legal reading: the country field's line and the bank's charge, each under the draft mark.
  'topup.country-note', 'topup.review.bank-charge',
  // DRAFT, waiting for a legal reading: one payment holds one pack; the lines shown only where the billing service says so; two more terms lines.
  'topup.total.changed-noticed', 'topup.total.same-noticed',
  'topup.one-pack', 'topup.notice-booking', 'topup.notice-open', 'topup.notice-replace', 'topup.notice-replace-above', 'topup.payment-held', 'topup.payment-under-way', 'topup.payment-unknown', 'topup.order-paid', 'topup.held-press', 'topup.terms.floor', 'topup.terms.counted-use',
  'topup.terms.mark', 'topup.terms.label', 'topup.terms.held', 'topup.terms.estimate', 'topup.terms.chargeback', 'topup.terms.s1', 'topup.terms.s2', 'topup.terms.s3', 'topup.terms.s4', 'topup.terms.s5', 'topup.terms.s6', 'topup.terms.s7',
];

// Server refusal code to the copy key the page shows (section 4.2).
const REFUSAL_KEYS = {
  amount_below_minimum: 'topup.error.refused',
  amount_above_limit: 'topup.error.refused',
  amount_not_integer: 'topup.error.refused',
  currency_not_offered: 'topup.error.refused',
  shape_not_allowed: 'topup.error.refused',
};

// A parse or refusal code to the copy key shown in the same place (section 3.1).
const ERROR_KEY = {
  refused: 'topup.error.refused',
  nothing_chosen: 'topup.error.choose',
};

// The text for one key. A missing key is a bug in the caller, so it fails loud rather than showing nothing.
const need = (copy, key) => {
  if (!copy || typeof copy[key] !== 'string') throw new TypeError('the picker has no catalogue text for ' + key);
  return copy[key];
};

export const refusalForCode = code => REFUSAL_KEYS[code];
export const serverRefusalMessage = (code, copy) => need(copy, REFUSAL_KEYS[code] || 'topup.error.refused');

// The two switches are read here and nowhere else. Off unless the variable is exactly '1'.
export const pageSwitchOn = env => (env && env.KOLWEN_TOPUP) === '1';
export const euLineSwitchOn = env => (env && env.KOLWEN_TOPUP_EU) === '1';

// The stub hand-off (section 4.3). Until the provider's checkout is wired it sends nothing and says it is not open.
export async function startCheckout({ orderId, quoteId }) {
  void orderId; void quoteId;
  return { ok: false, code: 'not_open' };
}

// The stub that opens the provider's payment window (section 4.3): it does nothing until the checkout is wired.
export function openPayment(transactionId) {
  void transactionId;
}

// The quote's answer (section 4.4), or null: every field has its type, the money is safe integers of zero or more, the amount, currency and country are the ones asked for, the credits are the chosen pack's, and the service recognised the place.
export function readQuote(answer, asked) {
  const pack = PACKS.find(p => p.minor === asked.amount_minor);
  if (!pack || !answer || typeof answer !== 'object') return null;
  const money = v => Number.isSafeInteger(v) && v >= 0;
  if (typeof answer.quote_id !== 'string' || answer.quote_id === '') return null;
  if (![answer.amount_minor, answer.tax_minor, answer.total_minor].every(money)) return null;
  if (answer.amount_minor !== asked.amount_minor || answer.currency !== asked.currency || answer.country !== asked.country) return null;
  if (answer.credits !== pack.credits || answer.place_known !== true) return null;
  // A notice the page does not know makes the answer unreadable: it is a warning about a payment, so nothing opens over it.
  if ('notice' in answer && answer.notice !== 'payment_booking' && answer.notice !== 'payment_open') return null;
  // The total is the amount plus the tax: a quote whose figures do not add up is refused, never shown.
  if (answer.total_minor !== answer.amount_minor + answer.tax_minor) return null;
  // A whole quote may carry a refusal of the place, which is dropped: the field is not passed on, so no caller takes it for one.
  // Under any other name it is no quote: a stop on a payment, or a name nobody knows, and nothing may open over either.
  if (!('code' in answer)) return answer;
  if (answer.code !== 'country_not_offered' && answer.code !== 'postal_code_unknown') return null;
  const { code, ...quote } = answer;
  return quote;
}

export const QUOTE_TIMEOUT_MS = 10000;
// How long the page waits after the last country reached by the keyboard before it asks for that country's total (section 3.6).
export const COUNTRY_WAIT_MS = 500;

// Ask the billing service for the total (section 4.4). Resolves to the quote, to { code } for a place it refuses or a stop on a payment, or to null. It never rejects.
export async function getQuote(asked, send = fetch) {
  try {
    const res = await send('/top-up/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(asked), signal: AbortSignal.timeout(QUOTE_TIMEOUT_MS) });
    const body = await res.json();
    const quote = res.status === 200 ? readQuote(body, asked) : null;
    if (quote) return quote;
    return body && ['country_not_offered', 'postal_code_unknown', 'payment_held', 'payment_under_way', 'payment_unknown'].indexOf(body.code) >= 0 ? { code: body.code } : null;
  } catch {
    return null;
  }
}

// The provider's list of countries open to sales, without Japan, where credit is not sold.
export const COUNTRIES_SOLD = 'AD AE AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BZ CA CC CG CH CI CK CL CM CN CO CR CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HU ID IE IL IM IN IO IQ IS IT JE JM JO KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV MA MC MD ME MF MG MH MK MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RW SA SB SC SE SG SH SI SJ SK SL SM SN SR ST SV SX SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VG VI VN VU WF WS XK YT ZA ZM'.split(' ');
// Where the EU line is shown: the 27 states of the European Union, then the three other states of the European Economic Area (IS LI NO),
// then the United Kingdom (GB), then the places with a code of their own that belong to a state of the Union, where its consumer law holds
// (GF GP MQ RE YT MF AX). Switzerland is in none of the four groups and stays out. BL (Saint Barthelemy) is not read and stays out.
export const EU_LINE_COUNTRIES = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB GF GP MQ RE YT MF AX'.split(' ');
// The countries where the provider uses a postal code.
export const COUNTRIES_POSTAL = 'AU CA DE ES FR GB IN IT NL US'.split(' ');

// The picker and review markup (sections 3.1 to 3.5). Pure string functions: no script, no network, no key.
// A chosen amount shows from minor-unit text as the dollar sign then the whole dollars, and a quote's figure with its cents (centsText): never a float formatter.

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The amount in whole dollars, in the catalogue's format (a [amount] token): integer-only, the symbol is the catalogue's.
export const amountText = (format, minorText) => format.replace('[amount]', () => String(minorText).slice(0, -2));

// A figure of the quote, in cents, as text: the point goes before the last two digits. No arithmetic on the money.
export const centsText = (format, minorText) => {
  const d = String(minorText).padStart(3, '0');
  return format.replace('[amount]', () => d.slice(0, -2) + '.' + d.slice(-2));
};

// "20,000 Kolwen credits for $20", from the catalogue's two formats.
export const packText = (copy, pack) => need(copy, 'topup.pack').replace('[credits]', () => creditsText(pack.credits)).replace('[price]', () => amountText(need(copy, 'topup.amount'), String(pack.minor)));

export function renderPicker({ chosen = null, error = null, copy } = {}) {
  const x = key => esc(need(copy, key));
  const presetChecked = minor => (chosen && chosen.amountMinor === minor ? ' checked' : '');
  const errKey = error ? ERROR_KEY[error.code] : null;
  // A missing choice is tied to the fieldset.
  const fieldsetAttrs = errKey ? ' aria-invalid="true" aria-describedby="amount-choose-error"' : '';
  const choiceHtml = errKey ? `\n      <p id="amount-choose-error" class="error">${x(errKey)}</p>` : '';
  const presets = PACKS.map(p => `\n      <label><input type="radio" name="amount" value="${p.minor}"${presetChecked(p.minor)}> ${esc(packText(copy, p))}</label>`).join('');
  // The terms are a marked draft. Sentence 2 names one pack, so it stands on the review only; "[top-up page]" is this page's own name; the estimate is held.
  const draft = ['s1', 's3', 's4', 's5', 'floor', 's6', 's7', 'counted-use'].map(n => `\n    <p>${x('topup.terms.' + n).replace('[top-up page]', () => x('topup.heading'))}</p>`).join('');
  return `<section class="amount-picker">
  <form method="dialog" novalidate>
    <label for="topup-country">${x('topup.country')}</label>
    <select id="topup-country" name="country" autocomplete="country"><option value="">${x('topup.country-choose')}</option></select>
    <div class="draft" role="group" aria-label="${x('topup.terms.label')}">
      <p>${x('topup.terms.mark')}</p>
      <p>${x('topup.country-note')}</p>
    </div>
    <div id="topup-postal-row" hidden>
      <label for="topup-postal">${x('topup.postal')}</label>
      <input id="topup-postal" name="postal_code" type="text" autocomplete="postal-code">
    </div>
    <div id="topup-notice" role="status"></div>
    <fieldset${fieldsetAttrs}>
      <legend>${x('topup.legend')}</legend>
      <p class="instruction">${x('topup.currency')}</p>
${presets}${choiceHtml}
      <div class="draft" role="group" aria-label="${x('topup.terms.label')}">
        <p>${x('topup.terms.mark')}</p>
        <p>${x('topup.one-pack')}</p>
      </div>
      <div id="amount-alert" role="alert"></div>
    </fieldset>
    <div id="topup-total" role="status"><p>${x('topup.no-script')}</p></div>
    <button id="topup-continue" type="button">${x('topup.continue')}</button>
  </form>
  <div class="draft" role="group" aria-label="${x('topup.terms.label')}">
    <p>${x('topup.terms.mark')}</p>${draft}
    <p class="pending">${x('topup.terms.held')}</p>
  </div>
</section>`;
}
