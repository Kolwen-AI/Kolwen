# Logging

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Planned" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`.

## Today

- Changes to the code reach `main` as signed commits, in a history that cannot be rewritten.
- GitHub Actions keeps a run's logs for 90 days; a log needed longer is saved before then (`incident-response.md`, the row on saving a workflow run's log).
- Every code-scanning alert, its state and its dismissal reason are retained by GitHub.
- Deploys are recorded by Cloudflare Workers Builds and independently verified by
  `post-deploy-check.mjs`.

**The only application logging is one line per page check, one line for each alert decision (when a mail is due, and when one is repeated, is in `docs/DEPLOY.md`, "The status record and subscriptions"), and one line when reading or writing the status record fails.** The Worker's script writes the path,
status, timing, result and error class of each of its sixteen addresses every 15 minutes, and nothing about
a visitor: no request, no response body, no header and no address. Invocation logs are switched off
in `wrangler.jsonc`, so a visitor's request is not logged as an invocation log. Workers Issues is on in the same file, and an occurrence of a failed request can carry that request's details (PRIVACY.md, "Worker logs"). The site is static pages plus that one script.

## Planned

Request and conversation logging arrive with `/chat`, and the retention of those logs is the same
open decision `TERMS.md` brackets.
