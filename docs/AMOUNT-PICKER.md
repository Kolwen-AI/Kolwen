# Amount picker: design

Status: design only. Nothing here is built. The picker is built dark later, behind a switch, and shipped only when the switch is flipped.

Scope: the control that lets a customer choose how much prepaid usage credit to buy, and the same control reused for a reload amount. It does not design the switches for pay-as-you-go, the monthly cap or auto-reload, and it does not design the billing service.

Rules this design follows:

- Credit packs come first: prepaid usage credit, bought in an amount the customer picks.
- The minimum is $20 for every purchase and every reload.
- Presets are $20, $50, $100 and $200, plus "Other", a custom amount up to the customer's own cap.
- Nothing is preselected.
- There is no discount at launch.
- Three account switches, shown the way claude.ai shows them:
  - pay-as-you-go, which the customer turns on;
  - a monthly cap, which starts at $0 and blocks auto-reload until the customer sets it;
  - auto-reload, off by default.
- The amount picker is the presets, Other, an inline minimum message and a server-side minimum check. It is UI for this site, and an input to the separate billing service's design.

Anything the rules do not decide is a pending decision in section 7. None is decided in the text above it.

---

## 1. Purpose and status

- The picker is one control. It asks for one amount and passes that amount on.
- It is design only. No code, page or key exists for it yet.
- It ships dark. It is built behind a switch and ships when the switch is flipped; flipping it is a separate decision.
- Until then the pricing page keeps its current text: the purchase terms are a draft pending legal review, and nothing can be bought yet.

## 2. Where it lives

What exists today:

- `web/pricing.html`, generated from `web-src/pages/` and the keys in `web-src/i18n/`. It has a "Ways to buy" section.
- No page on the site has a `<form>`.
- There is no sign-in and no account page.
- `web/refund.html` and `TERMS.md` exist. This design does not change them.

What the picker needs that does not exist:

1. A signed-in surface. A customer's cap and balance belong to an account, and no account surface exists.
2. The customer's cap, read from the billing service. The page does not hold or compute the cap.
3. A checkout hand-off. The picker sends the chosen amount to the billing service, which starts the purchase.

Smallest dark slice: one page that holds the picker, is not linked from the navigation, and is switched off. It shows the control and the minimum message and sends nothing to a live service. Where that page sits is pending decision (c).

## 3. The component

### 3.1 States

| State | What the page shows | What the customer can do |
|---|---|---|
| Nothing chosen | The four presets and Other, none selected. The minimum message is shown before entry. | Choose a preset, choose Other, or move on without choosing. Moving on without a choice does not submit; the page asks for a choice. |
| A preset chosen | The preset is selected and its indicator is shown. Other is not selected. | Choose another preset or Other. Continue. |
| Other open and empty | Other is selected. The amount field is empty and labelled. The minimum message stays visible. | Type a whole-dollar amount, choose a preset instead, or continue (which asks for an amount). |
| Other below the minimum | An inline error under the field: the minimum message. The field is marked invalid and the error is tied to the field. | Correct the amount, or choose a preset. Continue stays blocked. |
| Other valid | Other is selected. The amount is shown as a dollar amount. No error is shown. | Continue, or change the amount or preset. |
| Other malformed | An inline error under the field: the malformed-entry message (`pricing.amount.error.format`). The field is marked invalid and the error is tied to the field. | Correct the entry, or choose a preset. Continue stays blocked. |
| Other above the cap | An inline error under the field: the above-cap message. The field is marked invalid. | Lower the amount or choose a preset within the cap. Continue stays blocked. |
| Cap unknown, or $0 | The cap has not been read or is zero. Other is usable or not as section 7 (a) decides, and shows its reason while it is not usable. | Choose a preset. Choose Other only where section 7 (a) allows it. |
| Submitting | Continue is disabled. A status message says the request is being sent. | Wait. Nothing else changes. |
| Server refusing | The server-refused message is shown in the same place as a field error, and the picker stays populated. | Choose again. The page does not submit the same refused amount again on its own. |

### 3.2 Copy

Each text below becomes a key in both language files, following the rule in `CONTRIBUTING.md` (keys by page, in `web-src/i18n/en.json` and `web-src/i18n/th.json`, each a whole sentence). The Thai text is written later, by the site's own rule for Thai text. It is not written in this document.

- Minimum message, shown before entry as an instruction and again as the error: **"The minimum is $20."**
- Above-cap message: **"This amount is above your limit. Choose a lower amount."**
- Server-refused message: **"We could not use this amount. Choose again."**
- Malformed-entry message, shown as the field error: **"Enter whole dollars, for example 50."**
- Submitting status: **"Sending your choice."**

Proposed key names, under the `pricing` group: `pricing.amount.legend`, `pricing.amount.other`, `pricing.amount.minimum`, `pricing.amount.error.minimum`, `pricing.amount.error.cap`, `pricing.amount.error.refused`, `pricing.amount.error.format`, `pricing.amount.status.sending`.

