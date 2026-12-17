# Amount picker: design

Status: the picker is built and dark. It sits behind a page switch and an EU line switch, both off by default, and nothing is served until the page switch is turned on. The billing service is not designed here.

Scope: the control that lets a customer choose how much prepaid usage credit to buy, and the same control reused for a reload amount. It does not design the switches for pay-as-you-go, the monthly cap or auto-reload, and it does not design the billing service.

Rules this design follows:

- Credit packs come first: prepaid usage credit, bought in an amount the customer picks.
- The minimum is $20 for every purchase and every reload.
- Presets are $20, $50, $100 and $200, plus "Other", a custom amount up to the customer's own cap. Decision (a) in section 7 changes what Other's upper bound is: it is the purchase limit, not the monthly cap.
- Nothing is preselected.
- There is no discount at launch.
- Three account switches, shown the way claude.ai shows them:
  - pay-as-you-go, which the customer turns on;
  - a monthly cap, which starts at $0 and blocks auto-reload until the customer sets it;
  - auto-reload, off by default.
- The amount picker is the presets, Other, an inline minimum message and a server-side minimum check. It is UI for this site, and an input to the separate billing service's design.

Decided since the first draft (section 7 gives each in full):

- Other takes any whole-dollar amount from $20 up to Kolwen's purchase limit. The limit is checked by the billing service before money moves. It is not tied to the monthly cap.
- The picker shows and charges USD only.
- The picker sits on a page of its own that no page links to, behind a page switch.
- A review page comes before the provider's checkout.
- Outside the United States the total to pay, the tax in it and the credit it buys stand on the first screen. In the United States the price before tax stands there, and the tax is shown on the review page, before payment. Tax never comes out of the credit (section 3.6).
- Other takes whole dollars only.
- An EU refund line sits under the confirm button, behind its own switch.

---

## 1. Purpose and status

- The picker is one control. It asks for one amount and passes that amount on.
- It is built and dark. The component, its parser and the served script are in `scripts/lib/`, the page is `web-src/pages/topup.html`, and its `topup.*` keys are in `web-src/i18n/`. Nothing is served until the page switch is turned on.
- It stays behind the page switch and the EU line switch, both off by default. The billing service is not designed here, and section 6 still has typing rows that no test in `scripts/amount-picker.test.mjs` carries yet; rows 34 and 41 are carried by the browser leg in `scripts/rendered-check.mjs`. No workflow runs that leg, so its run, `node scripts/rendered-check.mjs --only focus`, is a named step before the page switch is turned on.
- The pricing page is not changed by this design: the purchase terms are a draft pending legal review, and nothing can be bought yet.

## 2. Where it lives

What exists today:

- `web/pricing.html`, generated from `web-src/pages/` and the keys in `web-src/i18n/`. It has a "Ways to buy" section.
- No page that is served has a `<form>`.
- There is no sign-in and no account page.
- `web/refund.html` and `TERMS.md` exist. This design does not change them.

Placement (decision (c)): the picker is a page of its own. No page links to it, so the navigation and the pricing page stay as they are. The page is tested in a test build that is never deployed, with the page switch on; every build that is served keeps the switch off. A link from another page may be added later. That link is not part of this design.

Two switches:

- **Page switch.** Off: the picker page is not built, not served, and no page links to it. On: the page is built. Default: off.
- **EU line switch.** Off: the review page is whole without the EU line, and no other element moves. On: the EU line shows under the review page's confirm button. Default: off.

Both switches are off by default. The page switch is the environment variable `KOLWEN_TOPUP`. It is on only when set to `1`, and it is read once when the site is built. With it off, nothing for the picker is written under `web/`, and nothing links to it. The EU line switch is `KOLWEN_TOPUP_EU`, on only when set to `1`. It is read when the site is built (`scripts/lib/legal-render.mjs`) and passed to the page script. With the switch off, the EU line is not shown, and its text is left out of the page's data. Every build that is served runs with both unset. The page switch is not turned on until the pricing and terms text on credit expiry matches the review page's expiry line.

What the picker needs that does not exist:

1. The purchase limit, read from the billing service once the service gives it. The page does not compute the limit.
2. The quote: the total, the tax and the credit for one amount and one place (section 4.4). The page asks for it; nothing answers yet.
3. A checkout hand-off. The confirm button calls `startCheckout` (section 4.3). It is a stub until the provider's checkout is wired, and it sends nothing until then.
4. The state after payment: what the page shows and does once a purchase is paid. Today the review stays on the page with Confirm and Back live: "Nothing has been charged" would be false to a buyer who has paid, and Back leads to a new order for a purchase already made. It needs its own code from the service (an order that is already paid), its own sentence and its own screen. It is owed before the checkout is wired.

