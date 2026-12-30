# Trust

**The rule this page is written under: no claim a document cannot back.** Every sentence is either
a measured fact about what Kolwen does today, or explicitly labelled a plan. **Nothing here is a
certification, a badge, or a seal, and no third party has verified any of it.**

## 1 · What exists today

Measured facts, each traceable to something in this repository or to a live check.

| claim | what backs it |
|---|---|
| The site is served over TLS by Cloudflare | the live site answers on HTTPS; the Worker config is `wrangler.jsonc` |
| **No customer data store exists** | there is no database, no account system and no conversational service in this repository — `py/` is a name reservation and `web/` holds static pages |
| The failures `scripts/surface-check.mjs` has a rule for are machine-checked; every other published claim is held by review, not by a checker | `scripts/surface-check.mjs`, a required CI context; its numbered rules are the list, summarised in `governance/policies.md` |
| The files under `web/`, and the security headers each HTML response carries, are compared to what the site serves, on the pushes that can change them and once a day, at `kolwen.com` (or at the one host given with `--origin`). On `kolwen.com` and `www.kolwen.com` an unmatched path must serve the committed 404 page with those headers; on any other host a 404 that is not that page is noted and skipped | `scripts/post-deploy-check.mjs`, run by `deploy-check.yml` on a push touching `web/`, `worker/`, `wrangler.jsonc`, `package.json`, `package-lock.json` or the checker itself, once a day, and on demand. Any push to `main` may deploy; a push touching none of those, or an auto-merged bump (it starts no push run), is read by this check only in the daily run. A CI runner now reaches `kolwen.com` (first seen on the run of 2026-10-02; earlier runs were refused), so the check compares what `kolwen.com` itself serves. It has no other default origin: `wrangler.jsonc` sets `workers_dev: false`, which turned the Worker's `workers.dev` address off (it answered 404 on 2026-10-04), so a runner that `kolwen.com` refuses makes the check fail as unable to observe anything, never pass. The one committed file the edge prepends to is `robots.txt`: the zone prepends Cloudflare's managed AI-crawl block, so the committed file must be the final block after it, and that managed block itself is not compared. The edge also adds the Web Analytics script to HTML pages (`docs/DEPLOY.md`, "The visitor counter") |
| The publish workflows, as `main` holds them, release a package only from a signed, annotated tag; a tag on an older commit runs that commit's own file. A publish by hand is the npm fallback, described in `CONTRIBUTING.md` | the gates in `.github/workflows/publish-pypi.yml` and `.github/workflows/publish-npm.yml` |
| A GitHub Release for a package tag is posted only after the registry answers for that version; the tag by itself posts nothing | the `announce` job of the two publish workflows compares the registry's digests with the built files (`scripts/registry-answer.mjs`), and `create-release.yml` asks the registry again whether the version stands there |
| Package publishing uses Trusted Publishing | no API token is stored anywhere; the workflow uses OIDC |
| The default branch cannot be deleted or force-pushed | GitHub rulesets `main-guard` and `dependabot-auto-merge-gate` |
| Tags cannot be altered or deleted | the `tag-immutable` ruleset, no bypass |
| Code is scanned on every push (an auto-merged bump starts no push run) | CodeQL, plus OpenSSF Scorecard |
| Dependencies are watched and patched | Dependabot; a lone `wrangler` patch or minor bump merges after the required checks pass, each other patch or minor bump is reviewed and merged by AI agents under the maintainer's rules, once the checks pass and the review leaves no finding open, and a major bump waits for the maintainer |
| Secrets are blocked at push (GitHub push protection, the house hooks) and checked after push (the house scan in CI) | GitHub secret scanning with push protection, plus the house scan (`scripts/secret-gate.mjs`) in CI and in `.githooks/`. The hooks run only in a clone that ran `git config core.hooksPath .githooks`, and `git push --no-verify` bypasses them |
| Vulnerabilities can be reported privately | GitHub private vulnerability reporting, and `SECURITY.md` |
| The pages set no cookie. Measured on 2026-10-17 in headless Microsoft Edge 155, driven over the DevTools protocol with a fresh profile, across five pages in two modes (the Cloudflare Web Analytics beacon allowed, then blocked): no `Set-Cookie`, an empty `document.cookie`, and only the language choice in `localStorage` (the site has since stored nothing: each page tries to delete that one old key, see `PRIVACY.md`) | a live check of the public site. It is one browser, one region and one date; a Cloudflare-side setting can change. The repository cannot repeat it; the curl measurement on `web/privacy.html` is the repeatable one |

