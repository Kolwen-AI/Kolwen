# Access control

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Planned" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`.

## Today

- The default branch cannot be deleted or force-pushed (`main-guard`).
- The house takes a change to the default branch only through a pull request, never a direct push (in force 2026-12-03; the ruleset is read on GitHub, not in this tree).
- Tags cannot be updated or deleted by anyone, with **no bypass** (`tag-immutable`).
- Three required status checks gate the default branch: `all-green` and `analyze (javascript)` from GitHub Actions, and `Workers Builds: kolwen` from Cloudflare's app (read on GitHub on 2026-12-30). A repository whose builds are disconnected sends no third check, so no pull request can merge until they are connected again. The link checks (`link-check`, and `front-door-links` when a front door or its script changes) run on pull requests as advisory checks, not required ones.
- Package publishing needs no human credential: OIDC, scoped to this repository.
- No job that holds a deploy or publish credential runs a third-party action by a floating reference: every action in `.github/workflows/` is pinned to a 40-character commit SHA, and each workflow's token is `contents: read` unless a job needs more and says so (`SECURITY.md`, "What this repository already does").
- Whatever a CI job's environment holds is treated as readable by any code that job runs, so no repository secret exists and the publish job reaches PyPI through OIDC with no stored token (Codecov's uploader sent CI environments to a third party; a compromised third-party action exposed the secrets of the workflows that ran it, CISA alert on CVE-2025-30066).
- Only a lone `wrangler` patch or minor Dependabot bump merges by itself, once the required checks pass (`dependabot-auto-merge.yml`); each other patch or minor bump is reviewed and merged by AI agents under the maintainer's rules, once the checks pass and the review leaves no finding open, and a major bump waits for the maintainer.

**Stated plainly:** the branch rulesets of this repository, `dependabot-auto-merge-gate` and `main-guard`, both on the default branch, give no bypass to any actor, and neither gives the repository's own role a bypass. The tag ruleset `release-tag-creators` (npm and py release tags) lets organisation admins and one team create those tags; `tag-immutable` has no bypass. The organisation has one admin, the repository's maintainer, so the organisation-admin bypass on `release-tag-creators` is the maintainer's bypass. Read at the remote on 2026-12-31; the count of organisation admins on 2026-12-02.

## Planned

Separate roles, and a review requirement that does not depend on one person, once there is more
than one person.

Keys the service issues to customers are scoped to what each may call and can be rotated by the customer without losing the account.