The picker itself needs no account surface; whose account receives the credit is part of the hand-off and the billing service's design. Auto-reload and the monthly cap need an account surface; neither is designed here.

Smallest dark slice: the picker and the review page, served only when the page switch is on, with the EU line switch off.

Before the page switch is turned on, each of these is done. The first is done before the checkout is wired, if that comes earlier.

1. **One purchase for one decision.** The page ignores a second press while the first is being sent, and the billing service makes one transaction for one order id, whatever the page does (sections 3.7 and 4.3). The service's half is not built.
2. **The quote is answered.** The billing service answers the route of section 4.4, with a sandbox test for each kind of place named in section 3.6.
3. **The page without its script.** Continue does nothing until the script runs, and a visitor with scripts off reads why.
4. **The render check in CI** runs with the page switch on. Today it runs with the switch unset, and a committed top-up page fails it.
5. **The browser leg** passes: `node scripts/rendered-check.mjs --only focus`.

## 3. The component

### 3.1 States

| State | What the page shows | What the customer can do |
|---|---|---|
| Nothing chosen | The four presets and Other, none selected. The minimum message is shown before entry. | Choose a preset, choose Other, or type into the amount field, which selects Other. Or move on without choosing. Moving on without a choice does not submit; the page asks for a choice. |
| A preset chosen | The preset is selected and its indicator is shown. Other is not selected. | Choose another preset or Other, or type into the amount field, which selects Other and clears the preset. Continue. |
| A preset chosen, field holds text | The preset is selected and Other is not. The amount field keeps the text the customer typed, with no error, and is not marked invalid. | Continue, which uses the preset. Or choose Other, or type into the field, so that the kept text becomes the amount again. Choosing Other checks it at once; after typing, Continue checks it. |
| Other open and empty | Other is selected. The amount field is empty and labelled. The minimum message stays visible. The page also reaches this state when the customer empties a field they typed into; Other stays selected. | Type a whole-dollar amount, choose a preset instead, or continue (which asks for an amount). |
| Other below the minimum | An inline error under the field: the minimum message. The field is marked invalid and the error is tied to the field. | Correct the amount, or choose a preset, which removes the error and keeps the text. Changing the text removes the error. Continue stays blocked while Other is selected and the text fails the rules. |
| Other malformed | An inline error under the field: the malformed-entry message (`topup.error.format`). The field is marked invalid and the error is tied to the field. | Correct the entry, or choose a preset, which removes the error and keeps the text. Changing the text removes the error. Continue stays blocked while Other is selected and the text fails the rules. |
| Other valid, limit unknown | Other is selected and the amount is shown as a dollar amount. The page shows no upper bound and no number for the limit. | Continue, or change the amount or preset. The billing service checks the purchase limit and can refuse (see Server refusing). |
| Other valid, limit known | Other is selected and the amount is shown as a dollar amount. The page has the limit and the amount is within it. | Continue, or change the amount or preset. |
| Other above the limit, or longer than the bound | An inline error under the field: the above-limit message (`topup.error.limit`), shown whether or not the limit is known. The field is marked invalid and the error is tied to the field. | Lower the amount, or choose a preset within the limit, which removes the error and keeps the text. Changing the text removes the error. Continue stays blocked while Other is selected and the text fails the rules. |
| Two or more fields in error | Continue shows the error of every field that has one, each tied to its field, and moves focus to the first. | Correct each field. |
| No country chosen | The country field stands above the amounts. The total's place says "Choose your country to see the total to pay." | Choose a country. Continue asks for it, with an error tied to the field. |
| Postal code needed | For a country that uses one (section 3.6), the postal code field shows under the country. A change of country empties it. | Type the code. Continue asks for it while it is empty. |
| A country chosen, no amount | The total's place says "Choose an amount to see the total to pay." | Choose an amount. |
| Postal code needed, none typed, an amount chosen | The total's place says "Enter your ZIP or postal code to see the total to pay." | Type the code. |
| Place refused by the service | The refused-country or the refused-code message stands at its field, is tied to it, and is announced once without moving focus. | Choose another country, or correct the code. |
| Total being worked out | The place of the total says "Working out the total." The figures of an earlier choice are gone at once. | Wait, or change the choice. |
| Total shown | The figures of section 3.6, from the quote. | Continue, or change the choice. |
| No total | "We could not work out the total. Nothing has been charged. Try again." No figure is shown, not even an old one. | Continue asks for the quote again. The review page does not open without a quote. |
| Review shown | The review page: the figures of the quote, the credit, the expiry "Credit expires 12 months after purchase.", the estimate line, and the confirm button. The EU line shows under the confirm button only while its switch is on. | Confirm, or go back to change the choice. |
| Confirm pressed | The button stays enabled and keeps focus. The status region says "Opening the payment." A second press does nothing, and neither does Back until the answer comes or the time limit ends (section 3.7). Both buttons carry `aria-disabled="true"` for that time, so a screen reader hears their state; focus stays where it is. | Wait. |
| Server refusing | The message for the refusal stands under the buttons, in a region that announces it. The button works again. Nothing has been charged. The end of the time limit shows the same message. | Go back: the page asks for a new quote. Confirm again sends the same order id. The page never sends again on its own. |
| The total has changed | The new figures replace the old ones, and the page says "The total has changed. Check it, then confirm again." | Confirm the new total, or go back. |

