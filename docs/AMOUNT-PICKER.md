# Amount picker: design

Status: the picker is built and dark. It sits behind a page switch and an EU line switch, both off by default, and nothing is served until the page switch is turned on. The billing service is not designed here.

Scope: the control that lets a customer choose how much prepaid usage credit to buy, and the same control reused for a reload amount. It does not design the switches for pay-as-you-go, the monthly cap or auto-reload, and it does not design the billing service.

Rules this design follows:

- Credit packs come first: prepaid usage credit, bought as a pack the customer picks.
- Four packs at fixed prices: $20, $50, $100 and $200. There is no custom amount: the free amount field of an earlier draft is removed. The prices are the signed presets. Each pack gives 1,000 Kolwen credits for a dollar (20,000 to 200,000); that rate is a working value, one constant in one place. Balances and what a pack gives are whole credits, never dollars.
- Nothing is preselected.
- There is no discount at launch.
- Three account switches, shown the way claude.ai shows them:
  - pay-as-you-go, which the customer turns on;
  - a monthly cap, which starts at $0 and blocks auto-reload until the customer sets it;
  - auto-reload, off by default.
- The amount picker is the four packs and a server-side check of the chosen amount. It is UI for this site, and an input to the separate billing service's design.

Decided since the first draft (section 7 gives each in full):

- Only a pack's price is accepted; the billing service checks it before money moves.
- The picker shows and charges USD only.
- The picker sits on a page of its own that no page links to, behind a page switch.
- A review page comes before the provider's checkout.
- Outside the United States the total to pay, the tax in it and the credits it gives stand on the first screen. In the United States the price before tax stands there, and the tax is shown on the review page, before payment. Tax never comes out of the credits (section 3.6).
- An EU refund line sits under the confirm button, behind its own switch.

---

## 1. Purpose and status

- The picker is one control. It asks for one pack and passes that pack's price on.
- It is built and dark. The component and the served script are in `scripts/lib/`, the page is `web-src/pages/topup.html`, and its `topup.*` keys are in `web-src/i18n/`. Nothing is served until the page switch is turned on.
- It stays behind the page switch and the EU line switch, both off by default. The billing service is not designed here, and section 6 names the test files. The focus behaviour is checked by the browser leg in `scripts/rendered-check.mjs`. The `rendered` job of CI runs that leg, `node scripts/rendered-check.mjs --only focus`, and its pass is also a named step before the page switch is turned on.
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
- **EU line switch.** Off: the review page is whole without the EU line, and no other element moves. On: the EU line shows under the review page's confirm button for a country of its list. Default: off.

Both switches are off by default. The page switch is the environment variable `KOLWEN_TOPUP`. It is on only when set to `1`, and it is read once when the site is built. With it off, nothing for the picker is written under `web/`, and nothing links to it. The EU line switch is `KOLWEN_TOPUP_EU`, on only when set to `1`. It is read when the site is built (`scripts/lib/legal-render.mjs`) and passed to the page script. With the switch off, the EU line is not shown, and its text is left out of the page's data. Every build that is served runs with both unset. The page switch is not turned on until the pricing and terms text on credit expiry matches the review page's expiry line.

What the picker needs that does not exist:

1. The purchase limit, read from the billing service once the service gives it. The page does not compute the limit.
2. The quote: the total, the tax and the credit for one amount and one place (section 4.4). The page asks for it; nothing answers yet.
3. A checkout hand-off. The confirm button calls `startCheckout` (section 4.3). It is a stub until the provider's checkout is wired, and it sends nothing until then.
4. The state after payment: what the page shows and does once a purchase is paid. Today the review closes before the payment window opens, and the first screen stands behind it with the choice kept. Where Confirm answers `order_paid`, the first screen says in a draft sentence that the order is already paid; nothing else there says that a purchase was paid, and Continue leads to a new order for it. No service gives that answer yet. It needs its own screen. It is owed before the checkout is wired. Once the page has opened a payment window, no sentence of the page may then say that nothing was charged, and no second window may open while the first one is open.

The picker itself needs no account surface; whose account receives the credit is part of the hand-off and the billing service's design. Auto-reload and the monthly cap need an account surface; neither is designed here.

Smallest dark slice: the picker and the review page, served only when the page switch is on, with the EU line switch off.

Before the page switch is turned on, each of these is done. The first is done before the checkout is wired, if that comes earlier.

