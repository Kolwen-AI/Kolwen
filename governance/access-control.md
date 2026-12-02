# Access control

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Planned" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`.

## Today

- The default branch cannot be deleted or force-pushed (`main-guard`).
- Tags cannot be updated or deleted by anyone, with **no bypass** (`tag-immutable`).
- Required status checks gate the default branch (`all-green`, `analyze (javascript)`). The link checks (`link-check`, and `front-door-links` when a front door or its script changes) run on pull requests as advisory checks, not required ones.
- Package publishing needs no human credential: OIDC, scoped to this repository.
- No job that holds a deploy or publish credential runs a third-party action by a floating reference: every action in `.github/workflows/` is pinned to a 40-character commit SHA, and each workflow's token is `contents: read` unless a job needs more and says so (`SECURITY.md`, "What this repository already does").
- Whatever a CI job's environment holds is treated as readable by any code that job runs, so no repository secret exists and the publish job reaches PyPI through OIDC with no stored token (Codecov's uploader sent CI environments to a third party; a compromised third-party action exposed the secrets of the workflows that ran it, CISA alert on CVE-2025-30066).
- No workflow merges a Dependabot pull request: `dependabot-auto-merge.yml` merges nothing, and each
  bump waits for the maintainer's review and merge.

**Stated plainly:** the branch rulesets of this repository give no bypass to the repository's own role. The default-branch ruleset (`main-guard`) and the Dependabot ruleset (`dependabot-auto-merge-gate`) have empty bypass lists. A temporary test ruleset lets organisation admins and one app integration bypass its one pull-request rule. The tag ruleset release-tag-creators lets organisation admins and one team create tags; tag-immutable has no bypass. The organisation has one admin, the repository's maintainer, so every organisation-admin bypass above is the maintainer's bypass. Read at the remote on 2026-12-01.

## Planned

Separate roles, and a review requirement that does not depend on one person, once there is more
than one person.

Keys the service issues to customers are scoped to what each may call and can be rotated by the customer without losing the account.