Removed from the first draft: every state that rested on the monthly cap, including "cap unknown, or $0" and "other above the cap". The monthly cap does not bound Other.

### 3.2 Copy

Each text below becomes a key in both language files, following the rule in `CONTRIBUTING.md` (keys by page, in `web-src/i18n/en.json` and `web-src/i18n/th.json`, each a whole sentence). The Thai text is written later, by the site's own rule for Thai text. It is not written in this document.

- The page keeps its own catalogue group, `topup`. The catalogue keys below sit in that group (for example `topup.legend`, `topup.other`, `topup.other-hint`, `topup.minimum`), not under `pricing`. The error, status, review and EU-line texts are keys in the same group.
- Minimum message, shown before entry as an instruction and again as the error: **"The minimum is $20."**
- Above-limit message, shown for an amount above a known limit and for an entry longer than the bound: **"This amount is above the purchase limit. Choose a lower amount."** It names no number, so it reads the same whether or not the limit is known.
- Server-refused message: **"We could not use this amount. Choose again."**
- Malformed-entry message, shown as the field error: **"Enter whole dollars, for example 50."**
- Submitting status: **"Opening the payment."**
- Country and postal code: **"Country"** and **"ZIP or postal code"**; the errors of an empty field **"Choose your country."** and **"Enter your ZIP or postal code."**; the errors of a place the service refuses **"We do not sell credit in this country. Choose another country."** and **"We do not recognise this code. Check it."**
- The place of the total: **"Choose your country to see the total to pay."**, **"Choose an amount to see the total to pay."**, **"Enter your ZIP or postal code to see the total to pay."**, **"Working out the total."**, **"We could not work out the total. Nothing has been charged. Try again."**
- The refused hand-off: **"We could not open the payment. Nothing has been charged. Try again."**
- The changed total: **"The total has changed. Check it, then confirm again."**
- Without the script: **"This page needs JavaScript to work out the total and open the payment."**
- Hint under the amount field, shown from page load in every state of the picker, the error going under it: **"Type a whole-dollar amount to choose Other."** (English, `topup.other-hint`), and **"พิมพ์จำนวนเงินเป็นดอลลาร์ ไม่มีทศนิยม เพื่อเลือก “อื่น ๆ”"** (Thai). The hint is visible text, not a live region, and it is the first id in the field's description.

Review page lines:

- Total, for example **"Total to pay: $59.50"**, then the tax, for example **"Tax included: $9.50"**. In the United States: **"Price before tax: $50.00"**, **"Tax: $4.44"**, **"Total to pay: $54.44"**.
- Credit, for example **"Credit you get: $50.00"**.
- The estimate line: **"The payment window shows the final total before you pay."**
- Expiry: **"Credit expires 12 months after purchase."**
- Confirm button: **"Confirm"**, then the hand-off.

Tax: section 3.6.

EU line, shown under the confirm button only while its switch is on. The key's value is the line itself, with no prefix. The DRAFT marker is stated here and, in the build, as a source comment, never inside the value. DRAFT, pending legal review:

- **"If you are in the European Union, you can have a full refund within 14 days."**

The line's wording passes a legal review before it ships. Nothing more about withdrawal law is stated in this document.

Proposed key names, under the `topup` group: `topup.legend`, `topup.other`, `topup.other-hint`, `topup.minimum`, `topup.error.minimum`, `topup.error.limit`, `topup.error.refused`, `topup.error.format`, `topup.status.sending`, the `topup.total.*` keys, `topup.review.estimate`, `topup.review.expiry`, `topup.review.confirm`, `topup.eu.line`.