1. **One purchase for one decision.** The page ignores a second press while the first is being sent, and the billing service makes one transaction for one order id, whatever the page does (sections 3.7 and 4.3). The service's half is not built, and it owes the two things section 3.7 asks of it.
2. **The quote is answered.** The billing service answers the route of section 4.4, with a sandbox test for each kind of place named in section 3.6.
3. **The page without its script.** Continue does nothing until the script runs, and every visitor whose script did not run reads why, not only one who has scripts off.
4. **The render check in CI** runs with the page switch on. Today it runs with the switch unset, and a committed top-up page fails it.
5. **The browser leg** passes: `node scripts/rendered-check.mjs --only focus`.
6. **The draft sentences.** The words of the button that pays are among them (section 4.4). They have had their legal reading, and what they promise is built: the account shows the expiry date of each purchase or that it has none; the two emails before expiry are sent, at 30 days and at 7 days; one more is sent when a day that moved stops moving, where it leaves less time than that; the credits closest to expiry are used first; refunded credits are removed from the balance; the balance never goes below zero; what was counted is shown to a buyer who asks for a refund; and the unused credits of a charged-back pack are removed.
7. **The privacy page** says that the page sends the pack, the country and the postal code to the billing service before a purchase, and what is kept of them.
8. **The box and the line are never shown together.** If the payment provider's box that takes a request to begin at once is switched on, the EU line switch is switched off in the same step (section 3.2). An older build that still shows the line must not be put back while that box is on, so a rollback looks at the line and the box together.

## 3. The component

### 3.1 States

| State | What the page shows | What the customer can do |
|---|---|---|
| Nothing chosen | The four packs, none selected. Each reads "20,000 Kolwen credits for $20" and so on. | Choose a pack, or continue (which asks for one, the error tied to the group). |
| A pack chosen | That pack is selected. A missing-choice error is gone. | Choose another pack, or continue. |
| Two or more fields in error | Continue shows the error of every field that has one, each tied to its field, and moves focus to the first. | Correct each field. |
| No country chosen | The country field stands above the packs. The total's place says "Choose your country to see the total to pay." | Choose a country. Continue asks for it, with an error tied to the field. |
| Postal code needed | For a country that uses one (section 3.6), the postal code field shows under the country. A change of country empties it. | Type the code. Continue asks for it while it is empty. |
| A country chosen, no pack | The total's place says "Choose an amount to see the total to pay." | Choose a pack. |
| Postal code needed, none typed, a pack chosen | The total's place says "Enter your ZIP or postal code to see the total to pay." | Type the code. |
| Place refused by the service | The refused-country or the refused-code message stands at its field, is tied to it, and is announced once without moving focus. | Choose your own country if you chose the wrong one, or correct the code. |
| Total being worked out | The place of the total says "Working out the total." The figures of an earlier choice are gone at once. | Wait, or change the choice. |
| Total shown | The figures of section 3.6, from the quote. | Continue, which asks the service anew and opens the review, or change the choice. |
| No total | "We could not work out the total." No figure is shown, not even an old one. | Continue asks for the quote again. The review page does not open without a quote. |
| A stop on a payment | No total. The text of the stop stands where the total would (`topup.payment-held`, `topup.payment-under-way`, `topup.payment-unknown`, drafts under the legal mark). | The page asks nothing again by itself; the buyer presses Continue. |
| Review shown | The review page: the currency line, the chosen pack, the price before tax, the figures of the quote, the credits it gives, the expiry "Credit expires 12 months after purchase, or has no expiry date, depending on where you live; your account shows which.", the draft block (the chosen pack's terms sentence, the charged-back line, the line on a charge of the buyer's bank), the estimate line, and the confirm button. While the `payment_booking` notice stands for that pack, the button says that it buys one more pack, with the total (section 4.4). Nothing on the review changes while it stands. The EU line shows under the confirm button only while its switch is on, for a country of its list. | Press the confirm button, or go back to change the choice. |
| Button pressed | The button stays enabled and keeps focus. The status region says "Opening the payment." A second press does nothing, and neither does Back until the answer comes or the time limit ends (section 3.7). Both buttons carry `aria-disabled="true"` for that time, so a screen reader hears their state; focus stays where it is. | Wait. |
| Server refusing, or no usable answer | The review stays as written. The message for the refusal stands under the buttons, in a region that announces it, and moves nothing above it. The button works again. The end of the time limit shows the same message. A stop on a payment, or `order_paid`, does not leave the review standing: it closes, the words stand on the first screen, and nothing asks again by itself. | Press the button again (the same order id), or go back. The page never sends again on its own. |
| Review closed by an answer | The answer would change what the review shows, or it accepted the order: the review is gone and the first screen stands again with the choice kept, the new figures and any notice. Focus is on the page's heading. Where an accepted answer brought nothing new, the payment window opens and there is no message. Otherwise one message, announced once, says what happened: the window was not opened and why (a notice that is new, a total that moved, or both), or it could not be opened. A screen reader is also told that the review has closed and the payment window was not opened, where the message does not already say so (`topup.review.closed`). | Read, then continue again. |

