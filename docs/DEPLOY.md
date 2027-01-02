# Deploying kolwen.com

The site is a Cloudflare Worker that serves static assets and runs one small script. There is no build step and no bundler:
`wrangler.jsonc` binds the `web/` directory, the script in `worker/index.mjs`, a Cron Trigger, the `send_email` binding, the `STATUS` KV binding and one variable, and that is the whole application. `package.json`
exists to pin the Wrangler version and the `html-validate` HTML validator, which CI runs as a development tool, and, when an advisory needs one, to override a transitive
dependency (see "Dependency overrides" below); it declares no runtime dependency.

## Production: Workers Builds, on push to main

**Merging to `main` is the deploy.** A change reaches `main` only through a pull request, and that merge is the push that Cloudflare's Workers Builds integration watches the
repository and republishes the site. Nobody runs a deploy command by hand, and nobody needs
credentials on their machine to ship.

**Which pushes trigger a build is NOT decided in this repository.** Cloudflare's default is
*"a change to any file in the repository will trigger a build"*—includes `[*]`, excludes `[]`.
Narrowing that is a dashboard setting (Settings → Build → Build watch paths) that leaves no trace
here, so no file in this repo can tell you what is configured. **And even once narrowed, path
matching is bypassed** for a push with 0 file changes, 3000+ changed files, or 20+ commits. Read
this as: assume any push may deploy.

Two checks report on it:

