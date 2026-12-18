// The credit-pack amount picker's pure parts (docs/AMOUNT-PICKER.md sections 3.3 and 4.2 to 4.4). No key, no script load; the one request is getQuote's, to this site.
// Money is an integer count of minor units (USD cents). The Other field is read as text: whole dollars only, then cents are appended as text.
// Every string a page shows comes from the catalogue's topup group: the caller passes `copy`, a map from each key in TEXT_KEYS to its text.

export const MINIMUM_MINOR = 2000;
export const UNKNOWN_LIMIT_DIGITS = 7; // $9,999,999: the suggested bound while the purchase limit is unknown (section 3.3, step 4).

// Every catalogue key the picker and the review page show (section 3.2). `[amount]` in a review line is replaced by the dollar amount.
export const TEXT_KEYS = [
  'topup.amount', 'topup.legend', 'topup.other', 'topup.other-label', 'topup.other-hint', 'topup.minimum', 'topup.continue',
  'topup.country', 'topup.country-choose', 'topup.postal', 'topup.no-script',
  'topup.error.minimum', 'topup.error.limit', 'topup.error.refused', 'topup.error.format', 'topup.error.choose',
  'topup.error.country', 'topup.error.postal', 'topup.error.country-refused', 'topup.error.postal-refused', 'topup.error.checkout', 'topup.status.sending',
  'topup.total.choose', 'topup.total.choose-amount', 'topup.total.enter-postal', 'topup.total.working', 'topup.total.failed', 'topup.total.changed', 'topup.total.pay', 'topup.total.tax-included',
  'topup.total.credit', 'topup.total.before-tax', 'topup.total.tax', 'topup.total.tax-later',
  'topup.review.heading', 'topup.review.expiry', 'topup.review.estimate', 'topup.review.confirm', 'topup.review.back',
  'topup.eu.line',
];

// Server refusal code to the copy key the page shows (section 4.2).
const REFUSAL_KEYS = {
  amount_below_minimum: 'topup.error.minimum',
  amount_above_limit: 'topup.error.limit',
  amount_not_integer: 'topup.error.refused',
  currency_not_offered: 'topup.error.refused',
  shape_not_allowed: 'topup.error.refused',
};

// A parse or refusal code to the copy key shown in the same place (section 3.1).
const ERROR_KEY = {
  below_minimum: 'topup.error.minimum',
  above_limit: 'topup.error.limit',
  format: 'topup.error.format',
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

// Parse the Other field (section 3.3, in this order). Returns { ok:true, amountMinor } or { ok:false, code, messageKey }.
// Codes: 'format' (not whole dollars, or unusable), 'below_minimum', 'above_limit'. messageKey is a TEXT_KEYS entry.
export function parseOther(text, { limitMinor } = {}) {
  const fail = (code, messageKey) => ({ ok: false, code, messageKey });
  const raw = String(text ?? '');
  if (raw === '') return fail('format', 'topup.error.format');
  // Rule 2: full-width (U+FF10 to U+FF19) and Thai (U+0E50 to U+0E59) digits read as the ASCII digit of the same value. Nothing else is mapped.
  const digits = raw.replace(/[０-９๐-๙]/g, c => String.fromCharCode(48 + (c.charCodeAt(0) & 0xF)));
  if (!/^[0-9]+$/.test(digits)) return fail('format', 'topup.error.format');
  if (digits.length > 1 && digits[0] === '0') return fail('format', 'topup.error.format');
  const limitKnown = Number.isSafeInteger(limitMinor);
  const bound = limitKnown ? String(limitMinor).slice(0, -2).length + 1 : UNKNOWN_LIMIT_DIGITS;
  if (digits.length > bound) {
    return fail('above_limit', 'topup.error.limit');
  }
  // Minor units as text, then compared as exact integers (BigInt). The digits are bounded: by the limit when one is known, else by UNKNOWN_LIMIT_DIGITS. So minorText is short, and the BigInt compare against the limit is exact at any length.
  const minorText = digits + '00';
  const minor = BigInt(minorText);
  if (minor < BigInt(MINIMUM_MINOR)) return fail('below_minimum', 'topup.error.minimum');
  if (limitKnown && minor > BigInt(limitMinor)) return fail('above_limit', 'topup.error.limit');
  return { ok: true, amountMinor: parseInt(minorText, 10) };
}

// The stub hand-off (section 4.3). Until the provider's checkout is wired it sends nothing and says it is not open.
export async function startCheckout({ orderId, quoteId }) {
  void orderId; void quoteId;
  return { ok: false, code: 'not_open' };
}

// The stub that opens the provider's payment window (section 4.3): it does nothing until the checkout is wired.
export function openPayment(transactionId) {
  void transactionId;
}

// The quote's answer (section 4.4), or null: every field has its type, the money is safe integers of zero or more, the amount, currency and country are the ones asked for, the credit is the whole amount, and the service recognised the place.
export function readQuote(answer, asked) {
  if (!answer || typeof answer !== 'object') return null;
  const money = v => Number.isSafeInteger(v) && v >= 0;
  if (typeof answer.quote_id !== 'string' || answer.quote_id === '') return null;
  if (![answer.amount_minor, answer.credit_minor, answer.tax_minor, answer.total_minor].every(money)) return null;
  if (answer.amount_minor !== asked.amount_minor || answer.currency !== asked.currency || answer.country !== asked.country) return null;
  if (answer.credit_minor !== answer.amount_minor || answer.place_known !== true) return null;
  // The total is the amount plus the tax: a quote whose figures do not add up is refused, never shown.
  if (answer.total_minor !== answer.amount_minor + answer.tax_minor) return null;
  return answer;
}

export const QUOTE_TIMEOUT_MS = 10000;

// Ask the billing service for the total (section 4.4). Resolves to the quote, to { code } for a place it refuses, or to null. It never rejects.
export async function getQuote(asked, send = fetch) {
  try {
    const res = await send('/top-up/quote', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(asked), signal: AbortSignal.timeout(QUOTE_TIMEOUT_MS) });
    const body = await res.json();
    if (body && (body.code === 'country_not_offered' || body.code === 'postal_code_unknown')) return { code: body.code };
    return res.status === 200 ? readQuote(body, asked) : null;
  } catch {
    return null;
  }
}