Removed from the first draft: every state that rested on the monthly cap, including "cap unknown, or $0" and "above the cap". The monthly cap does not bound a pack.

### 3.2 Copy

Each text below becomes a key in both language files, following the rule in `CONTRIBUTING.md` (keys by page, in `web-src/i18n/en.json` and `web-src/i18n/th.json`, each a whole sentence). The Thai text is written later, by the site's own rule for Thai text. It is not written in this document.

- The page keeps its own catalogue group, `topup`. The catalogue keys below sit in that group (for example `topup.legend`, `topup.pack`), not under `pricing`. The error, status, review and EU-line texts are keys in the same group. The names of countries are not catalogue values: the reader's browser gives them, on purpose.
- A pack's label (`topup.pack`): **"[credits] Kolwen credits for [price]"**.
- One line above the packs (`topup.currency`), because "$" is also the sign of other dollars: **"Prices are in US dollars."**
- Server-refused message: **"We could not use this amount. Choose again."** Every refusal code about the amount shows it.
- Submitting status: **"Opening the payment."**
- Country and postal code: **"Country"** and **"ZIP or postal code"**; the errors of an empty field **"Choose your country."** and **"Enter your ZIP or postal code."**; the errors of a place the service refuses **"We do not sell credit in this country. If you chose the wrong country, choose your own."** and **"We do not recognise this code. Check it."**
- Under the country field, a marked draft (`topup.country-note`): **"Credit is not sold in every country. If a country is not in this list, we do not sell credit there."**
- The place of the total: **"Choose your country to see the total to pay."**, **"Choose an amount to see the total to pay."**, **"Enter your ZIP or postal code to see the total to pay."**, **"Working out the total."**, **"We could not work out the total."**
- The refused hand-off: **"We could not open the payment."**
- The changed total: **"The total has changed. Continue to check the new total."**
- A fresh quote with the same total: **"The total is the same, but your quote had expired. Confirm again."** Once a payment window was opened or a Confirm got no usable answer, the sentence is cut before "Confirm again".
- Without the script: **"This page needs JavaScript to work out the total and open the payment."**

Review page lines:

- Above the list, the currency line (`topup.currency`), outside the draft block.
- Beside the pack's price, for every country, the price before tax, for example **"Price before tax: $50.00"**. Outside the United States it stands under the draft mark.
- Total, for example **"Total to pay: $59.50"**, then the tax, for example **"Tax included: $9.50"**. In the United States: **"Price before tax: $50.00"**, **"Tax: $4.44"**, **"Total to pay: $54.44"**.
- Credits, for example **"Credits you get: 50,000"**, with no currency sign.
- The draft block, under the draft mark and above the confirm button: the chosen pack's sentence, the charged-back line (`topup.terms.chargeback`), and the line on a charge of the buyer's own bank (`topup.review.bank-charge`).
- The estimate line: **"The payment window shows the final total before you pay."**
- Expiry: **"Credit expires 12 months after purchase, or has no expiry date, depending on where you live; your account shows which."**
- Confirm button: **"Confirm"**, then the hand-off. While the `payment_booking` notice stands for the pack (section 4.4) it reads, as a marked draft, **"Buy one more pack: [amount]"**, where the amount is the total on the review.

Tax: section 3.6.

EU line, shown under the confirm button only while its switch is on. The key's value is the line itself, with no prefix. The DRAFT marker is stated here and, in the build, as a source comment, never inside the value. DRAFT, pending legal review:

- **"If you live in the European Union, another state of the European Economic Area or the United Kingdom, you have 14 days from buying to ask for a full refund."**