- **`Workers Builds: kolwen`**—Cloudflare's own check, on the commit. It says the build ran.
- **`deploy-check` / "live page matches main"**—ours (`scripts/post-deploy-check.mjs`). It
  fetches every file under `web/` from the live origin and compares it to what is committed, so a
  build that reports success but publishes nothing is still caught. It also compares the security
  headers each HTML response serves against the ones `web/_headers` declares, and fails if
  `kolwen.com` ever sends `X-Robots-Tag`. On `kolwen.com` and `www.kolwen.com` an unmatched path must serve the
  committed `web/404.html` with those headers, or the check fails. On any other host a 404 that is
  not that page is noted and skipped, not failed (see "The 404 page" below); the pass line then
  says the unmatched-path 404 was NOT checked on that host. **Those production asserts (the
  `kolwen.com` noindex rail, the 404 page, and the zone's HSTS and nosniff below) run only when the
  check reads a production host, `kolwen.com` or `www.kolwen.com`; `kolwen.com` is its only default origin. A CI runner first reached it on 2026-10-02
  (earlier runs were refused; `docs/TRUST.md`). `wrangler.jsonc` sets `workers_dev: false`, which turned
  the Worker's `workers.dev` alias off (it answered 404 when read on 2026-10-04), so the check has no fallback origin: a runner
  that `kolwen.com` refuses makes the check fail as unable to observe anything, never pass.** `--origin <url>`
  checks one other host instead of `kolwen.com`, so a preview, a `workers.dev` host or a local server can
  be checked before merge; the production asserts above run on it only if it is one of those two. It waits for publication
  rather than for a reply, because the deploy lands after CI starts. It runs on a push touching
  `web/`, `worker/`, `wrangler.jsonc`, `package.json`, `package-lock.json`, **or the checker itself** (a change of the Worker alone changes no page, so that run can pass before the deploy is out; it does not tell whether the deploy ran, and reads none of the Worker's own answers)—otherwise the commit that changes the gate
  would be the one commit the gate never runs on. It also runs once a day by itself, and can be started by hand from the
  Actions tab.

A push is not finished until both have answered. Read the verdict; do not assume it. A merge made by the auto-merge workflow starts no push run, so there is none to wait for: its checks are those of its pull request.

## When a deploy went wrong

The order of the way back has one home, [the incident response plan](../governance/incident-response.md): "Switching on again", and the
table's row on putting the last good version back. Its A2 says who may do what. This section says which deploy is bad, and what to look at afterwards.

**Which deploy is bad**

- On GitHub, the check `Workers Builds: kolwen` on a commit of `main` gives that commit's "Version ID", and `wrangler deployments list`
  (pinned, see "Wrangler is pinned") shows which version is live. Compare the suspect commit with the one before it.
- `deploy-check` / "live page matches main" waits up to 300 seconds for publication. "still not published" lists what differs from the commit: read the list
  first. A file that differs or is missing points at the build; a header, a cookie or a redirect may be a setting. "could not OBSERVE anything" means the check could not finish its look, which
  says nothing about the site; run the check from a machine that `kolwen.com` accepts. The step "security.txt expiry" reads a date in this file, not the site.
- A green `deploy-check` does not show which Worker is live: a change of the Worker alone changes no page. A merge by the auto-merge workflow starts no push run.

**When it is no rollback**: a deploy that Kolwen did not make, or a tampered build, is [incident card 9](../governance/incident-cards/9-a-tampered-build.md);
keys or people's data in reach are [incident card 2](../governance/incident-cards/2-our-own-breach.md).

**What to look at afterwards**

- **Pages:** `node scripts/post-deploy-check.mjs --wait 300`: right after the rollback from a checkout of the good commit, and once the reverts are merged and built, from `main`.
  It compares the site with the tree it runs in.
- **Worker:** GET `/status.json` answers 200, JSON, `noindex`. Its record is that of the last run (every 15 minutes), so only one checked after the way back says
  anything about it. GET `/subscribe` answers 404, plain text, `not found`.
- **Schedule:** a rollback leaves a standing one as it is and does not bring back a deleted one (the plan's row on putting the last good version back).
- **Mail policy:** compare <https://mta-sts.kolwen.com/.well-known/mta-sts.txt> with `worker/mta-sts.mjs` on `main`. A version from before 2026-12-24
  (`87f8467`) serves the earlier mail server name, and the way back is not finished until that file is right again. The policy stands in `testing`
  ([inventory](../governance/inventory.md)), where a sender that meets a wrong name reports it and still delivers (RFC 8461, section 5); in `enforce` a wrong
  name would stop mail. A change of the policy needs a new policy id in DNS, the maintainer's act ([change management](../governance/change-management.md)).

**Walked once:** on 2027-01-02 the maintainer walked it on the live site: disconnect, rollback, connect again, and forward again with "Promote version". The good version answered within seconds of the press. Minutes from the decision to the good version live: ________.
Minutes forward again: ________.

## Previews: a pull request can get a URL

Previews are served on `previews.kolwen.com`, the preview hostname attached to this Worker
through the Cloudflare API on 2026-11-21 (approved by the owner). A preview is a copy of the site built
from the branch, and its URL is a name under that host. A pull request gets a preview URL only when
its Workers Builds build runs with that host attached; the build's comment on the pull request names
the exact URL. Until the host was attached, a pull request had no preview URL. The workers.dev
preview URLs, and Version URLs with their aliases, are off: `wrangler.jsonc` sets `preview_urls: false`, which Cloudflare's Version URLs page says also disables routing to Version URLs and aliased Version URLs; the Worker's `workers_dev`
alias is off too (see the comment there). That setting and the build credential live in Cloudflare,
not in this repository.

`wrangler.jsonc` carries a `previews` block with one binding, `STATUS`, on a namespace kept for
previews (its comment in the file says why it is separate from production's). A preview's service
bindings call the bound Worker's *production* deployment, so a binding is added to that block only
after it is audited.

- **Previews are public, with no access gate.** Owner ruling, 2026-09-23: there is no Cloudflare
  Access in front of them, so anyone holding a preview URL can load it. What they load is the
  same static files, from the branch. Cloudflare's Previews resources page (last updated
  2026-11-09) says Previews do not take over production triggers, and that the scheduler does not
  call a Preview's `scheduled()` handler, so a preview runs no cron. Its bindings are the `previews`
  block of `wrangler.jsonc`: one, `STATUS`, on a namespace of its own. The page does not state the
  general no-inheritance rule in one sentence; the file's comment cites the Configuration page, read
  2026-10-30, for that half, and it was not re-read here.
- **noindex applies to the preview host only.** See the next subsection.

### noindex applies to the preview host only

`web/_headers` carries one rule keyed on the host, not the path, and it reaches only the static assets:

```text
https://:preview.previews.kolwen.com/*
  X-Robots-Tag: noindex
```

A placeholder matches one dot-delimited label, so the pattern matches `<name>.previews.kolwen.com`
and nothing else. `kolwen.com` does not end in `.previews.kolwen.com`, and the bare
`previews.kolwen.com` has no label before it, so **production `kolwen.com` never carries it**.
`scripts/headers-file.test.mjs` checks this with a local matcher over the documented placeholder
semantics (the preview host matches; `kolwen.com` and `www.kolwen.com` do not). That matcher is not
Cloudflare's engine, so a live read of a preview's headers is the check that decides it.

The Worker's own responses on a preview host (its status and subscribe answers and its 404) carry the same header from `secured()` in `worker/index.mjs`, because `web/_headers` does not reach them. `secured()` adds it only when the host ends in `.previews.kolwen.com`, so production hosts get neither.

- **The workers.dev rule is gone.** It was `https://:version.:subdomain.workers.dev/*`, which also
  matched production's own `workers.dev` alias. With the workers.dev previews off, no rule of this file
  names a workers.dev host.
- **Cloudflare adds `noindex` only on workers.dev.** The Custom domains page: "Cloudflare adds this header automatically to `workers.dev` Preview URLs, but not to custom domain Preview URLs." So on `previews.kolwen.com` this rule is what sends it. A Preview URL is `<preview-name>.previews.kolwen.com` and a deployment URL `<deployment>-<preview-name>.previews.kolwen.com` (the Previews page, "URLs"); both are one label before the host, so the rule covers both.
- **The repo-side gate.** `scripts/surface-check.mjs` (rule 16) holds the other half of "production
  never says noindex" (its named exceptions: the four pages in `NOINDEX_META_OK`, `404.html` and `legal.html` in English and Thai, and the `/status.json` record): it fails a production page outside that list that carries a robots `noindex` (or `none`) meta tag,
  and any `web/_headers` rule that sets `X-Robots-Tag` noindex on a pattern that is not an absolute URL
  whose host is one label, or one placeholder, before `.previews.kolwen.com`. It is the list of record for what it checks.

## Security headers

`web/_headers` carries one rule, on `/*`, that sets a Content-Security-Policy, a Referrer-Policy, a Cross-Origin-Opener-Policy, a Cross-Origin-Resource-Policy and a Permissions-Policy on every response the assets serve. The Worker's own responses (`/status.json`, `/subscribe`,
the mail policy on `mta-sts.kolwen.com` and the 404 it answers while subscriptions are off) carry the same Referrer-Policy, Permissions-Policy,
Cross-Origin-Opener-Policy and Cross-Origin-Resource-Policy, and a Content-Security-Policy of their own. The
Worker's policy differs from the pages' on purpose: a JSON or plain-text answer loads nothing, so it is
`default-src 'none'; frame-ancestors 'none'; base-uri 'none'`, which allows nothing. The pages' policy admits
their own scripts and styles, and the Worker's answers have none. The page policy has no `'unsafe-inline'`: the page's inline script
and inline styles are admitted by `sha256-` hash, and so is the `<style>` of each SVG image under `web/`, which the policy governs as a document too, so an edit to any of them changes its hash and the
policy must change with it. `scripts/surface-check.mjs` recomputes those hashes from the served
HTML and fails the build if the two disagree. One origin is named in the policy because it
cannot carry a fixed hash: the Cloudflare Web
Analytics beacon, admitted in `script-src` by the path prefix
`https://static.cloudflareinsights.com/beacon.min.js/` (Cloudflare does not support version-pinning
the beacon, so this policy names no integrity hash: the tag Cloudflare's edge adds carries one, but its version moves without this repository). The policy also sets `form-action 'self'`, and the same
rule sets `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`.
Two images answer `Cross-Origin-Resource-Policy: cross-origin` instead, because another site may show them:
`/apple-touch-icon.png`, the brand icon, and `/og.jpg`, the image shown beside a link to the site. Each one's own
rule detaches the `/*` value (`! Cross-Origin-Resource-Policy`) and sets it again, so it is served one value, not
`same-origin, cross-origin`; every other header of theirs, and every header of every other path, is the `/*` rule's.
This rests on Cloudflare's Workers static assets headers page (https://developers.cloudflare.com/workers/static-assets/headers/,
read 2026-12-19, "Detach a header"): a detach removes a header added by a rule whose pattern sorts earlier in UTF-8 byte
order, and `/*` sorts before both paths. `scripts/surface-check.mjs` refuses the detach and the value on any third
path, and the deploy check reads each file's served value against what the file gives its path.
`Cross-Origin-Embedder-Policy` is not set; the reason is in `web/_headers`. The deploy check reads
all five headers from the live response. The CSP is on `/*` and on no
other rule, because Cloudflare joins a header set by two matching rules with a comma, which would
serve two policies instead of one.

- **HSTS and nosniff are not set in `_headers`.** The Cloudflare zone sets `Strict-Transport-Security`
  and `X-Content-Type-Options: nosniff` on `kolwen.com` (measured 2026-09-25). A
   `workers.dev` host does not pass through the zone, so it carries neither; a custom-domain preview's 404 carried
  `nosniff` when measured on 2026-11-21 (below), and HSTS was not measured there. `deploy-check` asserts
  both are present on `kolwen.com` and `www.kolwen.com` and does not ask for them elsewhere. That assert runs only when
  the check reads a production host, `kolwen.com` (its default origin, first reached from a CI runner on 2026-10-02)
  or `www.kolwen.com`; it is skipped on any other host given with `--origin`.
- **Cloudflare's injected script is refused on `kolwen.com`.** Until 2026-10-07, when the zone's
  JavaScript Detections were switched off (`PRIVACY.md`, "Who else sees your request"), the edge
  appended an inline bot-detection script to the page. Its contents differ per request, so it cannot
  be admitted by hash, and this policy refuses it if it comes back; the browser console then reports
  the refusal. Cloudflare's JavaScript detections page
  (developers.cloudflare.com/cloudflare-challenges/challenge-types/javascript-detections/, read
  2026-09-25) says no enforcement happens unless a WAF rule uses the detection result.
- **The 404 page.** Measured 2026-09-25, the two hosts differ.
  - **Production.** `_headers` path rules are applied to the 404 fallback: a request for a missing
    `.svg` came back with the `Cache-Control` that `/*.svg` sets. So the `/*` rule covers the
    404 page there, and `deploy-check` requires a production host, `kolwen.com` or `www.kolwen.com`, to serve the
    committed `web/404.html` with the declared headers when it reads that host; `kolwen.com` is its default origin.
  - **A Workers Preview (retired).** On a workers.dev preview an unmatched path got a 9-byte platform
    "Not found", with no `_headers` rule applied, and its `X-Robots-Tag: noindex` was Cloudflare's own
    (Cloudflare adds it only on workers.dev previews). workers.dev previews are off now. On the
    custom-domain preview `previews.kolwen.com`, measured 2026-11-21 on `fix-k191-k192.previews.kolwen.com`,
    an unmatched path (`/no-such-page-xyz`) answered `HTTP/1.1 404`, `Content-Type: text/html`,
    `x-robots-tag: noindex`, `X-Content-Type-Options: nosniff` and a 15,913-byte body, the byte length of
    `web/404.html` (title "Not found — Kolwen"): the site's own page, with the preview host's `_headers`
    rules. `/subscribe` (switched off) answered 404 `text/plain` with `x-robots-tag: noindex`, from
    `secured()`. The measurement is two paths on one preview (`/no-such-page-xyz` and `/subscribe`), read live by the department head on 2026-11-21. Cloudflare's headers page says rules
    apply to assets served from the assets pipeline, not to Worker-generated responses; it does not name
    this case. `deploy-check` run
    with `--origin` on a preview prints a note and skips the 404 headers rather than failing.
  - No host-scoped copy of the policy was added: no rule of ours reaches that response, and a second
    policy line would break the one-policy rule above.

## Wrangler is pinned

`package.json` and `package-lock.json` hold Wrangler and `html-validate` as devDependencies, each at one exact version, no
range, and the lockfile resolves each to that same version.
**`package.json` is the record**: a number written into a document is a claim about the past, and
Dependabot moves this one. Cloudflare's build configuration page says Workers Builds uses the
Wrangler version set in `package.json`. Whether its build runs an install step on a repository
with a devDependency and no build script is not documented there, so it is read from the first
pull request's `Workers Builds: kolwen` check rather than assumed.

**How the pin moves.** `.github/dependabot.yml` has an `npm` entry that checks daily, and a new
version is held for seven days before Dependabot opens a pull request for it. The hold covers version
updates only; a security update is not held back. Dependabot opens a pull request that
edits `package.json` and the lockfile, and CI runs on it. Only a lone `wrangler` patch or minor bump
merges by itself, once the checks the `main` ruleset requires have passed (`.github/workflows/dependabot-auto-merge.yml`); **every other patch or
minor bump is reviewed and merged by AI agents under the maintainer's rules, once the checks pass and the review leaves no finding open; a
major bump waits for the maintainer**. The pull request is assigned to the maintainer so it is seen. Dependabot has opened npm pull requests since 2026-09-28.

**The maintainer's rule.** A lone `wrangler` patch or minor bump merges with no person's press once the required checks pass, a security update included. A major bump always waits for a person, a security update included. The seven-day hold does not apply to a security update, so a patch or minor security release can merge within hours of its publication. A merge made this way starts no push run, so its checks are those of its pull request. A pull request this workflow armed is disarmed when its condition stops holding.

**The live site is read once a day.** Any change that reaches `main` may deploy. `deploy-check` runs on a push touching `web/`, `worker/`, `wrangler.jsonc`, `package.json`, `package-lock.json` or the checker, and once a day (05:47 UTC) and on demand. The daily read is not a guarantee: a scheduled run can be late, and a bump or a change of the Worker alone changes no page, so a run after it can pass before the deploy is out, and a deploy that never ran looks the same; the check reads none of the Worker's own answers. The daily check also reports a cookie set by any file, redirect or 404 page it reads, by its name, since the privacy page says the site sets none (not the Worker's own answers, and not what a script does in a browser); and its last step (`scripts/security-txt.test.mjs`) tells of a `security.txt` `Expires` that is less than 30 days away, without stopping a pull request.

### Dependency overrides

`package.json` holds one `overrides` entry: `ws` at 8.23.4, the first version of the 8 line that is fixed for all of GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr, GHSA-25qv-j4h4-x525 and GHSA-8862-65x6-997w, because `miniflare` still declares `ws` 8.23.1. An earlier entry held `ws` at 8.23.0 for GHSA-37g9-w4hg-h9qr and came out with Wrangler 4.172.1, because `miniflare` then declared `ws` 8.23.1 itself. The `undici` override came out with Wrangler 4.156.0, because
`miniflare` then declared `undici` 7.30.1 itself. In the locked tree the packages that declare `undici` are `wrangler`, `miniflare` and `@cloudflare/workers-utils`, each at 7.30.2, and the installed `undici` is 7.30.2. The `ws` and `undici` packages reach the Worker's build tooling
only through Wrangler's own dependencies (`ws` through `miniflare`; `undici` through `wrangler`, `miniflare` and `@cloudflare/workers-utils`), and both are development dependencies: the deployed code is static
assets and `worker/index.mjs`, which imports nothing from either, so nothing it deploys loads them.
An override is added only for an advisory the pinned tree cannot yet fix, and it comes out once the pin it works around is fixed.

`scripts/override-watch.test.mjs` runs in CI and fails it once a dependent's pin in `package-lock.json` meets an override, because that override is then due to come out.

An override reaches an `npm ci` install, which reads the lockfile: the CI jobs `lockfile-install` and `html-valid` each run one, on Linux, on each push to `main` (a `.gitignore`-only push excepted; a merge made by the auto-merge workflow starts no push run) and each pull request into `main`, and the dependency scans that read the lockfile are Dependabot and the OpenSSF Scorecard vulnerability check. It does not reach what Wrangler carries inside its own built file. It does not reach the documented local start, `npx wrangler@<version>` (see "Local" below). When no matching Wrangler is installed, which the documented local flow leaves true, that run installs its own tree, with the versions Wrangler's own dependencies declare.

## Local: only for dev and dry runs, and only pinned

The local start installs nothing into `node_modules/`, which is gitignored; the CI jobs `lockfile-install` and `html-valid` each run `npm ci --ignore-scripts` on their own Linux runner and keep nothing. Tools are fetched for the length of one
command and leave nothing behind to go stale. Take the version from `package.json`, so no second copy of
the number exists to drift:

```bash
V="$(node -p "require('./package.json').devDependencies.wrangler")"
npx wrangler@"$V" dev --local        # serve web/ locally, no Cloudflare login
npx wrangler@"$V" deploy --dry-run   # compile without publishing
```

`dev --local` is the local start. The `send_email` binding in `wrangler.jsonc` is marked `remote: true`, so a plain `dev` opens a remote proxy for it and needs a Cloudflare login. `--local` is Cloudflare's documented switch, from its Local development page (developers.cloudflare.com/workers/development-testing/): "When using wrangler dev , you can temporarily disable all remote bindings (and connect only to local resources) by providing the --local flag (i.e. wrangler dev --local )". A local run serves `web/` with `web/_redirects` and `web/_headers` applied, and the 404 page. It loses the one remote binding: the alert mail (`EMAIL` is simulated locally, and the cron does not fire on its own). `STATUS` is not a remote binding, so any local run, `--local` or not, uses a local store in `.wrangler/state`, which starts empty and is kept between runs (Cloudflare's "Adding local data" page). Only the scheduled handler writes it, and a local run never fires that on its own, so `/status.json` answers from an empty store unless the handler was triggered by hand; deleting `.wrangler/state` resets the store. `wrangler.jsonc` is unchanged by this, so what production deploys stays the same. `wrangler pages dev` is not the command: this is a Worker with static assets, not a Pages project.