### 3.3 Money

- The amount is sent as an integer count of minor units. $20 is `2000`.
- Currency is USD only. No local currency is shown or charged, and no conversion is done.
- Every figure of a total comes from the quote, as a count of cents. The page turns it into text by placing the point before the last two digits. It does not add a tax, subtract one or work out a rate.
- Other takes whole dollars only: $35 is accepted, $35.50 is refused.
- The page does no float arithmetic. It does not multiply, divide or round a money value.
- Parsing rule for Other, applied in this order, before any comparison:
  1. Refuse an empty field.
  2. First read each full-width digit (U+FF10 to U+FF19) and each Thai digit (U+0E50 to U+0E59) as the ASCII digit 0 to 9 of the same value; no other character is mapped. Then refuse anything that is not only the digits 0 to 9. This refuses a non-number, a minus sign, a decimal point and a thousands separator.
  3. Refuse a leading zero (`05`).
  4. Refuse a digit string longer than the bound, before any number is made. The bound is the number of whole-dollar digits in the purchase limit, plus one. While the limit is unknown, the bound is seven digits ($9,999,999): a suggestion, chosen because it keeps the value far inside safe integers and refuses absurd input. The server still decides. The refusal uses the above-limit message whether or not the limit is known, so no number is named.
  5. Build the minor-unit value by appending `00` to the digit string, as text. Compare it with the minimum, and with the limit once it is known, in minor units.
  6. Refuse a value below the minimum (`2000`), and, once the limit is known, a value above it.
- Display: the page shows the amount as the dollar sign, then the digits, with no cents, for example `$50`. The page gets the currency symbol from the catalogue, not from a formatter that rounds.

### 3.4 Keyboard and screen reader

Each item cites the WCAG 2.2 success criterion by its own number and name.

- **1.3.1 Info and Relationships.** The four presets and Other are one radio group: a `fieldset` with a `legend` ("Credit to buy", from `topup.legend`), each choice a `radio` input with its own `label`. The amount field is a `label`ed text input placed after Other. On the review page, the facts are a list: four lines outside the United States, five inside it.
- **1.4.1 Use of Color.** The chosen state is shown by a filled indicator and by the native radio mark, not by colour alone. An error is shown by text, not by a red border alone.
- **1.4.3 Contrast (Minimum).** Text in the picker, the review page, the minimum message, the EU line and the errors meets 4.5:1 against its ground in both colour schemes.
- **1.4.11 Non-text Contrast.** The chosen indicator and the input's border meet 3:1 against their background.
- **2.1.1 Keyboard.** Tab enters the group on the checked choice, or on the first choice while none is checked. The arrow keys move the selection within the group. Tab leaves the group. Every action works from the keyboard without a pointer.
- **2.4.3 Focus Order.** On the picker: the country, the postal code when it shows, the group (legend, then choices in order, then the amount field), the Continue button, then the page's next content. When the review page opens, focus moves to its heading. On the review page the focus order is Confirm, then Back. The reading order is the list of facts, the estimate line, Confirm, Back, then the EU line when its switch is on, so the row of buttons keeps its place whether or not the line shows.
- **2.4.7 Focus Visible.** Every focused control shows a visible focus indicator.
- **2.4.11 Focus Not Obscured (Minimum).** A focused control is not hidden by the page's sticky elements, if the page has any.
- **2.5.8 Target Size (Minimum).** Each radio choice and button is at least 24 by 24 CSS pixels, or meets the spacing exception.
- **3.2.1 On Focus.** Focus on any control, the amount field included, changes no selection and submits nothing.
- **3.2.2 On Input.** Choosing a preset or Other never submits, and never moves focus to a different control. The amount field is always reachable by Tab, so choosing Other does not move focus into it. Typing into the amount field selects Other and clears any preset. It does not submit, and it moves neither focus nor the caret.
- **3.3.1 Error Identification.** Each error is text. It stands under the field or the group it belongs to, is tied to it by `aria-describedby`, and that field or group is marked invalid. When two fields are in error, both errors show.
- **3.3.2 Labels or Instructions.** The minimum is stated before input, in the instruction text tied to the group. The amount field's instruction says that typing an amount selects Other.
- **3.3.3 Error Suggestion.** The error gives the way out: the minimum error says the minimum; the above-limit error says to choose a lower amount.
- **3.3.4 Error Prevention (Legal, Financial, Data).** The design uses the Confirmed form: a review page with a confirm control comes before the hand-off, and the customer can go back and correct the amount.
- **4.1.2 Name, Role, Value.** Each radio has an accessible name, its role, and its checked value. The amount field has its name, its instruction, and its error through `aria-describedby`, pointing at their `id`s. While a preset is selected, the field carries no error and is not marked invalid.
- **4.1.3 Status Messages.** The place of the total, the sending status and the server's refusal are each a live region that is in the page from the start, and their text changes without moving focus. The error that choosing Other shows over kept text is announced the same way, because focus stays on the radio. So is the error of a place the service refuses, because focus may be anywhere by then.

