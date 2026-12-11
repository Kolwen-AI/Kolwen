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
  const bound = limitKnown ? String(limitMinor / 100 | 0).length + 1 : UNKNOWN_LIMIT_DIGITS;
  if (digits.length > bound) {
    return limitKnown ? fail('above_limit', 'pricing.amount.error.limit') : fail('format', 'pricing.amount.error.format');
  }
  // Minor units as text, then compared as exact integers (BigInt). The value is at most nine digits, so the number is a safe integer.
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
export const renderPicker = () => { throw new Error('not built: renderPicker (step 3)'); };
export const renderReview = () => { throw new Error('not built: renderReview (step 4)'); };