**Always pin the version.** An unpinned `npx wrangler` silently takes whatever is newest on the
day it runs, so two people on the same task get two different tools and neither can reproduce the
other.

An `overrides` entry in `package.json`, when one is present, applies to an `npm ci` install, which reads the lockfile.
It does not reach an `npx wrangler@<version>` run that installs its own tree. When a matching Wrangler is already installed, locally or globally, `npx` uses that copy.

**`wrangler deploy` from a laptop is not the production path** and should not be used as one. It
uploads `web/` as it sits on disk, untracked files included, where Workers Builds deploys from a
clone and can only ship what is committed. It has been needed once, to recover a push that
produced no build at all—the failure `deploy-check` exists to catch, and named at `acf684f` in
that workflow's own header.

## What is served

Everything under `web/`, and nothing else. `scripts/surface-check.mjs` holds an allowlist of the
files we ship and fails if anything else is tracked there, because every path under `web/` is a
live URL, except the control files (`web/_headers`, `web/_redirects`), which the platform reads and never serves.

The exceptions are the Worker's own answers, `/status.json`, `/subscribe` (which answers 404 while subscriptions are off; see `worker/index.mjs`) and `/.well-known/mta-sts.txt` on `mta-sts.kolwen.com`, and `/.well-known/security.txt` (RFC 9116). Cloudflare's security.txt setting for the kolwen.com zone serves the last of these, not this repository or the Worker, so it is not under `web/`, and a local run answers that path with the 404 page. The setting is its one source. Its fields, as read by curl on 2026-11-10 (UTC+7; 2026-11-09 UTC), are `Canonical: https://kolwen.com/.well-known/security.txt`, `Contact: mailto:security@kolwen.com`, `Expires: 2027-08-29T17:07:00Z` and `Preferred-Languages: th, en`; they are recorded here so that a move off the provider can re-create the file. A change to the setting updates this record in the same week, and `Expires` is renewed before that date.

