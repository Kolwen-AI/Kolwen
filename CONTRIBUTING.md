# Contributing to Kolwen

<!-- Diverges from the flock published-code template by more than placeholders, deliberately: the
     template is written for a Coal* skill repo and tells a contributor to run build-plugin.mjs,
     verify.mjs and test.mjs against a plugin.json, none of which exist here. Its SHAPE is kept
     (sections, ordering, closers); the gates, the layout table and the rules are this room's. -->

Kolwen is the public face of a verifiable AI assistant, part of the
[TheColliery](https://github.com/TheColliery) series. Issues, bug reports, and pull requests are
welcome.

**This repository is the face, not the kitchen.** No training pipeline, corpus, or model internals
live here. It holds the site, the brand kit, the package name reservations, and the documentation
for a product that has not shipped yet.

---

## Proposing a change

1. **Open an issue first** describing the problem or the gap. For anything touching a published
   claim—the site copy, the README, the brand rules—the issue is where the claim gets argued,
   not the PR.
2. Make the change and keep the gates green (below).
3. Say in the PR how you verified it. "It looks right" is not a verification; the command you ran
   is. Say too whether an outside review was made.
4. A change to a workflow, or to a script, a tool or a settings file that a check runs, is read in
   review before its green checks are relied on. The one exception is the automatic update of Wrangler
   that `governance/change-management.md` describes.

A first-time contributor: the gate commands in the next section ARE the getting-started steps.
Clone, install nothing, run them.

---

## Developing and testing

Kolwen ships **no runtime dependency**—the scripts use Node.js built-ins only, Node 22+. There is
no build step. `package.json` and `package-lock.json` pin Wrangler, the deploy tool, and `html-validate`, the HTML validator that CI runs over the built pages (a development tool, never a runtime dependency), and, when an advisory needs one, they override a transitive dependency;
nothing here needs an `npm install` to run.

```bash
node scripts/rendered-check.mjs     # every page in a real headless browser: 320 px reflow, 200% text, CSP, the reading theme, the Thai glyphs, the skip link, the header at 320 px and the keyboard order (Chrome, Chromium or Edge on Linux and macOS; on Windows the headless shell inside WSL; KOLWEN_BROWSER names a binary, or is `wsl` on Windows)
node --test scripts/rendered-check.test.mjs   # that check's own tests, each defect planted in a copy of web/
node scripts/surface-check.mjs      # the room's own laws: claims, leakage, orthography, contrast, the tracker claim, production noindex
node scripts/secret-gate.mjs        # the house secret scan over the staged tree, what a commit records (the hooks also scan what a commit or push adds)
node --test scripts/secret-scan*.test.mjs scripts/secret-gate*.test.mjs scripts/legal-state.test.mjs   # the scanner's, the gate's and the legal-state switch's own tests
node scripts/legal-state.mjs        # check TERMS.md against legal/legal-state.json; --write renders it, and is the only way to flip the Thai 7-day clause
node brand/make-brand.mjs           # regenerate every brand asset; must leave git clean
node scripts/post-deploy-check.mjs  # compare the live site to what is committed (needs network); --origin <url> checks one host
```

The link checks (`link-check`, and `front-door-links` when a front door or its script changes) also run in CI on pull requests as advisory checks, not required ones. The surface check, the brand byte-identity check and the secret gate (with its test files) run in CI on every pull request into `main` and on every push to it, except a push that changes only `.gitignore` (an auto-merged bump starts no push run), and must pass, and so does the `rendered` job, which runs the rendered check in a headless Chrome on the runner, and then the check of its `focus` leg. Locally the rendered check says `NOT RUN HERE` and exits 3 when it finds no browser route, which is not a pass; in CI it fails instead. The post-deploy check runs after a deploy.

The repository also ships a `pre-commit` and a `pre-push` hook in `.githooks/` that run the secret scan, then the surface check. `pre-commit` scans every staged blob, which is what the commit records, except one with a binary file extension whose content is binary, and refuses a UTF-16 or UTF-32 blob larger than 8 MiB by name (`wide-text-too-large-to-decode`) instead of decoding it, so a key that is staged is caught even if the working copy was changed back; `pre-push` scans the added lines, commit messages and tags of the pushed commits: for a branch whose remote tip this clone holds, the commits after that tip, which can include a commit the remote holds on another branch; for a new branch, or one whose remote tip this clone does not hold, the commits no remote-tracking ref of the push remote holds, or of any remote when the push goes to a URL or a name that is not a configured remote; so a key added and later removed inside that range is still found, and CI scans the tree as checked out. They run only in a clone that ran `git config core.hooksPath .githooks`, and `git push --no-verify` bypasses them; GitHub's server-side secret scanning and push protection stay this repository's other wall.

### Rules that are not style preferences

- **A claim must match what the code does.** This repository's whole positioning is that its
  statements are checkable, so a sentence that overstates is a defect of the same class as a bug.
- **`brand/make-brand.mjs` is the single source of the mark's geometry.** Never hand-edit a
  generated asset; change the script and regenerate. CI compares byte-for-byte.
- **The mark is abstract.** Describe it by geometry, never by an object word—see
  [`brand/README.md`](brand/README.md) section 6.
- **Trademark language:** the word mark is FILED. Say pending, never the completed-registration
  wording or the circled-R symbol—`scripts/surface-check.mjs` fails the build on either, and
  `brand/README.md` section 1 is the authority.
- **Em dashes are unspaced** in English prose (`word—word`). Thai text keeps its own spacing.
- Shipped source and documentation stay in English; the site itself is bilingual.

---

## Supported platforms

Nothing is downloadable yet, so there is no runtime platform claim to make. The site is a
Cloudflare Worker serving static assets and running one small script; the tooling is Node 22+ on any OS. When the model ships,
the README's own compatibility statement is the one that binds—do not restate a different claim
here.

---

## Project layout

| Path | Purpose |
|---|---|
| `web/` | The static files served at kolwen.com (the Worker's own answers and the zone's security.txt are listed in `docs/DEPLOY.md` § What is served). Every path under it is a live URL |
| `web-src/` | What the home, pricing and not-found pages are generated from (the templates and the language catalogue), and `seams.json`, the map of which group each page belongs to |
| `brand/` | The identity kit and the generator that is the source of the mark's geometry |
| `py/` | The PyPI name reservation. No runtime code yet |
| `docs/` | Operator documentation, starting with how the site deploys |
| `scripts/` | Zero-dependency checks that run in CI |

---

## Changing site text, and adding a language

- **The words of the legal pages and the changelog** are in `TERMS.md`, `PRIVACY.md`, `legal/` and `CHANGELOG.md`. **The words of the home, pricing and not-found pages** are keys in `web-src/i18n/en.json` and `web-src/i18n/th.json` (keyed by page, plus a `shared` group for the header and footer); their structure is the templates in `web-src/pages/`. Edit the source, run `node scripts/legal-pages.mjs --write`, and commit the regenerated files under `web/` with it. Never edit `web/index.html`, `web/pricing.html` or `web/404.html` by hand: CI runs `--check` and names the difference.
- A value is a whole sentence, never a fragment joined to another. Both language files carry the same keys. The check refuses the rest (a bad language tag, a plain space before the Thai repetition mark ๆ, and more); `scripts/legal-pages.mjs` and `scripts/lib/i18n-catalogue.mjs` are the list of record.
- **Adding a language** starts with one file, `web-src/i18n/<bcp47>.json`, holding every key (the check names a missing one and a tag the registry would shorten: `th`, not `th-Thai`). A script the site has no font for also needs a folder under `web/fonts/` with the font's licence text and a manifest entry (`web/fonts/fonts.css` and `scripts/font-subset.mjs` say how a font is cut and named). Today that file is checked but no page is generated from it: each page is rendered per language into its own file (`web/<page>.html` for English, `web/th/<page>.html` for Thai), and a third language needs its own address and file set before it appears on the site. Say so in the change rather than describing the language as added. A folder of `web/` in a language that a check or a test has no words for stops the build, and the message names the language and the rule; `scripts/lib/language-words.mjs` says how a rule is given its words.

---

## Sizes, a page's job, and the rendered check

- **Sizes and spacing** are tokens in `scripts/lib/layout-tokens.mjs`, the one table, emitted into every page's style block (a token at the path `font.size.1` is the custom property `--kw-font-size-1`). Add or change a size there, in `rem`; a page never carries a px font size of its own, and surface-check rule 21 names the line that does. The file's header says which numbers are the house's own and what stays in px.
- The fonts' sources and digests are in docs/FONTS.md.
- **A new page declares its job** on `<html>`, as `data-job="prose"` (its main content is prose read top to bottom, so it takes the reading theme) or `data-job="default"` (cards, buttons or figures to choose from). A page made from a template in `web-src/pages/` writes the attribute in the template; a page made from Markdown sets `job` in its entry of `PAGES` in `scripts/lib/legal-page-text.mjs`, and the generator refuses an entry without one. Rule 21 checks that every page declares a job, and rule 22 and the rendered check hold the reading theme's contrast in both colour schemes.
- **The rendered check** is `node scripts/rendered-check.mjs` (`--only reflow,zoom,csp,theme,contrast,lineheight,measure,glyphs,skip,header,keys,lang-url,m5,fragment,billing,large-text` runs some of it). Its seventeen checks, in the order of `ALL_CHECKS`: `reflow` (320 px, no sideways scroll), `images` (at 320 px, no image wider than the page's content box), `zoom` (200% text, nothing cut off), `csp` (no Content-Security-Policy violation), `theme` (the reading theme's solid ground and its scheme declaration), `contrast` (text against its real ground, SC 1.4.3), `lineheight` (1.5 times the font size, 1.65 for Thai), `measure` (no Latin line over 80 characters), `glyphs` (Thai text drawn by the site's own Thai face), `skip` (the skip link clipped at rest and focused first), `header` (the header's items on at most two rows at 320 px, inside the viewport), `keys` (the keyboard order: the skip link, the logo, Pricing, then the link to the other language, and Enter on that link opens the same page in the other language at its own address), `lang-url` (each page names its own address as its canonical link, carries the English, Thai and x-default alternates, and has the `og:locale` of its language; the 404 page has no canonical link and no alternate links, but its `og:locale` still names its language), `m5` (on the terms pages, after the other-language link is followed the section that was at the top of the window is still in view), `fragment` (the language link keeps the section an address names), `billing` (the chosen billing period has a mark of its own, and its group holds only the two periods) and `large-text` (at 200% text on a narrow screen, one footer column, no footer word cut and no sideways scroll). On Linux and macOS it needs Chrome, Chromium or Edge, which it looks for itself (`KOLWEN_BROWSER` names the binary if yours is elsewhere). On Windows it never starts a Windows browser: it runs the Blink headless shell inside a WSL distro, looked for at `~/tools/chrome-headless-shell-linux64/chrome-headless-shell` in that distro (the `chrome-headless-shell` build of Chrome for Testing, which Google's own page at `developer.chrome.com/blog/chrome-headless-shell` says to fetch with `npx @puppeteer/browsers install chrome-headless-shell@stable`; place it so the executable is at that path), and there `KOLWEN_BROWSER` is only `wsl` or `wsl:<distro>`, anything else being refused. `KOLWEN_FONT_HINTING` (`none`, `slight`, `medium` or `full`; unset is `none`) runs the WSL route once with that font hinting, to watch the plan table the way a Linux visitor's browser may draw it; another value is refused before the browser starts, and the pass line names the hinting the run used. A server on the Windows loopback cannot be reached from the distro, so nothing listens: the pages reach the browser over its DevTools channel, answered with the headers of the `/*` rule of `web/_headers`, so the Content-Security-Policy that is checked is the real one. With no browser route on the machine the run prints `NOT RUN HERE`, exits 3 (a pass is 0, findings 1, a bad argument 2) and is not a pass: the pass is the pull request's `rendered` job. A page that asks for a resource by host name fails as a `resources` finding, because the browser resolves no host name. Its header lists what each check measures and its stated limits. Only a Content-Security-Policy violation fails the `csp` check; what the browser says about other response headers (a Permissions-Policy feature name it does not know) is printed as a `NOTE` line and never fails the run. On Linux and macOS (the native route) the run reuses one browser profile, `KOLWEN_BROWSER_PROFILE` if you set it (it must name a new or empty folder: a folder with files in it and no `kolwen-browser-profile.marker` is refused) and otherwise `kolwen-browser-profile` in your own cache folder (`$XDG_CACHE_HOME` or `~/.cache`, never a shared temp folder); it is made once, private to you (mode 0700), and the code never deletes it. (That is why it is one profile and not one per run: on a developer's Windows machine a file-system filter can refuse every process but the browser the right to delete the files Edge writes, so a profile made for each run could never be removed; the check no longer starts a Windows browser.) On the WSL route the profile is different: each run makes a folder of its own inside the distro and the script removes it at the end, so there is no fixed profile, no marker and no lock on Windows. Each page and language is measured in a browser context of its own, off the record and disposed afterwards, so nothing is cleared browser-wide and nothing stays in the profile. The browser is started with no way to resolve a host name (only 127.0.0.1, where the check serves the pages, is reachable) and with Edge's implicit sign-in off, because a headless Edge otherwise signs the computer's Microsoft account in by itself and puts sign-in cookies in the profile; after every run the jars are read, and a cookie from outside 127.0.0.1 fails the run as a `cookies` finding (its name and domain are printed, never its value). A page whose html `lang` is not the language of its file fails as a `language` finding (one language per file), so no page is measured in the language of another file. A profile path that is a symlink or a junction is refused. The check chooses the DevTools port itself and never reads the browser's `DevToolsActivePort` file. On the native route, one run at a time: a second one fails at once with `the browser profile <path> is in use by another run`. The `kolwen-browser-*` folders that earlier versions of the check left in the temp folder may hold sign-in cookies (earlier versions did not stop headless Edge signing in) and should be deleted by hand; a delete is not promised to succeed. SC 1.4.8 is a target of the reading theme, never a claim that it is met. One more leg, `--only focus`, is not part of the plain run: it builds a copy of the site with the credit page switched on and checks keyboard focus and target size there.

## Adding a page, and moving a group

- Every served page belongs to exactly one group in `web-src/seams.json` (today the company site, whose `pages` list is the 22 addresses: 11 English and 11 Thai, the 404 page included). A new file under `web/` that no group lists, or that two groups list, fails surface-check rule 20 and the message names the file: add its clean URL path to the group's `pages`.
- Rule 20 also holds what keeps a group able to get a host of its own by a redirect change: every page links the terms and privacy pages at kolwen.com, no other file copies a legal text, each path has exactly one Content-Security-Policy rule (a second zone would be another Worker with its own headers file, never a second rule in `web/_headers`), no cookie carries a `Domain` attribute, and no catalogue key names a host. `scripts/lib/domain-seams.mjs` is the list of record and states what it cannot see.
- No group has moved, and no group, zone or redirect names a host other than kolwen.com.

---

## Releasing

No product has been released. When the first release lands, it follows the series release pattern:
CHANGELOG entry, annotated tag, GitHub Release for stable tags only. A first public version that is a SemVer pre-release gets one Release marked pre-release, the launch form, as the series release pattern sets out: <https://github.com/TheColliery/.github/blob/main/RELEASE-PATTERN.md>

The series pattern allows a pre-release as a first version; Kolwen's packages do not use it. Kolwen now publishes no pre-release of a package, to PyPI or to npm: a package gets a version when it is ready to stand. One tag of that shape stands from before, `py-v0.0.1.dev1` of 5 September 2026. The npm workflow refuses a tag with a suffix; the PyPI workflow would send one to TestPyPI, and Kolwen no longer pushes one.

**A run of either publish workflow on a commit that holds the stop step ends red before anything is built, uploaded or published.** A tag on an older commit runs that commit's own workflow file, with the checks that file has; the approval of the environment stands in the way of every one. What follows says how they work once the change that finishes the open release checks takes the stop step out.

**A package's GitHub Release comes after the registry has answered.** A `py-v*` or `npm-v*` tag by itself posts no
Release. The publish workflow publishes the package; its last job then asks the registry for exactly that version, compares
every file's digest with what the run built, reads the tag once more, and only then starts `create-release.yml`, which
posts the Release. A PyPI run that went to TestPyPI starts none. A Release started by hand for a package tag asks the
registry whether that version stands there, and stops where it does not; it compares no digest. Where the last job ends red
though the package is out, run that failed job again, not the whole run. A green publish run says only that GitHub took the
request for the Release: look at the `create-release` run that it started too, and run that one again if it is red.

**A reporter's credit in a Release is added by hand.** After the release run, edit the notes of the GitHub Release; never put
it in `CHANGELOG.md`. The notes are made from the changelog, and a later run of `create-release.yml` writes them again, so
the credit then has to be added again.

**A `py-v*` tag publishes to PyPI, so a tag here is an outward act—and the workflow enforces
that it was an intentional one.** Only a SIGNED, ANNOTATED tag passes: a lightweight tag has no
tag object and nothing to attribute, an unsigned one proves nothing, and a signature that does not
verify stops the run before anything is built. There is no override. The gate also refuses, before it
checks out the tree:

- a tag object that does not carry the name of the tag being published;
- a run that is not bound to the tag: it is a tag push or a manual run, its ref is `refs/tags/<tag>`, and its
  commit is the verified tag commit. A manual run is started from the tag (in the Run workflow form, "Use
  workflow from" is set to the tag, and the `tag` input names it), and it goes to TestPyPI;
- a clean `py-vX.Y.Z` tag whose commit is not on `main`, or when the API cannot answer that. A `py-v*` tag of any other shape goes to
  TestPyPI and is not held to this, and the log says so.

For a clean `py-vX.Y.Z` tag the version in the tag must also be the version `py/pyproject.toml` declares and the
`__version__` line of `py/src/kolwen/__init__.py`.

The publish job runs in the GitHub environment `pypi`. It runs after the build job, which builds with read access only, and before the job that starts the Release; the approval is asked after the build. That environment's deployment rule allows only tags matching `py-v*`, with no branch, so a run started from `main` or from any other branch cannot reach it; the maintainer approves each run, and administrators cannot bypass the rules (read on GitHub, 24 December 2026).

**Before approving a run of either publish workflow, ask three questions about its tag.** Fetch first, with `git fetch origin main tag <tag>`. In the third question, put the file name of the run's own workflow, `publish-npm.yml` or `publish-pypi.yml`, in place of `<workflow>`.

- Is the tag signed by a key the repository trusts? Yes only when `git verify-tag <tag>` prints the line `Good "git" signature for` followed by the maintainer's address. A line that says "No principal matched" is a no, whatever stands before it. Git takes the trusted keys from the approver's own `gpg.ssh.allowedSignersFile` setting; a signature it cannot check counts as a no.
- Does the commit stand on `main`? `git branch -r --contains <tag> --list origin/main` must print `origin/main`.
- Is the workflow file of that commit the same as the one `main` holds now? `git ls-tree <tag> .github/workflows/<workflow>` and `git ls-tree origin/main .github/workflows/<workflow>` must show the same id.

A run for which one answer is no is rejected.

**A `npm-v*` tag publishes `kolwen` to npm, so a tag here is an outward act too.** The release route is the
tag: a signed, annotated tag publishes through `.github/workflows/publish-npm.yml`, which uses Trusted
Publishing over OIDC. No npm token is stored anywhere, and npm generates the provenance statement
automatically. The package is a name reservation. `kolwen` is on npm at version `0.0.2`, published 2026-11-03, and the
registry also holds `0.0.1`; `npm/package.json` sets version `0.0.2`. A version is published by its tag. Run the tag only
on the owner's word, from `main` at the commit being released, after `node scripts/surface-check.mjs` passes. The next
version is published the same way, with its own tag:

```sh
git tag -s npm-vX.Y.Z -m "npm-vX.Y.Z"
git push origin npm-vX.Y.Z
```

The workflow builds first, in a job that can only read the repository. Then approve the run in the `npm` environment, set up as described below: the approval is asked after the build, before the job that publishes. For both packages the built files are kept for one day: an approval given later than that fails, and all jobs have to be run again. The workflow checks
the tag before it builds anything, and refuses at the first failure:

- the tag name is exactly `npm-vX.Y.Z`, digits only, with no suffix;
- the tag is annotated: a lightweight tag has no tag object, and is refused;
- GitHub reports the tag's signature as verified. Any other reason is refused, including `unsigned`, and
  `unknown_key`, which means the signing key is not registered on the account as a signing key;
- any failed API call is refused, with no "could not check, proceeding" branch;
- the tag's commit is on `main`;
- the version in the tag is the version `npm/package.json` declares (`scripts/npm-release-guard.mjs`);
- the name the tag object carries is the same tag: the gate reads it from the tag object, and an absent, empty
  or different name is refused (`checkTagName` in `scripts/npm-release-guard.mjs`);
- the run is bound to the tag: its ref is `refs/tags/<tag>` and its commit is the verified tag commit. A run
  started from a branch is refused, whatever the event (`checkRun` in `scripts/npm-release-guard.mjs`).

A manual run (`workflow_dispatch`) is started from the tag: in the Run workflow form, "Use workflow from" is set
to the tag, and the `tag` input names it. The gate binds the run before checkout: a dispatch or a tag push, on the
ref `refs/tags/<tag>`, whose commit is the verified tag commit, and whose tag object carries that tag's name. A run
started from a branch is refused by that check. A branch whose copy of the workflow file was edited is a second
case: the `npm` environment's deployment rule allows only tags matching `npm-v*`, so the job, which uses that
environment, is not allowed to deploy from a branch (the rule is described below).

Two settings stand behind the tag. On npmjs.com, the package's trusted publisher names this workflow
file and the `npm` environment, and its "Allowed actions" allow direct publishing: npm's page says "npm stage
publish is always allowed. Choose whether this trusted publisher can also publish directly with npm publish".
The GitHub environment `npm` is set: the maintainer is its required reviewer, its deployment rule allows only
tags matching `npm-v*` (no branches), and administrators cannot bypass the rules (read on GitHub, 25 December 2026).
npm's trusted-publishers page says: "The filename of your workflow (e.g., `publish.yml`)", and
"The workflow file must exist in `.github/workflows/` in your repository"; for the environment, "If using
GitHub environments for deployment protection". The package's `repository.url` field must match the repository:
"your package's `repository.url` field in `package.json` must exactly match your GitHub repository." Runs are
queued, never cancelled: a publish killed midway cannot be retried at the same version.

**The manual publish is the fallback.** Use it only if the workflow cannot run, and only on the same word:

```sh
cd npm
npm publish --ignore-scripts --registry=https://registry.npmjs.org/ --provenance=false
```

The `--registry` flag names the public registry for this command. npm's config page gives the `registry`
default as "<https://registry.npmjs.org/>", described as "The base URL of the npm registry."

- `npm publish` packs the folder that holds the `package.json`. npm's publish page (npm CLI v12, the
  current version on docs.npmjs.com) says it "figures out the files to be included and packs them into
  a tarball", and that with a `files` list "only the files specified will be included". The package-json
  page says "Certain files are always included, regardless of settings:", and its list starts with
  `package.json`. Read the name and version in `npm/package.json` before the command.
- **Two-factor authentication.** npm's 2FA page says publishing "requires either" 2FA on the account
  "OR A granular access token with bypass 2FA enabled". With 2FA on, npm asks for the second factor the
  account uses. npm's 2FA pages name a security key as one second factor, and
  the publish page describes the `--otp` value as "a one-time password from a two-factor authenticator". If the
  `--otp` flag is not set and the registry answers with a one-time-password challenge, npm prompts for one on
  the command line. The flag is "needed when publishing or changing package permissions with `npm access`". Whether this account has 2FA on, or holds such a token, is
  account state that the public docs cannot show. The maintainer checks it in the npm account settings
  before the publish.
- **Provenance.** The manual publish generates no provenance statement, and `--provenance=false` says so in the
  command. npm's publish page gives the `provenance` default as "false" and describes linking "When publishing
  from a supported cloud CI/CD system". A `provenance-file` setting in the local npm configuration must be
  unset for this command, because npm's page says that config "cannot be used with: `provenance`" (the page
  `https://docs.npmjs.com/cli/v12/commands/npm-publish`, provenance-file entry). Provenance on the tag route
  needs the workflow's `id-token: write` permission. npm's trusted-publishers page says "The critical requirement
  is the id-token: write permission", and the job holds it. That permission is the GitHub Actions setting.
- **Read back.** `npm view kolwen@0.0.2 --registry=https://registry.npmjs.org/` shows the registry's record for that version, and the same
  record is at `https://registry.npmjs.org/kolwen/0.0.2`, which answers 200 with the record of the version published on
  2026-11-03 (read 2026-12-18). npm's view page gives the form `npm view [<package-spec>] [<field>[.subfield]...]`. Neither
  the view page nor the package pages say that reading the record needs a login, and neither says it does not.

---

## License and conduct

Contributions are accepted case by case, under a separate agreement. This repository's own license
is in [LICENSE](LICENSE). Please
assume good faith and be respectful, per [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). Report security
issues per [SECURITY.md](SECURITY.md), never in a public issue.

**Response time:** best effort by a solo maintainer for contributions. No SLA is promised for them, and none
is implied by this document; security reports follow the timeframes in [SECURITY.md](SECURITY.md).