// The provider's list of countries open to sales, without Japan, where nothing is offered.
export const COUNTRIES_SOLD = 'AD AE AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BZ CA CC CG CH CI CK CL CM CN CO CR CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HU ID IE IL IM IN IO IQ IS IT JE JM JO KE KG KH KI KM KN KR KW KY KZ LA LB LC LI LK LR LS LT LU LV MA MC MD ME MF MG MH MK MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RW SA SB SC SE SG SH SI SJ SK SL SM SN SR ST SV SX SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VG VI VN VU WF WS XK YT ZA ZM'.split(' ');
// The countries where the provider uses a postal code.
export const COUNTRIES_POSTAL = 'AU CA DE ES FR GB IN IT NL US'.split(' ');

// The picker and review markup (sections 3.1 to 3.5). Pure string functions: no script, no network, no key.
// A chosen amount shows from minor-unit text as the dollar sign then the whole dollars, and a quote's figure with its cents (centsText): never a float formatter.
export const PRESETS = [
  { minor: 2000 },
  { minor: 5000 },
  { minor: 10000 },
  { minor: 20000 },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The amount in whole dollars, in the catalogue's format (a [amount] token): integer-only, the symbol is the catalogue's.
export const amountText = (format, minorText) => format.replace('[amount]', () => String(minorText).slice(0, -2));

// A figure of the quote, in cents, as text: the point goes before the last two digits. No arithmetic on the money.
export const centsText = (format, minorText) => {
  const d = String(minorText).padStart(3, '0');
  return format.replace('[amount]', () => d.slice(0, -2) + '.' + d.slice(-2));
};

export function renderPicker({ chosen = null, error = null, copy } = {}) {
  const x = key => esc(need(copy, key));
  const presetChecked = minor => (chosen && chosen.kind === 'preset' && chosen.amountMinor === minor ? ' checked' : '');
  const otherChecked = chosen && chosen.kind === 'other' ? ' checked' : '';
  const otherText = chosen && chosen.kind === 'other' ? (chosen.text || '') : '';
  const errKey = error ? ERROR_KEY[error.code] : null;
  // A missing choice is tied to the fieldset; every other error is tied to the amount field.
  const choice = Boolean(errKey) && error.code === 'nothing_chosen';
  const errHtml = errKey && !choice ? `\n    <p id="amount-error" class="error">${x(errKey)}</p>` : '';
  // Design 3.3.2: the minimum is tied to the group, so the fieldset names it in every state; the nothing-chosen state adds the error.
  const fieldsetAttrs = choice ? ' aria-invalid="true" aria-describedby="amount-minimum amount-choose-error"' : ' aria-describedby="amount-minimum"';
  const describedBy = ` aria-describedby="amount-hint amount-minimum${errKey && !choice ? ' amount-error' : ''}"`;
  const invalid = errKey && !choice ? ' aria-invalid="true"' : '';
  // The nothing-chosen state is the served script's markup: the same element and id, inside the fieldset.
  const choiceHtml = choice ? `\n      <p id="amount-choose-error" class="error">${x(errKey)}</p>` : '';
  const presets = PRESETS.map(p => `\n      <label><input type="radio" name="amount" value="${p.minor}"${presetChecked(p.minor)}> ${esc(amountText(need(copy, 'topup.amount'), String(p.minor)))}</label>`).join('');
  return `<section class="amount-picker">
  <form method="post" action="#" novalidate>
    <label for="topup-country">${x('topup.country')}</label>
    <select id="topup-country" name="country" autocomplete="country"><option value="">${x('topup.country-choose')}</option></select>
    <div id="topup-postal-row" hidden>
      <label for="topup-postal">${x('topup.postal')}</label>
      <input id="topup-postal" name="postal_code" type="text" autocomplete="postal-code">
    </div>
    <fieldset${fieldsetAttrs}>
      <legend>${x('topup.legend')}</legend>
      <p id="amount-minimum" class="instruction">${x('topup.minimum')}</p>${presets}
      <label><input type="radio" name="amount" value="other"${otherChecked}> ${x('topup.other')}</label>
      <label for="amount-other">${x('topup.other-label')}</label>
      <input id="amount-other" name="other" type="text" inputmode="numeric" value="${esc(otherText)}"${describedBy}${invalid}>
      <p id="amount-hint" class="instruction">${x('topup.other-hint')}</p>${errHtml}${choiceHtml}
      <div id="amount-alert" role="alert"></div>
    </fieldset>
    <div id="topup-total" role="status"><p>${x('topup.total.choose')}</p></div>
    <button id="topup-continue" type="button">${x('topup.continue')}</button>
  </form>
  <noscript><p>${x('topup.no-script')}</p></noscript>
</section>`;
}
