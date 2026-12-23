# Access continuity

> Part of Kolwen's control-family set. **Written so that a future audit COLLECTS EVIDENCE rather
> than builds it.** Everything under "Today" is a present-tense fact with its backing named;
> everything under "Not yet in place" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`. This file says who holds access and
> what would keep running without the maintainer. It does not say that the service can continue.

## Today

- **One maintainer.** Kolwen is a one-person project; one person holds several roles
  (`incident-response.md`, line 44; `SECURITY.md`, line 24).
- **AI agents work under the maintainer's rules.** Some changes are reviewed and merged by AI
  agents under the maintainer's rules (`access-control.md`, line 18; `risk-register.md`, row 19).
- **Code host, GitHub.** Changes reach the default branch only through a pull request
  (`access-control.md`, line 12; the ruleset is read on GitHub, not in this tree). The organisation has one admin, the maintainer
  (`access-control.md`, the "Stated plainly" paragraph, line 20).
- **Edge and site, Cloudflare.** Cloudflare serves the static site (`docs/TRUST.md`, line 46).
  The maintainer created the status record's namespace through the Cloudflare API
  (`docs/DEPLOY.md`, line 287). Who else holds Cloudflare access is not stated in this tree.
- **Domain.** Who holds the domain's registration is not stated in this tree.
- **Payment provider.** Paddle, as merchant of record for sales (`TERMS.md`, line 39;
  `governance/incident-response.md`, line 132). Nothing is sold today (`incident-response.md`,
  line 89). Who holds the Paddle account is not stated in this tree.
- **Package registries, npm and PyPI.** Publishing needs no human credential: OIDC, scoped to this
  repository (`access-control.md`, line 15). Release tags for those packages may be created by
  organisation admins and by one team; the organisation's one admin is the maintainer
  (`access-control.md`, line 20). The tree does not name the members of that team.
- **Mail.** Mail to the published role addresses is received by Microsoft 365
  (`governance/incident-response.md`, section A5), and the published security role address reaches
  the maintainer (`SECURITY.md`, line 19).

## A week without the maintainer

What keeps running, each from the tree:

- The site keeps being served from its static assets (`worker/index.mjs`, line 2;
  `docs/TRUST.md`, line 46).
- The scheduled page checks keep running every 15 minutes, and `/status.json` keeps answering from
  the stored record (`worker/index.mjs`, lines 2 and 5; `wrangler.jsonc`, line 40).
- No change reaches the default branch without a pull request and the required checks
  (`access-control.md`, lines 12 and 14).
- A lone `wrangler` patch or minor Dependabot bump still merges by itself once the required checks
  pass (`access-control.md`, line 18).

What stops, or is not stated:

- The alert mail is off today, so no one is mailed when a check fails (`incident-response.md`,
  line 120).
- Every outward incident notice is sent by the maintainer (`incident-response.md`, line 48), and
  only the maintainer speaks for Kolwen (section A11). The first notice is aimed at within one hour of
  the maintainer's confirmation of the impact (line 114).
- A security report is read, but there is no backup route when the maintainer is unavailable
  (`SECURITY.md`, lines 24 and 25).
- Any other patch or minor dependency bump is reviewed and merged by AI agents under the
  maintainer's rules (`access-control.md`, line 18). The tree does not say whether that continues
  without the maintainer.
- Incident lead and containment decisions are the maintainer's, and no stand-in is named
  (`incident-response.md`, lines 48 to 50 and 54).
- The tree does not say who may change the Cloudflare or GitHub settings in the maintainer's
  absence.

## Not yet in place

- **A second person with access.** Not in place. The second reviewer waits for a second person
  (`change-management.md`, line 32).
- **A written way for anyone else to reach the accounts.** Not in place: "There is no backup for
  the maintainer today" (`incident-response.md`, line 54).
- **A tested hand-over.** Not in place: no stand-in is named, and the tree records no hand-over
  test (`incident-response.md`, line 54).
- **The OpenSSF Best Practices badge's asks, named as asks and not as met.** At silver: continuing
  within a week after losing one person (`access_continuity`). At gold: a bus factor of 2 or more.
  These are the standard's criteria; they were not re-read from the badge's criteria page.

## The owner's own steps

- Decide where the access keys are kept, and keep that record outside this repository.
- Decide with counsel whether a will or other legal arrangement covers the accounts.
- Choose a second person, and keep that choice outside this repository.