While the switch is on, the line is shown for the countries of one list in the code, `EU_LINE_COUNTRIES` in `scripts/lib/amount-picker.mjs`: the 27 states of the European Union, the three other states of the European Economic Area, the United Kingdom, and the seven places with a code of their own that belong to a state of the Union (GF, GP, MQ, RE, YT, MF, AX), 38 codes. The country is the one of the review's quote, so going back and choosing another shows or drops the line, and the Confirm and Back row keeps its place either way. With the switch off the page data carries neither the text nor the list. Switzerland is in none of the four groups and stays out; BL (Saint Barthelemy) is not read and stays out.

The line carries no "unless" clause because the page takes no request to begin at once: it has no box, field or setting for it and hands none to the checkout, and when the payment provider's own box is switched on, the EU line switch must be switched off in the same step (section 2).

The line's wording passes a legal review before it ships. Nothing more about withdrawal law is stated in this document.

Key names, under the `topup` group: `topup.legend`, `topup.currency`, `topup.pack`, `topup.error.choose`, `topup.error.refused`, `topup.status.sending`, the `topup.total.*` keys, the `topup.terms.*` keys, `topup.review.estimate`, `topup.review.expiry`, `topup.review.confirm`, `topup.review.buy-more`, `topup.review.closed`, the `topup.notice-*` keys, the `topup.payment-*` keys, `topup.order-paid`, `topup.held-press`, `topup.eu.line`.

### 3.3 Money

- The amount is sent as an integer count of minor units. $20 is `2000`. It is one of the four packs' prices.
- Currency is USD only. No local currency is shown or charged, and no conversion is done.
- Every figure of a total comes from the quote, as a count of cents. The page turns it into text by placing the point before the last two digits. It does not add a tax, subtract one or work out a rate.
- The page does no float arithmetic on a money value.

### 3.4 Keyboard and screen reader

Each item cites the WCAG 2.2 success criterion by its own number and name.

- **1.3.1 Info and Relationships.** The four packs are one radio group: a `fieldset` with a `legend` ("Credit to buy", from `topup.legend`), each choice a `radio` input with its own `label`. On the review page, the facts are a list of six lines, inside the United States and outside it.
- **1.4.1 Use of Color.** The chosen state is shown by the native radio mark, not by colour alone. An error is shown by text, not by a red border alone.
- **1.4.3 Contrast (Minimum).** Text in the picker, the review page, the EU line and the errors meets 4.5:1 against its ground in both colour schemes.
- **1.4.11 Non-text Contrast.** The chosen indicator and the input's border meet 3:1 against their background.
- **2.1.1 Keyboard.** Tab enters the group on the checked choice, or on the first choice while none is checked. The arrow keys move the selection within the group. Tab leaves the group. Every action works from the keyboard without a pointer.
- **2.4.3 Focus Order.** On the picker: the country, the postal code when it shows, the group (legend, then choices in order), the Continue button, then the page's next content. When the review page opens, focus moves to its heading, never to a button. When an answer closes the review, focus moves to the page's heading. On the review page the focus order is Confirm, then Back. The reading order is the currency line, the list of facts, the draft block, the estimate line, Confirm, Back, then the EU line when its switch is on, so the row of buttons keeps its place whether or not the line shows.
- **2.4.7 Focus Visible.** Every focused control shows a visible focus indicator.
- **2.4.11 Focus Not Obscured (Minimum).** A focused control is not hidden by the page's sticky elements, if the page has any.
- **2.5.8 Target Size (Minimum).** Each radio choice and button is at least 24 by 24 CSS pixels, or meets the spacing exception.
- **3.2.1 On Focus.** Focus on any control changes no selection and submits nothing.
- **3.2.2 On Input.** Choosing a pack never submits, and never moves focus to a different control.
- **3.3.1 Error Identification.** Each error is text. It stands under the field or the group it belongs to, is tied to it by `aria-describedby`, and that field or group is marked invalid. When two fields are in error, both errors show.
- **3.3.2 Labels or Instructions.** The group has its legend and each pack its label; the country and postal code fields have theirs.
- **3.3.4 Error Prevention (Legal, Financial, Data).** The design uses the Confirmed form: a review page with a confirm control comes before the hand-off, and the customer can go back and change the pack.
- **3.3.3 Error Suggestion.** The error says to choose an amount.
- **4.1.2 Name, Role, Value.** Each radio has an accessible name, its role, and its checked value. The postal code field has its name and its error tied to it.
- **4.1.3 Status Messages.** The place of the total and the message after a closed review are live regions that are in the page from the start; the sending status and the server's refusal are live regions that stand empty on the review from the moment it opens. Their text changes without moving focus. The review's notice region is put in and filled in one step; whether every screen reader announces it is not checked.

