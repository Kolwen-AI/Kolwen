// The picker's page script (docs/AMOUNT-PICKER.md section 4.3): one inline script that the generator hashes into the page's CSP.
// It runs the parse rule and the stub of amount-picker.mjs, serialised from that same source, so the browser and the tests share one copy of each.
// No src, no eval, no inline handler, and one request, to this site's quote route: the page's own form and buttons are wired with addEventListener here.
import { PACKS, COUNTRIES_POSTAL, COUNTRIES_SOLD, EU_LINE_COUNTRIES, COUNTRY_WAIT_MS, QUOTE_TIMEOUT_MS, centsText, creditsText, getQuote, openPayment, readQuote, startCheckout } from './amount-picker.mjs';

// JSON that cannot close the script element or break out of it: the characters that matter are written as \u escapes.
const ESC = String.fromCharCode(92) + 'u';
const SPECIAL = new RegExp('[<>&' + String.fromCharCode(0x2028, 0x2029) + ']', 'g');
const safeJson = value => JSON.stringify(value).replace(SPECIAL, c => ESC + c.charCodeAt(0).toString(16).padStart(4, '0'));

export function pickerScriptHtml({ copy, euOn }) {
  // The EU line's text is served only while its switch is on: with it off the page data carries no trace of the unreviewed line.
  // The held estimate is never in the page data either.
  const kept = Object.fromEntries(Object.entries(copy).filter(([k]) => k !== 'topup.terms.estimate'));
  const shown = euOn ? kept : Object.fromEntries(Object.entries(kept).filter(([k]) => k !== 'topup.eu.line'));
  const config = safeJson({ copy: shown, euOn: Boolean(euOn), ...(euOn ? { euCountries: EU_LINE_COUNTRIES } : {}), packs: PACKS, sold: COUNTRIES_SOLD, postal: COUNTRIES_POSTAL, quoteTimeoutMs: QUOTE_TIMEOUT_MS });
  return `<script>
(function () {
"use strict";
var CFG = ${config};
var PACKS = CFG.packs;
var creditsText = (${creditsText.toString()});
var startCheckout = (${startCheckout.toString()});
var openPayment = (${openPayment.toString()});
var centsText = (${centsText.toString()});
var readQuote = (${readQuote.toString()});
var getQuote = (${getQuote.toString()});
var QUOTE_TIMEOUT_MS = CFG.quoteTimeoutMs;
var COUNTRY_WAIT_MS = ${COUNTRY_WAIT_MS};
var form = document.querySelector(".amount-picker form");
var country = document.getElementById("topup-country");
var postalRow = document.getElementById("topup-postal-row");
var postal = document.getElementById("topup-postal");
var totalPlace = document.getElementById("topup-total");
var alertBox = document.getElementById("amount-alert");
var button = document.getElementById("topup-continue");
var quote = null, quoteKey = "", asking = 0, pending = false;
var refused = null; // the place the service last refused, with the error it gave
var byKey = false; // whether the country list was last worked by the keyboard

function el(tag, text) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; }

function needsPostal() { return CFG.postal.indexOf(country.value) >= 0; }
function placeNow() { return country.value + " " + (needsPostal() ? postal.value.trim() : ""); }

// The amount chosen right now in cents, or null while there is none.
function amountNow() {
  var chosen = form.querySelector("input[name=amount]:checked");
  if (!chosen) return null;
  return parseInt(chosen.value, 10);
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
  var credit = CFG.copy["topup.total.credit"].replace("[amount]", function () { return creditsText(q.credits); });
  var pay = line("topup.total.pay", q.total_minor);
  if (q.country !== "US") return [pay, line("topup.total.tax-included", q.tax_minor), credit];
  var before = line("topup.total.before-tax", q.amount_minor);
  return onReview ? [before, line("topup.total.tax", q.tax_minor), pay, credit] : [before, CFG.copy["topup.total.tax-later"]];
}

// Emptied and filled by two calls every browser knows: a throw here would leave the buyer without a total.
// The notice belongs to one quote: it comes with that quote's figures and goes wherever they go.
function showTotal(lines, q) { totalPlace.textContent = ""; lines.forEach(function (t) { totalPlace.appendChild(el("p", t)); }); writeNotice(noticePlace, noticeKeys(q)); }

// DRAFT: the line about a payment, shown only where a quote's answer says so; it never stands on a guess of this page.
var noticePlace = document.getElementById("topup-notice");
// Once a buyer was told of a payment, no line says that nothing was charged or asks to try again: the sentence is cut before that.
var noticed = false;
function sentence(key) { return CFG.copy[noticed ? key + "-noticed" : key]; }
function noticeKeys(q) {
  return !q ? [] : q.notice === "payment_booking" ? ["topup.notice-booking"] : q.notice === "payment_checking" ? ["topup.notice-checking", "topup.notice-others"] : [];
}
// Written only when it changes, so that a screen reader is told once for an answer that stands; the focus stays where it is.
function writeNotice(place, keys) {
  if ((place.getAttribute("data-notice") || "") === keys.join()) return;
  place.setAttribute("data-notice", keys.join());
  place.textContent = "";
  if (!keys.length) return;
  noticed = true;
  var box = el("div");
  box.className = "draft";
  box.appendChild(el("p", CFG.copy["topup.terms.mark"]));
  keys.forEach(function (k) { box.appendChild(el("p", CFG.copy[k])); });
  place.appendChild(box);
}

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
// With a wait, in milliseconds, the old figures go at once and the asking comes after it, unless the choice has changed again by then.
function refresh(again, wait) {
  var asked = askedNow();
  var key = asked ? JSON.stringify(asked) : "";
  if (!again && key === quoteKey) { if (!key) showTotal(idlePlace()); return; }
  quoteKey = key; quote = null; pending = Boolean(asked);
  var mine = ++asking;
  if (!asked) { showTotal(idlePlace()); return; }
  showTotal([CFG.copy["topup.total.working"]]);
  if (wait) setTimeout(function () { if (mine === asking) ask(asked, mine); }, wait);
  else ask(asked, mine);
}

function ask(asked, mine) {
  getQuote(asked).then(function (r) {
    if (mine !== asking) return;
    pending = false;
    // a value the browser restores sends no change event: the answer is for the choice that was asked, so it is shown only while that is still the choice
    if (JSON.stringify(askedNow()) !== quoteKey) { refresh(false); return; }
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
    showTotal(r ? figures(r, false) : [sentence("topup.total.failed")], r);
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
  var oldChoice = document.getElementById("amount-choose-error");
  if (oldChoice) oldChoice.remove();
  var set = form.querySelector("fieldset");
  set.removeAttribute("aria-invalid");
  set.removeAttribute("aria-describedby");
  set.removeAttribute("tabindex");
}

function showChoiceError() {
  clearError();
  var set = form.querySelector("fieldset");
  var p = el("p", CFG.copy["topup.error.choose"]);
  p.id = "amount-choose-error";
  p.className = "error";
  set.appendChild(p);
  set.setAttribute("aria-invalid", "true");
  set.setAttribute("aria-describedby", "amount-choose-error");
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
  var pack = PACKS.filter(function (p) { return p.minor === asked.amount_minor; })[0];
  var named = CFG.copy["topup.pack"].replace("[credits]", function () { return creditsText(pack.credits); })
    .replace("[price]", function () { return CFG.copy["topup.amount"].replace("[amount]", function () { return String(pack.minor).slice(0, -2); }); });
  // Under the draft mark, above Confirm: the charged-back line.
  var draft = el("div");
  draft.className = "draft";
  draft.setAttribute("role", "group");
  draft.setAttribute("aria-label", copy["topup.terms.label"]);
  draft.appendChild(el("p", copy["topup.terms.mark"]));
  draft.appendChild(el("p", copy["topup.terms.s2"].replace("[N]", function () { return creditsText(pack.credits); }).split("[price]").join(String(pack.minor).slice(0, -2))));
  draft.appendChild(el("p", copy["topup.terms.chargeback"]));
  draft.appendChild(el("p", copy["topup.review.bank-charge"]));
  function fill() {
    var rows = [named].concat(figures(current, true)).concat(copy["topup.review.expiry"]).map(function (t) { return el("li", t); });
    // Outside the United States the price before tax stands beside the pack's price, under the draft mark.
    if (current.country !== "US") {
      var held = el("li");
      held.className = "draft";
      held.appendChild(el("p", copy["topup.terms.mark"]));
      held.appendChild(el("p", copy["topup.total.before-tax"].replace("[amount]", function () { return centsText(copy["topup.amount"], current.amount_minor); })));
      rows.splice(1, 0, held);
    }
    ul.replaceChildren.apply(ul, rows);
  }
  fill();
  // The same notice as above the choice, above Confirm. Filled once the review is on the screen, so that it is told there too.
  var warning = el("div");
  warning.setAttribute("aria-live", "polite");
  function tell() { writeNotice(warning, noticeKeys(current)); }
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
    // An accepted hand-off opens the payment only when the quote it accepted reads as this choice and has the total on the screen.
    // Only then is the quote used up (one quote makes one order). An answer in time only.
    var accepted = Boolean(r && r.ok && typeof r.transactionId === "string" && r.transactionId);
    var next = r && (accepted || r.code === "quote_changed") ? readQuote(r.quote, asked) : null;
    // A notice that is not on this review at this moment is read before the payment window opens: the accepted hand-off waits for a new Confirm.
    var fresh = noticeKeys(next).join();
    if (accepted && next && next.total_minor === current.total_minor && (!fresh || fresh === warning.getAttribute("data-notice"))) {
      if (askedKey === quoteKey) dropQuote();
      openPayment(r.transactionId);
      return;
    }
    // The first screen is written only while this review's choice is still the one on it.
    // The review writes its own message and figures every time; only the first screen is held to this choice.
    // The choice is read from the form: quoteKey is empty once a quote is dropped, though the choice stays.
    var mine = askedKey === JSON.stringify(askedNow());
    if (!next) {
      // A refused hand-off drops its quote, so that Back and Continue ask the service again.
      if (mine) dropQuote();
      refusal.textContent = sentence("topup.error.checkout");
      return;
    }
    // A fresh quote for one that had expired may hold the same figures: the pack's price is fixed, so an equal total means an equal tax too.
    var moved = next.total_minor !== current.total_minor;
    current = next;
    fill();
    tell();
    // An accepted quote at the same total is held for its notice alone, which says it: "your quote had expired" would be untrue.
    refusal.textContent = moved ? sentence("topup.total.changed") : accepted ? "" : sentence("topup.total.same");
    // DRAFT: the press that a new notice held back is told why no window opened; the next press takes the line away.
    if (accepted && !moved) {
      var why = el("div");
      why.className = "draft";
      why.appendChild(el("p", copy["topup.terms.mark"]));
      why.appendChild(el("p", copy["topup.held-press"]));
      refusal.appendChild(why);
    }
    // An accepted quote already has its order: it stays on this review, and the first screen drops it, so that Back asks a new one.
    if (mine && accepted) dropQuote();
    else if (mine) { quoteKey = askedKey; quote = next; showTotal(figures(next, false), next); }
  }
  // Enter or Space held down is one press: their repeats would answer what the first press has just put on the screen. Every other key, and a click with no key event, is untouched.
  confirm.addEventListener("keydown", function (e) { if (e.repeat && (e.key === "Enter" || e.key === " ") && !(e.ctrlKey || e.altKey || e.metaKey || e.shiftKey)) e.preventDefault(); });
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
  section.appendChild(el("p", copy["topup.currency"]));
  section.appendChild(ul);
  section.appendChild(draft);
  section.appendChild(el("p", copy["topup.review.estimate"]));
  section.appendChild(warning);
  section.appendChild(confirm);
  // DRAFT, pending legal review: the EU line passes a legal review before it ships. Shown only while its switch is on, for a country of its list.
  section.appendChild(back);
  section.appendChild(status);
  section.appendChild(refusal);
  // the EU line comes after the Confirm and Back row, so the row keeps its place whether or not the line shows
  // the line names no exception for an immediate start because this page takes no such request and hands none on: a test holds that, and the two are switched in the same step
  if (CFG.euOn && CFG.euCountries.indexOf(current.country) >= 0) {
    var eu = el("p", copy["topup.eu.line"]);
    eu.className = "eu-line";
    section.appendChild(eu);
  }
  var picker = form.closest("section");
  picker.replaceWith(section);
  h1.focus();
  tell();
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
showTotal(idlePlace());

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
  if (first) { first.focus(); return; }
  var asked = askedNow();
  var same = JSON.stringify(asked) === quoteKey;
  if (same && quote) review(asked, quote);
  else if (!(same && pending)) refresh(true);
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
postal.addEventListener("blur", askAgainOnLeave);
// The arrow keys and the letters change a closed list at each press, so a country may only be passed by; a pointer chooses one.
country.addEventListener("keydown", function () { byKey = true; });
country.addEventListener("pointerdown", function () { byKey = false; });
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
    clearError();
  }
  refresh(false, t.name === "country" && byKey ? COUNTRY_WAIT_MS : 0);
});
})();
</script>`;
}