### 3.3 Money

- The amount is sent as an integer count of minor units. $20 is `2000`.
- The page does no float arithmetic. It does not multiply, divide or round a money value.
- Other accepts whole dollars only. This is pending decision (e), Option 1; the rest of this document assumes it.
- Parsing rule for Other, applied in this order, before any comparison:
  1. Refuse an empty field.
  2. Refuse anything that is not only the digits 0 to 9. This refuses a non-number, a minus sign, a decimal point and a thousands separator.
  3. Refuse a leading zero (`05`).
  4. Refuse a digit string longer than the number of whole-dollar digits in the cap, plus one, before any number is made, with the above-cap message (`pricing.amount.error.cap`). Where no cap is known, the bound is set with section 7 (a); under Option 1 Other is not usable, so no bound is needed.
  5. Build the minor-unit value by appending `00` to the digit string, as text. Compare it with the minimum and cap in minor units.
  6. Refuse a value below the minimum (`2000`), and a value above the cap.
- Display: the page shows the amount as the dollar sign, then the digits, with no cents, for example `$50`. The page gets the currency symbol from the catalogue, not from a formatter that rounds.

### 3.4 Keyboard and screen reader

Each item cites the WCAG 2.2 success criterion by its own number and name.

- **1.3.1 Info and Relationships.** The four presets and Other are one radio group: a `fieldset` with a `legend` ("Amount", from `pricing.amount.legend`), each choice a `radio` input with its own `label`. The amount field is a `label`ed text input placed after Other.
- **1.4.1 Use of Color.** The chosen state is shown by a filled indicator and by the native radio mark, not by colour alone. An error is shown by text, not by a red border alone.
- **1.4.3 Contrast (Minimum).** Text in the picker, the minimum message and the errors meets 4.5:1 against its ground in both colour schemes.
- **1.4.11 Non-text Contrast.** The chosen indicator and the input's border meet 3:1 against their background.
- **2.1.1 Keyboard.** Tab enters the group on the checked choice, or on the first choice while none is checked. The arrow keys move the selection within the group. Tab leaves the group. Every action works from the keyboard without a pointer.
- **2.4.3 Focus Order.** The order is: the group (legend, then choices in order, then the amount field), the Continue button, then the page's next content.
- **2.4.7 Focus Visible.** Every focused control shows a visible focus indicator.
- **2.4.11 Focus Not Obscured (Minimum).** A focused control is not hidden by the page's sticky elements, if the page has any.
- **2.5.8 Target Size (Minimum).** Each radio choice and button is at least 24 by 24 CSS pixels, or meets the spacing exception.
- **3.2.2 On Input.** Choosing a preset or Other never submits, and never moves focus to a different control. The amount field is always reachable by Tab, so choosing Other does not move focus into it.
- **3.3.1 Error Identification.** Each error names the field it belongs to, in text.
- **3.3.2 Labels or Instructions.** The minimum is stated before input, in the instruction text tied to the group.
- **3.3.3 Error Suggestion.** The error gives the way out: the minimum error says the minimum; the above-cap error says to choose a lower amount.
- **3.3.4 Error Prevention (Legal, Financial, Data).** A purchase is a financial transaction. The design needs one of the forms the criterion allows. Which one is pending decision (d).
- **4.1.2 Name, Role, Value.** Each radio has an accessible name, its role, and its checked value. The amount field has its name and its error through `aria-describedby`, pointing at the error message's `id`.
- **4.1.3 Status Messages.** The submitting status and the server's refusal are announced in a live region, without moving focus. If the server refusal needs the customer to act on the field, focus moves to the field and the message says so.

### 3.5 Reserved place for a withdrawal notice

The component leaves a marked place, inside the form and after the amount, where a withdrawal notice would stand, if one is required. Its text is pending. Nothing is designed for it here, and this document states no fact about withdrawal periods, any jurisdiction, days of sale or consent checkboxes.

## 4. The server-side minimum check, as a contract

The server check is the contract this page asks of the billing service. The page sends the request; the service decides.

### 4.1 What the page sends

```json
{ "amount_minor": 2000, "currency": "USD", "source": "preset" }
```

- `amount_minor`: an integer count of minor units.
- `currency`: the currency code the page displays.
- `source`: `preset` or `other`, as the customer chose.

### 4.2 What the server refuses, whatever the page did

| Refusal | Stable error code | Page message |
|---|---|---|
| Below the minimum (under `2000` minor units) | `amount_below_minimum` | The minimum message (`pricing.amount.error.minimum`) |
| Above the customer's cap | `amount_above_cap` | The above-cap message (`pricing.amount.error.cap`) |
| Not an integer | `amount_not_integer` | The server-refused message (`pricing.amount.error.refused`) |
| A currency not offered | `currency_not_offered` | The server-refused message |
| A shape not allowed: a missing or extra field, or a string where a number belongs | `shape_not_allowed` | The server-refused message |