## 2 · Encryption and keys

**Stated as what is true today, not as a posture.** Traffic to the site is encrypted in transit by
Cloudflare's TLS at the edge. **There is no customer data at rest, because there is no customer
data store** — so there is no encryption-at-rest claim to make, and Kolwen manages no customer
data encryption keys. This paragraph changes the day a conversational service exists, and it
should be read as false the moment it stops matching the code.

## 3 · Contract terms

- **No-training covenant** — `TERMS.md` (DRAFT, with legal gaps).
- **Privacy notice** — `PRIVACY.md` (published as a DRAFT with legal gaps).
- **Data processing terms** — not yet drafted; the PDPA §40 skeleton is held internally.
- **Retention** — **[N days]**, bracketed: N is set before launch, and no conversation content is retained today.

## 4 · Sub-processors

| name | purpose | region | certificates held (public URL) | DPA in place |
|---|---|---|---|---|
| Cloudflare | serves the static site, and runs its page-check script, which tries to mail the owner when the result of the checks changes, or when it cannot know what was last told, once an alert address is set, and keeps one status record in its bound KV store, and counts visits (Web Analytics); TLS termination; under Cloudflare's terms and Privacy Policy effective 2027-01-15, Cloudflare treats the network data it derives from traffic as its own and is its independent controller, and may inspect traffic and logs to make it | global edge | <https://www.cloudflare.com/trust-hub/compliance-resources/> (HTTP 200, 2026-09-06) | Customer DPA, Version 6.4, effective 3 April 2026; [pending legal review] in place through the Self-Serve Subscription Agreement where the content includes personal data of European data subjects or personal information covered by the CCPA; not shown for personal data that only Thai law covers |
| GitHub | source code, checks (CI) and package publishing; not customers' data | global | <https://github.com/trust-center> (HTTP 200, 2026-09-06) | no |
| Microsoft (Microsoft 365) | receives and holds the mail sent to the published addresses | not stated here | not read | Microsoft Products and Services Data Protection Addendum, last updated 1 November 2026; [pending legal review] not shown for personal data that only Thai law covers |
| Anthropic (Claude) | reads, as an AI tool, the mail in Kolwen's shared mailboxes, to sort it, to draft replies and to brief the person in charge, and what is posted on Kolwen's GitHub repository | not stated | not read | no: the tools run on whichever Anthropic account is in use, personal plans included, and no such agreement comes with a personal plan |
| AI model provider | none for the service: no conversational service exists. For mail sent to Kolwen's addresses, and posts on its GitHub repository, see the sentence on Anthropic under this table | — | — | no |

Mail sent to Kolwen's addresses, and what is posted on Kolwen's GitHub repository, is also read with AI tools from Anthropic. Some of the reading of the mail runs on the tools' own schedule, without a request for each message.

**"DPA in place" reads "no" where no DPA is shown to apply.** A DPA cell names one version and date and says what that DPA covers; nothing wider is claimed. Chosen and not yet in use: Supabase will host the service's sign-in and database, Paddle will sell to customers as the merchant of record, and Resend will send the service's e-mail. None of the three holds a customer's data yet. [pending legal review] Supabase's Terms of Service incorporate its Data Processing Addendum, Version 2.1, 7 December 2026 (read on 29 December 2026), on acceptance, with no separate signature, and whether that addendum meets Thai law for personal data that only Thai law covers is not shown. No customer data is held with Cloudflare yet. [pending legal review] GitHub handles source code, checks and publishing, not customers' data: what a person posts there from their own account, an issue or a private report, GitHub holds under its own terms with that person. Microsoft 365 holds the mail people send to the published addresses, which can include personal data. A cell never reads "in progress": a DPA either applies to the data it names or it does not. Each certificate cell is a link the reader can open, or says that none has been read; it is not a claim that a vendor is "compliant".

## 5 · Incident history

**No security incidents recorded since 2026-08-22, the date of this repository's first commit —
verified against the repository's own history.** An empty history is a statement about a record
Kolwen keeps, not a claim that a third party audited anything.

## 6 · Certifications

**None. Kolwen holds no certification, and no certification is claimed anywhere in this
repository.** `governance/ISO-MAP.md` maps the documents that exist to the control families a
future audit would ask about; a map is not an attestation.
