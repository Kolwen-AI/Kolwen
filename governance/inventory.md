# Assets, vendors and sub-processors

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Planned" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`.

## Today

**Assets:** one public GitHub repository · one Cloudflare Worker serving static pages at
kolwen.com, with one script that checks those pages every 15 minutes and answers `/status.json` from a status record (its KV namespace is created and bound; previews bind a separate one) · reserved package names on PyPI and npm · the brand assets, all generated from one
script · a filed Thai trade-mark application (the number is held privately).

**Inbound-mail TLS policy for kolwen.com (pressed 2026-11-21):** MTA-STS (RFC 8461) is in `testing` mode, its policy served at `mta-sts.kolwen.com` by the `kolwen` Worker (`worker/mta-sts.mjs`), `max_age` 86400; TLS-RPT (RFC 8460) reports go to `tls-reports@kolwen.com`. Tests A to C of the room's records note (dated 2026-11-20, kept outside this repository) passed on 2026-11-21, against the policy as it stood then. **Until 2026-12-24 the policy's `mx` line named Cloudflare's mail servers, but the domain's MX record names Microsoft 365 (read by a DNS query on 2026-12-24), and Cloudflare receives no mail for kolwen.com.** The `mx` line now names the Microsoft 365 server the MX record names. So the tests and the reports from before that change say nothing for `enforce`: the four tests run again on the corrected policy, and only reports on it count. **One test, each MX's certificate on port 25, is not yet run.** `enforce` needs clean reports on the corrected policy from at least two large senders, and no earliest day for it is set; that decision is the owner's, and it takes a new policy id and `max_age`. On 2026-12-25 the DNS record that carries the policy's id was changed from `20261120T000000` to `20261225T000000` on the owner's decision, and read back at the domain's own name server. The policy stays in `testing`, with the same `mx` line and `max_age`; nothing else in the zone changed.

**No customer data of any kind exists.** No accounts, no database, no conversation store.

**Vendors and sub-processors:** the public table lives in `docs/TRUST.md` §4 — Cloudflare and GitHub, each with a certificate URL a reader can open, and Microsoft 365 and Anthropic, whose certificates have not been read. [pending legal review] Cloudflare's Customer DPA, Version 6.4, effective 3 April 2026, applies through its Self-Serve Subscription Agreement where the content includes personal data of European data subjects or personal information covered by the CCPA; that it applies to personal data that only Thai law covers is not shown. [pending legal review] Supabase's Terms of Service incorporate its Data Processing Addendum, Version 2.1, 7 December 2026 (read on 29 December 2026), on acceptance; whether that addendum meets Thai law for personal data that only Thai law covers is not shown. [pending legal review] The data agreement of Microsoft 365, and what it is not shown to cover, is told in `docs/TRUST.md` §4. No DPA is shown with GitHub. No DPA is shown to cover Anthropic's reading of the mail. No customer data is held with Cloudflare, Supabase or GitHub yet. Microsoft 365 receives and holds the mail sent to the published addresses, which may include privacy requests and security reports. Anthropic's AI tools read that mail, and what is posted on the GitHub repository.

## Planned

Chosen and not yet in use: Supabase (sign-in and database), Paddle (merchant of record) and Resend (the service's e-mail); none holds a customer's data yet (`docs/TRUST.md` §4).

An AI model provider, once chosen, fills the row that waits for it, and is the first that would touch customer content.