The production pages are the home page, `/pricing`, the three legal pages (`/terms`, `/privacy`, `/refund`),
`/changelog`, `/accessibility` and `/subprocessors`, each in English and in Thai under `/th/`. They are listed in `web/sitemap.xml`
(16 addresses, each with its alternate links) and `web/robots.txt` allows them, so they are indexable on purpose,
like the home page. The legal pages and the changelog are generated by `scripts/legal-pages.mjs` (its header is the
list of record). Each takes the same `/*` header rule, so the same CSP applies, with one extra `style-src` hash for the
style block that `/pricing` and the four generated pages share. The home, pricing and not-found pages are generated too, from the templates in `web-src/pages/` and the language
catalogue in `web-src/i18n/` (one JSON file per language; every string those pages show is a key there, and
`CONTRIBUTING.md` says how to change one). The blocks every page shares (the font manifest link, the header and its CSS, the footer of each language and its CSS, the rules for a
reader without script, and the page script, as the marker pairs of `SYNC_BLOCKS` in `scripts/lib/legal-render.mjs` list them, the link to the font manifest and the layout tokens among them) sit in each page between fixed markers.
`node scripts/legal-pages.mjs --write` renders the pages and also updates the `style-src` and
`script-src` hashes in `web/_headers` (it never edits a `style-src-elem` or `script-src-elem` directive). The `style-src` hashes cover the `<style>` of each SVG under `web/` as well as the pages' inline styles; `--check` (a CI step) fails on a page or a block that differs from its render, a marker
that is missing, doubled or out of order, marker pairs that overlap or nest, a stale hash, a `style-src-elem` that lacks one
(a browser applies that directive to `<style>` blocks when the policy has one), or a problem in the catalogue or a template (a visible string that is not a catalogue slot, a key in one language and not the other, a language tag that is not BCP 47). `/pricing`'s buy controls are disabled "Coming soon"
buttons, and rule 17 of the surface check refuses a live one, a Paddle script or a checkout URL on any production page; the language
switch is a plain link to the other language's address, so no button is allowed to stand live (`SWITCH_BUTTONS` in `scripts/lib/legal-render.mjs` is empty). A control written inside a comment, a script or style body, a title or a textarea is text, not a control, so rule 17 does not count it.
Every page declares its job on `<html>` (`data-job="prose"` takes the reading theme, `data-job="default"` keeps the default theme on a screen; printed, every page takes the light colours of the reading theme), its sizes come from the tokens in `scripts/lib/layout-tokens.mjs`, and the `rendered` job of CI opens each page in a headless browser to check the 320 px reflow, image widths at 320 px, 200% text, the Content-Security-Policy (only a violation fails it; a Permissions-Policy message is a `NOTE` line), the reading theme, the Thai glyphs, the skip link, the header at 320 px, the keyboard order, each page's own address and alternate links (`lang-url`) and the section kept in view after the switch on the terms pages (`m5`), the section an address names (`fragment`), the billing choice on the pricing page (`billing`) and the footer and page width at large text (`large-text`): seventeen checks in all, named in the script's `ALL_CHECKS` list. A further step runs `--only focus` on a copy with the credit page switched on. `CONTRIBUTING.md` says how to run it locally.

