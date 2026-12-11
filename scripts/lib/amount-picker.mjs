// The credit-pack amount picker's pure parts (docs/AMOUNT-PICKER.md sections 3.3, 4.2 and 4.3). No network, no key, no script load.
// Money is an integer count of minor units (USD cents). The Other field is read as text: whole dollars only, then cents are appended as text.

export const MINIMUM_MINOR = 2000;
export const UNKNOWN_LIMIT_DIGITS = 7; // $9,999,999: the suggested bound while the purchase limit is unknown (section 3.3, step 4).

// Copy keys (section 3.2). The English text is set here until the catalogue carries it (step 3).
const COPY = {
  'pricing.amount.error.minimum': 'The minimum is $20.',
  'pricing.amount.error.limit': 'This amount is above the purchase limit. Choose a lower amount.',
  'pricing.amount.error.refused': 'We could not use this amount. Choose again.',
  'pricing.amount.error.format': 'Enter whole dollars, for example 50.',
  'pricing.amount.minimum': 'The minimum is $20.',
  'pricing.amount.status.sending': 'Sending your choice.',
};

// Server refusal code to the copy key the page shows (section 4.2).
const REFUSAL_KEYS = {
  amount_below_minimum: 'pricing.amount.error.minimum',
  amount_above_limit: 'pricing.amount.error.limit',
  amount_not_integer: 'pricing.amount.error.refused',
  currency_not_offered: 'pricing.amount.error.refused',
  shape_not_allowed: 'pricing.amount.error.refused',
};

export const refusalForCode = code => REFUSAL_KEYS[code];
export const serverRefusalMessage = code => COPY[REFUSAL_KEYS[code] || 'pricing.amount.error.refused'];

// The two switches are read here and nowhere else. Off unless the variable is exactly '1'.
export const pageSwitchOn = env => (env && env.KOLWEN_TOPUP) === '1';
export const euLineSwitchOn = env => (env && env.KOLWEN_TOPUP_EU) === '1';

// Parse the Other field (section 3.3, in this order). Returns { ok:true, amountMinor } or { ok:false, code, messageKey }.
// Codes: 'format' (not whole dollars, or unusable), 'below_minimum', 'above_limit'.
export function parseOther(text, { limitMinor } = {}) {
  const fail = (code, messageKey) => ({ ok: false, code, messageKey });
  const digits = String(text ?? '');
  if (digits === '') return fail('format', 'pricing.amount.error.format');
  if (!/^[0-9]+$/.test(digits)) return fail('format', 'pricing.amount.error.format');
  if (digits.length > 1 && digits[0] === '0') return fail('format', 'pricing.amount.error.format');
  const limitKnown = Number.isSafeInteger(limitMinor);
  const bound = limitKnown ? String(limitMinor).slice(0, -2).length + 1 : UNKNOWN_LIMIT_DIGITS;
  if (digits.length > bound) {
    return fail('above_limit', 'pricing.amount.error.limit');
  }
  // Minor units as text, then compared as exact integers (BigInt). The digits are bounded: by the limit when one is known, else by UNKNOWN_LIMIT_DIGITS. So minorText is short, and the BigInt compare against the limit is exact at any length.
  const minorText = digits + '00';
  const minor = BigInt(minorText);
  if (minor < BigInt(MINIMUM_MINOR)) return fail('below_minimum', 'pricing.amount.error.minimum');
  if (limitKnown && minor > BigInt(limitMinor)) return fail('above_limit', 'pricing.amount.error.limit');
  return { ok: true, amountMinor: parseInt(minorText, 10) };
}

// The stub hand-off (section 4.3). In this unit it opens nothing, loads no script and makes no network request.
export async function startCheckout(amountMinor, currency) {
  void amountMinor; void currency;
  return { sent: false, status: 'stub' };
}


export const copyFor = key => COPY[key];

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

// A parse or refusal code to the copy key shown in the same place (section 3.1).
const ERROR_KEY = {
  below_minimum: 'pricing.amount.error.minimum',
  above_limit: 'pricing.amount.error.limit',
  format: 'pricing.amount.error.format',
  refused: 'pricing.amount.error.refused',
};

export function renderPicker({ chosen = null, error = null, submitting = false, labels = {} } = {}) {
  const L = { legend: 'Amount', other: 'Other', otherLabel: 'Other amount in whole dollars', minimum: copyFor('pricing.amount.minimum'), continue: 'Continue', ...labels };
  const presetChecked = minor => (chosen && chosen.kind === 'preset' && chosen.amountMinor === minor ? ' checked' : '');
  const otherChecked = chosen && chosen.kind === 'other' ? ' checked' : '';
  const otherText = chosen && chosen.kind === 'other' ? (chosen.text || '') : '';
  const errKey = error ? ERROR_KEY[error.code] : null;
  const errHtml = errKey ? `\n    <p id="amount-error" class="error">${esc(copyFor(errKey))}</p>` : '';
  const describedBy = ` aria-describedby="amount-minimum${errKey ? ' amount-error' : ''}"`;
  const invalid = errKey ? ' aria-invalid="true"' : '';
  const presets = PRESETS.map(p => `\n      <label><input type="radio" name="amount" value="${p.minor}"${presetChecked(p.minor)}> ${p.label}</label>`).join('');
  const statusHtml = submitting ? `\n  <p role="status">${esc(copyFor('pricing.amount.status.sending'))}</p>` : '';
  const disabled = submitting ? ' disabled' : '';
  return `<section class="amount-picker">
  <form method="post" action="#" novalidate>
    <fieldset>
      <legend>${esc(L.legend)}</legend>
      <p id="amount-minimum" class="instruction">${esc(L.minimum)}</p>${presets}
      <label><input type="radio" name="amount" value="other"${otherChecked}> ${esc(L.other)}</label>
      <label for="amount-other">${esc(L.otherLabel)}</label>
      <input id="amount-other" name="other" type="text" inputmode="numeric" value="${esc(otherText)}"${describedBy}${invalid}>${errHtml}
    </fieldset>
    <button type="submit"${disabled}>${esc(L.continue)}</button>${statusHtml}
  </form>
</section>`;
}

export function renderReview({ amountMinor, env = {} } = {}) {
  if (!Number.isSafeInteger(amountMinor) || amountMinor % 100 !== 0) throw new RangeError('the review amount must be a whole dollar in minor units');
  const dollars = dollarsOf(String(amountMinor));
  // DRAFT, pending legal review: the line's wording passes a legal review before it ships. Its value carries no prefix.
  const eu = euLineSwitchOn(env) ? `\n  <p class="eu-line">If you are in the European Union, you can have a full refund within 14 days.</p>` : '';
  return `<section class="review">
  <h1 tabindex="-1">Review your purchase</h1>
  <ul>
    <li>Amount: ${esc(dollars)} (before any tax)</li>
    <li>Credit granted: ${esc(dollars)}</li>
    <li>Credit expires 12 months after purchase.</li>
  </ul>
  <button type="button">Confirm</button>${eu}
  <button type="button" data-action="back">Back</button>
</section>`;
}
