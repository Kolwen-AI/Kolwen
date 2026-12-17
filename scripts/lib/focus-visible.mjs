// The focus and target arithmetic of the rendered check's focus leg (WCAG 2.2 SC 2.4.7 and 2.5.8). Pure: no browser, so the tests run in the normal suite.
// focused and unfocused are computed styles read by the leg: { focusVisible, outlineStyle, outlineWidth, outlineColor, boxShadow }.
// Not judged here (the SC 2.5.8 exceptions): inline, user-agent control, essential, equivalent. The helper judges the spacing exception only.
import { parseColor } from './contrast.mjs';

// An unparseable colour counts as opaque: a colour we cannot read is not treated as hidden.
const alphaOf = c => {
  if (!c) return 1;
  if (String(c).trim().toLowerCase() === 'transparent') return 0;
  try { const p = parseColor(c); return p && typeof p.a === 'number' ? p.a : 1; } catch { return 1; }
};

// The shadows of a list that paint: each is kept when its colour is not fully transparent and it has an offset, a blur, or a positive spread.
// A negative spread with no offset and no blur paints nothing. The list splits at its top-level commas (not the ones inside rgba(...)), and the
// inset keyword is skipped, never read as a colour.
function visibleShadows(s) {
  if (!s || s === 'none') return [];
  return s.split(/,(?![^(]*\))/).map(one => one.trim()).filter(one => {
    const t = one.replace(/\binset\b/gi, '');
    const colour = (t.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}|transparent|[a-z]{3,}/i) || [''])[0];
    if (alphaOf(colour) === 0) return false;
    const [x = 0, y = 0, blur = 0, spread = 0] = (t.replace(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi, '').match(/-?\d*\.?\d+/g) || []).map(parseFloat);
    return x !== 0 || y !== 0 || blur > 0 || spread > 0;
  });
}

// The least effective opacity at which any focus indicator over any backdrop reaches 3:1 (WCAG 2.2 SC 1.4.11), derived by bisection from the contrast formula
// (the test re-derives it). A floor below which a control is not visibly focused: necessary, never sufficient, since a control above it can still fail 1.4.11 on its real colours.
// This floor, 0.3289, comes from applying WCAG 2.2's relative-luminance and contrast formulas to the blended colour a * I + (1 - a) * B before any 8-bit rounding; with every blended colour rounded to 8 bits it would be 0.3268, so between 0.3268 and 0.3289 the guard refuses on the safe side.
export const MIN_FOCUS_OPACITY = 0.3289;

// SC 2.4.7 Focus Visible: :focus-visible matches and the focus ADDS a visible outline or shadow (an unchanged one does not count).
export function focusVisible(focused, unfocused) {
  if (!focused.focusVisible) return false;
  // Below the floor the control's outline and shadow are not seen, whether the opacity is the control's own or an ancestor's.
  if (focused.opacity < MIN_FOCUS_OPACITY) return false;
  const outline = focused.outlineStyle !== 'none' && parseFloat(focused.outlineWidth) > 0 && alphaOf(focused.outlineColor) > 0
    && (focused.outlineStyle !== unfocused.outlineStyle || focused.outlineWidth !== unfocused.outlineWidth || focused.outlineColor !== unfocused.outlineColor);
  // The focused state must ADD a visible shadow: one the unfocused state does not already show.
  const before = visibleShadows(unfocused.boxShadow);
  const shadow = visibleShadows(focused.boxShadow).some(v => !before.includes(v));
  return outline || shadow;
}

// SC 2.5.8 Target Size (Minimum), boxes as { x, y, w, h }: a target 24 by 24 CSS px passes; an undersized one passes the spacing exception
// only when a 24 px diameter circle centred on its box's centre meets no other target's box and no other undersized target's circle.
// Touching at one point does not meet (the strict tests below). No number of ours: the 24 is the standard's.
export const TARGET_MIN = 24;
const RADIUS = TARGET_MIN / 2;
const undersized = b => b.w < TARGET_MIN || b.h < TARGET_MIN;
const centreOf = b => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
export function targetOk(t, others) {
  if (!undersized(t)) return true;
  const c = centreOf(t);
  return others.every(o => {
    const dx = Math.max(o.x - c.x, 0, c.x - (o.x + o.w));
    const dy = Math.max(o.y - c.y, 0, c.y - (o.y + o.h));
    if (Math.hypot(dx, dy) < RADIUS) return false; // the circle reaches the other target's box
    if (!undersized(o)) return true;
    const oc = centreOf(o);
    return Math.hypot(oc.x - c.x, oc.y - c.y) >= 2 * RADIUS; // the other undersized target's circle is clear
  });
}