### 3.5 The EU line

The EU line is a removable piece behind its own switch, the EU line switch (section 2). It sits under the confirm button on the review page.

- Switch on: the DRAFT line from section 3.2 shows under the confirm button for a country of its list.
- Switch off: the review page is whole without the line, and no other element moves.
- The line's text is DRAFT until it passes a legal review, and it ships only after that review.
- It is never built into the page's markup. It is a separate piece that the switch adds or leaves out.

This document states nothing about withdrawal periods, any jurisdiction beyond the line itself, days of sale or consent checkboxes.

### 3.6 The total to pay

The pack's price is the amount before tax. Tax, where there is any, is on top of it. Kolwen never takes the tax out of the credits.

| Where the buyer is | On the first screen, once an amount and a place are chosen | On the review page |
|---|---|---|
| Outside the United States | "Total to pay: $23.80", "Tax included: $3.80", "Credits you get: 20,000" | The same three figures, and "Price before tax: $20.00" under the draft mark |
| In the United States | "Price before tax: $20.00", "Tax is added and shown before you pay." | "Price before tax: $20.00", "Tax: $1.78", "Total to pay: $21.78", "Credits you get: 20,000" |

**Where the country comes from.** The buyer says it. The page does not look up an address, guess from one or keep the answer after the visit. No country is preselected. The list is the provider's list of countries open to sales, without Japan, where credit is not sold. The names come from the browser, in the page's language; the code is what is sent.

**The postal code** is asked for in the countries where the provider uses one: Australia, Canada, France, Germany, India, Italy, the Netherlands, Spain, the United Kingdom and the United States. It changes the tax. In the provider's test system, on $10.00 (read 2026-12-17):

| Place | Tax with no code | Tax with a code |
|---|---|---|
| United States | $0.00 | $0.89 (10001) |
| Canada | $0.50 | $1.30 (M5V 2T6) |
| Spain | $2.10 | $0.00 (35001) |
| Germany | $1.90 | not read |
| Thailand | $0.70 | none is used |

A United States code that does not exist (00000) also gave a tax of $0.00, with no error. So a tax of zero is not proof that no tax is due, and the service has to say whether the place was recognised (section 4.4). The page shows "Tax: $0.00" only on that word.

**While no figure is there.** The page shows a sentence, never a figure: not zero, not the figures of an earlier choice, not the price before tax as if it were the total. The place of the total keeps the height of one line while it is empty, so that Continue stays under the pointer where the sentence written there takes one line (section 3.7 names what is not held). The review page opens only on a quote for exactly the choice on the screen. An answer that comes back for an earlier choice is dropped. Two exceptions, where the place of the total is empty: while the buyer types in the postal code field, because typing adds no text to a live region, and leaving the field asks again; and after the service has refused the place, because the error stands at its field.

**A country passed by.** The arrow keys and the letters change the country at each press. After such a change the old figures go at once and the place of the total says "Working out the total.", but the page asks only when half a second has passed without another change, so a country that is only passed by is not asked for. A country chosen with the pointer is asked for at once.

**A quote is an estimate.** The provider calls the tax of a preview estimated, and makes no promise that its checkout will show the same total. The review page says where the final total stands. If the service finds another total when it makes the transaction, it opens nothing: it returns the new quote, and the buyer confirms again.

**Which side asks.** A chosen amount is not in the provider's catalogue, and only a preview of a transaction prices it. That call needs a secret key, and no page may hold one. So the page asks Kolwen's billing service (section 4.4), and the service asks the provider.

**The tax mode.** Each price for credit names its own tax mode, `external` (tax on top). The account's default is not relied on: in the provider's test account the default is `location`, and with it the same $10.00 in Germany would have been $8.40 of price and $1.60 of tax.

### 3.7 One press, one purchase

