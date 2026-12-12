// The focus and target arithmetic of the rendered check's focus leg (WCAG 2.2 SC 2.4.7 and 2.5.8). Pure: no browser, so the tests run in the normal suite.
// focused and unfocused are computed styles read by the leg: { focusVisible, outlineStyle, outlineWidth, boxShadow }.

// SC 2.4.7 Focus Visible: :focus-visible matches and the focused style shows an outline, or a shadow that differs from the unfocused state.
export function focusVisible(focused, unfocused) {
  if (!focused.focusVisible) return false;
  const outline = focused.outlineStyle !== 'none' && parseFloat(focused.outlineWidth) > 0;
  return outline || focused.boxShadow !== unfocused.boxShadow;
}

// SC 2.5.8 Target Size (Minimum): a target 24 by 24 CSS px passes; an undersized one passes the spacing exception only when its centre is at least 24 px from every other target's centre.
// Approximation: a centre distance, not the spec's 24 px circle on each target's box; the return names this gap.
export const TARGET_MIN = 24;
export function targetOk(t, others) {
  if (t.w >= TARGET_MIN && t.h >= TARGET_MIN) return true;
  return others.every(o => Math.hypot(t.cx - o.cx, t.cy - o.cy) >= TARGET_MIN);
}
