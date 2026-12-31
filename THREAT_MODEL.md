# Threat model

This file says what this repository is, what it protects, and what a scanner
finding about it covers. It describes the `main` branch. Where a fact
comes from outside the tree (a Cloudflare or GitHub setting, a live response),
the sentence says so.

## 1. What this repository is

Kolwen is a product that has not shipped. This repository is its public face:
the landing pages, the legal texts, the brand files, name reservations for a
Python package and an npm package, and the tools that check what the pages
claim. No model, weights, inference service or API is in this repository, and
none has been released.

What is deployed today is a static-assets Cloudflare Worker, configured by
`wrangler.jsonc`, that serves the pages under `web/` at `kolwen.com`. It runs one
small script of ours (`worker/index.mjs`): it hands every unmatched path to the pages, except `/status.json` and `/subscribe`, which it answers itself, and `/.well-known/mta-sts.txt` on the host `mta-sts.kolwen.com` (`worker/mta-sts.mjs`), and every
15 minutes it probes sixteen of them. It has no database, no form, no account, no login and no payment. Its one stored record, the status record, is in a KV namespace bound as `STATUS`; it holds no visitor data, and each scheduled run writes it once, or twice, at least a second apart, when a slow mail then goes out or the first write failed while the mail was slow, and a last write that the store refuses is tried up to three more times, at least a second apart. A run that finds a newer record writes nothing, or only that the owner was told.
Every page carries one inline script, the same on each, which the policy admits by its one hash. `web/index.html` also carries a JSON-LD data block, which the Content Security Policy does not govern. The policy also admits Cloudflare's Web Analytics script from `static.cloudflareinsights.com`, which Cloudflare's edge adds to the pages; it is not in this tree. The pages load their fonts from the site itself,
under `web/fonts/`.

The name reservations are `py/` (the `kolwen` package on PyPI, whose only source, `py/src/kolwen/__init__.py`, holds a docstring and a version string and no code) and `npm/` (the `kolwen` package on npm, whose only source, `npm/index.js`, prints one line and holds no other code); `.github/workflows/publish-npm.yml` publishes it.

## 2. Surfaces