The pages are mapped in `web-src/seams.json`: each page belongs to one group, and today there is one, the company site, served by this one Worker (this `web/` and its `web/_headers` are its zone); surface-check rule 20 holds the map against the files (`CONTRIBUTING.md` says how to add a page).
`node scripts/address-check.mjs` is run by hand, never in CI (CI holds no Cloudflare token): it still asks the zone whether every
`@kolwen.com` address the pages publish has an enabled Email Routing rule. Microsoft 365 receives the domain's mail directly (the MX record, read 2026-12-24), so the answer does not say whether an address gets mail.

### The visitor counter

Cloudflare's edge adds the Web Analytics script to every HTML page it serves for `kolwen.com`, the 404 page included; it
loads from `static.cloudflareinsights.com` (read at the live site on 25 December 2026 from an address in Thailand,
seventeen addresses in both languages). For whom it is added is a setting that the owner holds in the Cloudflare
dashboard and nobody else changes; on 25 December 2026 it was "Enable, excluding visitor data in the EU (EEA, GB, CH)".
No read was made from an address in those places, so this repository does not show what a visitor there gets. Before that setting is changed, the privacy page's paragraph on the counter is read again, and changed with it.

**The wall:** no page on which a person pays, signs in or talks with the assistant ever runs the counter or any third
party's script. Such a page gets a policy of its own whose `script-src` names no other host, and the live page is read in a browser to see that it does not load before it opens.