### 3.5 The EU line

The EU line is a removable piece behind its own switch, the EU line switch (section 2). It sits under the confirm button on the review page.

- Switch on: the DRAFT line from section 3.2 shows under the confirm button.
- Switch off: the review page is whole without the line, and no other element moves.
- The line's text is DRAFT until it passes a legal review, and it ships only after that review.
- It is never built into the page's markup. It is a separate piece that the switch adds or leaves out.

This document states nothing about withdrawal periods, any jurisdiction beyond the line itself, days of sale or consent checkboxes.

### 3.6 The total to pay

The credit is the amount the customer chooses. Tax, where there is any, is on top of it. Kolwen never takes the tax out of the credit.

| Where the buyer is | On the first screen, once an amount and a place are chosen | On the review page |
|---|---|---|
| Outside the United States | "Total to pay: $23.80", "Tax included: $3.80", "Credit you get: $20.00" | The same three figures |
| In the United States | "Price before tax: $20.00", "Tax is added and shown before you pay." | "Price before tax: $20.00", "Tax: $1.78", "Total to pay: $21.78", "Credit you get: $20.00" |

**Where the country comes from.** The buyer says it. The page does not look up an address, guess from one or keep the answer after the visit. No country is preselected. The list is the provider's list of countries open to sales, without Japan, where nothing is offered. The names come from the browser, in the page's language; the code is what is sent.

**The postal code** is asked for in the countries where the provider uses one: Australia, Canada, France, Germany, India, Italy, the Netherlands, Spain, the United Kingdom and the United States. It changes the tax. In the provider's test system, on $10.00 (read 2026-12-17):

| Place | Tax with no code | Tax with a code |
|---|---|---|
| United States | $0.00 | $0.89 (10001) |
| Canada | $0.50 | $1.30 (M5V 2T6) |
| Spain | $2.10 | $0.00 (35001) |
| Germany | $1.90 | not read |
| Thailand | $0.70 | none is used |

A United States code that does not exist (00000) also gave a tax of $0.00, with no error. So a tax of zero is not proof that no tax is due, and the service has to say whether the place was recognised (section 4.4). The page shows "Tax: $0.00" only on that word.

**While no figure is there.** The page shows a sentence, never a figure: not zero, not the figures of an earlier choice, not the credit as if it were the total. The review page opens only on a quote for exactly the choice on the screen. An answer that comes back for an earlier choice is dropped. Two exceptions, where the place of the total is empty: while the buyer types in the amount field or in the postal code field, because typing adds no text to a live region, and leaving the field asks again; and after the service has refused the place, because the error stands at its field.

**A quote is an estimate.** The provider calls the tax of a preview estimated, and makes no promise that its checkout will show the same total. The review page says where the final total stands. If the service finds another total when it makes the transaction, it opens nothing: it returns the new quote, and the buyer confirms again.

**Which side asks.** A chosen amount is not in the provider's catalogue, and only a preview of a transaction prices it. That call needs a secret key, and no page may hold one. So the page asks Kolwen's billing service (section 4.4), and the service asks the provider.

**The tax mode.** Each price for credit names its own tax mode, `external` (tax on top). The account's default is not relied on: in the provider's test account the default is `location`, and with it the same $10.00 in Germany would have been $8.40 of price and $1.60 of tax.

### 3.7 One press, one purchase