Every refusal returns its error code and nothing else about the account. The page shows the message for the code, and never the code itself.

The page validates first, so a customer normally sees the error before a request is sent. The server refuses anyway, because the page's check is not the control.

One sentence: which service owns this check is an input to the billing service's own design, and is not decided here.

## 5. What the three switches need from this component

- The reload amount uses the same picker and the same $20 minimum.
- Auto-reload is blocked until the customer sets the monthly cap.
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
6. `'blocks Continue and ties the above-cap error to the amount field'`
7. `'disables Other and states why while the cap is $0 or not set'` (under section 7 (a) Option 1; rewrite it if (a) is decided otherwise)
8. `'disables Continue and announces the sending status while submitting'`
9. `'keeps the picker populated and shows the refusal message when the server refuses'`

For the server refusals in section 4.2:

10. `'refuses 1999 minor units with amount_below_minimum'`
11. `'refuses an amount above the cap with amount_above_cap'`
12. `'refuses a non-integer amount with amount_not_integer'`
13. `'refuses an unoffered currency with currency_not_offered'`
14. `'refuses a missing or extra field with shape_not_allowed'`

For the parser in section 3.3, one case each:

15. `'refuses an empty Other field with the malformed-entry message'`
16. `'refuses a leading zero such as 05'`
17. `'refuses a decimal point in the Other amount'`
18. `'refuses a thousands separator in the Other amount'`
19. `'refuses a minus sign in the Other amount'`
20. `'refuses a digit string longer than the cap allows with the above-cap message before it becomes a number'`

Case 20 covers the length bound in step 4 of section 3.3.

## 7. Pending decisions

Each is a decision the rules do not make. None is decided in the text above. The recommended option is first.

### (a) Whether Other's cap is the monthly cap, and what Other allows while the cap is $0 or not set

- Option 1 (recommended): Other is limited by the customer's monthly cap. While that cap is $0 or not set, Other is disabled and says why; the presets stay usable. Reason: it follows the rule's wording without inventing a number, and a $0 cap read literally would block every custom amount, so it must be disabled rather than allowed.
- Option 2: Other has its own purchase ceiling, separate from the monthly cap, set by the billing service. Reason: it keeps Other usable while the monthly cap is unset. Cost: it adds a second cap the rules do not state.
- Option 3: While the cap is $0 or not set, Other accepts any amount of $20 or more. Reason: it keeps Other always usable. Cost: it lets a custom purchase bypass the cap the rules name.

### (b) Which currency is shown and charged outside the United States

The pricing page's FAQ says regional prices follow.

- Option 1 (recommended): USD everywhere, shown and charged in dollars. Reason: the rules state the minimum and the presets in dollars, and the page has no regional price table yet.
- Option 2: shown in the customer's local currency, charged in USD. Reason: it shows a familiar number. Cost: the displayed and charged amounts differ, and the page needs a rate source.
- Option 3: shown and charged in the local currency. Reason: a local price. Cost: a minimum and presets in each currency, each needing its own rule.

### (c) Where the picker first appears, given that the site has no signed-in surface

- Option 1 (recommended): a new page the navigation does not link to, behind the switch, with the picker and no sign-in. Reason: the pricing page says nothing can be bought yet, and a live control there would change that statement before the terms are settled.
- Option 2: a block on the pricing page, behind the switch. Reason: visitors see the control where they look for prices. Cost: it changes what the public pricing page says it offers.
- Option 3: the signed-in account page, once it exists. Reason: the cap and the balance live there. Cost: it waits for sign-in, which does not exist.

### (d) Whether a confirmation step stands between choosing an amount and paying

WCAG 2.2 SC 3.3.4 (Error Prevention, Legal, Financial, Data) accepts one of: a way to reverse the submission, a check of the input with a chance to correct it, or a review and confirmation before it is final. The rules do not say which.

- Option 1 (recommended): a review step. The customer sees the chosen amount and a confirm control, then goes to the checkout hand-off. Reason: it is explicit and works without a refund path, and nothing is preselected, so the customer has made a choice that deserves a confirmation. Cost: one extra step.
- Option 2: a reversal route, for example a refund the customer can ask for before use. Reason: it adds no step at checkout. Cost: it depends on the refund terms, which are a draft.
- Option 3: the input check only, with no further step. Reason: the least friction. Cost: it meets SC 3.3.4 through its Checked form only. A check catches malformed input, not a wrong but valid amount: $200 meant as $20 passes. It is therefore not recommended for a financial transaction.

### (e) Whether Other accepts cents

- Option 1 (recommended): whole dollars only, as section 3.3 states. Reason: the parser and the display stay integer-only, so the minor-unit rule needs no cent rules.
- Option 2: whole dollars and cents. Reason: a customer can enter any amount. Cost: the parser and the display both need cent rules, and the rules do not state them.

### (f) The text of the withdrawal notice

- Not decided here, and not designed here. The place is reserved in section 3.5. The text needs its own decision before the picker is shipped, and this document states no fact about it.