### Redirects: `web/_redirects`

The pricing page first lived at `/plans`, which is the address given to the payment provider, so the old
address must keep working. `web/_redirects` (Cloudflare Workers static assets: one redirect per line, parsed by
the platform and never served) sends `/plans`, `/plans/` and `/plans.html` to `/pricing` with a 301. Rule 18 of
the surface check holds the file: every same-site destination is a page we ship (a destination on another site is not checked), no source
hides a page, no redirect chains to another, and no URL in the sitemap is a redirect source. After a deploy, `scripts/post-deploy-check.mjs` probes
each static line without following it and reports a miss when the status or the `Location` differs. Whether the
edge answers a trailing-slash or `.html` source as the file says is proven only by that first live probe.

Cloudflare's redirects page says that redirects in `_redirects` are not applied to requests that Worker code
serves. `wrangler.jsonc` has a Worker script (`main`: `worker/index.mjs`) and sets `assets.run_worker_first` to the Worker's own three routes, `/status.json`, `/subscribe` and `/.well-known/mta-sts.txt`. Cloudflare's Worker-script routing page says the assets are tried first "if one matches the incoming request" and that the script is invoked only when none does; `run_worker_first` is the setting that makes a listed path run the script first. For every other path the assets pipeline answers first, so the three `/plans` redirects are applied before the script runs. The list equals `WORKER_ROUTES` in `worker/index.mjs`, and `scripts/worker-routes.test.mjs` holds the two equal. The Worker answers its routes itself and hands every other request back to the assets binding, which serves the 404 page. A redirect for `/status.json` or `/subscribe` would have to be written into the Worker's code, since the Worker answers those paths first. Adding any other path to `run_worker_first` would move its redirect behind the script, so the list stays at the Worker's own routes.

