# Changelog

All notable changes to Kolwen are documented here. Format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow SemVer.

**No product has shipped.** Two packages were published as name reservations; the versions released from this
repository, `kolwen` 0.0.1 on PyPI and `kolwen` 0.0.2 on npm, have entries below. Neither contains a product. The first
entry below is the Unreleased section, and it stays that way until something ships.

<!--
Section types map to bump size (keepachangelog.com/en/1.1.0):
  ### Added / ### Deprecated          -> MINOR minimum
  ### Removed / breaking ### Added

- `PRIVACY.md`, published as a DRAFT with legal gaps by the owner’s order. Four clauses that
  need a lawyer carry a `[pending legal review]` marker instead of an answer. Not linked from the
  site, and not yet reviewed by counsel.
- `TERMS.md`, a draft with legal gaps, carrying the no-training covenant.
- `docs/TRUST.md`, `docs/SUPPORT-AGENT-SPEC.md` and a `governance/` set with an ISO map. All of it
  describes what is true today or is labelled a plan; no certification is held or claimed.

### Changed  -> MAJOR
  ### Fixed / non-breaking ### Changed / ### Security -> PATCH
This repository ships two packages, so its version headings name the package: `## [npm X.Y.Z]` or `## [py X.Y.Z]`, never a bare `## [X.Y.Z]`. A named divergence from the canon.
Newest version first, each under `## [npm X.Y.Z] - YYYY-MM-DD` or `## [py X.Y.Z] - YYYY-MM-DD`. A released entry is
immutable -- to correct one, add a forward-pointing note in the NEW entry, never
edit the old text. Every shipped tag gets an entry, landed BEFORE the tag.
-->

## [Unreleased]

### Changed

- The governance papers and the threat model: who can bypass the checks, what the render script writes, the mail transport policy, which documents are drafts, how long run logs are kept, what a commit carries, when the live check runs, where a data agreement is told and which pages the gate exempts.
- The locked tree's `ws` is held at 8.23.4 by an `overrides` entry, for GHSA-rx28-c24h-x234, GHSA-w7p6-25gg-jppr, GHSA-25qv-j4h4-x525 and GHSA-8862-65x6-997w.
- English and Thai are two addresses and the switch between them is a link; the site keeps no language choice. A choice
  that an earlier version stored in your browser is removed where the browser allows it.
- The incident cards: acts in the order of the response plan, one European reporting clock on two cards, and fuller Thai sides.
- The way back after a bad deploy: the order of the steps, what to look at afterwards, and the three checks that `main` requires.
- Two Thai sentences of the privacy page.
- The status page: how a reader knows a real incident notice.
- The Terms draft: where to write about a refund, and when a credit pack's last day moves while a refund is asked for; both passages wait for legal review.
- The Terms draft: how the time to ask for a refund is counted; the passage waits for legal review.
- The Terms draft and the pages on prices, credit and refunds: credit expiry, refunds and tax, and when a price rise takes effect; the passages wait for legal review. The way back after a bad deploy: what one walk of it showed.
- The contributing guide and the security policy: how a reporter's credit gets into a Release, and what the credit field of an advisory names.
- The response plan: the severity levels now cite the source repository of the guide they draw on, and the tampered-build steps also cover credentials that the pipeline could read.
- The incident cards: which computer to use, going on to another card, and which secrets of a build pipeline to replace.
- The Terms page: the passage on ending the contract for your fault is shown as a marked draft, in English and in Thai.
- The privacy page: which addresses the Worker logs passage names.
- The Thai sub-processor page: how it names a controller and an adequacy decision.
- The contributing guide: how a contribution is accepted.
- The security policy: which vulnerabilities get a published advisory, and where a reporter is credited.
- The incident cards: a late notice to an authority, and one sentence on websites taken off a card.
- The incident cards: public status posts, what to do first when a computer is in doubt, and the Worker log.
- Small wording fixes on the privacy, accessibility and subprocessors pages, and in the deployment and threat model papers.
- The Thai text now uses one name for each thing, such as token, chargeback and inactivity fee, on every page.
- The legal pages say more exactly what they are and who acts in them: the drafts on the legal list and the privacy banner, the official channels, ending a contract, the providers' rows, and the privacy and refund drafts.
- The check that reads the live site after a deploy now also runs when the Worker's code changes.
- The security, deploy, trust and governance papers agree with the Worker and with each other: its routes and status record, chosen providers, the bypass on the default branch, request times (a draft awaiting legal review), and the risk register's owner and review columns.
- Plainer sentences on the pages in English and Thai: short explanations beside terms of law and of networks, one Thai name for the code repository, and clearer wording on renewal, the order credits are used, refunds, notices and accessibility.
- The privacy page says more exactly when the Worker writes its line about the alert.
- The English draft words on the time to ask for a refund and the draft words on the warning mail before credit expires are worded anew, on the pricing page and the refund page among others. They wait for legal review, and nothing is on sale.
- New draft words on when a credit pack ends wait for legal review. Nothing is on sale.
- The design note of the credit page now follows the page's code. The page is served to nobody.
- The row on Supabase follows the agreement now in force.
- Wording on the served and draft pages is corrected, mostly in Thai, so that each line says what is so and the two languages agree.
- The Worker no longer writes a log line while it answers `/status.json`; a store that refuses the read of the status record is still logged by its scheduled check.
- The incident cards fit one page a side again: the United States rules are on a new card 10, read before the people affected are told, the clock stands at the top of each card, and the plan puts the offices to be told first in the same order.
- A held part of the Terms and the privacy page now shows one line for paragraphs that follow one another, and no longer one line for each.
- The incident cards and the plan now put the way back after a tampered build after the step that replaces the credentials, name the id that the rollback takes, and say to close open Dependabot pull requests before anything goes back and to switch the workflows back on before the reverts. The deploy guide names both production hosts, the contributing guide’s release questions name the run’s own workflow file, and the trust page and the risk register say which workflow files the signed-tag rule speaks of.
- The draft terms have a new section on what Kolwen is. It is held until legal review, so the Terms page shows its heading and not its words. The banner of the file now says where parts of its text are shown.
- The notice on the home page now says that what is in development is software.
- New drafts on the credit page wait for legal review: on the confirm button and on the notice about an earlier payment. The page is switched off and not served, and nothing is on sale.
- A status page left open now asks for the last check result again when you come back to it more than fifteen minutes after its last answer; the figures on screen stay until the new answer arrives.
- New drafts wait for legal review: on use that was counted and not yet charged when a refund is asked, and on the credit balance. The Terms page and the refund page do not show them.
- The privacy notice and the sub-processors page now give the period Cloudflare’s documentation states today for the Worker’s log lines, and the accessibility page says what a current browser means.
- Some wording of the privacy, pricing, refund and terms pages is plainer and names Kolwen. The privacy notice now says which log lines a refused save of the status record leaves.
- The home page now says that answers will show which statements are in their sources and that a statement with no source found is marked, with the limit that some may be missed; its search description, share text and structured data promise the sources only.
- The drafts on refunds of bought credit now say who can ask for a full refund, in the draft terms, the pricing page, the refund page and the text of the credit page, which stays switched off.
- The status page’s first line now says that the last check result is not shown, which is true with scripts off and where its script failed; with scripts off a second line says that the page needs JavaScript. A printed page keeps the contact links of the footer, with their addresses.
- Row 6 of the sub-processors page, about the mail, now says it in the Privacy notice’s own words: no reply goes out unless the maintainer says so.
- The privacy notice now names the third address the Worker answers itself, and its marked passage on your rights changes: where data came from, and how soon a request is answered.
- The draft terms have new or changed marked passages on usage, refunds, chargebacks, ending the contract and the smallest pack. The pricing page now says US dollars, says that regional prices are for plans and names the credits you hold in the order of use; the marked refund passages on the refund page and the pricing page are reworded.
- The house secret scan and its tests are copied again from the organization’s canon at 76b01c96.
- A printed page leaves out the menus, the language switch, the buttons and the home page’s dark picture, and prints the
  address after each link in the main text that leads to another site.
- Each publish workflow now has two jobs: one builds with read access only, and one checks the built files by hash and publishes them. The pull request label now also counts the lock file and the Python build files.
- The contributing guide now says that a change to a workflow, or to a script, a tool or a settings file that a check runs, is read in review before its green checks are relied on, with one exception that the guide names.
- The two publish workflows now run `npm publish` with `--ignore-scripts` and the Python install and build with `-P`; the pull request label now also counts files the checks run outside `.github/`, `.githooks/` and `scripts/`, and its job runs the copy of the script from `main`.
- The privacy notice now shows its passage on your rights as a marked draft, in English on the English page and in Thai on the Thai page, and its passage on Cloudflare's network data from 15 January 2027 in each page's own language. Under Contact it says that automated tools read the mail and that not every message is read in full by a person. The subprocessors page's introduction says on what terms Anthropic handles what its tools read, and Anthropic's row now reports what Anthropic's help article says on how long chats are kept. The passages on GitHub and the controller line still wait for legal review.
- The privacy notice now says where your browser loads the visitor counter from and, as of 25 December 2026, which visitors it is set to leave out.
- The privacy notice now says that the place of a visitor the counter leaves out is Cloudflare's estimate from the IP address, and names Cloudflare's documentation for what those visitors do not receive. Under Contact it also says that a message asking for something is read by a person before it is answered.
- `robots.txt` now refuses Baiduspider and PetalBot itself, each in a group of its own.
- Anthropic's row on the subprocessors page now says which data Anthropic's help article says is kept longer, and the date it was read. On the Thai privacy page, the sentence on Cloudflare's own use of network data is now in Thai.
- The subprocessors page and the trust page's table now have a row for Anthropic, whose AI tools read the mail sent to Kolwen's addresses, and the security notes say what happens to a report. The privacy notice now says that some of that reading runs on the tools' own schedule. The privacy notice drafts a passage on your rights and a line naming the controller; both wait for legal review. The site shows the rights passage as a marked draft, and does not show the controller line yet.
- The privacy notice and the trust page say that what people post on Kolwen's GitHub repository is also read with AI tools from Anthropic. The passage of the privacy notice under Contact, on what reaches Kolwen through GitHub, waits for legal review on the public privacy pages.
- The health check that runs every 15 minutes now also requests the subprocessors page in English and in Thai, sixteen addresses in place of fourteen. The privacy notice, the status page and the other files that give that number say sixteen.
- The subprocessors page is now linked from every page and from the privacy notice, and stands in the site map. Some of its rows take effect only when that provider first holds a customer's data, as each row says.
- The privacy notice says that mail sent to the contact address is also read with AI tools from Anthropic, and names Kolwen's subprocessors page as the list that has a row for Anthropic. The trust page's row on an AI model provider points to the sentence on Anthropic under its own table, and the Thai subprocessors page separates two sentences that ran together.
- The trust page says, under its table of sub-processors, that mail sent to Kolwen's addresses is also read with AI tools from Anthropic.
- The front-door link check asks only the hosts that a list marks as open or as the project's own, and asks GitHub's API about a `github.com` link. A link into any other host is printed as not checked. The interim list of skipped hosts is gone.
- The subprocessors page says why GitHub is not in it, says that it covers the service, the website and the mailboxes, and puts the visit counter with what Cloudflare does for Kolwen, saying that how long its data is kept is not stated, and says that mail is also read with AI tools from Anthropic.
- The daily deploy check names a cookie set by any file, redirect or 404 page it reads, and the security.txt expiry is watched in the daily run: a date less than 30 days away is reported, and it does not stop a pull request.
- Three sentences of the Terms, about the public record of changes and the register of cases, now say that they hold once the service opens. Each carries a mark that readers of the page do not see. The surface check matches the marks with `legal/opening-list.json`, and fails while any is left once the opening day is written there. It finds marks, never a sentence that should have one. Ten sentences about plans and prices in the language files have a row with their key in the same list, and no mark; other waiting sentences there have none yet.
- A release heading date in no calendar, or earlier than the entry of its package it follows, is refused by name; a month 13 in the legal record is refused by name; on GitHub the overdue Almanac median is also a run annotation.
- The trust page names the three providers chosen but not yet in use: Supabase for sign-in and the database, Paddle as merchant of record, and Resend for the service's e-mail. None holds a customer's data yet. The subprocessor page names Microsoft 365 as the holder of the mail sent to Kolwen's addresses, with its agreement.
- The cards and the incident plan now name health, ID, card and financial account details, and a login with its password, typed into a chat as something that can trigger a notice; a card or account number can trigger one even without its code. Card 8 leaves a blank for the channel, written by hand on the printed copy.