- Confirm is not disabled while a purchase is being sent. A disabled button loses focus and gives no reason. The second press is ignored instead, and the status says what is happening. Back is ignored too while a purchase is being sent, so one decision cannot become a second order.
- The hand-off has a time limit, as the quote has, so it always ends in an answer. The limit covers the request to the service, never the time the buyer spends in the payment window. The page opens that window itself, and only for an answer that came in time, so an answer after the limit opens nothing. The limit is a moment on the clock, not only a timer: an answer that is handled after it is late, also when the timer itself ran late. Every answer but `quote_changed` ends the quote, `{ ok: true }` included: one quote is good for one order. Going back after a refusal asks for a new quote at once.
- Each time the review page opens, the page makes one new order id and sends it with every press of that review. The service makes one transaction for one order id and returns that same transaction to every later request.
- The page's half is a courtesy. The service's half is the protection.
- The provider's test system, on one transaction made by a server (read 2026-12-17, with a test card):
  - Its checkout opened twice in a row: one checkout, one transaction.
  - Two presses on the provider's own Pay button: one captured payment.
  - Opened again after it was paid: no way to pay. The buyer reads "Your transaction has been completed successfully.", and the provider's service answers 409, `already-paid`, "Transaction has already been paid." An older completed transaction, opened again, shows the buyer only "Page Not Found". So the page needs its own words for a paid order (section 2).
  - Not tested: two browsers paying the same open transaction at the same moment.
- The provider's checkout lets the buyer change the country, the quantity and a discount code of an open transaction. In that test the total went from $10.70 to $11.90 when the buyer chose another country. So the service fixes the quantity at one, and grants credit from what the completed transaction says, never from the quote.

## 4. The server-side minimum check, as a contract

The server check is the contract this page asks of the billing service. The page sends the request; the service decides.

### 4.1 What the page sends

The page sends the amount once, in the request for a quote (section 4.4): an integer count of minor units, in `USD`, with the place. Confirm sends the order id and the quote id and no money value (section 4.3).

### 4.2 What the server refuses, whatever the page did

| Refusal | Stable error code | Page message |
|---|---|---|
| Below the minimum (under `2000` minor units) | `amount_below_minimum` | The minimum message (`topup.error.minimum`) |
| Above the purchase limit | `amount_above_limit` | The above-limit message (`topup.error.limit`) |
| Not an integer | `amount_not_integer` | The server-refused message (`topup.error.refused`) |
| A currency not offered (anything but `USD`) | `currency_not_offered` | The server-refused message |
| A shape not allowed: a missing or extra field, or a string where a number belongs | `shape_not_allowed` | The server-refused message |

Every refusal returns its error code and nothing else about the account. The page shows the message for the code, and never the code itself.

The page needs the purchase limit from the service when it is known. Until then the page names no number. The page does not compute the limit.

The page validates first, so a customer normally sees the error before a request is sent. The server refuses anyway, because the page's check is not the control.

One sentence: which service owns this check is an input to the billing service's own design, and is not decided here.

### 4.3 The hand-off

The confirm button calls one named function:

`startCheckout({ orderId, quoteId })`

- `orderId`: the id the page made when this review opened (section 3.7).
- `quoteId`: the id of the quote on the screen. The service knows its amount, place and total; the page sends no money value here.

It only asks the service. It resolves to `{ ok: true, transactionId }`, or to `{ ok: false, code }`. It opens no window: the page does that, by a second named function, `openPayment(transactionId)`, for an answer that came in time (section 3.7). An `ok` without a transaction id opens nothing and is shown as a refusal. Until the checkout is wired `openPayment` is a stub that does nothing. The service refuses a second order id on a quote that already has an order. The code `quote_changed` comes with a new `quote`. For a quote that has expired the service answers `quote_changed` with a fresh one, or any other code. Every other code shows the refused hand-off message, and the page drops the quote. A code for an order that is already paid is owed before the checkout is wired (section 2): the refused hand-off message must never be shown for it.

Until the provider's checkout is wired, the function is a stub. It sends nothing, resolves to `{ ok: false, code: 'not_open' }`, and the page says that the payment could not be opened and nothing was charged.

### 4.4 The quote

`POST /top-up/quote`, on the same origin. It is a POST so that the place does not stand in an address or a log of addresses. The route does not exist yet, so it answers 404 and the page says it could not work out the total.

The page sends:

```json
{ "amount_minor": 2000, "currency": "USD", "country": "DE", "postal_code": "10115" }
```

`postal_code` is `null` where the country uses none. The service answers 200 with:

```json
{ "quote_id": "q_1", "amount_minor": 2000, "currency": "USD", "country": "DE", "credit_minor": 2000, "tax_minor": 380, "total_minor": 2380, "place_known": true }
```