The legal paths `/terms`, `/privacy` and `/refund` are served pages, and none has a redirect. What still waits on the
lawyer is the parts a page holds, on any of three routes: a counsel-pending marker (on the passage, or on the head of the
quote it sits in), an unset placeholder such as `[N days]`, or an entry on the tracked hold list
`scripts/lib/legal-holds.json`. The page shows each held part as a marked pending
line (class `pending`), never as settled text, and `scripts/legal-pages.mjs` never prints a held passage's own words.
A marked draft that the site does show is the one exception: of the privacy page's passages, one today, "Your rights", listed
as a draft in `LANGUAGE_PAIRS` (`scripts/lib/legal-page-text.mjs`) and shown in full under its mark. On the privacy page
these parts still wait: the passages on GitHub, the controller's line and the older held parts. The passages on
Cloudflare's Network Data no longer do: a dated, plain report of a provider's own published terms is not a part that
waits for counsel. The controller's two brackets are filled by the owner's own hand, as a step of the switch that brings
the notice into force; nobody else writes a name or an address into any file.

## Known behaviour: unmatched paths return 404

`not_found_handling` is set to `404-page`, so a request for a path that does not exist
returns **404 with `web/404.html`**. It used to be `single-page-application`, which answered 200
with the home page for every wrong URL—measured 2026-09-03, when `/wp-admin` and `/en/pricing`
both did—and crawlers indexed nonexistent pages as real ones. Measured again 2026-09-21 against
the live site: `/wp-admin` and `/en/pricing` answer 404, and `/` answers 200.

