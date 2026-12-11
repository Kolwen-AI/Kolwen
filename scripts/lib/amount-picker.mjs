// The credit-pack amount picker's pure parts (docs/AMOUNT-PICKER.md sections 3.3, 4.2 and 4.3). No network, no key, no script load.
// Money is an integer count of minor units (USD cents). The Other field is read as text: whole dollars only, then cents are appended as text.
// Every string a page shows comes from the catalogue's topup group: the caller passes `copy`, a map from each key in TEXT_KEYS to its text.

export const MINIMUM_MINOR = 2000;
export const UNKNOWN_LIMIT_DIGITS = 7; // $9,999,999: the suggested bound while the purchase limit is unknown (section 3.3, step 4).

// Every catalogue key the picker and the review page show (section 3.2). `[amount]` in a review line is replaced by the dollar amount.
export const TEXT_KEYS = [
  'topup.legend', 'topup.other', 'topup.other-label', 'topup.minimum', 'topup.continue',
  'topup.error.minimum', 'topup.error.limit', 'topup.error.refused', 'topup.error.format', 'topup.status.sending',
  'topup.review.heading', 'topup.review.pay', 'topup.review.credit', 'topup.review.expiry', 'topup.review.confirm', 'topup.review.back',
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
  const digits = String(text ?? '');
  if (digits === '') return fail('format', 'topup.error.format');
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

// The stub hand-off (section 4.3). In this unit it opens nothing, loads no script and makes no network request.
export async function startCheckout(amountMinor, currency) {
  void amountMinor; void currency;
  return { sent: false, status: 'stub' };
}

// The picker and review markup (sections 3.1 to 3.5). Pure string functions: no script, no network, no key.
// Money shows from minor-unit text as the dollar sign then the whole dollars: never a float formatter.
export const PRESETS = [
  { minor: 2000, label: '$20' },
  { minor: 5000, label: '$50' },
  { minor: 10000, label: '$100' },
  { minor: 20000, label: '$200' },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dollarsOf = minorText => '$' + String(minorText).slice(0, -2);

export function renderPicker({ chosen = null, error = null, submitting = false, copy } = {}) {
  const x = key => esc(need(copy, key));
  const presetChecked = minor => (chosen && chosen.kind === 'preset' && chosen.amountMinor === minor ? ' checked' : '');
  const otherChecked = chosen && chosen.kind === 'other' ? ' checked' : '';
  const otherText = chosen && chosen.kind === 'other' ? (chosen.text || '') : '';
  const errKey = error ? ERROR_KEY[error.code] : null;
  const errHtml = errKey ? `\n    <p id="amount-error" class="error">${x(errKey)}</p>` : '';
  const describedBy = ` aria-describedby="amount-minimum${errKey ? ' amount-error' : ''}"`;
  const invalid = errKey ? ' aria-invalid="true"' : '';
  const presets = PRESETS.map(p => `\n      <label><input type="radio" name="amount" value="${p.minor}"${presetChecked(p.minor)}> ${p.label}</label>`).join('');
  const statusHtml = submitting ? `\n  <p role="status">${x('topup.status.sending')}</p>` : '';
  const disabled = submitting ? ' disabled' : '';
  return `<section class="amount-picker">
  <form method="post" action="#" novalidate>
    <fieldset>
      <legend>${x('topup.legend')}</legend>
      <p id="amount-minimum" class="instruction">${x('topup.minimum')}</p>${presets}
      <label><input type="radio" name="amount" value="other"${otherChecked}> ${x('topup.other')}</label>
      <label for="amount-other">${x('topup.other-label')}</label>
      <input id="amount-other" name="other" type="text" inputmode="numeric" value="${esc(otherText)}"${describedBy}${invalid}>${errHtml}
    </fieldset>
    <button type="submit"${disabled}>${x('topup.continue')}</button>${statusHtml}
  </form>
</section>`;
}

export function renderReview({ amountMinor, env = {}, copy } = {}) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor % 100 !== 0) throw new RangeError('the review amount must be a whole dollar in minor units');
  const dollars = dollarsOf(String(amountMinor));
  const line = key => esc(need(copy, key).replace('[amount]', dollars));
  // DRAFT, pending legal review: the EU line's wording passes a legal review before it ships. Its text is the catalogue's topup.eu.line.
  const eu = euLineSwitchOn(env) ? `\n  <p class="eu-line">${esc(need(copy, 'topup.eu.line'))}</p>` : '';
  return `<section class="review">
  <h1 tabindex="-1">${esc(need(copy, 'topup.review.heading'))}</h1>
  <ul>
    <li>${line('topup.review.pay')}</li>
    <li>${line('topup.review.credit')}</li>
    <li>${esc(need(copy, 'topup.review.expiry'))}</li>
  </ul>
  <button type="button">${esc(need(copy, 'topup.review.confirm'))}</button>${eu}
  <button type="button" data-action="back">${esc(need(copy, 'topup.review.back'))}</button>
</section>`;
}
