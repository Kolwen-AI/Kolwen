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
var wanted = 0; // the asking whose answer opens the review: the one Continue waits for
var pressed = []; // where Continue stood on the screen at each press since the first screen came
var toldClosed = false; // whether the message of a closed review stands under Continue
// That message speaks of the choice the review was for, so a change of the choice puts the plain sentence in its place, once.
function choiceChanged() {
  if (!toldClosed) return;
  toldClosed = false;
  tellBack([CFG.copy["topup.review.closed"]], true);
}
function placeOfContinue() { return button.getBoundingClientRect ? button.getBoundingClientRect() : null; }
// DRAFT: what a buyer is told on coming back from a review. It stands after Continue, so that Continue never moves down for it.
var after = el("div");
after.setAttribute("role", "status");
button.insertAdjacentElement("afterend", after);
// ear: a sentence for a screen reader alone, said before the message.
function tellBack(lines, draft, ear) {
  after.textContent = "";
  if (!lines.length) return;
  var box = el("div");
  if (draft) { box.className = "draft"; box.appendChild(el("p", CFG.copy["topup.terms.mark"])); }
  if (ear) { var said = el("p", ear); said.className = "unseen"; box.appendChild(said); }
  lines.forEach(function (t) { box.appendChild(el("p", t)); });
  after.appendChild(box);
}

function el(tag, text) { var n = document.createElement(tag); if (text !== undefined) n.textContent = text; return n; }

function needsPostal() { return CFG.postal.indexOf(country.value) >= 0; }
// the place and the pack a refusal is about
function placeNow() { return country.value + " " + (needsPostal() ? postal.value.trim() : "") + " " + amountNow(); }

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
function showTotal(lines, q) {
  totalPlace.textContent = "";
  lines.forEach(function (t) { totalPlace.appendChild(el("p", t)); });
  var keys = noticeKeys(q, false);
  writeNotice(noticePlace, keys);
}

// DRAFT: a stop the service names: its words stand where the total would, with no figure, until the choice changes or Continue asks again.
function showStop(code) {
  showTotal([]);
  toldClosed = false;
  tellBack([]);
  noticed = true;
  var box = el("div");
  box.className = "draft";
  box.appendChild(el("p", CFG.copy["topup.terms.mark"]));
  box.appendChild(el("p", CFG.copy["topup." + code.split("_").join("-")]));
  totalPlace.appendChild(box);
}