- The page accepts a quote only when every field has its type, the money values are safe integers of zero or more, the amount, currency and country are the ones it asked for, `credit_minor` equals the amount, `total_minor` equals `amount_minor` plus `tax_minor`, and `place_known` is true. Anything else is "no total". The sum is a check on whole numbers: it catches a tax taken out of the price instead of added to it. No figure on the page comes from it.
- `place_known` is true only when the service has itself recognised the place. The provider does not say so (section 3.6).
- A refusal is `{ "code": "..." }`, whatever its status. The codes are those of section 4.2 and two more: `country_not_offered` and `postal_code_unknown`. The first shows the refused-country error, the second the refused-code error, each at its field and announced. `postal_code_unknown` for a country that uses no code is shown as "no total", because no field is there to correct. Every other code shows "no total", because the page has already checked the amount.
- The service keeps no record of the place from a quote that is not bought.
- The route owes a rate limit before it is switched on, because each request makes one at the provider.

## 5. What the three switches need from this component

- The reload amount uses the same picker, the same $20 minimum and the same purchase limit.
- Auto-reload is blocked until the customer sets the monthly cap. The monthly cap governs auto-reload and usage over the plan; it does not bound Other.
- Nothing is preselected for a reload either.
- The switches themselves (pay-as-you-go, the monthly cap, auto-reload) are not designed here.

## 6. Tests to write first

Write each test red first, then build the state until it passes. Names follow the existing tests: the behaviour and its condition.

For the states in section 3.1:

1. `'shows no amount as chosen before the customer chooses'`
2. `'selects one preset and clears any other choice'`
3. `'keeps the minimum message visible while Other is open and empty'`
4. `'blocks Continue and ties the minimum error to the amount field for 1999 minor units'`
5. `'accepts a whole-dollar Other amount and sends its minor-unit value'`
6. `'accepts any whole-dollar Other amount of $20 or more while the purchase limit is unknown, and names no number'`
7. `'blocks Continue and ties the above-limit error to the amount field once the limit is known'`
8. `'shows the review page with the three figures of the quote and the 12-month expiry'`
9. `'calls startCheckout with the order id and the quote id when confirm is pressed'`
10. `'ignores a second press, keeps Confirm enabled and announces the status while sending'`
11. `'keeps the picker populated and shows the refusal message when the server refuses'`

For the server refusals in section 4.2:

12. `'refuses 1999 minor units with amount_below_minimum'`
13. `'refuses an amount above the purchase limit with amount_above_limit'`
14. `'refuses a non-integer amount with amount_not_integer'`
15. `'refuses an unoffered currency with currency_not_offered'`
16. `'refuses a missing or extra field with shape_not_allowed'`

For the parser in section 3.3, one case each:

17. `'refuses an empty Other field with the malformed-entry message'`
18. `'refuses a leading zero such as 05'`
19. `'refuses a decimal point in the Other amount'`
20. `'refuses a thousands separator in the Other amount'`
21. `'refuses a minus sign in the Other amount'`
22. `'refuses a digit string longer than the digits of the purchase limit plus one once the limit is known'`
23. `'refuses a digit string longer than seven digits with the above-limit message while the purchase limit is unknown'`
24. `'accepts full-width digits in the Other amount as whole dollars'`
25. `'accepts Thai digits in the Other amount as whole dollars'`
26. `'accepts a mix of ASCII and full-width digits in the Other amount'`
27. `'refuses a full-width character that is not a digit with the malformed-entry message'`

For the switches and the currency:

28. `'builds the picker page in a test build, never deployed, when the page switch is on'`
29. `'builds no page, serves none and links to none from any page when the page switch is off'`
30. `'with the EU line switch on, the served review shows the EU line under the confirm button'`
31. `'leaves the review page whole, with no other element moved, when the EU line switch is off'`
32. `'offers USD only and shows no currency choice on the picker'`

For typing in the amount field, in section 3.1:

33. `'selects Other and clears the preset when the customer types into the amount field'`
34. `'keeps focus and the caret in the amount field when typing selects Other'`
35. `'selects nothing when the amount field only receives focus'`
36. `'keeps Other selected when the customer empties the amount field'`
37. `'selects Other on paste and on the first input of a composition'`
38. `'keeps the typed text, removes its error and sends the preset when a preset is chosen'`
39. `'shows the field error again when the customer chooses Other with kept text that fails the parser'`
40. `'shows no field error when the customer is still composing an amount with an input method'`
41. `'exposes Other as checked and every preset as not checked in the accessibility tree when typing selects Other'`
42. `'includes the topup.other-hint copy in the amount field description when the page loads'`
43. `'adds no text to any live region when the customer types into the amount field'`
44. `'shows no error when the customer types the first digits of an amount below the minimum'`
45. `'removes the error Continue showed when the customer changes the amount text'`
46. `'shows no error before Continue when the changed amount text still fails the rules'`
47. `'removes the error that choosing Other showed when the customer changes the amount text'`
48. `'removes the error Continue showed on the first input of a composition'`
49. `'shows no error when a composition ends on text that fails the rules'`
50. `'removes the error when the customer pastes, cuts or deletes text in the amount field'`
51. `'removes the choose-an-amount error when typing selects Other'`
52. `'adds no text to any live region when typing removes an error'`
53. `'keeps focus and the caret in the amount field when typing removes an error'`