| Surface | Where it is | What it does |
|---|---|---|
| The Worker and its pages | `wrangler.jsonc`, `web/`, `worker/index.mjs` | Serves static files, and runs one script that hands every unmatched path to them, so an unmatched path gets `web/404.html`; the script answers `/status.json` and `/subscribe` itself, and serves the MTA-STS policy on `mta-sts.kolwen.com` (`worker/mta-sts.mjs`). The Worker's own `workers.dev` address is off (`workers_dev: false`). workers.dev Preview URLs and Version URLs (aliases included) are off (`preview_urls: false`); a pull request's preview is on `previews.kolwen.com`, in the Preview deploys row and the list after this table. |
| Health checks and alert mail | `worker/index.mjs`, `wrangler.jsonc` | A scheduled handler, every 15 minutes, requests the sixteen sitemap pages on `kolwen.com` and attempts one alert to the owner when the result of the checks changes, or when it cannot know what was last told (when a mail is due, and when one is repeated, is in `docs/DEPLOY.md`, "The status record and subscriptions"). Its asset is the `ALERT_TO` secret (the recipient, kept out of the tree); until it is set, no alert is attempted, and a failed send is caught and logged by its error class only. |
| Status record and subscribe route | `worker/index.mjs`, `web/status.html`, `wrangler.jsonc` | `GET /status.json` returns the last available stored run's time and each page's path, status, timing and result, read field by field from the status record (no visitor data), or an answer that no stored check result is available yet. A record older than 45 minutes, or dated more than a minute ahead of the clock, keeps its time and is answered without its results. The record sits in the `STATUS` KV namespace, bound in `wrangler.jsonc`; until the first scheduled run it is empty, and that answer is what a request gets until then. `/subscribe` answers 404 for every method while `SUBSCRIBE` is not `"on"` or the `SUBSCRIBERS` store is unbound, which is the state today: no address can be stored and no mail goes to a subscriber. What an attacker can reach today is those two answers and the MTA-STS policy on `mta-sts.kolwen.com`, only. |
| Preview deploys | `docs/DEPLOY.md`, `web/_headers`, `wrangler.jsonc` | While a Cloudflare-side setting stays on (outside this tree), Workers Builds builds a pull request's branch to a public preview under `previews.kolwen.com`, with no access gate. Cloudflare adds no `noindex` on a custom-domain preview; `web/_headers` gives that host's static files `X-Robots-Tag: noindex`, and the Worker gives the same header to every response it builds itself on that host (`secured()`; in production only `/status.json` carries it, on every host) (read live on one pull request's preview on 2026-11-21: `x-robots-tag: noindex`). A preview does not inherit the Worker's production settings (no email binding, no alert variable or secret) and runs no cron: Cloudflare's Previews pages say "Previews do not inherit production settings" and "Cron Triggers target production". Its one binding is `STATUS`, on a separate namespace, so a preview cannot read or write production's status record; the static assets do apply to previews. |
| Response headers and CSP | `web/_headers` | One `/*` rule carries the Content-Security-Policy, Referrer-Policy, Cross-Origin-Opener-Policy, Cross-Origin-Resource-Policy and Permissions-Policy. A rule for preview hosts sets `X-Robots-Tag: noindex` on the static assets; the Worker's own responses on those hosts get it from `secured()`, not from this file. Other rules set cache lifetimes. |
| Redirects | `web/_redirects` | Moves old paths to current pages. |
| Published-claim checks | `scripts/surface-check.mjs` | The numbered rules are the list of record for what the tree may claim. It runs in CI, whose `all-green` job is a required status check on `main` (a GitHub rule, outside this tree). |
| Secret scan | `scripts/secret-gate.mjs`, `scripts/lib/secret-scan.mjs` | Scans the tree, and with `--pre-push` the added lines, messages and tags of the commits being pushed. A push to a bare URL, with no remote name, is read whole. |
| Page rendering | `scripts/legal-pages.mjs` | Renders the pages under `web/` and `web/th/` from their sources (TERMS.md, PRIVACY.md, the clause file, CHANGELOG.md, `web-src/` and its language catalogue, the legal-state record, the hold list and `scripts/lib/legal-page-text.mjs`), and fails if a generated file is not the render of its source. |
| Post-deploy check | `scripts/post-deploy-check.mjs` | Reads the live site's headers and pages after a deploy. |
| Hooks | `.githooks/pre-commit`, `.githooks/pre-push` | Run the secret scan and the surface check. A clone enables them with `core.hooksPath`. |
| CI | `.github/workflows/ci.yml` | Node tests on Node 22, 24 and 26 (the `reply-language`, `clone-test` and `secret-scan` jobs; the `surface` job on Node 24 alone on a pull request and on all three on `main` and on a Dependabot pull request), the `rendered` job on Node 24, the PowerShell tool tests on Windows (the `windows-tools` job), the lockfile install (`npm ci --ignore-scripts` on Node 24 on Linux, the `lockfile-install` job: the locked packages satisfy `package.json`, each tarball npm installs matches its recorded integrity, an optional package whose install fails is skipped, not failed, and no install script runs), the surface check, the page render check, the built-HTML validity check (the `html-valid` job, html-validate over every built page), the page-weight budget, the rendered checks in a headless browser, the reply-language check, the decap battery, the secret scan, and a byte comparison of the regenerated brand images. |
| Code scanning | `.github/workflows/codeql.yml`, `.github/codeql/codeql-config.yml` | CodeQL on pushes, pull requests and a schedule. |
| Coverage report | `.github/workflows/coverage.yml`, `.github/scripts/lcov-to-cobertura.mjs`, `.github/scripts/step-clocks.mjs` | On pushes to `main`, and when started by hand, runs the tracked test files under coverage and publishes a line-coverage report. The figure does not count the code that the page-claims test's child processes run. It is report-only: no threshold on coverage and a limit on time (a test step over 80 percent of its clock turns the run red), and it is not in `all-green`. |
| Scorecard | `.github/workflows/scorecard.yml` | OpenSSF Scorecard. |
| Markdown lint | `.github/workflows/markdownlint.yml` | Lints the Markdown files. |
| Link checks | `.github/workflows/link-check.yml`, `.github/workflows/front-door-links.yml` | `link-check.yml` checks that inline relative links and anchors in the repository's Markdown resolve, and checks heading fragments only in Markdown targets. It does not read reference-style links, raw HTML links or autolinks, and does not check a fragment on any other file. `front-door-links.yml` fetches the outside links of the five front doors and fails on one that no longer answers at the page it names. It asks only the hosts that `scripts/lib/link-hosts.mjs` lists as open or own. A `github.com` link is answered by GitHub's REST API, which gets the workflow's read-only token, and its page is not fetched. The private reporting form that `SECURITY.md` links to is asked its own question. For some other pages inside a repository, its list of advisories among them, the API is asked only about the repository, so the run passes when the page itself is gone; a person opens them. An answer that the repository has moved is printed as not checked. A link into any other host, or to a `github.com` page that the check has no API question for, is printed as not checked, and a person opens it. Today three of the links in the five files are on hosts the list holds as closed (`developers.cloudflare.com`, `docs.github.com`, `img.shields.io`), so the run does not notice a dead one of those. A redirect passes when its final address contains the link's last path segment, so a redirect to an unrelated page can pass; a one-segment link may land on a site root; a sign-in page that names the asked page as the one to return to passes without that test. An image on a host that times out, or answers 5xx, 408 or 429, is a warning. |
| Live check | `.github/workflows/deploy-check.yml` | Runs `post-deploy-check.mjs` against the live site when a push to `main` changes `web/`, `worker/`, `wrangler.jsonc`, `package.json`, `package-lock.json` or the check itself, once a day, and on demand. |
| Pull request label | `.github/workflows/gate-files-label.yml`, `scripts/gate-files-label.mjs` | On `pull_request` for `main`, puts the label `touches checks` on a pull request that changes a file under `.github/`, `.githooks/`, `scripts/`, `tools/` or `worker/`, or `brand/*.mjs`, `package.json`, `package-lock.json`, `.npmrc`, `npm/package.json`, `npm/.npmrc`, `py/requirements-build.txt`, `py/pyproject.toml`, a `py/**/*.py` file, or a `.py` file, `.htmlvalidate.*` or `.markdownlint*` at the root. It runs `main`'s copy of the script (the checkout takes the base commit) with `pull-requests: write`; the workflow file is still the pull request's. For a pull request from a fork GitHub gives a read-only token, so where there is a label to set, the write is refused and the job fails. The label is never taken away again, and a pull request without it has not been shown to leave these files alone. It informs a reader and blocks nothing. |
| Dependency updates | `.github/dependabot.yml`, `.github/workflows/dependabot-auto-merge.yml` | Version updates. One workflow merges a Dependabot bump only when it is a patch or minor bump of `wrangler` alone, after the required checks pass; each other patch or minor bump is reviewed and merged by AI agents under the maintainer's rules, once the checks pass and the review leaves no finding open, and a major bump waits for the maintainer. |
| Publishing | `.github/workflows/publish-pypi.yml`, `py/pyproject.toml`, `.github/workflows/publish-npm.yml`, `npm/package.json` | Publishes the Python package on a `py-v*` tag or a manual run started from that tag, and the npm package on an `npm-v*` tag or a manual run started from that tag, with OIDC trusted publishing. In each workflow one job builds with read access only, and a second job, which holds the environment and the OIDC permission, checks the built files by SHA-256 and publishes them. No API token is stored. Until the open release checks are done, a run on a commit that holds the stop step ends red before anything is built; a tag on an older commit runs that commit's own workflow file. |
| Build pins | `package.json`, `package-lock.json`, `py/requirements-build.in`, `py/requirements-build.txt` | Wrangler and `html-validate` on the npm side, with one `overrides` entry (`ws`; docs/DEPLOY.md, "Dependency overrides"); hatchling, hash-pinned, on the Python side. |
| Brand images | `brand/make-brand.mjs` | Regenerates the brand images that `web/` serves. |

**Not in this repository, or not shipped:**

- A checkout and payment flow. It is not built. A payment provider would sit
  outside this tree. The Worker's bindings are `ASSETS`, `EMAIL`, `STATUS` and the `ALERT_FROM` variable, with
  no payment or customer binding; `wrangler.jsonc` says each binding must be audited before it is added.
- Accounts and identity. They are not built.
- Work on any branch other than `main` is not published to `kolwen.com`, to PyPI or to npm. A pull request's branch can be built by Cloudflare to a public preview URL with no access gate (`docs/DEPLOY.md`, "Previews"). A preview serves the same static files from that branch (it does not inherit the Worker's email binding, alert settings or cron, as the Preview deploys row above states), and gets `X-Robots-Tag: noindex` from `web/_headers` for its static files and from the Worker for every response it builds itself, on `previews.kolwen.com`, where Cloudflare adds no `noindex` of its own (read live on one pull request's preview on 2026-11-21: `x-robots-tag: noindex`). A finding on a preview host is in scope.

## 3. Assets, ranked

1. **Payment data, and account or identity data.** None is collected or stored
   today: there is no form, no account and no database. A finding that would
   touch such data, now or once a checkout or an account exists, is in scope
   whatever else this file says. It is never excluded.
2. **The integrity of what the live site claims.** The published pages and the
   legal texts, and the Content-Security-Policy hashes that let the pages'
   inline script and styles run.
3. **The supply chain.** The workflows and their pinned actions, the npm and
   Python build pins, the trusted-publishing setup, and the repository's secret
   scanning.
4. **The correctness of the gate scripts.** A gate that passes what it should
   refuse is a false public claim.

## 4. Actors and trust boundaries

- **A visitor.** Untrusted. Sends a URL and request headers. There is no form,
  and our own script stores nothing a visitor sends. Cloudflare's error monitor, Workers Issues, can keep the details of a request during which the Worker fails (`PRIVACY.md`, "Worker logs").
- **A future buyer.** Would pay through a provider outside this site. Not a
  boundary today.
- **Cloudflare.** Hosts the Worker and deploys it from `main` through its build
  integration, as `wrangler.jsonc` records. The served bytes are compared with
  this repository by CI and by the post-deploy check.
- **A future payment provider.** Outside this tree.
- **GitHub Actions.** Runs the workflows. Workflows default to read access to
  the repository. A pull request from a fork is untrusted input. The publish
  jobs run only on a `py-v*` or an `npm-v*` tag, pushed or named in a manual run.
- **Maintainers and their automated tools.** A contributor's change reaches `main` only through three required status checks: `all-green`, which collects the CI jobs; the CodeQL analysis; and `Workers Builds: kolwen` from Cloudflare. The link checks (`link-check`, and `front-door-links` when a front door or its script changes) also run on pull requests, as advisory checks and not required ones. Neither branch ruleset gives a bypass to any actor, read at GitHub on 2026-12-31 (`governance/access-control.md`); this is a one-person repository. The house takes a change to `main` only through a pull request, never a direct push (in force 2026-12-03). The rule is set on GitHub, outside this tree.

## 5. In scope for a scanner finding

- Everything that runs on a push: in CI, in the hooks, in the workflows, and at
  the edge (the Worker configuration and `web/_headers`).
- The claims the shipped text makes: every page under `web/`, the legal texts
  `TERMS.md`, `PRIVACY.md` and `legal/`, `README.md`, `SECURITY.md`,
  `CHANGELOG.md`, and `docs/TRUST.md`.
- The brand files and `brand/make-brand.mjs`.
- The Python and npm package names and their publish workflows.
- The dependency pins and the lockfiles.
- The preview hosts a pull request's branch is served at, as described in section 2.
- Headers set outside this tree (HSTS and `X-Content-Type-Options` are set by
  Cloudflare's domain settings for kolwen.com). `scripts/post-deploy-check.mjs` checks that they are
  present on the production host.

## 6. Out of scope, each with its reason

- **Server-side injection classes (SQL, command, template, server-side request
  forgery).** The one server script, `worker/index.mjs`, receives each request that matches no
  static file (a browser's navigation to such a path that `run_worker_first` of `wrangler.jsonc` does not name is answered from the assets without it, see `docs/DEPLOY.md`) and passes it unchanged to the static assets (`env.ASSETS.fetch`), except `GET /status.json` (answered from the status record), `/.well-known/mta-sts.txt` on the host `mta-sts.kolwen.com` (the mail policy) and `/subscribe` (answered 404 while switched off, with no store touched); only its
  scheduled checks fetch, and they fetch sixteen fixed paths on one fixed origin. There is no database; the only record it writes is the status record (the row above). A finding that shows input reaching a query,
  a command, a template or an outbound request is in scope.
- **Form and session handling (CSRF, session fixation, authentication).** There
  is no form, no session and no account. A finding that shows one exists is in
  scope.
- **The model and its inference.** No model has been released, and nothing here
  runs one. A future release comes with its own threat model. A finding that shows model code, weights or an inference path in this tree is in scope.
- **Secret-shaped test inputs.** `scripts/secret-scan.test.mjs` holds strings shaped like secrets, and `scripts/lib/secret-scan.mjs` holds the patterns that find them, so the scanner's tests can check that it works. They are not credentials. A finding that one of them is a live credential is in scope.
- **Flaws in third-party services** (Cloudflare, GitHub, PyPI, npm). Report them to the vendor. A finding in how this tree configures or calls one of them (a workflow, `wrangler.jsonc`, `web/_headers`, the publish job) is in scope.
- **A compromised maintainer account, or physical access to a maintainer's machine.** These are account and machine security, which a scan of this tree cannot see. A finding that a control in this tree assumes them away (for example a check that a stolen account could switch off from inside the tree) is in scope.

## 7. How findings are triaged

1. Duplicates are merged first. Two findings are one when fixing one fixes the
   other.
2. Each remaining finding is checked by three reviewers working independently.
   Each starts from the assumption that the scanner is wrong, and each must quote
   the code it read.
3. A finding is real when two of the three reviewers confirm it. When the
   reviewers split on a high or critical finding, the maintainer re-reads it.
4. Severity follows what must hold for harm to happen first, and then the class
   of the flaw. Anything that touches payment, account or identity data is
   ranked up.

## 8. Reporting

Report a security issue through GitHub's private vulnerability reporting, as
`SECURITY.md` describes. Do not open a public issue for it.