// DRAFT: the line about a payment, shown only where a quote's answer says so; it never stands on a guess of this page.
var noticePlace = document.getElementById("topup-notice");
// Once a buyer was told of a payment, no line asks to confirm or check again: the sentence is cut before that.
var noticed = false;
function sentence(key) { return CFG.copy[noticed ? key + "-noticed" : key]; }
// The sentence on paying again says where the confirm button is: on the review it is below the notice.
function noticeKeys(q, onReview) {
  var again = onReview ? "topup.notice-replace" : "topup.notice-replace-above";
  return !q ? [] : q.notice === "payment_booking" ? ["topup.notice-booking", again] : q.notice === "payment_open" ? ["topup.notice-open"] : [];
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
    if (refused) { clearPlaceError(refused.node, refused.id); refused = null; }
    // A code refused for a country that uses none names no field on the screen: the total has failed.
    if (r && r.code === "postal_code_unknown" && !needsPostal()) r = null;
    if (r && r.code && r.code.indexOf("payment_") === 0) { quoteKey = ""; showStop(r.code); return; }
    if (r && r.code) {
      quoteKey = ""; showTotal([]);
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
    quote = r;
    showTotal(r ? figures(r, false) : [CFG.copy["topup.total.failed"]], r);
    if (r && mine === wanted) { wanted = 0; review(asked, r); }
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
  // The key never opens nearer to where Continue stood than its own height: room is set above it, in this task, before any paint.
  function keepApart(places) {
    if (!places.length || !confirm.getBoundingClientRect) return;
    var key = confirm.getBoundingClientRect();
    function near(p) { return key.top - p.bottom < key.height && p.top - key.bottom < key.height; }
    if (!places.some(near)) return;
    var lowest = Math.max.apply(null, places.map(function (p) { return p.bottom; }));
    keyGroup.style.marginTop = Math.ceil(lowest + key.height - key.top) + "px";
  }
  var status = el("p");
  status.setAttribute("role", "status");
  var refusal = el("p");
  refusal.setAttribute("role", "alert");
  var confirm = el("button", copy["topup.review.confirm"]);
  confirm.type = "button";
  confirm.setAttribute("data-action", "confirm");
  var keyGroup = el("div");
  var keyMark = el("p", copy["topup.terms.mark"]);
  keyMark.hidden = true;
  keyGroup.className = "keygroup";
  keyGroup.appendChild(keyMark);
  keyGroup.appendChild(confirm);
  // A review is written once: its words, total, notice and key stay until it is gone. DRAFT: beside a payment being booked the key says that it buys one more pack and what that costs.
  if (current.notice === "payment_booking") {
    var money = centsText(copy["topup.amount"], current.total_minor);
    confirm.textContent = copy["topup.review.buy-more"].replace("[amount]", function () { return money; });
    keyGroup.className = "keygroup draft";
    keyMark.hidden = false;
  }
  var askedKey = JSON.stringify(asked);
  // a press that was on the key meets the heading, never a field
  function headingFocus() {
    var heading = document.querySelector("h1");
    if (heading) { heading.tabIndex = -1; heading.focus(); }
  }
  // Never disabled: a second press while one is being sent is ignored, and so is Back. Both are marked for a screen reader meanwhile.
  // Settles once: the answer or the time limit, whichever comes first; an answer after that is dropped.
  function settle(r) {
    sending = false;
    confirm.removeAttribute("aria-disabled");
    back.removeAttribute("aria-disabled");
    status.textContent = "";
    // An accepted hand-off opens the payment only when the quote it accepted reads as this choice and has the total on the screen.
    // Only then is the quote used up (one quote makes one order). An answer in time only.
    var accepted = Boolean(r && r.ok === true && typeof r.transactionId === "string" && r.transactionId.trim() && !("code" in r) && !("notice" in r));
    // A stop on a payment, or an order already paid: the review closes, the first screen says it, and nothing asks again by itself.
    var stop = [r && r.code, r && r.quote && r.quote.code].filter(function (c) { return ["payment_held", "payment_under_way", "payment_unknown", "order_paid"].indexOf(c) >= 0; })[0];
    if (stop) {
      section.replaceWith(picker);
      pressed = [];
      quoteKey = ""; quote = null; pending = false; asking++;
      showStop(stop);
      headingFocus();
      return;
    }
    // An answer is one thing: "the quote changed" beside a yes or a transaction id, and a yes whose quote refuses the place, are two, and cannot be used. A stop, read above, wins over both.
    if (r && (r.code === "quote_changed" ? r.ok === true || r.transactionId != null : r.ok === true && r.quote && ["country_not_offered", "postal_code_unknown"].indexOf(r.quote.code) >= 0)) { r = null; accepted = false; }
    var next = r && (accepted || r.code === "quote_changed") ? readQuote(r.quote, asked) : null;
    var mine = askedKey === JSON.stringify(askedNow());
    if (!next) {
      // A refused hand-off drops its quote, so that Back and Continue ask the service again.
      if (mine) dropQuote();
      if (!r || r.ok !== false) noticed = true;
      refusal.textContent = copy["topup.error.checkout"];
      return;
    }
    var had = noticeKeys(current, true).join(), has = noticeKeys(next, true).join();
    // A fresh quote for one that had expired may hold the same figures: the pack's price is fixed, so an equal total means an equal tax too.
    var moved = next.total_minor !== current.total_minor;
    // Nothing the review shows would change: it stays, and says so.
    if (!accepted && !moved && has === had) {
      current = next;
      refusal.textContent = sentence("topup.total.same");
      return;
    }
    // Anything else closes the review. A notice that is not on this review is read before any payment window opens.
    var held = has !== "" && has !== had;
    section.replaceWith(picker);
    pressed = [];
    if (mine) { quote = next; showTotal(figures(next, false), next); }
    else refresh(false);
    headingFocus();
    if (accepted && !moved && !held) {
      // an answer that names no payment has taken the notice away already
      // a window may have opened before the throw, so this line never says that nothing was charged
      noticed = true;
      try { openPayment(r.transactionId); } catch (e) { tellBack([copy["topup.error.checkout"]]); }
      return;
    }
    var lines = [];
    if (moved) lines.push(sentence("topup.total.changed"));
    if (held) lines.push(copy["topup.held-press"]);
    if (!lines.length) lines.push(sentence("topup.total.same"));
    // where the message does not already say that no window was opened, the ear is told that the review closed
    toldClosed = true;
    tellBack(lines, true, held ? "" : copy["topup.review.closed"]);
  }
  confirm.addEventListener("keydown", function (e) {
    // one hold is one press
    if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault();
  });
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
  section.appendChild(keyGroup);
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
  // where the hand may still be: at Continue as it was pressed, or as it stands now
  var places = pressed.concat(placeOfContinue() || []);
  pressed = [];
  picker.replaceWith(section);
  h1.focus();
  // filled once the review is on the screen, so that it is told there
  writeNotice(warning, noticeKeys(current, true));
  keepApart(places);
  back.addEventListener("click", function () {
    if (sending) return;
    section.replaceWith(picker);
    pressed = [];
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
  // first of all: the press itself takes lines away, and Continue moves
  pressed = pressed.concat(placeOfContinue() || []);
  toldClosed = false;
  clearError();
  clearPlaceError(country, "country-error");
  clearPlaceError(postal, "postal-error");
  // Every field in error is named at once, in page order, and focus goes to the first.
  var first = null;
  if (!country.value) { placeError(country, "country-error", "topup.error.country"); first = country; }
  else if (needsPostal() && !postal.value.trim()) { placeError(postal, "postal-error", "topup.error.postal"); first = postal; }
  else if (refused && refused.place === placeNow()) { placeError(refused.node, refused.id, refused.key); first = refused.node; }
  tellBack([]);
  var chosen = form.querySelector("input[name=amount]:checked");
  if (!chosen) { var set = showChoiceError(); first = first || set; }
  if (first) { first.focus(); return; }
  var asked = askedNow();
  var same = JSON.stringify(asked) === quoteKey;
  // Continue opens no payment window and always asks anew; the review opens with that answer, unless one for this choice is already on its way
  if (!(same && pending)) refresh(true);
  wanted = asking;
});

postal.addEventListener("input", function () {
  clearPlaceError(postal, "postal-error");
  dropQuote();
  showTotal([]);
  choiceChanged();
});
// A field left as it was before the typing sends no change event: leaving it asks again, unless its place is the one just refused: that one shows its error again.
function askAgainOnLeave() {
  if (totalPlace.children.length) return;
  if (refused && refused.place === placeNow()) placeError(refused.node, refused.id, refused.key);
  else refresh(false);
}
postal.addEventListener("blur", askAgainOnLeave);
// The arrow keys and the letters change a closed list at each press, so a country may only be passed by; a pointer chooses one.
country.addEventListener("keydown", function () { byKey = true; });
country.addEventListener("pointerdown", function () { byKey = false; });
// Every change of the amount, the country or the postal code asks for the total again.
form.addEventListener("change", function (e) {
  var t = e.target;
  if (!t) return;
  choiceChanged();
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