- The confirm button (its word is "Confirm", or the words of section 4.4 while the `payment_booking` notice stands) is not disabled while a purchase is being sent. A disabled button loses focus and gives no reason. The second press is ignored instead, and the status says what is happening. Back is ignored too while a purchase is being sent, so one decision cannot become a second order.
- **Continue opens no payment window.** It asks the service anew, except for a place that the service has just refused: there it repeats the refusal without asking, until the place or the pack is changed. While it waits, the first screen stays and the total's place says it is being worked out; a second Continue does nothing, and a choice changed meanwhile drops the answer.
- **A review is written once, from one quote.** Its words, total, notice and button are the same until it is gone. An answer that would change what it shows, or that accepts the order, closes it (section 4.4). An answer that would change nothing it shows, an expired quote with the same figures included, leaves it standing with its line under the buttons.
- A repeat of a held Enter or Space answers nothing. The message after a closed review stands after Continue, so that it does not move Continue down, and it stays until the next Continue or a stop on a payment (section 4.4). A change of the choice before then puts the plain sentence that the review has closed and the payment window has not been opened in the place of a message that says no window was opened, once; "We could not open the payment." stays as it is, for a window may have opened.
- **The confirm button does not open under the hand.** As the review opens, and before it is painted, the page keeps the button at least its own height away from where Continue stands and from every place where it was pressed since the first screen came, by setting room above the button. Where the page cannot read its layout, it sets none.
- What this does not hold:
  - A service whose quote and hand-off answers keep differing for one buyer, pack and place holds that buyer; the two answer from the same record.
  - An accepted answer that closes the review leaves an order nobody pays; the service never counts it as an earlier payment.
  - A second quick press may choose another pack on the first screen, and the notice about the earlier pack goes with that choice. The message of the closed review stays; where it said that no window was opened, it then says that the review has closed and the payment window has not been opened. The next review names the pack, place and total before any press.
  - A second quick press may land on a link of the first screen and leave the page.
  - Where a notice stands, the message is below the edge of many windows; its status region still tells it.
  - A reader who moves focus to the button and then scrolls away can still press it, as the browser allows.
  - A buyer who only waits still sees a notice about a payment that is settled, until the next press.
  - The room above the confirm button is set once, as the review opens; a window resized or text enlarged after that is not measured again.
  - A press begun before the review stood, on a busy page too, may open the payment window; the buyer closes it.
  - An answer that comes while the pointer is still down writes its own lines and may move Continue, and that press is lost.
  - With text so large that the sentence in the place of the total takes two lines (measured: from about 150 per cent on a narrow phone), Continue still moves by the second line, and that first press is lost.
- The hand-off has a time limit, as the quote has, so it always ends in an answer. The limit covers the request to the service, never the time the buyer spends in the payment window. The page opens that window itself, and only for an answer that came in time, so an answer after the limit opens nothing. The limit is a moment on the clock, not only a timer: an answer that is handled after it is late, also when the timer itself ran late. A quote is used up when the payment opens: one quote is good for one order. When an answer closes the review, the first screen shows the figures that answer brought, and the next Continue asks the service anew. Going back after a refusal asks for a new quote at once.
- Each time the review page opens, the page makes one new order id and sends it with every press of that review. The service makes one transaction for one order id and returns that same transaction to every later request. Once the service's half is built, one open order for one account and one pack takes the place of one order id for each review; the service's half is not built.
- The page's half is a courtesy. The service's half is the protection.
- The provider's test system, on one transaction made by a server (read 2026-12-17, with a test card):
  - Its checkout opened twice in a row: one checkout, one transaction.
  - Two presses on the provider's own Pay button: one captured payment.
  - Opened again after it was paid: no way to pay. The buyer reads "Your transaction has been completed successfully.", and the provider's service answers 409, `already-paid`, "Transaction has already been paid." An older completed transaction, opened again, shows the buyer only "Page Not Found". So the page needs its own words for a paid order (section 2).
  - Not tested: two browsers paying the same open transaction at the same moment.
- The provider's checkout lets the buyer change the country, the quantity and a discount code of an open transaction. In that test the total went from $10.70 to $11.90 when the buyer chose another country. So the service fixes the quantity at one, and grants credit from what the completed transaction says, never from the quote.
- One payment holds one pack, bought once: the transaction's list of items is one line with quantity 1.

## 4. The server-side check, as a contract

The server check is the contract this page asks of the billing service. The page sends the request; the service decides.

### 4.1 What the page sends

The page sends the amount once, in the request for a quote (section 4.4): an integer count of minor units, in `USD`, with the place. Confirm sends the order id and the quote id and no money value (section 4.3).

### 4.2 What the server refuses, whatever the page did

| Refusal | Stable error code | Page message |
|---|---|---|
| Not an integer | `amount_not_integer` | The server-refused message (`topup.error.refused`) |
| A currency not offered (anything but `USD`) | `currency_not_offered` | The server-refused message |
| A shape not allowed: a missing or extra field, or a string where a number belongs | `shape_not_allowed` | The server-refused message |

