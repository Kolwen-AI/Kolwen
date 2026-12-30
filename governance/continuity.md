# Access continuity

> Part of Kolwen's control-family set. **Written so that a future audit COLLECTS EVIDENCE rather
> than builds it.** Everything under "Today" is a present-tense fact with its backing named;
> everything under "Not yet in place" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`. This file says who holds access and
> what would keep running without the maintainer. It does not say that the service can continue.

## Today

- **One maintainer.** Kolwen is a one-person project; one person holds several roles
  (`incident-response.md`, section A2; `SECURITY.md`, the paragraph "One-person project, no second
  pair of hands").
- **AI agents work under the maintainer's rules.** Some changes are reviewed and merged by AI
  agents under the maintainer's rules (`access-control.md`, "Today", the point on Dependabot bumps;
  `risk-register.md`, the row "A dependency carries a known vulnerability").
- **Code host, GitHub.** Changes reach the default branch only through a pull request
  (`access-control.md`, "Today", the point on changes to the default branch; the ruleset is read on
  GitHub, not in this tree). The organisation has one admin, the maintainer
  (`access-control.md`, the "Stated plainly" paragraph).
- **Edge and site, Cloudflare.** Cloudflare serves the static site (`docs/TRUST.md`, section 4,
  the Cloudflare row). The maintainer created the status record's namespace through the Cloudflare
  API (`docs/DEPLOY.md`, "The status record and subscriptions"). Who else holds Cloudflare access is
  not stated in this tree.
- **Domain.** Who holds the domain's registration is not stated in this tree.
- **Payment provider.** Paddle, as merchant of record for sales (`TERMS.md`, "Who you are
  contracting with"; `governance/incident-response.md`, section A5, the Paddle row). Nothing is sold
  today (`incident-response.md`, section A4a, "What it grades now"). Who holds the Paddle account is
  not stated in this tree.
- **Package registries, npm and PyPI.** Publishing needs no human credential: OIDC, scoped to this
  repository (`access-control.md`, "Today", the point on package publishing). Release tags for
  those packages may be created by organisation admins and by one team; the organisation's one admin
  is the maintainer (`access-control.md`, the "Stated plainly" paragraph). The tree does not name the
  members of that team.
- **Mail.** Mail to the published role addresses is received by Microsoft 365
  (`governance/incident-response.md`, section A5), and the published security role address reaches
  the maintainer (`SECURITY.md`, the paragraph "If you do not have a GitHub account").
  That mail is also read with AI tools from Anthropic, some of it on the tools' own schedule; the
  tools run on whichever Anthropic account is in use, personal plans included (`docs/TRUST.md`,
  section 4). Whether that reading goes on in an absence is not stated.

## A week without the maintainer

What keeps running, each from the tree:

- The site keeps being served from its static assets (`worker/index.mjs`, the opening
  comment, on `fetch`; `docs/TRUST.md`, section 4, the Cloudflare row).
- The scheduled page checks keep running every 15 minutes, and `/status.json` keeps answering from
  the stored record (`worker/index.mjs`, the opening comment, on `scheduled` and on `fetch`;
  `wrangler.jsonc`, `triggers.crons`).
- No change reaches the default branch without a pull request and the required checks
  (`access-control.md`, "Today", the points on changes to the default branch and on required status
  checks).
- A lone `wrangler` patch or minor Dependabot bump still merges by itself once the required checks
  pass (`access-control.md`, "Today", the point on Dependabot bumps).

What stops, or is not stated:

- The alert mail is off today, so no one is mailed when a check fails (`incident-response.md`,
  section A4b, "Updates", the paragraph "One person keeps watch").
- Every outward incident notice is sent by the maintainer (`incident-response.md`, section A2,
  the row "Decision-maker and sender"), and only the maintainer speaks for Kolwen (section A11). The
  first notice is aimed at within one hour of the maintainer's confirmation of the impact
  (section A4b, "The notice").
- A security report is read, but there is no backup route when the maintainer is unavailable
  (`SECURITY.md`, the paragraph "One-person project, no second pair of hands").
- Any other patch or minor dependency bump is reviewed and merged by AI agents under the
  maintainer's rules (`access-control.md`, "Today", the point on Dependabot bumps). The tree does not
  say whether that continues without the maintainer.
- Incident lead and containment decisions are the maintainer's, and no stand-in is named
  (`incident-response.md`, section A2, the rows "Decision-maker and sender", "Incident lead" and
  "Technical responder", and the paragraph under the table).
- The tree does not say who may change the Cloudflare or GitHub settings in the maintainer's
  absence.

## Not yet in place

- **A second person with access.** Not in place. The second reviewer waits for a second person
  (`change-management.md`, "Planned").
- **A written way for anyone else to reach the accounts.** Not in place: "There is no backup for
  the maintainer today" (`incident-response.md`, section A2, the paragraph under the table).
- **A tested hand-over.** Not in place: no stand-in is named, and the tree records no hand-over
  test (`incident-response.md`, section A2, the paragraph under the table).
- **The OpenSSF Best Practices badge's asks, named as asks and not as met.** At silver: continuing
  within a week after losing one person (`access_continuity`). At gold: a bus factor of 2 or more.
  These are the standard's criteria; they were not re-read from the badge's criteria page.

## The owner's own steps

- Decide where the access keys are kept, and keep that record outside this repository.
- Decide with counsel whether a will or other legal arrangement covers the accounts.
- Choose a second person, and keep that choice outside this repository.
