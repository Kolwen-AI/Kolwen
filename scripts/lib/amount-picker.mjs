// The credit-pack amount picker's pure parts (docs/AMOUNT-PICKER.md sections 3.3, 4.2 and 4.3). No network, no key, no script load.
// Money is an integer count of minor units (USD cents). The Other field is read as text: whole dollars only, then cents are appended as text.
// Every string a page shows comes from the catalogue's topup group: the caller passes `copy`, a map from each key in TEXT_KEYS to its text.

export const MINIMUM_MINOR = 2000;
export const UNKNOWN_LIMIT_DIGITS = 7; // $9,999,999: the suggested bound while the purchase limit is unknown (section 3.3, step 4).

// Every catalogue key the picker and the review page show (section 3.2). `[amount]` in a review line is replaced by the dollar amount.
export const TEXT_KEYS = [
  'topup.amount', 'topup.legend', 'topup.other', 'topup.other-label', 'topup.other-hint', 'topup.minimum', 'topup.continue',
  'topup.error.minimum', 'topup.error.limit', 'topup.error.refused', 'topup.error.format', 'topup.error.choose', 'topup.status.sending',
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

// The stub hand-off (section 4.3). In this unit it opens nothing, loads no script and makes no network request.
export async function startCheckout(amountMinor, currency) {
  void amountMinor; void currency;
  return { sent: false, status: 'stub' };
}

// The picker and review markup (sections 3.1 to 3.5). Pure string functions: no script, no network, no key.
// Money shows from minor-unit text as the dollar sign then the whole dollars: never a float formatter.
export const PRESETS = [
  { minor: 2000 },
  { minor: 5000 },
  { minor: 10000 },
  { minor: 20000 },
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The amount in whole dollars, in the catalogue's format (a [amount] token): integer-only, the symbol is the catalogue's.
export const amountText = (format, minorText) => format.replace('[amount]', () => String(minorText).slice(0, -2));

export function renderPicker({ chosen = null, error = null, submitting = false, copy } = {}) {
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
  const statusHtml = submitting ? `\n  <p role="status">${x('topup.status.sending')}</p>` : '';
  const disabled = submitting ? ' disabled' : '';
  return `<section class="amount-picker">
  <form method="post" action="#" novalidate>
    <fieldset${fieldsetAttrs}>
      <legend>${x('topup.legend')}</legend>
      <p id="amount-minimum" class="instruction">${x('topup.minimum')}</p>${presets}
      <label><input type="radio" name="amount" value="other"${otherChecked}> ${x('topup.other')}</label>
      <label for="amount-other">${x('topup.other-label')}</label>
      <input id="amount-other" name="other" type="text" inputmode="numeric" value="${esc(otherText)}"${describedBy}${invalid}>
      <p id="amount-hint" class="instruction">${x('topup.other-hint')}</p>${errHtml}${choiceHtml}
    </fieldset>
    <button type="submit"${disabled}>${x('topup.continue')}</button>${statusHtml}
  </form>
</section>`;
}
