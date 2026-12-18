// The picker's page script (docs/AMOUNT-PICKER.md section 4.3): one inline script that the generator hashes into the page's CSP.
// It runs the parse rule and the stub of amount-picker.mjs, serialised from that same source, so the browser and the tests share one copy of each.
// No src, no eval, no inline handler, and one request, to this site's quote route: the page's own form and buttons are wired with addEventListener here.
import { MINIMUM_MINOR, UNKNOWN_LIMIT_DIGITS, COUNTRIES_POSTAL, COUNTRIES_SOLD, QUOTE_TIMEOUT_MS, centsText, getQuote, openPayment, parseOther, readQuote, startCheckout } from './amount-picker.mjs';

// JSON that cannot close the script element or break out of it: the characters that matter are written as \u escapes.
const ESC = String.fromCharCode(92) + 'u';
const SPECIAL = new RegExp('[<>&' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const safeJson = value => JSON.stringify(value).replace(SPECIAL, c => ESC + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function pickerScriptHtml({ copy, euOn }) {
  // The EU line's text is served only while its switch is on: with it off the page data carries no trace of the unreviewed line.
  const shown = euOn ? copy : Object.fromEntries(Object.entries(copy).filter(([k]) => k !== 'topup.eu.line'));
  const config = safeJson({ copy: shown, euOn: Boolean(euOn), minimumMinor: MINIMUM_MINOR, unknownDigits: UNKNOWN_LIMIT_DIGITS, sold: COUNTRIES_SOLD, postal: COUNTRIES_POSTAL, quoteTimeoutMs: QUOTE_TIMEOUT_MS });
  return `<script>
(function () {
"use strict";
var CFG = ${config};
var MINIMUM_MINOR = CFG.minimumMinor;
var UNKNOWN_LIMIT_DIGITS = CFG.unknownDigits;
var parseOther = (${parseOther.toString()});
var startCheckout = (${startCheckout.toString()});
var openPayment = (${openPayment.toString()});
var centsText = (${centsText.toString()});
var readQuote = (${readQuote.toString()});
var getQuote = (${getQuote.toString()});
var QUOTE_TIMEOUT_MS = CFG.quoteTimeoutMs;
var form = document.querySelector(".amount-picker form");
var field = document.getElementById("amount-other");
var country = document.getElementById("topup-country");
var postalRow = document.getElementById("topup-postal-row");
var postal = document.getElementById("topup-postal");
var totalPlace = document.getElementById("topup-total");
var alertBox = document.getElementById("amount-alert");
var button = document.getElementById("topup-continue");
var quote = null, quoteKey = "", asking = 0, pending = false;
var refused = null; // the place the service last refused, with the error it gave

function el(tag, text) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; }

function needsPostal() { return CFG.postal.indexOf(country.value) >= 0; }
function placeNow() { return country.value + " " + (needsPostal() ? postal.value.trim() : ""); }

// The amount chosen right now in cents, or null while there is none.
function amountNow() {
  var chosen = form.querySelector("input[name=amount]:checked");
  if (!chosen) return null;
  if (chosen.value !== "other") return parseInt(chosen.value, 10);
  var r = parseOther(field.value, { limitMinor: null });
  return r.ok ? r.amountMinor : null;
}

// What a quote is asked for, or null until the amount and the place are whole.
function askedNow() {
  var amountMinor = amountNow();
  var code = needsPostal() ? postal.value.trim() : null;
  if (amountMinor === null || !country.value || code === "") return null;
  return { amount_minor: amountMinor, currency: "USD", country: country.value, postal_code: code };
}

// The figures of section 3.6, for the first screen or for the review.
function figures(q, onReview) {
  function line(key, minor) { var money = centsText(CFG.copy["topup.amount"], minor); return CFG.copy[key].replace("[amount]", function () { return money; }); }
  var credit = line("topup.total.credit", q.credit_minor);
  var pay = line("topup.total.pay", q.total_minor);
  if (q.country !== "US") return [pay, line("topup.total.tax-included", q.tax_minor), credit];
  var before = line("topup.total.before-tax", q.amount_minor);
  return onReview ? [before, line("topup.total.tax", q.tax_minor), pay, credit] : [before, CFG.copy["topup.total.tax-later"]];
}

function showTotal(lines) { totalPlace.replaceChildren.apply(totalPlace, lines.map(function (t) { return el("p", t); })); }

// The figures of an earlier choice go at once.
function dropQuote() {
  if (!quoteKey) return;
  quoteKey = ""; quote = null; pending = false; asking++;
  showTotal([]);
}

// The place of the total while no quote is asked: the country sentence, then the amount sentence, then the postal code sentence.
function idlePlace() {
  if (!country.value) return [CFG.copy["topup.total.choose"]];
  if (amountNow() === null) return [CFG.copy["topup.total.choose-amount"]];
  return needsPostal() && !postal.value.trim() ? [CFG.copy["topup.total.enter-postal"]] : [];
}

// Ask when the choice is whole and has changed. An answer to an earlier choice is dropped.
function refresh(again) {
  var asked = askedNow();
  var key = asked ? JSON.stringify(asked) : "";
  if (!again && key === quoteKey) { if (!key) showTotal(idlePlace()); return; }
  quoteKey = key; quote = null; pending = Boolean(asked);
  var mine = ++asking;
  if (!asked) { showTotal(idlePlace()); return; }
  showTotal([CFG.copy["topup.total.working"]]);
  getQuote(asked).then(function (r) {
    if (mine !== asking) return;
    pending = false;
    // A code refused for a country that uses none names no field on the screen: the total has failed.
    if (r && r.code === "postal_code_unknown" && !needsPostal()) r = null;
    if (r && r.code) {
      quoteKey = ""; showTotal([]);
      // the last refusal's error goes first: it may stand at the other field
      if (refused) clearPlaceError(refused.node, refused.id);
      refused = r.code === "country_not_offered"
        ? { place: placeNow(), node: country, id: "country-error", key: "topup.error.country-refused" }
        : { place: placeNow(), node: postal, id: "postal-error", key: "topup.error.postal-refused" };
      placeError(refused.node, refused.id, refused.key);
      // The buyer may be anywhere on the page: the alert region says it once, unseen there, and focus stays.
      var said = el("p", CFG.copy[refused.key]);
      said.className = "unseen";
      said.id = refused.id + "-said";
      alertBox.replaceChildren(said);
      return;
    }
    if (r && refused) { clearPlaceError(refused.node, refused.id); refused = null; }
    quote = r;
    showTotal(r ? figures(r, false) : [CFG.copy["topup.total.failed"]]);
  });
}

function clearPlaceError(node, id) {
  var old = document.getElementById(id);
  if (old) old.remove();
  // the unseen copy in the alert region goes with the visible error; another error there stays
  var said = document.getElementById(id + "-said");
  if (said) said.remove();
  node.removeAttribute("aria-invalid");
  node.removeAttribute("aria-describedby");
}

function placeError(node, id, key) {
  clearPlaceError(node, id);
  var p = el("p", CFG.copy[key]);
  p.id = id;
  p.className = "error";
  node.insertAdjacentElement("afterend", p);
  node.setAttribute("aria-invalid", "true");
  node.setAttribute("aria-describedby", id);
}

function clearError() {
  alertBox.replaceChildren();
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

// Shows the field error without moving focus. Choosing Other announces it, so it goes into the alert region; Continue moves focus to the field, which says it.
function showFieldError(key, announce) {
  clearError();
  var p = el("p", CFG.copy[key]);
  p.id = "amount-error";
  p.className = "error";
  // The error goes under the hint, which sits directly under the field.
  var hint = document.getElementById("amount-hint");
  if (announce) alertBox.appendChild(p);
  else (hint || field).insertAdjacentElement("afterend", p);
  field.setAttribute("aria-invalid", "true");
  field.setAttribute("aria-describedby", "amount-hint amount-minimum amount-error");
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
  return set;
}

function review(asked, first) {
  var copy = CFG.copy;
  var current = first;
  var orderId = crypto.randomUUID();
  var sending = false;
  var section = el("section");
  section.className = "review";
  var h1 = el("h1", copy["topup.review.heading"]);
  h1.tabIndex = -1;
  var ul = el("ul");
  function fill() {
    ul.replaceChildren.apply(ul, figures(current, true).concat(copy["topup.review.expiry"]).map(function (t) { return el("li", t); }));
  }
  fill();
  var status = el("p");
  status.setAttribute("role", "status");
  var refusal = el("p");
  refusal.setAttribute("role", "alert");
  var confirm = el("button", copy["topup.review.confirm"]);
  confirm.type = "button";
  var askedKey = JSON.stringify(asked);
  // Never disabled: a second press while one is being sent is ignored, and so is Back. Both are marked for a screen reader meanwhile.
  // Settles once: the answer or the time limit, whichever comes first; an answer after that is dropped.
  function settle(r) {
    sending = false;
    confirm.removeAttribute("aria-disabled");
    back.removeAttribute("aria-disabled");
    status.textContent = "";
    // An accepted hand-off uses up the quote (one quote makes one order) and opens the payment, for an answer in time only.
    if (r && r.ok && typeof r.transactionId === "string" && r.transactionId) {
      if (askedKey === quoteKey) dropQuote();
      openPayment(r.transactionId);
      return;
    }
    // The first screen is written only while this review's choice is still the one on it.
    // The review writes its own message and figures every time; only the first screen is held to this choice.
    var mine = askedKey === quoteKey;
    var next = r && r.code === "quote_changed" ? readQuote(r.quote, asked) : null;
    if (!next) {
      // A refused hand-off drops its quote, so that Back and Continue ask the service again.
      if (mine) dropQuote();
      refusal.textContent = copy["topup.error.checkout"];
      return;
    }
    current = next;
    fill();
    refusal.textContent = copy["topup.total.changed"];
    if (mine) { quote = next; showTotal(figures(next, false)); }
  }
  confirm.addEventListener("click", function () {
    if (sending) return;
    sending = true;
    confirm.setAttribute("aria-disabled", "true");
    back.setAttribute("aria-disabled", "true");
    refusal.textContent = "";
    status.textContent = copy["topup.status.sending"];
    var answered = false;
    // The limit is a moment, not only a timer: an answer handled after it is late even if the timer has not run.
    var deadline = performance.now() + QUOTE_TIMEOUT_MS;
    var timer = setTimeout(function () { once(null); }, QUOTE_TIMEOUT_MS);
    function once(r) { if (answered) return; answered = true; clearTimeout(timer); settle(performance.now() > deadline ? null : r); }
    startCheckout({ orderId: orderId, quoteId: current.quote_id }).then(once, function () { once(null); });
  });
  var back = el("button", copy["topup.review.back"]);
  back.type = "button";
  back.setAttribute("data-action", "back");
  section.appendChild(h1);
  section.appendChild(ul);
  section.appendChild(el("p", copy["topup.review.estimate"]));
  section.appendChild(confirm);
  // DRAFT, pending legal review: the EU line passes a legal review before it ships. Shown only while its switch is on.
  section.appendChild(back);
  section.appendChild(status);
  section.appendChild(refusal);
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
    if (sending) return;
    section.replaceWith(picker);
    // no quote left (a refusal or an accepted hand-off): the first screen asks again by itself
    refresh(false);
    var sel = picker.querySelector("input[name=amount]:checked");
    if (sel) sel.focus();
  });
}

// The countries, named by the browser in the page's language and sorted by that name. None is preselected.
var lang = (document.documentElement && document.documentElement.lang) || "en";
var names = new Intl.DisplayNames([lang], { type: "region" });
CFG.sold.map(function (code) { return [names.of(code) || code, code]; })
  .sort(function (a, b) { return a[0].localeCompare(b[0], lang); })
  .forEach(function (c) { var o = el("option", c[0]); o.value = c[1]; country.appendChild(o); });
postalRow.hidden = !needsPostal();
// Only now does Continue submit: before the script runs, a press or Enter posts nothing.
button.type = "submit";

form.addEventListener("submit", function (e) {
  e.preventDefault();
  clearError();
  clearPlaceError(country, "country-error");
  clearPlaceError(postal, "postal-error");
  // Every field in error is named at once, in page order, and focus goes to the first.
  var first = null;
  if (!country.value) { placeError(country, "country-error", "topup.error.country"); first = country; }
  else if (needsPostal() && !postal.value.trim()) { placeError(postal, "postal-error", "topup.error.postal"); first = postal; }
  else if (refused && refused.place === placeNow()) { placeError(refused.node, refused.id, refused.key); first = refused.node; }
  var chosen = form.querySelector("input[name=amount]:checked");
  if (!chosen) { var set = showChoiceError(); first = first || set; }
  else if (chosen.value === "other") {
    var r = parseOther(field.value, { limitMinor: null });
    if (!r.ok) { showFieldError(r.messageKey); first = first || field; }
  }
  if (first) { first.focus(); return; }
  var asked = askedNow();
  var same = JSON.stringify(asked) === quoteKey;
  if (same && quote) review(asked, quote);
  else if (!(same && pending)) refresh(true);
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
  var asked = askedNow();
  if (quoteKey && (!asked || JSON.stringify(asked) !== quoteKey)) dropQuote();
  // With a country chosen, the place of the total stays empty while the buyer types.
  else if (!quoteKey && country.value) showTotal([]);
});
postal.addEventListener("input", function () {
  clearPlaceError(postal, "postal-error");
  dropQuote();
  showTotal([]);
});
// A field left as it was before the typing sends no change event: leaving it asks again, unless its place is the one just refused.
function askAgainOnLeave() {
  if (!totalPlace.children.length && !(refused && refused.place === placeNow())) refresh(false);
}
field.addEventListener("blur", askAgainOnLeave);
postal.addEventListener("blur", askAgainOnLeave);
// Choosing a preset clears the field's error and keeps the typed text.
// Choosing Other (a radio change) runs the parser on the kept text and shows its error, without moving focus. An empty field shows none.
// Every change of the amount, the country or the postal code asks for the total again.
form.addEventListener("change", function (e) {
  var t = e.target;
  if (!t) return;
  if (t.name === "country") {
    // A code typed for the last country is not an answer for this one.
    postal.value = "";
    postalRow.hidden = !needsPostal();
    clearPlaceError(country, "country-error");
    clearPlaceError(postal, "postal-error");
  } else if (t.name === "amount") {
    var r = t.value !== "other" || field.value === "" ? null : parseOther(field.value, { limitMinor: null });
    if (!r || r.ok) clearError();
    else showFieldError(r.messageKey, true);
  }
  refresh(false);
});
})();
</script>`;
}