**This section describes the 404 handling, which the script's `fetch` hands back to the assets
unchanged, except `/status.json`, `/subscribe` and, on the host `mta-sts.kolwen.com` alone, the mail policy; it does not describe the script's scheduled health checks or the status record.**

Navigation requests need one more rule. Cloudflare's single-page-application routing page, § Navigation requests, says: "If you have a Worker script (main), have configured assets.not_found_handling, and use the assets_navigation_prefers_asset_serving compatibility flag (or set a compatibility date of 2025-04-01 or greater), navigation requests will not invoke the Worker script." All three hold here: `main` is `worker/index.mjs`, `not_found_handling` is `404-page`, and `compatibility_date` is `2026-08-01`. So a browser's navigation (a request with `Sec-Fetch-Mode: navigate`) to a path no asset matches, and that `run_worker_first` does not name, is answered from the assets with the 404 page, without the Worker, while a script's fetch of the same path reaches it. The same page names `assets.run_worker_first` as the way to run the Worker ahead of the assets; it lists the Worker's three routes, so a navigation to one of them gets the Worker's answer, and every other navigation is answered as before. The mail policy at `/.well-known/mta-sts.txt` is answered on the host `mta-sts.kolwen.com` alone; on `kolwen.com` the Worker passes that path to the pages. The behaviour was measured locally: before `run_worker_first` listed them, a browser navigation to `/status.json` or `/subscribe` got the 404 page, while a script fetch reached the Worker. The 2026-09-21 measurement
predates `worker/index.mjs`, so the pass-through is not yet measured on the live site. Whoever
changes the script's `fetch` handler re-reads this section and Cloudflare's current
`not_found_handling` documentation rather than trusting it.

## The status record and subscriptions

The status record is one object in a Workers KV namespace, bound as `STATUS` in `wrangler.jsonc`. The maintainer created the namespace through the Cloudflare API; its id is public: it grants no access by itself, since reading or writing the namespace needs an API token for the account. The scheduled run writes the record, and `/status.json` serves the stored result after the first scheduled run; until then it answers that no stored check result is available yet. A result older than 45 minutes, or dated more than a minute ahead of the clock, is answered with its time and without its checks. A run whose mail is slow writes the record before the mail has settled, and again, at least a second later, when the mail then goes out or that first write failed while the mail was slow. Every wait has a deadline: a read or a write of the store that has not answered after five seconds counts as refused, and a mail that has not answered after ten seconds in all counts as not sent. A run does not always know what the owner was last told: a read that fails or is late, a torn record, a mail that has not answered, or a record older than 20 minutes. The record's `notified` is then `unknown`, or the age of the record says it, and a later run that can read the record mails how the pages are, changed or not. That mail says that the pages "pass", not "pass again". So an "all pages pass" mail can arrive with no failure mail before it, and a fault of the store or of the mail can bring more mails than before. This is not a promise that every outage and every end is told: the mail of a short outage can be lost, and a store that takes no write before any record exists tells the next run nothing. A last write that the store refuses is tried again up to three times, at least a second apart; a run that gives up logs one line that says so, and the record stays as it was unless a write that did not answer in time lands later and replaces it. A run that writes late keeps a newer record's time and results and adds only that the owner was told; a stored time counts as newer only if it is after the run's start and no more than a minute ahead of the clock. The store has no compare-and-write and can show a new value late, so two runs that overlap can still cross, and the older result then replaces the newer one. `STATUS` is bound before the `ALERT_TO` secret is set, because without the record every failing run is mailed. `STATUS` is bound now and `ALERT_TO` is still unset, so no alert is sent. Production's namespace is `kolwen-status` (id `5590bbcdccde496ba7e9c8ef1dd51f7b`); previews bind `STATUS` to a separate one, `kolwen-status-preview` (id `cdf17189811f4cd6a4311839c24cc019`), also created by the maintainer through the Cloudflare API, so a preview never reads or writes production's record. A preview could not write it anyway: Cloudflare's Previews resources page (<https://developers.cloudflare.com/workers/previews/resources/>, read 2026-10-30) says "Cron Triggers target production" and "the scheduler does not call a Preview's `scheduled()` handler today", and its configuration page (<https://developers.cloudflare.com/workers/previews/configuration/>) says "Previews do not inherit production settings".

Subscriptions are built and switched off. `/subscribe` answers 404 while `SUBSCRIBE` is not `"on"` or the `SUBSCRIBERS` store is not bound, which is the state today. `SUBSCRIBE` stays off until the custody requirements for subscriber addresses are met and the Workers Paid plan is bought. If the route has stood open by mistake before that day, the addresses stored meanwhile are deleted once it is closed again, and the deletion is noted in the register (`governance/incident-response.md`, A9).