Every refusal returns its error code and nothing else about the account. The page shows the message for the code, and never the code itself.

The service accepts only a pack's price. A purchase limit, when the service has one, is its own to enforce; the page names no number.

The page validates first, so a customer normally sees the error before a request is sent. The server refuses anyway, because the page's check is not the control.

One sentence: which service owns this check is an input to the billing service's own design, and is not decided here.

### 4.3 The hand-off

The confirm button calls one named function:

`startCheckout({ orderId, quoteId })`

- `orderId`: the id the page made when this review opened (section 3.7). One open order for one account and one pack takes its place once the service's half is built.
- `quoteId`: the id of the quote on the screen. The service knows its amount, place and total; the page sends no money value here.

It only asks the service. It resolves to `{ ok: true, transactionId, quote }`, or to `{ ok: false, code }`. `quote` is the quote the service accepted, in the shape of section 4.4, with the total and the currency in it. It opens no window: the page does that, by a second named function, `openPayment(transactionId)`, for an answer that came in time (section 3.7). An `ok` with a valid quote for this very choice, the total on the screen and no notice the review does not show: the page closes the review and then opens the payment. An `ok` with another total, or with a notice this review does not show: it closes the review and opens nothing. The answer is accepted only where `ok` is true, the transaction id is more than spaces, and no `notice` or `code` stands beside it: an `ok` without that, or without a quote that reads as valid, opens nothing and is shown as a refusal, with the review standing. The codes `payment_held`, `payment_under_way`, `payment_unknown` and `order_paid` close the review: their words stand on the first screen, and nothing asks again by itself. The code `quote_changed` comes with a new `quote`: it closes the review where the new quote would change what it shows, and otherwise leaves it. For a quote that has expired the service answers `quote_changed` with a fresh one, or any other code; every other code but those four shows the refused hand-off message and the page drops the quote. Each review has its own order id, and the service refuses a second order id on a quote that already has an order. A new asking never gives a quote that an order has used already, by the service's own record, or every later Confirm for that pack would be refused. No line of the page says that nothing was charged. Once a buyer has been told of a payment, the line that asks to confirm again is cut before that part. Until the checkout is wired `openPayment` is a stub that does nothing. When the payment window cannot be opened, the message is that the payment could not be opened, and never that nothing was charged, because a window may have opened before the failure.

Until the provider's checkout is wired, the function is a stub. It sends nothing, resolves to `{ ok: false, code: 'not_open' }`, and the page says that the payment could not be opened.

An answer to Confirm is one thing: a yes, "the quote changed", a named stop or a refusal. An answer that is two at once is no answer that can be used: a yes whose quote carries a place code, or a "the quote changed" beside a yes or a transaction id; one that names a stop shows the stop's own words instead. A field that has nothing to say is absent from the answer, never null: the page reads a null as a warning that it does not know, and lets one pass, a transaction id of null in "the quote changed", read as none.

### 4.4 The quote

**A notice about a payment (drafts, under the legal mark).** The quote's answer may carry `notice`, with the value `payment_booking` or `payment_open`. The quote names no buyer, so the service sends one only for the signed-in buyer's own payment and only for the pack that was asked, and else leaves it out. The page shows the text for that value, with its mark, above the choice and on the review above the button. A `notice` with any other value makes the whole answer unreadable: the page shows no total and opens nothing. A notice goes with the figures of its own answer, and a notice that a refusal itself carries is not shown.

**While the `payment_booking` notice stands, the next press buys one more pack.** It is bought in addition to the earlier one and paid separately. The button does not read "Confirm" then: it says that it buys one more pack, with the total of the review (`topup.review.buy-more`, under the draft mark). The notice says that the earlier payment needs nothing from the buyer now and is not to be paid again to replace it (`topup.notice-replace` on the review, `topup.notice-replace-above` above the choice). There is no lock and no wait. A notice that is new to a review closes it: the buyer reads it above the choice and continues again, and the next review carries it from its first moment. A review is never changed under the reader.

**A stop on a payment (drafts, under the legal mark).** The quote's answer may carry `code` with the value `payment_held`, `payment_under_way` or `payment_unknown`, at any status or beside a whole quote: the page shows no total and the stop's text. Any other unknown `code` beside a quote makes it no quote; the two place codes are still dropped. A stop `payment_under_way` that does not end rings a person after 72 hours: that is the service's half, and it is not built.

