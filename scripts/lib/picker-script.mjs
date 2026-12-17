// The picker's page script (docs/AMOUNT-PICKER.md section 4.3): one inline script that the generator hashes into the page's CSP.
// It runs the parse rule and the stub of amount-picker.mjs, serialised from that same source, so the browser and the tests share one copy of each.
// No src, no network call, no eval, no inline handler: the page's own form and buttons are wired with addEventListener here.
import { MINIMUM_MINOR, UNKNOWN_LIMIT_DIGITS, amountText, parseOther, startCheckout } from './amount-picker.mjs';

// JSON that cannot close the script element or break out of it: the characters that matter are written as \u escapes.
const ESC = String.fromCharCode(92) + 'u';
const SPECIAL = new RegExp('[<>&' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const safeJson = value => JSON.stringify(value).replace(SPECIAL, c => ESC + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function pickerScriptHtml({ copy, euOn }) {
  // The EU line's text is served only while its switch is on: with it off the page data carries no trace of the unreviewed line.
  const shown = euOn ? copy : Object.fromEntries(Object.entries(copy).filter(([k]) => k !== 'topup.eu.line'));
  const config = safeJson({ copy: shown, euOn: Boolean(euOn), minimumMinor: MINIMUM_MINOR, unknownDigits: UNKNOWN_LIMIT_DIGITS });
  return `<script>
(function () {
"use strict";
var CFG = ${config};
var MINIMUM_MINOR = CFG.minimumMinor;
var UNKNOWN_LIMIT_DIGITS = CFG.unknownDigits;
var parseOther = (${parseOther.toString()});
var startCheckout = (${startCheckout.toString()});
var amountText = (${amountText.toString()});
var form = document.querySelector(".amount-picker form");
var field = document.getElementById("amount-other");
if (!form || !field) return;

function el(tag, text) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; }

function clearError() {
  var old = document.getElementById("amount-error");
  if (old) old.remove();
  var oldChoice = document.getElementById("amount-choose-error");
  if (oldChoice) oldChoice.remove();
  var set = form.querySelector("fieldset");
  set.removeAttribute("aria-invalid");
  set.setAttribute("aria-describedby", "amount-minimum");
  set.removeAttribute("tabindex");
  field.removeAttribute("aria-invalid");
  field.setAttribute("aria-describedby", "amount-hint amount-minimum");
}

// Shows the field error without moving focus: choosing Other is a radio change, not a submit.
function showFieldError(key) {
  clearError();
  var p = el("p", CFG.copy[key]);
  p.id = "amount-error";
  p.className = "error";
  // The error goes under the hint, which sits directly under the field.
  var hint = document.getElementById("amount-hint");
  (hint || field).insertAdjacentElement("afterend", p);
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", "amount-hint amount-minimum amount-error");
}

// Continue's error: the same element, then focus goes to the field.
function showError(key) {
  showFieldError(key);
  field.focus();
}

function showChoiceError() {
  clearError();
  var set = form.querySelector("fieldset");
  var p = el("p", CFG.copy["topup.error.choose"]);
  p.id = "amount-choose-error";
  p.className = "error";
  set.appendChild(p);
  set.setAttribute("aria-invalid", "true");
  set.setAttribute("aria-describedby", "amount-minimum amount-choose-error");
  set.setAttribute("tabindex", "-1");
  set.focus();
}

function review(amountMinor) {
  var copy = CFG.copy;
  var d = amountText(copy["topup.amount"], amountMinor);
  var section = el("section");
  section.className = "review";
  var h1 = el("h1", copy["topup.review.heading"]);
  h1.tabIndex = -1;
  var ul = el("ul");
  ul.appendChild(el("li", copy["topup.review.pay"].replace("[amount]", () => d)));
  ul.appendChild(el("li", copy["topup.review.credit"].replace("[amount]", () => d)));
  ul.appendChild(el("li", copy["topup.review.expiry"]));
  var confirm = el("button", copy["topup.review.confirm"]);
  confirm.type = "button";
  confirm.addEventListener("click", function () { void startCheckout(amountMinor, "USD"); });
  var back = el("button", copy["topup.review.back"]);
  back.type = "button";
  back.setAttribute("data-action", "back");
  section.appendChild(h1);
  section.appendChild(ul);
  section.appendChild(confirm);
  // DRAFT, pending legal review: the EU line passes a legal review before it ships. Shown only while its switch is on.
  section.appendChild(back);
  // the EU line comes after the Confirm and Back row, so the row keeps its place whether or not the line shows
  if (CFG.euOn) {
    var eu = el("p", copy["topup.eu.line"]);
    eu.className = "eu-line";
    section.appendChild(eu);
  }
  var picker = form.closest("section");
  picker.replaceWith(section);
  h1.focus();
  back.addEventListener("click", function () {
    section.replaceWith(picker);
    var sel = picker.querySelector("input[name=amount]:checked");
    if (sel) sel.focus();
  });
}

form.addEventListener("submit", function (e) {
  e.preventDefault();
  clearError();
  var chosen = form.querySelector("input[name=amount]:checked");
  if (!chosen) { showChoiceError(); return; }
  var amountMinor;
  if (chosen.value === "other") {
    var r = parseOther(field.value, { limitMinor: null });
    if (!r.ok) { showError(r.messageKey); return; }
    amountMinor = r.amountMinor;
  } else {
    amountMinor = parseInt(chosen.value, 10);
  }
  review(amountMinor);
});

// Typing in the amount field selects Other by setting the radio's checked state. No focus, no click and no write to the field.
// A script's own write fires no change event, so no parse runs here: the page's check shows an error only on Continue or on Other chosen on the radio.
function chooseOther() {
  var other = form.querySelector('input[name=amount][value="other"]');
  if (other && !other.checked) other.checked = true;
}
// Any change of the text removes every error on show, at once and silently, whatever the new text is: typing never shows an error.
field.addEventListener("input", function () {
  clearError();
  if (field.value !== "") chooseOther();
});
// Choosing a preset clears the field's error and keeps the typed text.
// Choosing Other (a radio change) runs the parser on the kept text and shows its error, without moving focus. An empty field shows none.
form.addEventListener("change", function (e) {
  if (!e.target || e.target.name !== "amount") return;
  if (e.target.value !== "other") { clearError(); return; }
  var r = field.value === "" ? null : parseOther(field.value, { limitMinor: null });
  if (!r || r.ok) clearError();
  else showFieldError(r.messageKey);
});
})();
</script>`;
}