For the total and the one purchase, in sections 3.6, 3.7 and 4.4:

54. `'shows the total, the tax in it and the credit on the first screen for a country outside the United States'`
55. `'shows the price before tax on the first screen for the United States, and the tax and the total on the review'`
56. `'asks for the country, and for the postal code only where one is used'`
57. `'shows no figure while the quote is being worked out, when it fails, and when its place is not known'`
58. `'refuses a quote whose amount, currency, country or credit is not the one asked for'`
59. `'drops the answer to an earlier choice'`
60. `'opens no review without a quote for the choice on the screen'`
61. `'shows cents by placing the point, for 5, 70, 380 and 2380'`
62. `'sends one order id for every press of one review, and a new one for the next review'`
63. `'shows the new figures when the total has changed, and sends nothing by itself'`
64. `'announces the error that choosing Other shows over kept text'`
65. `'does nothing on Continue before the script runs, and says why when scripts are off'`
66. `'ignores Back while a purchase is being sent, and ends the sending at the time limit'`
67. `'drops an answer to the hand-off that comes after the time limit'`
68. `'refuses a quote whose total is not the amount plus the tax'`
69. `'asks for a new quote after a refusal of the hand-off'`
70. `'empties the postal code when the country changes'`
71. `'announces country_not_offered once without moving focus, and Continue then goes to the field'`, and the same for `postal_code_unknown`
72. `'asks for an amount in the place of the total when a country is chosen and no amount is'`
73. `'names every field in error on Continue and moves focus to the first'`
74. `'says a refused place once when a second place is refused, and nothing once a place is accepted'`
75. `'asks for a new quote on Back after a refusal, and after a hand-off that was accepted'`
76. `'asks for the postal code in the place of the total when it is what is missing'`
77. `'marks Confirm and Back as disabled to a screen reader while a purchase is being sent'`
78. `'opens the payment once for an answer in time, and never for an answer after the limit'`
79. `'treats an answer handled after the limit as late, even when the timer has not run'`
80. `'clears the error of one field when the service then refuses the other'`
81. `'shows no total, and asks again on Continue, when the service refuses a code the country does not use'`
82. `'asks for the total again when a field is left as it was before the typing'`

## 7. Decisions

Each decision below is signed. The rules above and these decisions are the whole source of product rules for this design.

### (a) Other's upper bound

Decided: Other takes any whole-dollar amount from $20 up to Kolwen's purchase limit. The purchase limit is the limit the billing service checks before money moves. Other is not tied to the customer's monthly cap. The monthly cap governs only auto-reload and usage over the plan. This overrides the cap wording for Other in the rules list.

### (b) Currency outside the United States

Decided: USD only on the picker. No local-currency option and no conversion.

### (c) Where the picker first appears

Decided: a page of its own that no page links to, behind a page switch. It can be tested meanwhile. A link from another page may be added later; that is not part of this design.

### (d) Confirmation before paying

Decided: a review page comes before the provider's checkout. Signed words: "It shows the amount to pay, the credit granted and the 12-month expiry, then a confirm button." The total, the tax and the credit stand there (section 3.6); the provider's checkout shows the final total. This is the Confirmed form of WCAG 2.2 SC 3.3.4.

The review page's legal reading is PRELIMINARY until a legal review.

### (e) Cents in Other

Decided: Other takes whole dollars only. $35 is accepted; $35.50 is refused.

### (f) The EU refund line

Decided: under the confirm button of the review page, one short DRAFT line tells buyers in the European Union that they can have a full refund within 14 days. It is a removable piece behind its own switch, the EU line switch, off by default. With that switch off, the line disappears with no page change and no other element moves.

The EU line's wording passes a legal review before it ships.

### (g) The total to pay

Decided: outside the United States the page shows the total to pay from the first screen, with the tax in it and the credit it buys. In the United States it shows the price before tax, and the tax before payment. Kolwen does not pay the tax out of the credit (section 3.6).