`POST /top-up/quote`, on the same origin. It is a POST so that the place does not stand in an address or a log of addresses. The route does not exist yet, so the Worker answers the POST with 405 and the page says it could not work out the total.

The page sends:

```json
{ "amount_minor": 2000, "currency": "USD", "country": "DE", "postal_code": "10115" }
```

`postal_code` is `null` where the country uses none. The service answers 200 with:

```json
{ "quote_id": "q_1", "amount_minor": 2000, "currency": "USD", "country": "DE", "credits": 20000, "tax_minor": 380, "total_minor": 2380, "place_known": true }
```

- An answer has one of two shapes, and the page tells them apart by the whole shape. A quote: status 200 with every field below valid; beside those, `notice` is read, as the paragraph above says; `code` is read as the paragraph on a stop says; any other field is not read. A refusal: an answer that is not a quote and carries `{ "code": "..." }`. Anything that is neither shows "no total" and no figure.
- The page accepts a quote only when every field has its type, the money values are safe integers of zero or more, the amount, currency and country are the ones it asked for, `credits` equals the chosen pack's credits, `total_minor` equals `amount_minor` plus `tax_minor`, and `place_known` is true. Anything else is "no total". The sum is a check on whole numbers: it catches a tax taken out of the price instead of added to it. No figure on the page comes from it.
- `place_known` is true only when the service has itself recognised the place. The provider does not say so (section 3.6).
- A refusal is `{ "code": "..." }`, whatever its status. The codes are those of section 4.2, `country_not_offered`, `postal_code_unknown`, and the stops `payment_held`, `payment_under_way` and `payment_unknown`, which show their own text (above). `country_not_offered` shows the refused-country error, `postal_code_unknown` the refused-code error, each at its field and announced. `postal_code_unknown` for a country that uses no code is shown as "no total", because no field is there to correct. Every other code shows "no total", because the page has already checked the amount.
- The service keeps no record of the place from a quote that is not bought.
- The route owes a rate limit before it is switched on, because each request makes one at the provider.

In the quote's answer too, a field that has nothing to say is absent, never null: the page reads a null as a warning that it does not know.

## 5. What the three switches need from this component

- The reload amount uses the same picker and the same four packs.
- Auto-reload is blocked until the customer sets the monthly cap. The monthly cap governs auto-reload and usage over the plan.
- Nothing is preselected for a reload either.
- The switches themselves (pay-as-you-go, the monthly cap, auto-reload) are not designed here.

## 6. Tests

The list of record is `scripts/amount-picker.test.mjs`, beside `scripts/i18n-catalogue.test.mjs` and `scripts/domain-seams.test.mjs`.

## 7. Decisions

Each decision below is signed. The rules above and these decisions are the whole source of product rules for this design.

### (a) A custom amount

Decided: there is none. The page sells the four packs only, so the free amount field and its parsing rule are removed.

### (b) Currency outside the United States

Decided: USD only on the picker. No local-currency option and no conversion.

### (c) Where the picker first appears

Decided: a page of its own that no page links to, behind a page switch. It can be tested meanwhile. A link from another page may be added later; that is not part of this design.

### (d) Confirmation before paying

Decided: a review page comes before the provider's checkout. Signed words: "It shows the amount to pay, the credit granted and the 12-month expiry, then a confirm button." (Since 2026-12-23 some purchases have no expiry date, so the line says both.) The total, the tax and the credits stand there (section 3.6); the provider's checkout shows the final total. This is the Confirmed form of WCAG 2.2 SC 3.3.4.

The review page's legal reading is PRELIMINARY until a legal review.

### (e) Cents

A pack's price is a whole number of dollars.

### (f) The EU refund line

Decided: under the confirm button of the review page, one short DRAFT line tells buyers who live in the European Union, another state of the European Economic Area or the United Kingdom that they have 14 days from buying to ask for a full refund. It is shown for the countries of the list in section 3.2. It is a removable piece behind its own switch, the EU line switch, off by default. With that switch off, the line disappears with no page change and no other element moves.

The EU line's wording passes a legal review before it ships.

### (g) The total to pay

Decided: outside the United States the page shows the total to pay from the first screen, with the tax in it and the credits it gives. In the United States it shows the price before tax, and the tax before payment. Kolwen does not pay the tax out of the credit (section 3.6).
