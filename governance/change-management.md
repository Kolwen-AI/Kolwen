# Change management

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Planned" is not yet true.
> **No certification is held or claimed** — see `ISO-MAP.md`.

## Today

A change reaches the public site through a fixed path, whose steps are machine-checked except where a step says otherwise:

1. The change is made and staged; the room's gates are run **after** staging, never before.
2. CI runs the byte-identity check on generated assets, the published-claims check, the reply-language
   harness, the clone battery and the house secret scan. The Node test suites run on Node 22, 24 and 26, except that the `surface` job runs on Node 24 alone on a pull request (a Dependabot pull request keeps all three) and the `rendered` job runs on Node 24 alone; and the PowerShell tool witnesses run on Windows in the `windows-tools` job. The `lockfile-install` job runs `npm ci --ignore-scripts` on Node 24 on Linux: the locked packages must satisfy `package.json`'s dependencies and overrides, each tarball npm installs is checked against its recorded integrity, an optional package whose install fails is skipped, not failed, and no install script runs. npm does not compare the lock's root record with `package.json`. The `html-valid` job runs html-validate over every built page, on Node 24 on Linux. `all-green` gates on all of them. The link checks run beside them as advisory checks that `all-green` does not gate.
3. CodeQL and Scorecard run on the same push. A coverage report runs on pushes to `main`, and when started by hand, not on pull requests; it is report-only and gates nothing, and `all-green` does not include it.
4. A reviewer inspects before the push, not after — a defect this room named in its own record and
   corrected. Only a lone `wrangler` patch or minor Dependabot bump merges by itself, once the required checks pass (`.github/workflows/dependabot-auto-merge.yml`); each other patch or minor bump is reviewed and merged by AI agents under the maintainer's rules, once the checks pass and the review leaves no finding open, and a major bump waits for the maintainer. Apart from that `wrangler` bump, a change of money, sign-in, encryption, people's data, or what decides what is deployed or published, and where, waits for an automated outside review of the whole change at its last commit, given on the pull request or run from the command line. Any other change may merge without one, and its pull request says what was run and whether such a review was made. No check enforces the review rule; those who merge hold it.
5. Cloudflare Workers Builds deploys, and `post-deploy-check.mjs` verifies the live bytes.
6. A package release through its workflow additionally requires a signed annotated tag and the maintainer's approval of the run in that package's GitHub environment (`pypi` or `npm`).

**Local hooks** run the house secret scan, then the surface check, at commit and push time
(`.githooks/`; `pre-push` reads the pushed range), enabled per clone with
`git config core.hooksPath .githooks`. `git push --no-verify` bypasses them, and GitHub's server-side
scanning and push protection stay the other wall. **Nothing enforces that a clone runs that command** —
stated because it is the honest limit of the control.

**Providers:** a provider that will touch a person's data on the service, the website or the mailboxes gets its row on the subprocessors page, in English and in Thai (`web-src/`), and in `docs/TRUST.md` section 4, in the same change that adds it.

**Mail-policy settings:** moving kolwen.com's MTA-STS policy from `testing` to `enforce` is the owner's decision on the evidence named in `inventory.md`, never a seat's. It takes a new policy id and `max_age`, and the four tests run again. A change of the domain's MX record changes the policy's `mx` line in the same unit; a test holds the two against a stated host, and the owner gives the policy a new id. **Recorded change, 2026-12-25:** on the owner's decision, the policy id in the DNS record went from `20261120T000000` to `20261225T000000`, so that senders fetch the policy whose `mx` line was corrected on 2026-12-24; the policy's text did not change with the id, and it stays in `testing`. After a Rollback of the Worker to a version from before that correction, the old `mx` line is served under the new id, so once the good version is up again the owner gives the policy a new id.

## Planned

A second reviewer, once there is a second person.