- The cards now set in bold the few words that must not be missed: what must not be done, the time limits, and the order that matters, in the same places in English and Thai; no English instruction changed. In Thai, where the cards said "not yet" they now say plainly "do not": destroy evidence, restore over anything, put anything back. Card 2 says to put the last good version back only after the step before it, and the line on logins names an e-mail address beside a user name.

- The Terms, Refunds and Privacy pages, in English and Thai, show the date their text last changed, beside the title, and a link to the earlier versions of each page's own built file in the public repository, one per language. The date is the page's `lastmod` in the sitemap record, written by the build; nothing types it by hand.
- The subprocessors page says that under Cloudflare's terms and Privacy Policy effective 15 January 2027, Cloudflare treats the network data it derives from traffic as its own and is its independent controller.
- The legal page names the repository that holds the site's source.
- A pull request waits for less in CI: it runs the `surface` job on Node 24 alone and no coverage report. A Dependabot pull request still runs `surface` on all three Node lines. The rendered checks now run on Node 24 only, on a pull request and on `main`. `main` still runs `surface` on Node 22, 24 and 26, and the coverage report, which can also be started by hand.
- The Terms draft now gives a length for the notice before a model version is retired; that part waits for legal review, so the Terms page does not show it yet. The pricing page says on every plan that usage is counted within each usage window.
- The time key is no longer offered. Kolwen dropped it as a product on 2026-12-17, before any was sold: the pricing, refund, legal and terms pages and the draft Terms now speak of subscriptions and credits only. The rules for both are unchanged.
- The pricing page says that a live subscription keeps its price for at least a set time after a rise, and that this time is not set yet; it shows US prices before tax, with totals for other countries to come. The Terms say that a change of price has its own rule, which waits for legal review, and that a refund is not a cash-out. The yearly price no longer says that its start and end dates are still to be set. The home page's warning about impersonators says that Kolwen never contacts you first to ask for personal details or money, and never asks for a one-time code.
- The privacy page now says the Worker writes its line about the alert on each run with a result the owner has not yet been told of, not only when the result changes. The status page says the Worker checks the pages in its sitemap. The home page lists PyPI beside npm, and its warning names channels, not accounts. The Thai pages say the same, and the Thai list of subprocessors names the merchant of record as the refund and terms pages do. The index of the owner’s rulings records that the United States plan prices are set and regional prices are not yet published.
- The incident plan aims to post the first public notice of a SEV-1 or SEV-2 incident within one hour of the confirmed impact, and each update within one hour of the one before it. It gains a notice template in English and Thai.
- The Terms passage on credits that do not make a whole cent, held for legal review, is worded anew in both languages.
- The Terms passage on how a chargeback dispute runs, and the Thai words for bought credit in their passage on order of use, are worded anew. Both are held for legal review.
- The Terms gain a passage on a payment charged back, and their passage on what Kolwen may set off from a refund is worded anew. Both are held for legal review, so the Terms page does not show them.
- The privacy page shows its paragraph on Cloudflare Web Analytics, in both languages. It was held for legal review until now; the paragraph on how long Cloudflare keeps that data still is. `SECURITY.md` and the threat model say that the npm package is published from this repository.
- The `ws` override is removed from `package.json`, and Wrangler is pinned at 4.172.1. Its `miniflare` now declares `ws` 8.23.1 itself, so the override had no work left.
- The pricing page and the refund page say, in both languages, when credit bought with money is refunded and how each refund is rounded; the pricing page also says when credit expires and in which order it is used, and the refund page when promotional credit expires, all as the draft Terms do. The wording stays marked as waiting for legal review. It gives a held draft by its rules, which is an exception to the topic-only rule below.
- The security, threat-model, trust, deploy and governance pages say who merges a dependency bump today: a lone `wrangler` patch or minor bump merges by its workflow, each other patch or minor bump is reviewed and merged by AI agents under the maintainer's rules, and a major bump waits for the maintainer.
- The pricing page's draft words on how a refund is rounded are worded anew. They stay marked as waiting for legal review.
- The privacy notice says that Cloudflare's network is worldwide, so a request may be processed on servers outside Thailand. The incident plan's line on the public provider list now names the transfer terms each agreement offers.
- The subprocessors page's transfer column states the transfer terms each provider's own agreement offers, and says it is not the basis Kolwen relies on.
- The chargeback paragraph of the Terms now waits for legal review, in English and Thai, and so does the chargeback ground under "Ending the contract". The public terms pages show a pending line in the place of each.
- Replaced below: no workflow merged a Dependabot pull request. The Dependabot auto-merge workflow no longer enables auto-merge for patch or minor bumps, so every bump, major included, waits for the maintainer's review and merge. Its check keeps its name and only reads the bump's metadata.
- The merge tool refuses a pull request by `dependabot[bot]`, and a pull request whose author login it cannot read ("merge refused, pull request #N has no author login, so its author cannot be checked"), before it writes the merge. The tool does not merge a Dependabot pull request; the workflow's lone wrangler carve-out does (see the auto-merge bullet below), and no option bypasses either refusal.
- The merge tool refuses a head prefix that is not 7 to 40 hex characters (the refusal names "is not 7 to 40 hex characters"), before it makes any request. It reads a head's check runs in one request of 100 (the next entry names its refusals). The class is now a required parameter, `-Class risky` or `-Class not-risky`. A risky pull request merges only when the CodeRabbit check run on its head concluded success, or a CodeRabbit CLI review of the committed changes, which the caller states was run at that same head, covers its base and its changed files with no open finding; otherwise it is refused ("merge refused, class risky:" when no review is given, "merge refused, the CodeRabbit CLI review" naming what does not match when one is). A record that holds more than one review run is refused ("holds more than one review run"), and when the path to the review file is a relative one, the file is read from the same folder in which the tool found it when it checked the path. A CLI review is accepted only for a pull request into `main` (the refusal names "merges into main only"), since the review is judged against `main` and the merge lands in the pull request's base, and it must list the changed files with their exact case. A CLI review whose record says it completed but whose outcome is failed, or that left a file unreviewed, is refused. The tool reads the pull request again just before it merges and refuses if its base branch (the branch name, not that branch's commit) or its head commit is no longer the one it judged.
- The merge tool reads a head's check runs in one request of 100 runs, and refuses, by name, a head with more than 100 check runs, a page whose number of runs differs from the total GitHub states, and a repeated run id.
- The rendered CI job's clocks are sized from 60 completed runs, not from one. The job clock is 45 minutes, up from 15: the slowest of 121 job readings is 533 seconds. Four times each step's slowest reading sets the check clock at 6 minutes (4 x 75 s = 300 s) and the test clock at 35 minutes (4 x 469 s = 1,876 s). The setup, checkout and post steps' slowest reading is 19 seconds, and their 120-second budget covers four times that. The three figures add to 2,580 seconds (120 + 360 + 2,100), and the 45-minute job clock sits 120 seconds above that sum. The per-test clock of the test step is 1,900,000 ms, up from 600,000 ms, because one test in a slow run can take most of the step's 469 seconds. The old 15-minute clock cut a slow run on main at 916 seconds, while its check had taken 203 seconds and its test was still running.
- The tools witness checks that each network call in a Stop tool sits inside the body of a `try` that has a `catch`; a call inside a function or a script block written in place needs its own such `try`, inside that function or block, and its child run takes a declared switch rather than an environment variable.
- Dependabot holds a new npm version for seven days after it is published before it opens a pull request. The hold covers version updates only; GitHub does not hold back a security update.
- Every helper script under `tools/` states its error mode. A failed request prints a `FAIL <tool>: <message>` line and exits 1 (`rerequest` included); `jobdur` reports each failed run and exits 1 at the end. Before, several tools printed the error and exited 0.
- **The test suites run on Node 22, 24 and 26 on Linux.** Three Node-suite jobs (`reply-language`, `clone-test`, `secret-scan`) run once per Node line; `surface` runs on all three on `main` and on a Dependabot pull request and on Node 24 alone on other pull requests, and `rendered` runs on Node 24 only. Every leg must pass before the merge gate. Three PowerShell tool witnesses run on Windows, in the `windows-tools` job. The byte-identity check of the brand assets stays on one Node line.
- **The helper scripts under `tools/` have comment-based help and refuse an unknown parameter.** `Get-Help` shows each script's help, and the Windows CI job checks every script for this shape.
- **The repository moved to the Kolwen-AI organisation.** Its links, badges and package metadata now name `Kolwen-AI/Kolwen`; the published packages keep the old links until the next publish.
- **The changelog and the served pages name held drafts by topic only, never by their rules or values**.
- **The refund entries of the terms gain named cases, a set-off and a change-of-terms clause, held pending counsel**.

- **The liability, refund and price-change parts of the terms are redrafted and held pending counsel, and the credit wording follows the owner's signed refund decision, preliminary until counsel**. The redrafted terms are not shown on the public pages.

- **The terms draft gains one prohibited-conduct entry, pending counsel**. `TERMS.md` carries "Training on Outputs" as the first entry of the list of prohibited conduct. It is marked pending legal review and held on the public pages. Its authorisation address and its response time are open with the owner.

- **The Thai text of the "Training on Outputs" entry is drafted, pending counsel**. `TERMS.md` carries the Thai clause beside the English one, as a block quote marked pending legal review, so it is held on both public pages with the English.

- **The "Training on Outputs" entry's two values are filled in the draft**. The entry is still pending counsel and held on both public pages, so its values are not published here.

- **The step-zero tool moves into `tools/step-zero/` (no entrant names, no roster, no schedule), and the credit and plan-limit wording on the served pages states the owner's signed decisions, preliminary until counsel**. The Terms entries those decisions come from stay held and are not shown.

- **Four entries that follow the owner's signed decisions are drafted in the terms and held, pending counsel**: on credit expiry, the order of use of plan allowance and credits, resale, and decisions about people. Each is held on both public terms pages, and none of its values is published here.

- **The postmortem promise is now a target**. A blameless postmortem is aimed at within 5 business days after an incident is closed, and when it will take longer, the public notice says when it will come. The notice promise is unchanged.

- **Workers Issues is on, and the Worker's own failures are logged at error level**. `wrangler.jsonc` sets `observability.issues.enabled`, so Cloudflare groups errors and failed requests into issues. The alert-send, status-read and status-write failures now log at error level, with the error's class only. The privacy draft and the logging note say what an occurrence can hold, and that Cloudflare keeps it for seven days; on the public privacy pages that part waits for legal review.

- **Previews move to `previews.kolwen.com`, and the workers.dev preview and Version URLs are off**. `wrangler.jsonc` sets
  `preview_urls: false`, which also switches off Version URLs and aliased Version URLs (Cloudflare's Version URLs page). `web/_headers` gives the preview host `X-Robots-Tag: noindex` and no longer carries the workers.dev rule; production
  `kolwen.com` carries no noindex. The preview hostname is attached to this Worker through the Cloudflare API on 2026-11-21 (the owner approved it). The host is attached. On 2026-11-21 a live read of `https://feat-previews-host.previews.kolwen.com` answered 200 with `x-robots-tag: noindex`, accepted TLS 1.2 and TLS 1.3, and refused TLS 1.0 and 1.1 with alert 70 (`protocol_version`); `kolwen.com` carries no `x-robots-tag`.
- The preview host's `X-Robots-Tag: noindex` also covers every response the Worker builds itself, and the surface check's rule 16 exempts only one label or one placeholder before `.previews.kolwen.com`.

- The index says answers will ship with their sources and a confidence level, since nothing ships yet. The English and Thai catalogue entries for the title, the description and the structured data are in the future tense, including that answers which cannot be verified will be flagged, never hidden; the built pages follow from them.
- CONTRIBUTING.md names the launch-form Release a first pre-release version gets, by pointer to the series release pattern.
- Rule 11 of `scripts/surface-check.mjs` now fails closed on a workflow's jobs. It reads a job key at two spaces of indent, which must be a plain name with nothing after its colon. The members of a job sit at the indent of its first member line, whatever that indent is, and each member line must be a plain `key:` line; a member line that is not one is a finding at its own line, and its job is not passed. It reads the lines of a `permissions:` block, and a `permissions:` value other than an empty block, `{}`, `read-all` or `write-all` is named as unread. Lines deeper than the members are read only for a `uses:` line naming `actions/checkout@`. Step items and `run: |` bodies are otherwise not read; a `-` step item at the member indent (the indentless form of `steps:`) is read as a step of the key above it.
- Rules 13 and 17 read start tags and elements through one shared bounded reader, in `scripts/lib/page-claims.mjs`. Rule 13 reads the `<script>` and `<style>` elements, the `<link>` and `<meta>` tags, and every start tag, for an inline handler or `style=` attribute. Rule 17 reads the `<a>` elements and every start tag, for a buy control, a form or a submit input. A start tag the reader cannot end is a finding that names its page. An unclosed `<script>` is a finding in rule 13, because rule 13 hashes its body; an unclosed `<style>` is one too, for the same reason. An unclosed `<a>` is a finding in rule 17, because rule 17 reads the link's text to tell a buy link. An opener with no closer costs one search, not one per opener, so the scan stays bounded. A fixed-name element (script, style, a, link or meta) is matched only when its whole tag name equals it, so `<script-x>` and `<a-b>` never stand in for it.
- While any page has an unclosed or unread `<style>`, rule 13 skips the stale-hash check for the styles of every page. The missing-hash check still runs for every page.
- Rule 13 finds an inline event handler or `style=` attribute as the HTML tokenizer names attributes: whatever the letter case (`ONCLICK=`), and with no white space before it (`<img/onerror=...>`). The reader also reads a quote inside an attribute name or an unquoted value as a plain character, and an end tag closes its element only when a white space, `/` or `>` follows the name, so `</a.x>` does not close an `<a>`.
- Known limits, not yet fixed: `<noscript>` is read as markup, the scripting-off model its `<style>` is hashed for, although a browser with scripting on reads it as text. Character references and CDATA sections are not decoded in any body. The script-data escape states (a `<!--` inside a script) are not modelled, so a later `</script` can end the body early. An inline SVG's `<style>` and `<title>` are read as the HTML parser reads them, which differs inside `<svg>`. A raw-text body with no end is a finding at its line.
- `PRIVACY.md` (a draft, not linked from the site) now marks seven statements about cookies, trackers
  and analytics `[pending legal review]` (the Thai twin with the file's Thai marker `[รอที่ปรึกษากฎหมาย]`):
  the statements about cookies and trackers, their Thai and English summary, the statement about third-party
  analytics, the measurement of third-party origins, and the paragraph on whether a Cloudflare analytics product
  is enabled. The home page footer no longer claims them, and counsel has not cleared the
  draft's wording. The sentences are unchanged. The draft's header, in both languages, now says four
  legal gaps plus these seven marked statements, and no longer lists the cookies as asserted facts.
- The Worker's `workers.dev` production alias is switched off (`workers_dev: false` in `wrangler.jsonc`);
  `kolwen.hetcreep.workers.dev` answered 404 when read on 2026-10-04. The post-deploy check now reads `kolwen.com` alone
  by default, so there is no fallback origin: if `kolwen.com` refuses a CI runner, `deploy-check` fails
  as unable to observe anything, and never passes. `--origin <url>` still checks one other host.
  `docs/DEPLOY.md`, `docs/TRUST.md`, `SECURITY.md` and `governance/risk-register.md` say the same.
  The Workers Preview and Version URL setting is not changed by this entry.
- The home page footer no longer says "no trackers, no ads, no cookies" (and its Thai twin), in both
  languages. kolwen.com now runs Cloudflare Web Analytics, so the claim was no longer true. The rest of
  each footer line (the language choice stored locally, the fonts loaded from Google Fonts) is unchanged,
  and no replacement wording was added.
- Every published contact address moved from one shared address to a role address: `info@kolwen.com`
  on the page (both language blocks and the structured data) and in the README,
  `security@kolwen.com` in `SECURITY.md` and `governance/incident-response.md`, and
  `privacy@kolwen.com` in `PRIVACY.md`. The surface check now looks for the page's `info@` link.
  No `[pending legal review]` marker or draft notice in `PRIVACY.md` changed.
- `SECURITY.md` and `governance/incident-response.md` no longer say the fallback address forwards
  but cannot send. The domain now sends mail, so that limitation was removed rather than carried.
- `docs/DEPLOY.md` no longer says the repository has no `package.json`, and no longer tells a
  reader to run `npx wrangler@4.128.0`. It now points at the pin in `package.json` and derives the
  version from there, so the number is written in one place.
- `TERMS.md`'s two legal gaps now carry numbered labels ("GAP 1", "GAP 2"), as `PRIVACY.md`'s do,
  so a check can tell whether a counsel-pending marker still sits beside each. No gap's wording
  changed beyond moving its marker to the front of its own sentence.
- `PRIVACY.md` now carries an interim position beside each of its four `[pending legal review]`
  gaps, labelled as not legal advice. Every marker and the draft notice are unchanged: the gaps
  are still open for counsel, and the interim positions say only what Kolwen will do meanwhile; on the public privacy pages they wait for legal review.
- The favicon and touch icon are now generated from the brand icon rather than copied. The
  generator writes both places from one call, and CI fails if either drifts, so the mark cannot
  disagree with itself.
- A tracked file the script cannot read fails its own line, naming the file, and the rules that do not read that file keep running over the rest. A library the script cannot load fails the same way and names the rules that stop.
- `scripts/lib/override-watch.mjs` reads the pin of each override's dependent in `package-lock.json` and reports the override as stale once that pin meets the override's version. A range, and a dependent or pin the lockfile does not name, is reported as unread. `scripts/override-watch.test.mjs` runs in CI.
- The `sharp` override is removed from `package.json`. The Wrangler chain's `miniflare` now declares `sharp` 0.35.5 itself, so the override had no work left.
- The `undici` override is removed from `package.json`, and Wrangler is pinned at 4.156.0. The Wrangler chain's `miniflare` now declares `undici` 7.30.1 itself, the version the override held, so the override had no work left.
- A `<script>` in an SVG under `web/`, at any depth, is a finding of rule 13, because the policy admits no script in an SVG. Rule 13 reads an SVG's `<style>` for the style check, as it reads a page's.
- The structured-data check reads its `application/ld+json` elements through the shared reader, so a tag written inside a comment is not read as one.
- On a wide screen the four pricing cards sit in one row, two on a tablet and one on a phone (the breaks are at 640 and 1024 CSS pixels). On a wide screen the compare table keeps its plan headers in view while the page scrolls down; on a narrow screen its table scrolls sideways inside its box and the feature names stay in view.
- Below 1024 CSS pixels the compare table scrolls inside a region no taller than the screen less its top inset, so its plan headers stay in view on a short screen. The wide card takes its width from the body, so its side margins stay even when a scrollbar is shown. The pinned header row keeps a bottom rule, and the pricing page's scrollbars are dark.
- The README names the planned open weights Kolwen Fern, a product separate from the Kolwen service. No model weights have been released.
- The incident-response plan's ask of providers now follows the GDPR Article 33(2) term, notice
  "without undue delay" with the information Kolwen needs; Kolwen's own 72 hours to the Office are
  unchanged, and 72 hours returns only if counsel reads the Office's notice as binding providers.
- The incident-response plan states the notice Kolwen gives a customer when Kolwen processes that customer's data: without undue delay and in any case within 48 hours of Kolwen knowing; where not all of it is known by then, the rest follows in phases, all of it never later than 72 hours. It is the term planned for Kolwen's own data-processing agreement and stays preliminary until counsel signs.

- `wrangler.jsonc` sets `upload_source_maps: true`, so a source map that cannot be resolved fails the upload instead of being skipped. `surface-check` holds that key at the top level of the file.
- The Dependabot auto-merge step was limited to patch and minor bumps by an allowlist. A later change in this unreleased version removed the automatic merge, so no workflow merged a Dependabot bump at that point; a later bullet in this version replaces that.

- CI installs the committed lockfile with `npm ci --ignore-scripts` on Node 24, on Linux, in a job of its own (`lockfile-install`) that `all-green` gates. The install proves that the locked packages satisfy `package.json`'s dependencies and overrides, and that each tarball npm installs matches the integrity the lock records. An optional package whose install fails is skipped, not failed, so the job does not prove that every optional package installed. It does not compare the lock's root record with `package.json`, and no install script runs.

- The secret scanner and its tests, the push gate's bare-URL remote handling, the markdownlint trigger paths and the CodeRabbit code-guidelines comment are taken from the organization canon (`TheColliery/.github`, `templates/published-code`, `d0a640ae`), except one unused binding dropped from the scanner's test file, a named divergence. The front-door test takes the canon's cases that this room's reader meets, not all of them.

- The token helpers under `tools/` accept only `GITHUB_READ_TOKEN_KOLWEN_AI` and `GITHUB_TOKEN`; the bare old name `GITHUB_READ_TOKEN` is refused, with a refusal leg in the node and PowerShell tool tests.

- A Dependabot pull request whose only change is a patch or minor bump of `wrangler` merges by itself once the checks the `main` ruleset requires have passed (`.github/workflows/dependabot-auto-merge.yml`). Every other bump waited for the maintainer until the rule above replaced it. A merge made this way starts no new workflow run, so `deploy-check` does not start from it by itself; for that reason `deploy-check` now also runs once a day.
- The draft Terms and the pricing page were reworded on how long bought credit lasts, as the owner decided on 2026-11-28; a later bullet in this version replaces that wording. The Terms passages are held pending counsel; the pricing page shows its text, marked pending counsel. The order in which credit is used and the treatment of a remainder below one cent changed with it, and the pricing page names how a refund you ask for is rounded.

- The rendered-page header and keyboard checks moved out of `scripts/rendered-check.mjs` into `scripts/lib/rendered-header.mjs`. Their behaviour is unchanged.
- Every page now has a strip of layered rock above its footer in place of a 1 px line: one shared picture, `web/footer-strata.svg`, 32 px high on windows up to 2,400 px wide, set as a CSS background, so no page's markup changed and a screen reader has nothing to announce.
- The draft Terms and the pricing page now say how long bought and promotional credit lasts, and the refund page says it for promotional credit. The draft Terms also say in which order credit is used, and what the buyer of a yearly plan gets back where a law gives it. All of it is pending legal review.
- The incident plan now asks first when an incident was noticed, and names the page or command for each first act; nine one-page cards put those first steps on paper, in English and Thai. All of it is a draft for counsel, and no drill has run.
- The draft Terms reword their passage on yearly plans in British Columbia; it is held pending legal review. The privacy notice names Microsoft 365 as the service that holds mail sent to Kolwen, and gains a passage, held pending legal review, on evidence kept during an incident or a claim.
- The subprocessors page and the trust page say what Cloudflare's terms of 15 January 2027 let it do with traffic and logs. The privacy notice gains the same passage.
- The contributing guide says which tags reach the `pypi` environment: only a `py-v*` tag, approved by the maintainer, and that Kolwen now publishes no pre-release of a package.
- The incident plan says no offline copy exists yet, names the revert on `main` after a rollback and the deletion of the Worker's schedule with its addresses, and says what the incident register holds.
- The mail policy's `mx` line named Cloudflare's mail servers, but the domain's MX record names Microsoft 365, which receives kolwen.com's mail; the policy now names the Microsoft 365 server the record names, and the documents say so. The policy stays in `testing`, and reports made on the earlier policy say nothing for `enforce`. `scripts/address-check.mjs` still asks about Email Routing rules and now says that its answer does not show whether an address receives mail.
- Cards 1, 2, 3, 5 and 9 and the matching playbooks of the incident plan now put the end of the sessions, or the check for someone still inside, before the new key; some of their steps had it the other way round, and a session still open can make itself a new key. Card 6 and its playbook now also take a computer on which something was run or opened off the network first, and only then deal with a shared secret, from another computer. All of it is a draft for counsel, and no drill has run.
- The contributing guide still said that the `npm` environment was to be made. It stands: the maintainer is its required reviewer, only tags matching `npm-v*` reach it, and since 24 December 2026 administrators cannot bypass its rules, as in `pypi`. On 25 December 2026 the DNS record that carries the mail policy's id went from `20261120T000000` to `20261225T000000`, on the owner's decision, so that senders fetch the policy whose `mx` line was corrected the day before; the policy stays in `testing`.
- The incident cards and the plan name the second device on the printed sheet as the trusted machine. They say when the second device is in doubt and that it then gets no sign-in code, keep the ways to reach providers on paper, and check sign-ins from the second device at every drill.

### Fixed

- The build of the legal pages refuses more of what could show as finished a passage that still waits for legal review.
- A status store or a mail service that does not answer no longer stops the scheduled check or keeps a visitor of `/status.json` waiting: a store call counts as refused after five seconds, a mail as not sent after ten. When a run cannot know what the owner was last told, a later run mails how the pages are, so some mails are extra. Not every outage or end of one is sure to be told. The privacy notice says when these mails are sent.
- In older browsers, the skip link now shows when it takes the keyboard focus, and the time of the last check fills in instead of the status page saying the status could not be loaded.
- The list of legal pages on `/legal` now names the subprocessors page too, in English and in Thai.
- A printed page has dark text on white, no line lies over another, and none is cut at the sheet’s edge. Two headings of the
  Thai pricing page keep their tone marks in WebKitGTK, and a very long word wraps.
- Thai tone marks stay apart from the vowel in WebKitGTK when a reader widens the letter spacing.
- Changing the language with the keyboard keeps the section you were reading, in Firefox too, and links in the main part of every page show the site's own focus ring.
- The chosen billing period on the pricing page has a thick ring beside its name, so colour is no longer the only difference; the group a screen reader announces holds the two periods and nothing else.
- With large text on a narrow screen, the footer goes to one column, so no word in it is cut in two. Its link to the other language has space around its word again.
- The status page says that it is asking for the last check result until it has an answer, and shows that the result could not be loaded only after a failure or a time limit. It tells a screen reader when the line changes, and a record with no page results, or with a result that is neither a pass nor a fail, no longer reads as a good one.
- On a narrow screen, the keyboard focus on the choice between monthly and yearly billing stays in view.
- The Thai subprocessors page said that the answers sent through Microsoft 365 are written by a person of Kolwen. It now says that a person writes them, as the English does.
- Switching language keeps your place when an address names a last short section that cannot scroll to the top; Thai words inside the English changelog are marked as Thai.
- Switching language after following an old link to a section that was folded into another now keeps your place: the other language opens at the same section.
- Every outbound call and child-process wait that the repository's deadline scanner reads now has a deadline, so a stalled request ends its check with an error instead of hanging it. The scanner reads Node's `fetch` and child-process waits in the Node scripts, and the `node --test` lines of the workflows; it does not read Python, shell steps in workflows, or `curl.exe` and `wget.exe` run by name. The known sites among those carry their deadlines in place.
- The tools witness checks the deadline of each PowerShell request in `tools/*.ps1`: `Invoke-RestMethod`, `Invoke-WebRequest`, their 5.1 aliases `irm`, `iwr`, `curl` and `wget`, and a module-qualified name each need their own `-TimeoutSec`; a splatted call is reported. A deadline plant that is expected to pass is clean only when no deadline finding is printed and the mutant exits 0, so a line that breaks the mutant's parse no longer reads as clean; a standing expected-red leg (R1) checks that an unparsable plant is refused.
- The empty `catch` blocks in the checks now say why they are empty.
- Rules 13, 16 and 17 read the bodies of comments, `<script>`, `<style>`, `<title>`, `<textarea>` and the other raw-text and RCDATA elements as text, not as markup, through one shared reader. A tag written inside one of them is no longer read as an element or a control. This closes two fail-opens: rule 17 could miss a buy control written after an `<a>` inside such a body, and rule 13 could hash the wrong body after a `<script>` or `<style>` opener inside such data. The check for plan wording, which reads visible text, now also skips comment bodies; script and style bodies were already skipped.
- The robots `noindex` check decodes numeric character references of any length in the `content` value before it looks for `noindex`, leading zeros included, so `&#110;oindex` is read as `noindex` however many zeros the reference carries.
- `scripts/post-deploy-check.mjs` sets its exit code and returns, instead of calling `process.exit()`, so output still waiting in a pipe is written before the process ends.
- Four review findings are fixed: the override watch reads a name listed in both `dependencies` and `optionalDependencies` at the optional pin, which npm resolves; the page reader no longer repeats a failed search for each later unclosed comment opener, so a page full of them finishes; the stale style-hash check is skipped when a tracked SVG under `web/` cannot be read; and the rule 11 probe tests assert exit 0 on a clean run.
- The sitemap's `lastmod` dates now say when each page's content last changed, as the sitemap protocol defines it, and a check (`scripts/sitemap-lastmod.mjs`) keeps them true: a reworded sentence in a page's title, description or main text moves its date, a footer or style change does not. `changefreq` is removed from the sitemap.
- The catalogue check now compares the review marker of each language, the words that mark a text as waiting for legal review, across the languages. Each language's own marker must stand the same number of times in every language. A misspelt marker, or the other language's marker, does not count. Before, a Thai text could lose its marker and no check named it. Every marker is in place now, and no page's text changed because of this check. A marker taken out of every language at once is not reported.
- Switching language after scrolling up from the end of a page keeps the section you scrolled to.

### Corrections

Not one of Keep a Changelog's bump-mapped section types, deliberately: this corrects the project's
own RECORD, not its software, so mapping it to a SemVer bump would be wrong. It applies this
file's stated rule—add a forward-pointing note, never edit the old text—to a claim made in a
commit body rather than to a released entry.

- **`PRIVACY.md` printed a measurement that was not true.** It said `grep -n 'main' wrangler.jsonc`
  "returns nothing". The command matches a comment line that says the site deploys on a push to
  main, so it returned a line, and did so before this sitting. The page now names the check that
  returned nothing then, `grep -nE '^[[:space:]]*"main"' wrangler.jsonc`, and states what the config
  declares, which now includes an empty `previews` block. The claim itself, that the Worker has no
  `main` entry point and so runs no code of ours, was true then. Since #96 the Worker has an entry point, `worker/index.mjs`, and the same check returns one line; the privacy page says so.

- **Two commit messages state that this repository stores its text files with CRLF line endings.
  They are wrong.** The commits are `220cc55` and `f632501`. The claim was already retracted in
  `b54cf0f`'s message, but no file in this repository carried the correction, and nobody browsing
  a repository reads commit bodies.
- **The measured truth:** reading bytes straight out of the index—`git cat-file blob` on every
  tracked path, counting `0x0D`—finds **41 text blobs, 13 binary, and zero CRLF pairs**. Not one
  tracked text file contains a carriage return. `c8bf1c5`, the commit the other two set out to
  correct, was right the first time.
- **The `.gitattributes` added in `c8bf1c5` stands, on its own reason.** It pins a convention that
  had never been declared, and its `/.githooks/** eol=lf` rule is what keeps the hooks executable
  on a POSIX box—a hook checked out with CRLF fails as a bad interpreter, which is a gate that
  is silently absent rather than loudly broken. It does not stand on "the repository was mixed",
  because that was never true.

Documentation claims that did not match the code or the record, found by an external automated
review of the repository and corrected later. The earlier text is left in git history; this is
the pointer to it.

- **`governance/policies.md` and `docs/TRUST.md` said every published claim is machine-checked.**
  The rule is universal, but `scripts/surface-check.mjs` covers a named list of failure classes
  only. Both now say so. One of the classes the earlier sentence named, the absolute-local-path
  rule, had never been able to fire; the rule is fixed and the sentence no longer overstates it.
- **`PRIVACY.md` said nothing is sold or shared "because nothing is collected"**, in the same
  document that discloses Cloudflare handling every request and Google Fonts receiving the visitor's
  IP address. The statement is now scoped to Kolwen's own systems and names the three parties.
- **`TERMS.md` stated a retention period of 90 days while `PRIVACY.md` said conversations are
  session-only.** Both, and `docs/TRUST.md`, `docs/SUPPORT-AGENT-SPEC.md` and
  `governance/retention-deletion.md`, now carry one bracketed `[N days]`: no period has been
  chosen, and none is stated as fact, and on the public privacy pages that passage waits for legal review.
- **`governance/change-management.md` said a reviewer inspects every change before it is pushed.**
  Dependabot bumps were merged by no workflow when this was written, and the item said so; a later bullet replaces that. (An earlier change in this unreleased
  version described a patch and minor auto-merge; the automatic merge was removed later in the same version.)
- **`docs/DEPLOY.md` still described unmatched paths answering 200 with the home page.** They have
  answered 404 since the 404 page shipped.
- **`docs/REPLY-LANGUAGE.md` said its scan proves no hard-coded single-language reply template
  exists.** It flags non-Latin text only; the limit is now stated. `docs/NEVER-A-CLONE.md` no longer
  copies the values of `web/ic.json`, and states which half of the battery's self-test CI can run.
- **`README.md` presented the four unreleased models in the present tense and said issues were
  welcome only after a first release**, against a `CONTRIBUTING.md` that already invites them.
- **Further corrections from the review of the above.** The README's opening sentence, the
  one-line pitch, still said the discipline goes into "a model you can actually run"; it now says
  no model has shipped. `docs/TRUST.md` said the served files are compared to what is committed
  "after every deploy": the check runs only after a push touching `web/`, `wrangler.jsonc` or the
  checker, and from CI it read the Worker's `workers.dev` address because `kolwen.com` refused
  the request, so what `kolwen.com` itself serves was not compared there. The row said both then;
  it has since changed (see the `workers_dev` bullet under Changed).
  "Nothing is retained today" is scoped to conversation content in the four documents that carried
  it, because the contact mailbox holds what a visitor sends it.
- **Two Thai summaries said less than their English, in Kolwen's favour.** The cookie interim
  position's Thai dropped one of its English promises, and the retention sentence kept "no statute
  supplies the number" while dropping that a period must be stated, recorded and enforced. Both Thai
  summaries, and the one for the retrieval basis, now carry every obligation their English carries.
  The Thai has still not been read by a native legal reviewer.
- **A correction to the correction above: the fix made the English the looser half.** Fixing the cookie interim position's Thai left its English reading wider than the Thai, and it could be read back to a different clause. The English now matches the Thai's scope; the clause stays held pending counsel. The Thai is unchanged.
- **`PRIVACY.md` cited the owner's rulings by their register id** in its draft header, in both
  languages, and in its gapped note. That published the numbering of a decision log that is not
  public. It now cites the ruling by its date. The governance documents keep their ids, and their
  index now says in one line what such an id is.
- **One interim clause in `PRIVACY.md` was phrased as a legal conclusion** while the gap it sits under reserves that characterisation to counsel. It is now phrased as Kolwen's own undertaking, in English and Thai alike. The gap and its marker are unchanged, and on the public privacy pages the clause waits for legal review.
- **A correction to the correction to `governance/policies.md`: its list of what the surface check
  fails the build on was closed ("a named list of failures only") and the check outgrew it.** The
  list named eight classes; the check has ten rules. It left out the legal-gap marker rule, which
  had been extended to `TERMS.md` in the same batch, and a new half of the IC-label rule (a
  required-text key left empty or undeclared). The sentence no longer claims to be the complete
  list: it says the script's numbered rules are, summarises the classes that guard a published
  claim, and says the script wins where the two disagree. `docs/TRUST.md` now points at the script.

### Security

- `/subscribe` refuses a form body over 4,096 bytes with a 413 answer before it parses the body. The route still answers 404 while it is switched off.
- The route list in `worker/index.mjs` records that `/subscribe` needs a rate limit and CSRF protection before it is switched on.
- The `undici` dependency was pinned to 7.30.1 by an `overrides` entry in `package.json`, while the `wrangler` pin brought in `miniflare`, which pinned `undici` 7.29.1 exactly. The override closed three advisories that `npm audit` reported for `undici` 7.0.0 to 7.30.0 (GHSA-4qv8-2p9j-2685, GHSA-f72v-6w45-q472 and GHSA-xjj6-f33q-929c), and the moderate findings on `miniflare` and `wrangler` that came through it. It came out once `miniflare`'s own pin carried 7.30.1. Nothing in the site changed: `undici` is a development dependency, and the site ships no code that uses it.
- The `ws` dependency, a development dependency that Wrangler reaches through `miniflare`, was held at 8.23.0 by a flat `"ws": "8.23.0"` entry in the `overrides` of `package.json`, while `miniflare` pinned `ws` 8.21.0 exactly. In the locked tree the override fixed GHSA-37g9-w4hg-h9qr. It came out once `miniflare` declared `ws` 8.23.1 itself. `ws` is a development dependency, and the deployed code imports nothing from it.
- A manual run of the PyPI publish workflow now always publishes to TestPyPI, as the workflow's
  own comment already said, whatever ref it starts on.
- The reply-language and rendered checks escape the text a run did not write (a reply, a page's
  language value as the browser reports it, a browser message) before it enters a report line, so a
  report line stays one line.
- The shared secret scanner's overlap check no longer grows with the square of a line's matches.
- The local test server resolves links before it checks that a path is inside its root.
- Added `references/DEEP-SCAN-TRIAGE-2026-10-28.md`, the record of the 2026-10-28 security scan.
- The publish workflows now require a release tag's commit to be on `main`, and the PyPI workflow also requires the tag object to carry the tag's name, a run started on that tag at its commit and a package `__version__` equal to the tag's version; a waiting PyPI publish is queued.

### Added

- `governance/addresses.md` lists each published e-mail address with what is owed to who writes there, and a test fails when a published address has no row.
- Draft wording on credits, chargebacks, age and pauses is added to the Terms and Privacy documents, marked as waiting
  for legal review. These passages are held, so the Terms and Privacy pages do not show them. Nothing in it is in force. The processors' page now names, marked, records that are planned and not in
  use.
- Draft words on usage, the order of use, chargebacks and the smallest pack agree in both languages, all held for legal
  review.
- The ransomware card and the plan say what to do with a machine under attack: off the network first; then left on if its files have stopped changing, powered off if they still change or the network cannot be cut. The card gives a line to look with on Windows and on Linux, and the register takes the choice. The figures in the plan come from a stand-in program on a scratch folder; no drill on a machine under a real attack has run.
- Tests hold what the status monitor checks, mails and logs, and the guards of the closed `/subscribe` route. No line of the Worker changes.
- The status page links the written notices of SEV-1 and SEV-2 incidents.
- CI checks that every built page is valid HTML: the `html-valid` job runs html-validate over `web/**/*.html` on Node 24, and `all-green` gates it.
- The rendered check measures every image at 320 px and fails an image that is wider than the page's content box at that width, so an image stays within the page width.
- A report-only coverage workflow publishes a line-coverage report on pushes to `main`, and when started by hand. It gates nothing and is not a required check.
- `governance/incident-response.md` now holds the incident-response plan and the first drill
  design, both marked preliminary until counsel signs them; no drill has run yet.
- The plan adds playbooks and drill scenarios for AI-enabled attacks, drawn from final published guidance only; it marks the rows that a newer ISO standard on AI security threats may change, and it stays preliminary.
- The incident-response plan adds a ransomware and destructive-event playbook, the backup copy rule and the separation of the backup plane, a backup inventory and recovery catalog with retention set against erasure, a timed restore drill, an out-of-band channel plan, and a preliminary reading of an encrypted-then-restored store; all of it stays preliminary until counsel signs.
- The plan asks for two factors on every backup-plane administrator, adds the severity assessment and a clean-data check to the exemption file for restored data, and records that ISO/IEC 27090 is bought when a real-world AI attack needs tracing against it, with MITRE ATLAS and OWASP carrying the patterns until then; all of it stays preliminary until counsel signs. Preview builds bind the status record to a separate namespace, so a preview never reads or writes production's record.
- The home page shows four small decorative icons: beside the main heading, at the start of the "in development" line in place of its dot, at the "Official channels" heading and at the impersonator warning. They are inline SVG, hidden from screen readers and coloured by two class rules with no inline style; the content security policy changes only in the hash of the home page's style block.
- An hourly workflow probes the public pages, a missing path and `/status.json` from GitHub's runners, and records each answer (time, URL, status or error class, latency) in the repository's public run history. It records no request content and computes no uptime figure; a down page is recorded, not failed.
- The incident-response plan adds a playbook for a tampered build of Kolwen's own product reaching users, with the Cyber Resilience Act's reporting clocks marked for counsel, and the access-control record states the CI rules for jobs that hold a publish credential and the plan for customer keys; the playbook stays preliminary until counsel signs.
- Health checks of the site's sitemap pages every 15 minutes, with alert mail to the maintainer
  that stays switched off until a verified address is set; visitor requests are not logged.
- `web/status.html`, a status page that shows the last health check of the sitemap pages, read
  from `/status.json`. It is generated from `web-src/pages/status.html` like the other site pages,
  and it is not yet announced: it has no link and is not in the sitemap. Until a
  state store is bound it says that no stored check result is available yet. Its reading is part of the one inline
  page script that every page carries, guarded so that only a page with `data-status` runs it.
- The status record is bound to a Workers KV namespace, so `/status.json` serves the last stored
  check after the first scheduled run; alert mail stays switched off.
- `governance/CROSSWALK.md`, the same controls mapped once to NIST SP 800-53 Rev. 5, SOC 2 and
  ISO/IEC 27017, 27018 and 27701, as read so far; FedRAMP's pages were consulted and its baselines
  are reached through the NIST families, not mapped; with what was and was not read.
- The crosswalk now names the SOC 2 criteria each control maps to, by number with a short label
  in our words, read from the full 2017 criteria text with the 2022 revised points of focus; the
  criteria's own text is not reproduced.
- The 404 page and the home page carry their decorative bands, `web/band-404.svg` and `web/band-home.svg`, each an image with an empty `alt`, which is the decorative form: the catalogue check exempts only an empty `alt`, and surface-check rule 7 declares both files as shipped assets by name. The `<style>` inside each shipped SVG is admitted to the Content-Security-Policy by hash as well, the way a page's inline style is: `legal-pages.mjs --write` sets that hash in `web/_headers`, and surface-check rule 13 recomputes it and fails a missing or stale one, so a browser that applies the policy to the SVG does not refuse its style.
- The layout of every page is now written as tokens, in one place, and checked in a real browser. `scripts/lib/layout-tokens.mjs` is the one table: the type scale in `rem`; the sizes that adapt (the page title, the display size, the table cell) as `clamp()` with `rem` bounds and a `rem` term in the preferred value, never viewport units alone (WCAG 2.2 SC 1.4.4, failure F94); the spacing; the gutters as `max(<minimum>, env(safe-area-inset-*))`, with `viewport-fit=cover` in the viewport meta of all seven pages; the container widths as maximums, never widths; and the line heights. It is emitted into the style block of every page as a shared block, the way the header and footer rules are, so nothing else on the site writes a size twice. The name rule is one line: a token at the path `font.size.1` is the custom property `--kw-font-size-1`, and the colour names the pages already used (`--bg`, `--txt`) are kept. Every number is the house's own: no standard sets a type scale, a container width, a side margin or a breakpoint, and WCAG fixes only two bones, text that is never sized by viewport units alone and reflow at 320 CSS px (SC 1.4.10). This is not a design-token file in a published format: none exists yet and nothing here assumes one. Stated limits: the `@media` breakpoints cannot use a variable and stay in px, and so do borders, radii and the minimum sizes of tap targets (SC 2.5.8 is in CSS px). Two checks hold it. Surface-check rule 21 refuses a font size that is not `rem` or a `clamp()`/`calc()` with a `rem` term (a px, pt, em or % size, a viewport unit without a `rem` term, a `font` shorthand with one), and a viewport meta that is not the formula's or that blocks zoom. A new CI job, `rendered`, opens every page in both languages in a real headless browser and fails if the page scrolls sideways at 320 px, if text at 200% is cut or lost, or if the browser reports a Content-Security-Policy violation under the real headers (a message about the Permissions-Policy header is printed as a `NOTE` line and never fails the run); `node scripts/rendered-check.mjs` runs it locally: on Linux and macOS it finds Chrome, Chromium or Edge by itself (a path in `KOLWEN_BROWSER` first, if one is set); on Windows it never starts a Windows browser and runs the headless shell inside WSL instead, through the `wsl.exe` in the System32 folder of the system folder that `%windir%` (else `%SystemRoot%`, else `C:\Windows`) names, with no variable of its own for naming another program (the environment is the person's own, so a `windir` pointed at another folder starts what is there: the check defends against a mistaken name, not against the account that runs it), the pages reaching it over the DevTools channel with the headers of the `/*` rule of `web/_headers`; with no browser route on the machine it prints `NOT RUN HERE` and exits 3, which is not a pass, and in CI it fails. A page that asks for a resource by host name fails as a `resources` finding, because the browser resolves no host name. On the native route the run reuses one browser profile (`KOLWEN_BROWSER_PROFILE`, else `kolwen-browser-profile` in the user's own cache folder, private to the user) and never deletes it; on the WSL route each run's profile is made inside the distro and removed by the script. The run measures each page and language in a browser context of its own, off the record and disposed afterwards, so nothing is cleared browser-wide and nothing stays in the profile; the browser is started with no way to resolve a host name and with Edge's implicit sign-in off, and after every run a cookie from outside 127.0.0.1 in any jar fails the run (names and domains only are printed). Earlier versions of the rendered check left browser profiles in which headless Edge had signed the computer's Microsoft account in by itself; such leftover `kolwen-browser-*` folders may hold sign-in cookies and should be deleted (a delete is not promised to succeed). Each check has a defect planted in a copy of `web/` that the real browser must find (`scripts/rendered-check.test.mjs`, `scripts/type-lint.test.mjs`). Two things are visible. The first check found a real breach: at 320 px the pricing page's plan table scrolled sideways (337 px of content in 320), in English and in Thai, so below 360 px its cells now have 4 px less padding on the right. And the sizes that adapt now move over a 20 px band of viewport width, from 420 to 440 px, instead of one step at 420 px, so inside that band a page differs from before by a few pixels of height. Everywhere else the pages are pixel-identical to before: 308 screenshots (every page, both languages, dark and light scheme, 11 widths) compared with the pages as they were, 304 identical, and the four that differ are the pricing page at 320 px.
- The pages whose job is to be read from top to bottom now take a reading theme, chosen by the page's job and never from a list. Every page declares its job on `<html>`: `data-job="prose"` for a page whose main content is prose read top to bottom, `data-job="default"` for a page of cards, buttons or figures to choose from. Today the terms, privacy, refund and changelog pages are prose and the home, pricing and not-found pages are default; the generator refuses a page that declares no job, and surface-check rule 21 checks that every page does and that a prose page also says it supports both colour schemes and carries a `theme-color` for each. The theme is a variant of the same tokens: a solid ground with no gradient, light or dark by the visitor's device (`prefers-color-scheme`), no toggle, the same header, footer, fonts and accent. Each scheme is measured on its own against WCAG 2.2 SC 1.4.3 and 1.4.11, in two places: surface-check rule 22 computes every text and ground pair of the palette in both schemes (floor 4.5:1 for text, 3:1 for a graphic or the border of a control), and the rendered check reads the colours a browser actually computes on every text element of the four pages, in both languages and both schemes, with translucent colours composited over what lies beneath. The worst text on those pages is 6.82:1 in the light scheme and 6.71:1 in the dark one. The line height is 1.65 for Thai text and 1.5 or more for Latin text, read from the computed styles (Latin measures 1.5 to 1.6, Thai exactly 1.65). On the prose pages only, four things are visible: the ground and the light or dark scheme; body text of 18 px (it was 14.5 px) in a text column of 33em of it (594 px), narrowed from 45rem (49.7 em of the 14.5 px text it then held), because the wider column does not meet the 80-character limit the rendered check holds the pages to (with the old width put back, the check fails all four pages), with the draft banner following the body size and the longest Latin line 78 characters; the headings above the body text, one step each on a ladder of 18, 21, 24 and 30 px (body 18, the third-level heading 21, the second-level heading 24 and the page title 30), which are four steps of the traditional typefounders' size series, a convention of the printing trade and not a standard, set as fixed sizes, so the title is no longer fluid on these pages and stays 30 px at any width, above the second-level heading; and the dark scheme's language-switch border, lightened because it measured 2.97:1 against its ground and now measures 5.77:1. The home, pricing and not-found pages are pixel-identical to before, and keep their own title size. SC 1.4.8 (visual presentation) is a target the theme holds itself to, never a claim that it is met: the rendered check fails a prose page with a Latin line over 80 characters, and for Thai, which sets no spaces between words, the line length is measured and recorded (the column's width in em, and the longest Thai line, 62 to 81 characters on the four pages) and never judged against the Latin number.
- The pricing page's plan comparison table now scrolls inside its own region when it is wider than the screen, so the page itself never scrolls sideways at 320 px (WCAG 2.2 SC 1.4.10, whose Note 2 names data tables among the content that may need two-dimensional layout; each cell still reflows). Measured at 320 px, the table needs about 276 to 290 px, depending on how the browser hints fonts, against 238 px of card content. The region is named from the table's heading and takes keyboard focus, so a keyboard can scroll it, and it has the site's own focus ring; there is one in each language.
- Each page now belongs to a group in `web-src/seams.json`, so that a group of pages can later be given a host of its own by a redirect change; nothing moves and nothing visible changes: every page is still served from kolwen.com, and `web/_headers` gains three comment lines and no header. Today there is one group, the company site (the seven pages: home, pricing, the three legal pages, the changelog and the 404 page), served by one Worker, which the map calls its zone (one publish root, one headers file). Surface-check rule 20 holds the map against the files, with a planted defect for each check in `scripts/domain-seams.test.mjs`: every served page belongs to exactly one group, and a page outside every group or in two fails; every page links the one terms and privacy pages at kolwen.com, and no other file holds a paragraph of 12 words or more of those legal texts, except the text of the generator that renders them (`scripts/lib/legal-page-text.mjs`, named in the map); each path matches exactly one Content-Security-Policy rule, because Cloudflare joins the values of two matching rules, so a second zone would have its own headers file; nothing shipped sets a cookie (the check finds a write with a comment between the property and the operator, an update operator (`++` or `--`), a destructuring target, and a for-of or for-in target, which may have a comment or closing delimiters before `of` or `in`; a line end of CR, U+2028 or U+2029 ends a `//` comment, and the property or key may be spelled with an escape) and no cookie carries a `Domain` attribute; no catalogue key names a host or a domain; and a test fails any tracked file that names another host of the brand than the one the project holds, apart from the Worker's own production alias and the three files that list look-alike names only as negatives to refuse, each exemption ending at a host boundary, so a name that only starts with an approved host is still caught, and the guard reads a host as a browser does, so fullwidth letters and full stops, ideographic full stops, a soft hyphen or zero-width character, and a percent-encoded dot (`%2E`) do not hide one. The check reads the markup and the text of shipped files, so its stated limits are in the header of `scripts/lib/domain-seams.mjs` (a reworded or translated copy of a legal paragraph, a cookie built at run time from pieces, one reached through a `with` statement or a computed key, and a destructuring or loop target that is wrapped in parentheses or followed by an item holding `=` or `;`, are not seen).
- Every script that runs itself when it is started now does so through the one entry guard, `scripts/lib/entry-guard.mjs`, which compares real paths, so a run through a junction or a symlink does what a direct run does and an import runs nothing; `decap-battery` and `reply-language-check` start through it too. A test refuses the ways a script can ask whether it is the main module that a text scan can read (`import.meta.main`, `import.meta.filename`, a method of `import.meta.url` or a compare on it, directly or through `fileURLToPath`, and any use of `process.argv` other than an argument: `argv[2]` onward, `slice(2` onward when nothing but a comma or the closing bracket follows the number, `length`, `includes` or `indexOf` of one whole quoted string (a name could be the script's own path, so a name is refused), or a destructuring that skips the first two places) and fails when a script that starts itself is not on its list. The scan is `scripts/lib/entry-scan.mjs`. It reads text, so a name built at run time, an alias of the whole `process` object, `eval`, a compare through `new URL(import.meta.url)`, and a comment marker inside a string (the scan reads it as a comment: a `//` cuts the rest of that line from the scan, and a `/*` cuts everything up to the next `*/` on any later line, a guard in that span included) are not seen.
- The cookie-write check also reads three more spellings of a string key. A key may spell each letter of `cookie` as an identity escape (a backslash before the letter) or carry a line continuation (a backslash and a line break, which yields nothing) between the letters or at either end of the key, and in a classic inline script, which is sloppy mode, each letter may be a three-digit octal escape; such a key now counts as a cookie write, as the spellings with `\x` and `\u` already did. The check is also bounded on block comments that never close: before the patterns run, one pass sums, over every `/*`, its distance to the next `*/` (or to the end of the text), and a text whose sum is more than 16 times its length and more than 5,000,000 characters is not read and is a finding that says so, to be answered by closing the comments or splitting the file. A real file has each opener near its own end marker, so it stays far under that. The stated limit: a text that is mostly one comment holding thousands of openers is refused too.
- The privacy page can now name the data controller from one place, `legal/controller.json`: a record of a schema number and a name, with the name empty until it is given. `PRIVACY.md` takes a slot for the name and the build puts the name in there and in no other place. The build refuses the slot in `PRIVACY.md` while the name is empty, so no page ships with a placeholder; refuses the slot in any other source (`TERMS.md`, the Thai clause file, `CHANGELOG.md`), in a site template and in a catalogue string, whether the record holds a name or not; and refuses a name that is not plain text of one line (letters, marks, digits, a space, the right single quotation mark (U+2019) and `. , ' ( ) -`, at most 120 characters). A token in `PRIVACY.md` that reads as the slot once its case and white space are folded, but is not the exact slot, is a misspelt slot: the build fails and names the token (at most five are named), with a name in the record or without one, instead of holding the passage as an unset placeholder. This is the mechanism only: the slot is not placed in `PRIVACY.md` yet, so no page shows a name today.
- The rendered check on the WSL route can now be run once with another font hinting, to watch the slack of the pricing page's plan table the way a Linux visitor's browser may draw the text. `KOLWEN_FONT_HINTING` is `none`, `slight`, `medium` or `full`; unset or empty is `none`, which is what the route used before and keeps the layout repeatable. A Windows variable reaches a process in WSL only when `WSLENV` names it, so the check adds the knob to `WSLENV` when it is set (an existing `WSLENV` is kept, and nothing is touched when the knob is unset). A value outside the four is refused before the browser starts, and the script passes nothing else to the browser's `--font-render-hinting`. The pass line names the hinting the script reported using, not the one asked for: `rendered-check passed: ... in WSL <distro>, font hinting <value>`. Measured with it, the plan table needs about 276 px at 320 px with no hinting and about 290 px with medium or full hinting.
- The profile lock of the native route now listens on a port from 16384 to 32767; it was 49152 to 65535. A listener cannot take a port that an outgoing connection owns, and the ports systems hand to outgoing connections by default are 32768 to 60999 on Linux and 49152 to 65535 on Windows and macOS, so the old range could be refused for no program at all (the check's own DevTools connection will do) and the message then blamed a program that is not this check. The new range lies under every default client range. A system whose client range was configured wider can still hand the lock's port to a client, and a system that keeps reserved ranges refuses the bind with `EACCES`, which is reported as such.
- The strings of the home, pricing and not-found pages now live in a language catalogue, and all three pages are generated like the other four. `web-src/i18n/en.json` and `web-src/i18n/th.json` hold 122 keys each, keyed by page (`home`, `pricing`, `notfound`) plus one `shared` group for the header, the footer and the names that do not translate; `web-src/pages/home.html`, `pricing.html` and `notfound.html` are the templates; and `node scripts/legal-pages.mjs --write` renders the three pages through the one renderer that already renders the legal pages, from the catalogue it is given (the header and the footers read the same messages as the slots), so no page of the site has a part that is kept by hand. The check refuses what would let a string slip out of the catalogue or a catalogue value out of its place. A visible string in a template that is not a catalogue slot is refused: a paragraph; an `aria-label`, `title`, `alt` or `placeholder`; `aria-roledescription`, `aria-valuetext` and `aria-placeholder`; the value of a button input or of a text field (every input except hidden, checkbox, radio, range, color, file and image); the label of an option, optgroup or track; the meta description, the application name and the social metas; the page title; a CSS `content` string in a style block or a style attribute; a structured-data value, including a JSON-LD `@value` or `@comment`; and text inside a `noscript`, read as a visitor without script reads it. So is an executable `script` element, an inline event handler or a `javascript:` URL (in `href`, `src`, `action`, `formaction`, `xlink:href` or the `data` of an object, read as a browser reads it: character references decoded, tabs, line breaks and leading spaces dropped, and a reference the check cannot read is itself a finding), a `srcdoc` attribute, a meta refresh to a `javascript:` URL (its `http-equiv` is read as a browser reads it: character references decoded, then matched without regard to case and without trimming), or a `data:` document in an `iframe`, `frame`, `embed` or `object`, in a template: the page script comes in whole as one slot, so nothing a script writes can be a string outside the catalogue. Each kind of slot has its one place: a text slot in a text node, an attribute slot in an attribute value, a JSON slot only inside a JSON string of the structured data (JSON ends an attribute at its first quote, and an attribute escape writes entities into JSON that no script decodes); a text slot in any attribute, a slot in an attribute name, and a catalogue value in a style block or in a data block that is not structured data are refused; an attribute slot is refused in a text node and in a `style` attribute (the message says to remove the slot, or to put the CSS the build owns in a `<style>` block), a slot of any kind is refused between the strings of structured data, a block or raw slot is refused inside any attribute value, on one line or several, and inside an open `<title>` or `<textarea>`, and the build's own block and raw slots must stand alone on a line (the one other form is a slot that is the whole body of a `<style>` element). The structured-data type is compared without regard to case. Also refused: a key present in one language and missing in the other (both directions), a catalogue file whose name is not a valid BCP 47 tag (`th`, not `th-Thai`), a BOM or a split sara am, two slots or a slot beside literal text (joined fragments), a key no page uses, and any space or invisible character before the Thai repetition mark ๆ other than the one no-break space. A catalogue value placed in the structured data cannot close its JSON block: the slot writes `<`, `>`, `&` and the two Unicode line separators as escapes. The home and 404 pages render byte for byte as before; the pricing page changes in five lines, where the plain space before ๆ in the Thai "coming soon" text is now a no-break space. Surface-check rule 4 refuses every space separator (Unicode category Zs, the no-break space included), every line and paragraph separator (Zl and Zp), every default-ignorable code point (the zero-width characters, the soft hyphen, the byte order mark and the rest of that class) and the braille pattern blank U+2800 in a published file, and in a page it decodes the character references first, so `&#8239;`, `&shy;` and `&ZeroWidthSpace;` are found as the characters they make, while a no-break space written as a reference (`&nbsp;`, `&#160;` and `&#xA0;`) is refused outright, read where a browser decodes it: with or without the closing semicolon in text, in a title and in a textarea, and in an attribute value only where a browser decodes it (a legacy name followed by a letter, a digit or `=` is not), never in a comment or in the body of a script or a style, and a named reference is read by its exact case, so `&NBSP;` is none; it lets three things stand: the plain space, the one no-break space immediately before ๆ, and the emoji presentation selectors U+FE0E and U+FE0F. In a Markdown file it reads the terminated character references outside code (fenced blocks, inline code spans and comments are skipped), as GitHub's renderer decodes them, reading the text left to right so that a backslash escape is honoured (an escaped backtick opens no code span, and an escaped ampersand starts no reference). That set includes characters some scripts need (the ideographic space in Japanese typography, the left-to-right and right-to-left marks in Arabic and Hebrew, the zero-width non-joiner in Persian and Hindi), so a catalogue that takes such a language names its exception in rule 4, in the same change as the language. The catalogue is the home of those strings only: each template still holds one document per language, so a third catalogue file is checked but no page is generated from it yet.
- CI now measures each page's cold-load transfer size and request count (`node scripts/page-weight.mjs`, with its test in the `node --test` list) against the latest HTTP Archive Web Almanac median home page: the 2025 edition's Page Weight chapter, which says "The median home page in 2025 was 2.86 MB on desktop and 2.56 MB on mobile" and "The median desktop home page makes 80 requests while its mobile counterpart makes 75"; the check uses the mobile figures, 2.56 MB read as 2,560,000 bytes and 75 requests. A page at or below the median passes; a page above it passes with a note; a page above twice the median (5,120,000 bytes or 150 requests) fails, unless it is listed as a named divergence that states the floor it is at and what was tried (the list is empty, and an entry that lacks either of the two is itself a failure; a divergence on one measure excuses only that measure). The count is the page's HTML plus every file of this site it loads (the stylesheet, the icons, and each font file whose range covers a character the page shows), with text compressed by Brotli as a stand-in for the edge's own level, and fonts and images as their bytes. It does not count the Cloudflare Web Analytics beacon, a script the edge adds from outside this repository, or anything else the edge adds. Today's pages are 4.4% to 5.1% of the median in bytes (404 113,802 bytes, changelog 131,050 before this entry was written, home 116,594, pricing 119,781, privacy 118,608, refund 117,359, terms 119,876) and 10.7% to 14.7% in requests (8 for the 404 page, 11 for the others). The Almanac sentence does not say whether its bytes are transfer sizes or what unit "MB" is; the check compares against it as written and does not claim more.
- The fonts are cut to what the site shows, renamed, and cached for a year; this replaces the description of the typefaces in the entry below, whose files, weights and names are no longer the ones served. Each file now keeps only the glyphs the seven pages render plus a stated baseline: the whole Thai range, printable ASCII, the house punctuation (the dashes, the curly quotes, ©, ·, ×, no-break space) and the Thai shaping characters, which is 196 code points in each KW Sans Thai file and 105 in each KW Mono file. The layout features a browser applies without being asked and the hinting are kept. The six files together go from 198,128 bytes to 109,268 (44.8% less): KW Sans Thai 400, 500, 600 and 700 are 22,084, 22,800, 23,028 and 22,344 bytes, KW Mono 400 and 500 are 9,476 and 9,536. The families are named KW Sans Thai and KW Mono, not IBM Plex Sans Thai and IBM Plex Mono, because IBM reserves the name "Plex" for its unmodified fonts (SIL Open Font License 1.1, condition 3) and a cut file is a modified version; the copyright, trademark and licence records inside each file remain IBM's, and the licence text stays beside the files. Each file is served under a name that carries the first ten hex digits of the SHA-256 of its bytes (for example `kw-sans-thai-400.7a93a32da9.woff2`) with `Cache-Control: public, max-age=31536000, immutable`, so a browser keeps it for a year and a new cut arrives under a new name; `fonts.css`, which names the files and which every page links, keeps the default and is revalidated. A browser's copy of a font file is its ordinary cache: it holds the file and nothing about the visitor. The surface check holds the shape (rule 7 names the six files, rule 13b their use) and new tests fail a page that renders a character the cut files lack, a name that no longer matches its bytes, or a font rule that loses the long cache; `node scripts/font-subset.mjs` re-makes the cut and `node scripts/post-deploy-check.mjs` reads the served header on a font file.
- The site now serves its own typefaces: IBM Plex Sans Thai (400, 500, 600, 700, complete files carrying Thai and Latin) and IBM Plex Mono (400 and 500, a Latin-1 subset) are under `web/fonts/` with their licence text beside them, one manifest stylesheet, `web/fonts/fonts.css`, is linked by every page, and the Content-Security-Policy allows fonts from `'self'` alone, with Google's two hosts gone. A page no longer asks Google for anything, so `PRIVACY.md` no longer says Google Fonts receives the visitor's IP address, and its count of outside parties that handle data is now two, Cloudflare and the contact mailbox (a draft awaiting counsel, as before). The surface check holds the new shape: the font files are declared by name (rule 7), `font-src` must be `'self'` alone (rule 13), and every `url()` of a tracked stylesheet must be a declared file of this site (rule 13b). The pages are heavier by the font files.
- A header on every page (the Kolwen mark linking home, Pricing, and the Thai/English switch, which replaces the fixed language bar) and the footer as a full-width zone of its own, outside the page column, headed by the Kolwen name: 2 columns on a narrow viewport, 3 from 640px, 5 from 1024px, with the switch in its bottom bar beside the copyright. Contact now lists Email, Support, Report abuse and Appeals as well as Security, and Code lists llms.txt. A reserved registration line prints nothing until a registration number is set. The header, the footer, their rules, the rules for a reader without script and the page script are shared blocks, written once in `scripts/lib/legal-render.mjs` and put into every page by `node scripts/legal-pages.mjs --write`, which also keeps the `script-src` hash in `web/_headers`. The page script finds the language switches by a `data-lang-set` attribute and still stores one key, `kolwen-lang`, in the browser; rule 17 of the surface check lets that attribute through as the one non-disabled button. The not-found page now shows one language at a time when script runs. `node scripts/address-check.mjs`, run by hand, checks that every published `@kolwen.com` address has an enabled Email Routing rule.
- The shared blocks (a header slot, empty today; the footer of each language; the footer CSS) are written once in `scripts/lib/legal-render.mjs`, and `node scripts/legal-pages.mjs --write` puts them into all seven pages between fixed markers and updates the matching `style-src` hashes in `web/_headers`, so one edit reaches every page in one run and a footer CSS change needs no hand-typed hash. `--write` refuses a page whose marker pairs overlap, nest or stand out of order, and never edits a `style-src-elem` directive. `--check` stays the CI gate: it fails on a differing block, a marker that is missing, doubled or out of order, pairs that overlap or nest, a stale hash, or a `style-src-elem` that lacks one. The script's header is the list of record.
- `README.md`: a CodeRabbit pull-request reviews badge under the tagline, in the organisation's standard form for this repository.
- `PRIVACY.md`: a conditional "Worker logs" paragraph. Today the Worker runs no code of ours and logs nothing; when it does and Workers Logs is switched on (Cloudflare's default for a new Worker), Cloudflare Workers Logs will record each request, kept 3 days on the Workers plan without a monthly charge and 7 days on the paid plan until 30 November 2026; from 1 December 2026 the page names Observability pricing and no retention per plan (Cloudflare documentation, read 2026-10-17). Whether a log line holds the IP address or headers is a pending line to measure when the Worker ships.
- `TERMS.md`: a "Price changes" section (draft, held pending counsel under the pending-legal-review marker). Its terms are not shown on the public pages.
- `/changelog`: a page rendered from this file by `scripts/legal-pages.mjs`, every passage shown as written (nothing here waits for counsel, so no
  passage is held), in the site's own shell with the English and Thai chrome. `node scripts/legal-pages.mjs --check` fails in CI when the page is not
  the render of this file, so a change to the changelog without a re-render cannot merge. The page is in `web/sitemap.xml` and `web/llms.txt`, and
  surface-check reads it like every page; the few passages that quote a claim the repository withdrew are pinned by a fingerprint of their text, so a new occurrence of such a claim on the page fails the gate.
- One footer on every page of the site: Home; Pricing and Changelog; Terms, Privacy and Refunds; GitHub, Hugging Face, npm and llms.txt; Email, Support, Report abuse, Appeals and Security
  (the zone's `/.well-known/security.txt`), in English and Thai. It is written once in `scripts/lib/legal-render.mjs`, the generated pages take it from
  there (the home, pricing and not-found pages take it through their templates), and `--check` fails when a page holds a footer that differs from it byte for byte, or
  lacks the footer rules in its own style block. The page-specific note about the stored language choice and the fonts moves just below the footer.
- `/llms.txt`: a short plain-text guide for language models in the llmstxt.org shape. It says Kolwen is in development and nothing can be bought, and
  lists the six pages with one line each that repeats only what the page says. It is not in `web/sitemap.xml`.
- `/pricing`: the plans as four cards (Lite, Standard, Premium, Exclusive) with a monthly or yearly switch that needs no script, a comparison
  table and four questions, in English and Thai. The yearly price is ten times the monthly price, so two months are not charged, and the
  page shows the calculation beside it; the dates and conditions of that offer are a pending line. Every plan is worded as what it will include,
  every buy button stays disabled, and no quota amount or competitor price is shown. The Subscription paragraph no longer says a refund
  deducts the days used: that rule is a pending line until counsel signs it.
- `/terms`, `/privacy` and `/refund`: three draft pages, English and Thai, rendered from `TERMS.md`, `PRIVACY.md` and `legal/thai-7day-clause.md` by
  `scripts/legal-pages.mjs`. Every passage of a source is either shown as written or replaced by one pending line (a passage that carries a
  counsel-pending marker or an unset placeholder, or is on the tracked hold list `scripts/lib/legal-holds.json`), and none is dropped. Each page
  opens with a banner saying it is a draft, not in force, with nothing for sale. The refund page states the 14-day refund of an unredeemed key and
  points at Paddle, the merchant of record, and its standard refund policy; the rules for days used and for credits stay pending lines. The pages sell
  nothing and carry no payment script. `node scripts/legal-pages.mjs --check` (a CI step, with `scripts/legal-pages.test.mjs`) fails when a committed
  page differs from the render of its sources. The pricing page shares the legal pages' style block, so the five carry one CSP hash. Footer links to
  the three pages sit on the home, pricing and not-found pages, and the pages are in `web/sitemap.xml`.
- `TERMS.md`: the 90-calendar-day case ceiling counts only Kolwen's own days and pauses while the customer's answer window and appeal-filing window are open, in English and Thai; the open question to counsel on a missed Kolwen deadline during an appeal is named in the enforcement marker.
- The enforcement process in `TERMS.md` now covers a customer who does not answer: when the 14 business days close with
  no answer, Kolwen still decides in writing within 7 business days, on the evidence it holds, and the appeal right is
  unchanged. An upheld decision also keeps the account suspended, and the key's clock stopped, through the 30-business-day
  appeal window and any appeal; when the contract ends after that, and what is refunded then, is held pending counsel, and
  a successful appeal restores the account and the key in full. The Thai version says the same,
  and the missed-deadline paragraph reads consistently with both. Still under the pending-legal-review marker.
- `legal/`: the switch for the Thai 7-day cancellation clause. `legal/legal-state.json` records the seller type and the
  dates on which a legal trigger was met (incorporation, direct-marketing registration, or annual revenue above
  1,800,000 baht), and only that: its keys and values are fixed to null or a calendar date, so a registration number,
  a tax identification number, a revenue figure or any owner identifier cannot be stored in this public repository.
  The clause text (English and Thai) is `legal/thai-7day-clause.md`. `TERMS.md` holds one marked block that is empty
  while no trigger has been met and holds the dated clause once one has; `node scripts/legal-state.mjs --write` renders
  it and is the only way to flip the clause, and `node scripts/legal-state.mjs` (or rule 19 of the surface check)
  refuses a `TERMS.md` that disagrees with the record. Its tests run in CI. The revenue trigger is written as a design
  in `legal/README.md`; no billing system measures it yet. The record ships inactive, so the clause is absent from
  `TERMS.md` today.
- The enforcement process in `TERMS.md` now has its numbers, in English and in a new Thai version: 14 business days to answer
  a notice, a written decision 7 business days after the answer, 30 business days to file the one appeal through the
  appeals role address, an answer within 14 business days, the key's clock stopped for the whole case, a ceiling of 90
  calendar days from the notice, and a missed deadline on Kolwen's side lifting the suspension. The term "business day" is defined in the draft, held pending counsel. The Thai
  7-day clause (kept in `legal/`, see below) names the support role address as its cancellation channel. All of it stays under the pending-legal-review
  marker and unlinked.
- The open-weights plan is now written in the future tense in `README.md`, `LICENSE`, `py/LICENSE` and `SECURITY.md`:
  planned, not released, no release date set, nothing on sale, each release to carry its own license, and no claim about
  the model's quality or performance. The free-weights-first intent stays; nothing was removed. No test or gate held the
  old wording.
- The pricing page is now `/pricing` (`web/pricing.html`), and `/plans`, `/plans/` and `/plans.html` answer a 301
  to it from the new `web/_redirects`, because the old address is the one given to the payment provider. The sitemap
  lists `/pricing`. Rule 18 of `scripts/surface-check.mjs` holds the redirect file (valid lines, same-site destinations that are
  shipped pages, no page hidden behind a redirect, no chain, no sitemap URL that redirects), and `scripts/post-deploy-check.mjs` probes each
  redirect on the deployed origin without following it. The legal paths wait for their text; none is written or
  redirected here.
- The production `/plans` page gains a "Ways to buy" card (English and Thai) for the three product shapes, none of
  them on sale: a subscription, a time key and usage credits, with the key limits and refund lines, labelled as a
  draft pending legal review, and the plan capacity ratios against Standard (0.4x, 1x, 5x, 10x; no quota amount is
  shown). The page's own style block changed, so its CSP style hash was updated.
- The secret scanner library is re-copied from its source (the copy set is kept identical across the repos). The re-copy changes its comments only; what the scanner catches and refuses is unchanged.
- `TERMS.md` (still a draft, not linked from the site) now carries the signed commercial terms, each marked
  `[pending legal review]` where counsel decides: the age rule (18, or the local consent age if higher, a neutral
  confirmation, no identity image kept); outputs owned by the user, with "if any" and "similar outputs" wording and
  training only on opt-in; Thai law and courts with consumer rights preserved; refunds (an unredeemed key in full within 14 days);
  a refund of the unused
  part when Kolwen ends the contract without cause; 30 days' notice of a change by email and banner; and the key
  limits (2 per order, 4 per account per sale window or rolling 30 days, stacking to a 36-month ceiling, an unredeemed
  key expiring at 12 months, non-transferable and bound to the account on activation). The acceptable-use list and the
  end-user licence for any downloadable software are named as open and not written. The acceptable-use and licence
  terms are named by section headings inside `TERMS.md` ("Acceptable use and how it is enforced", "Keys, subscriptions and
  credits", "Limits on keys"), not by separate files, because the surface check's legal-gap rule reads only `PRIVACY.md` and
  `TERMS.md`.
- `TERMS.md` also carries the enforcement process for a customer's fault as due process (notice, suspension rather
  than termination, a window to answer, a written decision, one appeal to a human, a register of cases). The Thai 7-day cancellation right is
  written in both languages in `legal/thai-7day-clause.md`, outside `TERMS.md`; it appears in `TERMS.md` only when
  `legal/legal-state.json` says a trigger has been met (see the `legal/` bullet below). The refunds above are draft terms and
  were never in force.
- `PRIVACY.md` names Cloudflare Web Analytics (aggregate statistics only: page, referrer, country, browser; no one
  identified; counts run low behind an ad-blocker) and adds a short Age section. Its sentence about an injected
  bot-detection script is replaced, because the zone's JavaScript Detections were switched off on 2026-10-07 and a
  curl check on 2026-10-08 finds no such script and no `Set-Cookie` header.
- A production `/plans` page (`web/plans.html`, English with a Thai twin), listed in `web/sitemap.xml`, so
  it is indexable like the home page: no `noindex`, no preview banner. It shows four plans (Lite, Standard,
  Premium, Exclusive) with static US prices, monthly and yearly, and the formula the prices follow. The buy
  control on every row is a disabled "Coming soon" button: no link, no form, no payment script and no
  checkout code. The home page does not link to it yet. The CSP gains one style hash for the page's own
  `<style>` block; its inline script is byte-identical to the home page's and reuses that hash.
- Rule 17 of `scripts/surface-check.mjs`, on the web pages. No page, preview or production, may name a Free
  plan or a free tier, in English or Thai. A production page may carry no live buy control (a button
  that is not disabled, a form, a link that reads as buy), no Paddle script and no checkout URL. Each clause
  was proven red-first and by a mutant on a throwaway copy, and each stated limit is in the code; the script
  is the list of record.
- Two more rules in `scripts/surface-check.mjs`, both about the web pages. Rule 15 fails any tracked
  `web/` page, preview pages included, that says "no trackers" (any case, wrapped lines included) or its Thai
  twin, because the site runs Cloudflare Web Analytics; it stays until counsel's analytics wording lands. Rule 16
  reads the production pages only (every tracked page except a small exempt set that is empty today) and fails a
  page that carries a robots `noindex` (or `none`) meta tag, in any attribute order and case, and a `web/_headers` rule that sets an
  `X-Robots-Tag` with noindex on a production path; only an absolute `*.workers.dev` host rule may. The one such
  rule today covers preview and version hosts; production's own `workers.dev` alias, which that pattern would also
  match, is off and answered 404 on 2026-10-04.
  `web/404.html` keeps the `noindex` meta it already carries, as one named exemption. Each rule was proven
  red-first on a throwaway copy, and each stated limit is in the code.
- Rule 16 now reads a `<meta` tag that does not end within 4,096 characters, an unterminated quote among them, as a finding, one per page, instead of passing over it, so a page whose tags cannot all be read is not passed as free of a robots `noindex`. Rule 15's pin check also runs once per page, not once per hit. A quote inside an attribute name or an unquoted value is read as a plain character, as the HTML tokenizer reads it: before, such a quote could open a run that hid a real robots `noindex` after it, and that page passed silently; now the `noindex` is found.
- A local secret scan before every commit and every push. GitHub scans this public repository for provider
  tokens, and a private key, a connection string or an HTTP authentication header are kinds its free
  public-repository scan is not documented to cover, so the room now
  carries the house scanner (`scripts/lib/secret-scan.mjs`, kept byte-equal with the other carriers) and its
  caller `scripts/secret-gate.mjs`. `.githooks/pre-commit` scans the working-tree copy of each tracked file (not the staged blob); `.githooks/pre-push` also scans
  the added lines of every commit being pushed, every commit message and every tag message, so a key added and
  then deleted inside the push is still found. A hit prints the file, the line and a fingerprint, never the value,
  and a scan that cannot run fails the push. CI runs the scanner's own tests and the tree scan as a new required
  job. The hooks fail closed when node or the script is missing.
- Security headers on every response from `web/_headers`: a Content-Security-Policy, a
  Referrer-Policy of `strict-origin-when-cross-origin`, and a Permissions-Policy that disables the
  23 standardized features the page does not use, and, since the cross-origin set, a
  `Cross-Origin-Opener-Policy` and a `Cross-Origin-Resource-Policy`, both `same-origin`, with
  `form-action 'self'` added to the policy. The policy has no `'unsafe-inline'`: the page's
  one inline script and its three inline styles are admitted by hash. Two origins are named
  exceptions, pinned by origin or path, because neither can carry a fixed hash: Google Fonts (its
  stylesheet varies by browser) and the Cloudflare Web Analytics beacon, admitted in `script-src`
  by the path prefix `https://static.cloudflareinsights.com/beacon.min.js/` (Cloudflare does not
  support version-pinning it. This policy pins no hash for the beacon). `Cross-Origin-Embedder-Policy` is
  not set, and `_headers` says why. On kolwen.com the edge appends an inline bot-detection script to the page; it has
  per-request contents, so this policy blocks it. Strict-Transport-Security and
  `X-Content-Type-Options` stay at the Cloudflare zone, and `_headers` says so.
- Rule 13 of `scripts/surface-check.mjs` recomputes the hash of every inline script and style in
  the served pages and fails if `web/_headers` does not admit exactly those, so a one-byte edit to
  the page's script can no longer silently stop it running. It also fails on `'unsafe-inline'` in
  `script-src`, a policy that has lost its floor (now including `form-action 'self'`), a missing
  or weakened `Cross-Origin-Opener-Policy` or `Cross-Origin-Resource-Policy`, a `script-src`
  that lacks the exact slash-terminated Web Analytics beacon source or carries any other
  `cloudflareinsights` source (the bare host, a wildcard), without refusing other sources, a second rule carrying the policy, and an inline
  event handler or `style=` attribute, and it fails rather than passes when it finds nothing to hash. It reads the policy by directive name and judges the directive a browser applies to a block: `script-src-elem` / `style-src-elem` when the policy has one, the base directive otherwise.
- The post-deploy check now compares the five headers the site serves (the Content-Security-Policy,
  Referrer-Policy, Permissions-Policy and the two cross-origin ones) against `web/_headers` on every
  HTML response, the 404 page included, and checks that kolwen.com still carries the zone's
  Strict-Transport-Security and `X-Content-Type-Options`. It fails if kolwen.com ever sends
  `X-Robots-Tag`. `--origin <url>` points it at one host, so a preview URL can be checked before merge.
- The post-deploy check accepts the `robots.txt` that kolwen.com serves: the zone prepends Cloudflare's
  managed AI-crawl block, and the check now passes when the committed file is the final block after it
  (comment lines and one fenced block ahead of it, nothing else). It still fails when a line of ours is
  changed or missing, or when anything else sits ahead of ours. The managed block itself is not compared.
  The rule has a unit test (`scripts/robots-edge.test.mjs`), run by the `surface` job.
  On kolwen.com an unmatched path must serve the committed `404.html` with those headers. A Workers
  Preview answers such a path with its own bare 404, so there the check prints a note, skips the
  404 page's headers instead of failing, and its pass line says the 404 was not checked. The
  kolwen.com asserts (Strict-Transport-Security, `X-Content-Type-Options`, the `X-Robots-Tag` rail
  and the 404 page) run only when the check can reach kolwen.com. A CI runner reached it first on
  2026-10-02 (earlier runs were refused). The workers.dev fallback this bullet first described is gone:
  see the `workers_dev` bullet under Changed.
- `brand/README.md` no longer carries its own 4.5:1 minimum for the mark over a photograph. Where
  WCAG 2.2 exempts the case (SC 1.4.3 covers text, and its *Logotypes* exception covers the word
  mark; the three-bar device is outside its scope), the file now says so and sets no number of its
  own, in Thai and English alike. The 3:1 rule for a mark used as a link or button (SC 1.4.11)
  stays. No shipped colour changes.
- Every workflow job now declares `timeout-minutes`, sized from the durations of recent runs (the
  evidence is a comment on each line; the figure in `publish-pypi.yml` is an upper bound, not a
  measurement, and says so), and `.coalboard/` is ignored.
- A ban on the retired contact address in every tracked text file, as rule 12 of
  `scripts/surface-check.mjs`, with no exceptions. It reads the plain address and six other
  spellings: full-width, percent-encoded, HTML numeric and named entities, a JS or JSON escape, and
  the `[at]` or `(at)` word. The rule runs its own patterns against fixtures on every run, so a
  pattern that cannot fire fails the build. It reads the current files, not git history, and does
  not read images or fonts, an address split across lines, or one obfuscated beyond those spellings.
- Workers Previews for the site. An empty `previews` block in `wrangler.jsonc` prepares it. A
  pull request gets a preview URL only if Workers Builds built it after Previews was switched on
  for the Worker in Cloudflare (2026-09-24), and only while that Cloudflare-side setting stays on.
  Previews are public, with no Cloudflare Access in front of them: owner ruling, 2026-09-23. The
  Worker has no binding, variable or secret, so a preview reaches nothing that is not already
  public. Not yet observed live.
- A `noindex` header for preview and version hosts only, as a host-pattern rule at the end of
  `web/_headers`. `kolwen.com` never matches it. It also matches production's own `workers.dev`
  alias, which is not `kolwen.com`; `docs/DEPLOY.md` names that residual (that alias is now off, see the
  `workers_dev` change under Changed). Checked by a local
  re-implementation of Cloudflare's documented matching, not against a live preview.
- Wrangler is pinned as a devDependency in a new `package.json` and `package-lock.json`, at
  4.136.3 exactly. Dependabot's new `npm` entry checks daily. A new version is held seven days before
  Dependabot opens a pull request for it; the hold covers version updates only, and a security update
  is not held back. Dependabot has opened npm pull requests since 2026-09-28. The automatic merge of
  patch and minor bumps that this entry first described was removed later in this unreleased version; a narrower merge for a lone wrangler patch or minor bump is in the Changed section.
- A real 404 page, in both languages. An address with no page behind it now answers HTTP 404;
  it used to answer 200 with the home page, so crawlers indexed pages that do not exist.
- Cache-Control headers for the static assets. The page itself stays on must-revalidate, because
  it carries the claims.
- A publish gate: only a signed, annotated tag can release the Python package. A lightweight tag,
  an unsigned one, or a signature that does not verify all stop before anything is built.
- The public site at kolwen.com, bilingual, English default with Thai behind a toggle.
- The brand kit, with the mark's geometry generated from a single zero-dependency script.
- Name reservations on PyPI and npm.
- Repository gates: a surface check for the room's published claims, a byte-identity check for
  every brand asset, and a post-deploy check comparing the live site to what is committed.
- The contributor spine: contributing guide, code of conduct, this changelog, issue templates.
- `THREAT_MODEL.md` says what the repository is, what it protects, and what a scanner finding about it covers.
- A markdownlint configuration (`.markdownlint.json`) from the published-code canon, so the Markdown lint reads the same rules as the sibling repositories.
- A front-door link check (`scripts/front-door-links.mjs`) in its own workflow. It fetches every outside link in the five front doors, except one to `developers.cloudflare.com`, which is left to a person, and fails on a link that no longer answers at the page it names. A redirect passes when its final address contains the link's last path segment, so a redirect to an unrelated page can pass; a one-segment link may land on a site root. A timeout, a 5xx or a 429 on an image is a warning, not a failure.
- A relative-link and anchor check (`scripts/link-check.mjs`) in its own workflow. It reads the inline links of the repository's Markdown files and fails on a link to a file or heading that is not there; reference-style links, raw HTML links and autolinks are not read. A fragment is checked only in a Markdown target: a fragment on any other file is not checked.
- A pull request that changes a file under `.github/`, `.githooks/` or `scripts/` gets the label `touches checks` from a new workflow (`gate-files-label.yml`), so a reader sees that a file of the checks moved. The label blocks nothing. The workflow runs on `pull_request`; for a pull request from a fork GitHub gives a read-only token, so where a label is due there it is not set, and the job fails and says so.
- The incident-response plan has closing notices, ready as templates with blanks, for the Office, for customers, for the people concerned and for providers, in English and in Thai. The plan also says when an incident is closed and who reads the notices before they go. The contact list for these notices is now kept until 30 days after the incident, and any claim or request about it, is closed. Nothing has been sent, and no drill has run.

## [npm 0.0.2] - 2026-11-03

Reserves the kolwen name on npm; the package prints a notice, no product.

### Added

- The `kolwen` package on npm, version 0.0.2: a name reservation. Its `index.js` prints "Kolwen — verifiable AI assistant. Nothing is released yet; see kolwen.com." and nothing else.
- Licence: `"license": "UNLICENSED"` in `package.json`.
- Node: no `engines` field is declared.

## [py 0.0.1] - 2026-11-02

Reserves the kolwen name on PyPI; the package contains no product.

### Added

- The `kolwen` package on PyPI, version 0.0.1: a name reservation. Its only code is `__version__ = "0.0.1"` and `__all__`, and its README says it "reserves the name on PyPI".
- Licence: `license = { file = "LICENSE" }` with the classifier "License :: Other/Proprietary License". The LICENSE file reserves all rights, and says no model weights have been released.
- Python: `requires-python = ">=3.9"`.
