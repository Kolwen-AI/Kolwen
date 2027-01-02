# Incident response

> Part of Kolwen's control-family set. **Written from day one so that a future audit COLLECTS
> EVIDENCE rather than builds it** (owner ruling AR-10, 2026-09-06; what `AR-n` means is in
> [the index](README.md)). Everything under "Today" is a present-tense fact with its backing
> named; everything under "Plan" and "Drill" is preliminary: written, not yet signed off by counsel, and not yet exercised.
> **No certification is held or claimed** — see `ISO-MAP.md`.
>
> **PRELIMINARY.** The plan and the drill below are preliminary until counsel signs them, and no drill has run yet; the first runs before Kolwen first accepts a customer's personal data (B1). The plan applies from 29 October 2026 to any incident that touches personal data Kolwen handles; its customer-data parts apply in full from the day Kolwen first accepts a customer's personal data.
>
> Thailand's PDPA requires notification to the regulator within 72 hours of becoming aware, and to affected users where the risk is high; that obligation is recorded in `PRIVACY.md` and becomes operational the day personal data is processed.

## Today

- **Reporting channel:** GitHub private vulnerability reporting, with `SECURITY.md` as the public
  instruction. A private channel exists before an incident does.
- **Backup channel:** `security@kolwen.com`, named in `SECURITY.md` and published at
  `/.well-known/security.txt`. The earlier limitation, that the address could receive but not send,
  no longer holds: the domain now sends mail.
- **Recorded history:** none since 2026-08-22, the repository's first commit — see
  `docs/TRUST.md` §5.
- **Rollback:** every deploy is a commit; reverting the commit redeploys the previous site, and
  `post-deploy-check.mjs` confirms what is actually being served.

## Plan

*Status: draft, preliminary, not yet reviewed by counsel. It applies from today to any incident that touches personal data Kolwen handles; its customer-data parts apply in full from the day Kolwen first accepts a customer's personal data. No certification is held or claimed; following these sources is not evidence of conformity.*

### A1. Policy

Kolwen keeps a written way to find out that something has gone wrong with its systems or with personal data it holds, to contain it, to tell the people and the authorities the law says to tell, to recover, and to learn from it; the drills below test it, the first before Kolwen first accepts a customer's personal data. The maintainer approves this policy and reviews it after every drill, after every real incident and when a provider, a system or the law changes.

- **Scope:** every system and every provider that holds or touches personal data of customers or visitors, and the repository, CI and release path that ship the service.
- **Definitions:** an *event* is anything that might be a security problem; an *incident* is an event that meets the criteria in A3; a *personal data breach* is a breach of security measures that causes loss, unauthorized access, use, change, correction or disclosure of personal data, whether intended or not (PDPC notice B.E. 2565, ข้อ 3), of one of three kinds: confidentiality, integrity or availability (ข้อ 4).
- **Measures of the plan itself:** time from first alert to the recorded awareness time; time from awareness to each notice; the share of drill findings closed by their date (B4).
- **Updates and access:** update by default; hold a new open-source component or model for a controlled delay before it is adopted, so that detection can run first.
- **Backup plane:** the backup systems are administered apart from production; no production server, client or agent may change its own backup configuration; standard accounts use multi-factor authentication; every backup-plane administrator signs in with at least two factors, as NIST SP 800-209 asks for access to storage that holds mission-critical data, a requirement it says should be made mandatory for the Security Administrator and Storage Administrator roles; admin accounts are used only for admin, and external access is by VPN only.
- **Copies:** at least three copies, on two media or two providers, one offsite, and at least one copy that is offline or immutable and that the production administrator cannot delete. Cloud backup clients hold no live credentials while idle. A snapshot that depends on its source data is not a separate copy for this rule: "if the source data is unavailable, the snapshots will not be usable as well."
- **Copies today (24 December 2026):** this repository stands on GitHub and in the maintainer's own clones. **No offline copy of it exists yet**, so the rule above is not met, and no step below may count on one; a printed copy of this plan is for reading, not for restoring. No test of a backup is recorded yet either: where a step below or a card says "the last tested backup", use GitHub or a clean clone, checked against a commit known to be good (code only: neither holds a customer's rows, and no copy of rows is named yet).

*Sources: NIST SP 800-61 Rev. 3 (April 2025) section 2.3 and GV.PO R1; NIST SP 800-53 Rev. 5.2.0 IR-1 and IR-8; NCSC (UK) blogs "Preparing for a 'vulnerability patch wave'" (1 May 2026), "Why cyber defenders need to be ready for frontier AI" (30 March 2026) and "Retaining defensive advantage in the age of frontier AI cyber capabilities" (15 April 2026); FS-ISAC Sector Risk Advisory "Preparing the Enterprise for AI-Enabled Vulnerability Discovery" (19 April 2026); NIST SP 800-209 (October 2020), DP-SS-R4, AC-SS-R5 and its passage on snapshots; NIST IR 8374 Rev. 1 (June 2026); NCSC (UK) "Offline backups in an online world" (13 August 2019) and "Mitigating malware and ransomware attacks" (v3.0, 13 February 2020); ENISA Threat Landscape for Ransomware Attacks (July 2022); US-CERT "Data Backup Options" (2012).*

### A2. Roles and authority

Kolwen is a one-person project (see `SECURITY.md`): one person holds several roles, and the plan says which, so that a second person can take one later without rewriting it.

| Role | Held by | Authority |
|---|---|---|
| Decision-maker and sender | the maintainer | approves the policy; decides containment steps that take a service offline or rotate every credential; **sends every outward notice** (to an authority, a customer, the public); nothing leaves without this person's decision |
| Incident lead, one per incident | the maintainer, unless the register entry names a stand-in | runs the checklist, starts the clock sheet, keeps the register entry, assigns work |
| Technical responder | the maintainer | may disconnect, disable, revoke and shut down any Kolwen system or credential to contain an incident |
| Outside counsel | a lawyer engaged for data-protection questions | reads the clock and the notice wording, and signs off this plan and the drill design; never signs or sends a notice for Kolwen |
| Provider contacts | listed per provider in A5 | tell Kolwen what happened on their side |

There is no backup for the maintainer today; `SECURITY.md` says so. A stand-in is named in the register entry whenever one is used. The backup plane's administrator is a separate account from production's. *Sources: NIST SP 800-61 Rev. 3 GV.RR-02 R1, R2 and RS.MA-01 C1; NIST SP 800-53 IR-8 "Explicitly designates responsibility"; NIST SP 800-209 (October 2020), DP-SS-R4.*

**The trusted machine.** The cards and playbooks send you to the second device named on your printed sheet where work must not be done on the computer in doubt. The second device, its limits and the day that was written down stand on the printed sheet only. The second device is in doubt if something was opened, installed or allowed on it, a number in it, if it has one, was taken over, or it is lost; a call or a message alone does not put it in doubt. If a number was taken over, or a lost device has a number in it, call that number's operator first, from any phone, and have it blocked; then end that device's sessions. Never ask for a sign-in code that goes to a second device in doubt. If nothing was run or opened on the computer, work from the computer: where you are still signed in, revoke now; else sign in with a printed recovery code. A printed recovery code for each provider that gives one is kept in a closed envelope, never with a password (the cards' `README.md`); the drill confirms which providers give one. If both are in doubt, sign in from neither until one is known to be clean, and contact each provider by the way printed on your sheet (a number, or a form or address that needs no sign-in) and ask it to block the account, if it can. The key stays alive until it is revoked. The last way: a device that neither the caller nor the message has touched, lent by someone you trust, with a printed recovery code: revoke, end the sessions, sign out. When the work is done from the second device or a borrowed one, each act is written on paper with its minute, and those notes are handled as the paper notes of the first hour are (A9).

AI tools may help with analysis and drafting in a response. They hold no authority to contain, notify or send anything; their output is checked; and a person can intervene in, or switch off, any automated action. *Sources: Canadian Centre for Cyber Security, ITSAP.10.050 "Frontier artificial intelligence" (May 2026).*

### A3. What counts as an incident, and when the clock starts

An event becomes an incident when the maintainer, after the first check below, has grounds to believe that confidentiality, integrity or availability of Kolwen systems or of personal data has really been compromised, or that a provider has told Kolwen so. Declaring it is written down with the time.

**First check (verify first).** On any report, from anyone, by any channel, or on Kolwen's own discovery, the maintainer assesses how credible the report is and verifies the facts without delay as far as possible, looking at Kolwen's own security measures and those of its providers, and assesses the risk to people (PDPC notice B.E. 2565, ข้อ 5(1)). A short investigation before awareness is allowed (EDPB Guidelines 9/2022 v2.0, para 34); it is not allowed to drift: the guideline expects it to start at once and to settle with a reasonable degree of certainty (para 31, 34).

**The clock.** The 72 hours are counted from the time Kolwen first knew ("นับแต่ทราบเหตุ", PDPA s 37(4); GDPR Art 33(1)). Grounds to believe that a breach really occurred decide a different question: whether a notice is owed at all (PDPC notice ข้อ 5(3)). The maintainer writes both times down in the register at once: when Kolwen first knew of the matter, and when there were grounds to believe. The plan counts from the first of the two, the safe reading; the short investigation allowed above does not move it. A provider's notice is treated as the moment Kolwen is told; whether the Thai notice treats Kolwen as aware at that moment, or only after Kolwen's own check, is [to be confirmed with counsel before this plan is final]. Until counsel answers, the plan runs the shorter reading: the clock starts when the provider's notice is read, or earlier if Kolwen already knew.

**Encrypted or wiped data.** Data that is encrypted, or wiped, is an availability breach where it is not in a ready-to-use state as normal (PDPC notice B.E. 2565, ข้อ 4(3)), even when a backup restores it. Whether it must be notified is a separate question, decided on the risk (ข้อ 5(3); PDPA s 37(4)). Where Kolwen will claim that no notice to the Office is needed, the claim is that the breach carries no risk to people's rights and freedoms (ข้อ 5(3)), not that the data was unusable because of Kolwen's own encryption; the exemption file (A8(vi)) is written at once, with its proof: the exfiltration check and the restore log. Whether a working backup, a fast restore and no exfiltration support that claim through the effectiveness of the measures taken (ข้อ 12(5)) is a question for counsel [to be confirmed with counsel before this plan is final]. With no usable backup, the Office's own example treats the breach as notifiable on clock 1 (Playbook 4, step 4); with exfiltration it is a second breach (Playbook 8, step 5), and its notice is decided on the risk like any other. This reading is preliminary and for counsel [to be confirmed with counsel before this plan is final].

*Sources: PDPC notice B.E. 2565 (Royal Gazette vol. 139, special part 292 ง, 15 December B.E. 2565) ข้อ 5; PDPA B.E. 2562 s 37(4); EDPB Guidelines 9/2022 v2.0 paras 31, 34, 44; NIST SP 800-61 Rev. 3 DE.AE-08; PDPC notice B.E. 2565 ข้อ 4(3).*

### A4. Data-breach level (1 to 4; personal data)

This is the data scale. The service-impact scale is A4a, and the two are kept apart.

Not first come, first served: triage by risk (NIST SP 800-61 Rev. 3 RS.MA R1, R2). The factors are NIST's (asset criticality, functional impact, data impact, stage of the activity, recoverability) and the PDPC notice's (ข้อ 12: type of breach; kind of data; volume; who the people are, including children and vulnerable people; severity of effects and what mitigates them; wide impact on Kolwen or the public; the storage system and its measures; Kolwen's status and size).

| Level | Meaning | What it triggers |
|---|---|---|
| 1 | An event, no incident: a false alarm or a contained anomaly without effect on data or service | a register line only |
| 2 | An incident without personal data, or with personal data and no risk to people's rights and freedoms | containment, recovery, a register entry with the reason no notice was sent; the exemption file where one is claimed (A8) |
| 3 | A personal data breach that carries any risk to people's rights and freedoms | the notice to the Office within 72 hours (clock 1); customers told as clock 3 requires |
| 4 | A breach likely to be a high risk to people | level 3, and the people told without delay, with what they can do (clock 4) |

The incident lead sets the level, records the reason and revises it as facts arrive.

### A4a. Service impact: SEV-1 to SEV-5

A separate scale from A4. A4 grades what happened to people's personal data; this section grades what visitors and customers can still do. One incident can carry both: a data level and a SEV are set together, each with its own reason, and neither sets the other. The incident lead sets both (A2).

**What it grades now.** The static site at `kolwen.com`, served by one Worker, and the published mail addresses. Nothing is sold today. The customer, payment and metering rows apply the day a paid service exists; until then they are written and not graded.

**The metric.** The share of the Worker's scheduled page checks that fail (every page in `worker/index.mjs` `PATHS`, every 15 minutes), and for how long. Each run's result is in `/status.json` and in the Worker's log, one line per page, and the time is read across the runs. `post-deploy-check.mjs` stops at the first failure, so it confirms a deploy and does not give the share. The thresholds are Kolwen's own. The idea of a metric threshold based on the share of users affected, and the rule to assume the worst, come from PagerDuty's severity-levels guide, read in its source repository (Apache-2.0, read 2026-12-30, <https://github.com/PagerDuty/incident-response-docs/blob/master/docs/before/severity_levels.md>). PagerDuty gives no numbers, and none of ours is copied from it.

| SEV | Metric (ours) | Kolwen now | Kolwen once a paid service exists | Why the number |
|---|---|---|---|---|
| 1 | every probe fails for 30 minutes or more; or a confirmed compromise of the deploy path | the whole site is down for every visitor; a confirmed compromise of the deploy path (a data compromise is graded on A4) | every payment or access path is down for 30 minutes or more | 30 minutes is our choice: a short blip is noise, and a rollback should have run by then |
| 2 | half or more of probes fail for 1 hour or more; or a served page states a wrong legal, price or safety fact | half the visitors cannot load pages for an hour; a wrong legal or price statement stays up | any customer blocked from paying or from a paid function for 1 hour or more; any metering or billing error (below) | half is the majority cut; a wrong statement harms a reader even while the site works |
| 3 | 5% or more of probes fail for 30 minutes or more, where no higher row applies; or one page, one language or one published mail address fails | one page or one language broken; a published mail address that bounces or does not deliver; the standing no-redundancy grade (below) | a paid feature degraded for a minority of customers | 5% is a repeated fault, not noise |
| 4 | a check fails and no visitor's page is affected: a stale sitemap date, a missed scheduled check, a delayed alert | the same | the same, for the service's own tooling | no visitor sees it |
| 5 | a wording or cosmetic error with no effect on use | the same | the same | no effect on use |

**What the numbers are sized from: not yet measured.** Every threshold in this table is Kolwen's own and is a judgment, stated with its reason in the last column; none is a vendor's number, and none comes from a measured failure. The metric's own record keeps only its last run in `/status.json`. The Worker's log keeps each run's lines for the plan's retention window (on the Workers Free plan, seven days at most, by Cloudflare's Workers Logs page read 2026-12-23; Cloudflare Observability pricing applies from 2026-12-01), about 670 runs (four an hour): a rolling window that is gone after seven days at most, not a kept record, so it is not enough to size from. The hourly availability log (`scripts/availability-log.mjs`) keeps each URL's status and latency in the repository's run history, for as long as GitHub keeps the runs; it probes from GitHub's runners, a different vantage point, at a quarter of the metric's rate, so it informs the thresholds but does not size them. Each threshold is re-sized once a kept record of the Worker's own checks exists, and the change names that record.

**Rules that bind every grade:**

- **Assume the worst.** When unsure between two levels, take the higher. Lower it as facts arrive, and write each change with its reason. A severity debate waits for the postmortem and is not held during the incident.
- **Roll back first.** When an incident follows a deploy, revert to the commit deployed before the one the incident followed (Today, Rollback; the last one known to have served without the fault), not to the last commit whose deploy check passed, since that check compares files and cannot see a bad committed change. Both are needed: Rollback because a pull request has to wait for the required checks, and the revert of the bad commit on `main` (`git revert <commit>`) because the Rollback does not last. After the revert, `post-deploy-check.mjs` confirms the files and headers match that commit, and the Worker's scheduled page checks (`/status.json`, A4a) are read until a run checked after the revert shows every page passing, before the lead investigates on the restored site. Where the deploy path itself may be compromised (a tampered build, or a deploy Kolwen did not make), do not redeploy: follow Playbook 9, which takes the deploy down and freezes publishing.
- **Page on what a user feels.** An alert is meant for a symptom a visitor or customer would feel, at one point in the stack; that point is the Worker's scheduled page checks. Today their alert mail is off: nothing is sent until the `ALERT_TO` address is set (see `docs/DEPLOY.md`), so the checks are read on `/status.json`. A fault deeper down that no user feels does not page. Once a paid service exists, a failure no user sees still pages when it costs money or breaks billing pages. Prometheus advises alerting "on symptoms that are associated with end-user pain", and says that where "some failures are not user-visible, but are otherwise severe enough to require human involvement (for example, you are losing a lot of money), add pages to be sent on those" ([Prometheus, alerting practices](https://prometheus.io/docs/practices/alerting/), read 2026-11-15).
- **Running without redundancy.** Kolwen holds no hot standby, by the owner's choice: one serving path and one maintainer. This is graded SEV-3 as a standing condition, as PagerDuty's guide grades a service with no redundancy (its SEV-3 row, in the source named under **The metric** above). This section, in this public repository, is how the condition is disclosed today. A plain notice on the site itself follows with the status notice, in a later unit. Until then no customer statement claims redundancy.
- **Metering and billing errors.** Any error where the unit advertised differs from the unit billed is graded at least SEV-2. This applies once a paid service exists.
- **No availability figure and no round-the-clock response promise.** Kolwen states no availability figure of any kind and no round-the-clock response-time promise, anywhere. Response to contributions is best effort, as CONTRIBUTING states. The security-report times in SECURITY.md are counted in days, never round the clock, and this rule does not weaken them. A figure the maintainer cannot keep is not published. Should the owner ever lift this rule, a published figure states its exclusions and the remedy's cap in the same place, and an unqualified "100% uptime" is never written: a provider's 100% is a credit promise with exclusions and a capped remedy (Cloudflare Business SLA §4.1, §5.2 and §5.3, read 2026-11-08).

### A4b. Public status notice and postmortem (SEV-1 and SEV-2)

**The notice.** Every SEV-1 and SEV-2 incident gets a public written notice, posted as soon as the impact is confirmed, and updated until it is closed. The first notice is aimed at within one hour of the moment the maintainer confirms the impact, even if it can say only what is affected, since when, and when the next update comes. When in doubt whether to post, post. The notice says "outage" only when the whole site is down; otherwise it says "service degradation" or "incident". Today it is published on the repository's public issue tracker, as one issue titled with the SEV and the start time, pinned while the incident is open and a pin is free (GitHub pins three issues at most); a notice that cannot be pinned is still published. Open the issue with the label `incident-notice`; lock the conversation at once, so that nobody else can write under it; then open the status page's own link and see the notice stand there, for one without the label is seen by nobody. The status page at `/status` cannot carry it: it shows the last automated check of the site's pages and links the issue tracker, and no written-notice surface is built yet. That surface is a later unit; until it exists, the issue tracker is the surface. No notice channel independent of GitHub exists today: the site is published only from this repository (`docs/DEPLOY.md`), so if GitHub is down or the account is compromised, the notice waits until it can be posted, and that gap is stated here rather than hidden. Where the incident involves a vulnerability, reported or found by Kolwen, the notice does not describe it before `SECURITY.md` discloses it (once a fix ships, or at 90 days at most); a tampered build's hashes and indicators are still published as Playbook 9 says.

Each notice states what is affected, since when (the first failing check, where a check logged it, otherwise the time the impact was found), what is being done, and when the next update comes. A notice never names a cause before it is known; until then it says the cause is under investigation. A notice to people about a personal-data breach is a separate duty that runs on clocks 3 and 4 (A6), not on this rule.

**Updates.** While the incident is open, an update is aimed at within one hour of the one before it, also when nothing has changed: then it says that nothing has changed. Each notice gives the time of the next update. When that will be later than an hour, at night for example, the notice says so before the gap begins. Both hours are Kolwen's own targets, not a figure from another company.

One person keeps watch, with no stand-in (A2), and the alert mail is off today (A4a), so an incident that begins at night can be found late. The hour runs from the confirmed impact, not from the first failing check.

**The postmortem.** A blameless postmortem is aimed at within **5 business days after the incident is closed**. If it will take longer, the public notice says when it will come. Reason: one maintainer keeps it, and counting business days stops a weekend from using up the window. Blameless means it names systems, decisions and their reasons, and never a person; its question is what let the fault reach visitors. It is the after-action report of A10 and not a second document. Its summary is posted on the same issue as the closing notice, and never carries personal data, or a vulnerability's details before `SECURITY.md` discloses it. The full report is kept with the breach register (A9) where the incident touched personal data or a vulnerability not yet disclosed, and otherwise filed in the repository's governance folder, with the register entry (A9) pointing to it.

### A5. Providers: what each is bound to tell Kolwen, and whom to call

Kolwen asks every provider that will hold customer data for a signed data-processing agreement that names its sub-processors and commits to tell Kolwen of a breach without undue delay after the provider becomes aware of it, with the information Kolwen needs for its own notice (the term of GDPR Article 33(2)); a shorter number in a provider's agreement meets it too. Kolwen's own 72 hours to the Office (clock 1, A6) start when Kolwen first knew (A3), earlier knowledge from another source included, and do not change with any provider's term. If counsel reads the Office's breach-notification notice as binding a provider to 72 hours, this ask returns to 72 hours and the table below is re-read. Where a provider's published term is weaker, it is recorded here; Kolwen's own clock still starts when Kolwen first knew. The table is what the providers' own pages said when read on 2026-10-29, or on the later day that a row gives; it is re-read at every drill (B1).

| Provider and what it holds | Its published breach term, read at its own page | Status | Contact |
|---|---|---|---|
| **Supabase**: login and identity for the hosted service (account identity, password hashes; planned and not in use: the records of purchases, credits and chargebacks) | Data Processing Addendum (Version 2.1, 7 December 2026, read on 29 December 2026) clause 10.1: "without undue delay, and where feasible, within forty-eight (48) hours" | planned; it holds no customer data yet; the addendum forms part of Supabase's Terms of Service, with no separate signature | recorded here when it first holds customer data |
| **Cloudflare**: serves the static site, terminates TLS, and tries to send the health-check alerts, on a change of result or when it cannot know what was last told (when a mail is due, and when one is repeated, is in `docs/DEPLOY.md`, "The status record and subscriptions"), to one verified owner address once that is set; no customer data today. Under Cloudflare's terms and Privacy Policy effective 2027-01-15, Cloudflare treats the network data it derives from traffic as its own and is an independent controller of it; the Customer DPA covers only what it handles on Kolwen's behalf. | Customer DPA (Version 6.4, effective 3 April 2026) clause 3.1(e): "without undue delay notify the Customer upon becoming aware of any breach of security"; no fixed hours | live | from its trust pages and the account dashboard |
| **Paddle**: merchant of record for sales; holds the buyer's name, e-mail, payment and tax data as its own controller | Master Services Agreement clause 14.2 "each party acts as an independent Controller"; Data Sharing Addendum clause 9.1: each party must "inform the other party of any material Personal Data Breach relevant to the Shared Personal Data"; no hours. (Its separate processor addendum, for Retain and Metrics, which Kolwen does not use, says "without undue delay".) | planned | recorded here when the account exists |
| **Microsoft** (Microsoft 365): receives and holds the mail sent to the published addresses, which may include privacy requests and security reports | Microsoft's GDPR breach-notification page for Microsoft 365 (read 2026-12-23): notifies customers "within 72 hours of a breach being declared". That time runs from Microsoft declaring a breach, not from the breach. The data-protection addendum (1 November 2026) says Microsoft notifies the customer "promptly and without undue delay"; its list of security practices adds "in any event, within 72 hours" | live | the administrator account's message center |
| **GitHub**: the repository, its checks, the issues and the private security reports, and what people post there | not yet read; no DPA is shown with GitHub (`governance/inventory.md`) | live | not yet read |
| **Anthropic** (Claude): its AI tools read the mail sent to the published addresses, and what is posted on the GitHub repository | none shown: no agreement with a breach term is shown to cover this reading ([`docs/TRUST.md`](../docs/TRUST.md) section 4) | live | not recorded: none has been read |
| **A model provider** (none chosen): would hold customer conversation content | none exists until one is chosen; before any customer content reaches one, its agreement is read at its own pages and its notice term entered here (published provider terms today range from "without undue delay" to "within 48 hours") | planned | recorded when chosen |
| **An e-mail-sending provider** (Resend, chosen and not yet in use): would send Kolwen's mail to customers, so would hold their e-mail addresses and the content of that mail | its agreement is read at its own pages and its notice term entered here before the first customer e-mail goes through it; Kolwen's own step to tell it of a breach on Kolwen's side is Playbook 2, step 4 | planned | recorded here when the account exists |

Before the first customer e-mail goes through the e-mail-sending provider, the provider is confirmed in [`PRIVACY.md`](../PRIVACY.md) and in this plan together, and Kolwen publishes one public list of the providers that process customer data for it, each with its purpose, where the data is kept, how long it is kept, and the transfer terms its agreement offers; also before that e-mail, [`PRIVACY.md`](../PRIVACY.md) states the basis Kolwen relies on for any transfer abroad, and the list points there.

At each drill, re-read how each provider handles accelerated vulnerability disclosure and patching. *Sources: European Central Bank, Banking Supervision letter SSM-2026-0301 (7 July 2026); Bank of England, FCA and HM Treasury joint statement (15 May 2026).*

For each provider the register entry for an incident records the provider's own incident contact, the time Kolwen was told, what the provider said, and what Kolwen may ask of it. A provider is not Kolwen's incident team: its notice starts Kolwen's own work (A7, playbook 1). *Sources: NIST SP 800-61 Rev. 3 GV.SC-05 R1, GV.SC-08, section 2.2 (shared responsibility); ISO/IEC 27035-4:2024 (coordination between organizations; page and abstract read).*

### A6. The clocks, kept apart

Never one clock. Each runs from its own start. The sheet is filled in at the start of every incident and kept in the register entry.

| # | Who tells whom | Time | Starts when | Source |
|---|---|---|---|---|
| 1 | Kolwen, as controller of its own account data and logs, tells the **Thai data-protection Office** | without delay and within 72 hours "as far as can be done", unless the breach carries no risk to people's rights and freedoms | Kolwen first knew (A3); grounds to believe a breach occurred decide whether a notice is owed | PDPA s 37(4); PDPC notice ข้อ 5(3); the encrypted-data reading in A3 |
| 2 | A **provider** tells Kolwen | the provider's own term (A5) | as that provider's own term says (A5) | the provider's agreement |
| 3 | Kolwen, as **processor** of the content a customer sends through a service, tells that **customer** | without undue delay, and in any case within 48 hours of Kolwen knowing, with what the customer needs for its own notice; where not all of it is known by then, the first notice gives what is known and the rest follows in phases, all of it never later than 72 hours. The 48 hours are the term planned for Kolwen's own data-processing agreement, which does not exist yet; preliminary until counsel signs | Kolwen knows | PDPC notice ข้อ 8 puts on the customer, as controller, the duty to write into its agreement with its processor "within 72 hours of the processor knowing, as far as can be done"; whether it binds a provider is counsel's question; no such agreement of Kolwen's exists yet; GDPR Art 33(2); EDPB paras 44 to 47; the legal seat's reading (PRELIMINARY until counsel signs) |
| 4 | Kolwen tells **the people affected** when the risk to them is high; where one of them lives in the United States, or that is not known, the offices of Maryland and New Jersey are told first (below) | without delay, with what they can do to protect themselves | the high-risk finding | PDPC notice ข้อ 5(4), 10; GDPR Art 34(1) |
| 5 | **The late path** | a first notice in phases with what is known; the rest "without undue further delay" (GDPR Art 33(4)); a late notice gives its reasons; under the Thai notice a controller late for necessary reasons asks the Office to excuse it, promptly, at most 15 days after knowing (ข้อ 7) | the deadline of clock 1 passes | GDPR Art 33(1), (4); PDPC notice ข้อ 7; EDPB paras 56 to 65 |

The controller and processor roles named in this section and in the notice templates (A8) are provisional and await counsel's review, as [`PRIVACY.md`](../PRIVACY.md) marks them. Whether clock 1 and the provider rule in A5 cover visitors' personal data that Kolwen's providers handle outside Kolwen's own logs is also a point for counsel.

Clock 1 is run for every market Kolwen sells in. No market read so far gives less time to tell its data-protection authority; the remaining markets are being confirmed with counsel. A notice to the Office does not excuse duties under other laws (ข้อ 7).

Other clocks sit outside this table: those of the states of the United States (below) and, for a product supplied in the European Union, those of the Cyber Resilience Act (Playbook 9, step 7; Playbook 5). A serious-incident duty to the EU AI Office applies to providers of general-purpose AI models with systemic risk (as the EU General-Purpose AI Code of Practice, 10 July 2025, describes it), and if counsel reads Kolwen into that class it is one more.

**The United States.** If anyone affected lives in the United States, or that is not known, counsel is called on day one. Each state has its own deadline for telling the people affected, and the duty follows where the person lives, not where the order was placed. Some states also want the attorney general or an agency told, and some of the steps read so far, each with its own clock, are these:

- Maryland (attorney general) and New Jersey (State Police): tell them before the people affected.
- Tell the people affected within 30 days of finding the breach. For New York, count from the day of the breach for now.
- Vermont: tell the attorney general within 14 business days, or sooner if the people affected are told sooner.
- Minnesota: within 48 hours of discovering that more than 500 people must be told, tell the consumer reporting agencies.
- Massachusetts: a separate notice. It must not give the nature of the breach or the number of people; Rhode Island requires both.
- Health, ID, card or financial account details, or a login with its password, typed into a chat can trigger a notice. A card or account number can, even without its code.

Not every state's law has been read. Preliminary, for counsel [to be confirmed with counsel before this plan is final].

### A7. Playbooks

Each is a numbered checklist; in the register entry each step carries who did it and when. The step names follow ISO/IEC 27035-3:2020 (abstract: detection, reporting, triage, analysis, response, containment, eradication, recovery, conclusion) and the checklist form follows the CISA playbooks (November 2021).

**When it was noticed.** Every playbook below is entered by one question: when did you notice? Its three answers set the order of the first steps. A step named whole, such as "Step 4 first", means every action of that step, even where the words after it name only some of them; where only a part is meant, the line names that part, as in "the check in step 3".

- **(a) It is happening now.** Stop the harm first: cut the access, revoke the key, switch the part off. Do not destroy evidence.
- **(b) It is just over, caught in time.** Save the logs before they roll away; then find who and what was touched.
- **(c) It was found late.** Take the data or the key as used, end the sessions, then replace the key; save the logs that are left and write down which are gone; then check that it is not still going on; work back to the start.
- **Still going on, whichever answer, or you cannot tell:** one act stops the harm before anything is written, checked or listed, and it deletes nothing; then the order of the answer. Each card names that act at its top; where it cannot be done, call the number written there.
- One exception to (b): a leaked key is revoked first in all three answers, because Playbook 3 does not wait to learn whether it was used.
- Where a playbook below gives its own order for an answer, that order stands: Playbooks 4, 5, 7 and 9 save first when found late, where the harm has stopped, because stopping a job, isolating or updating a component or pulling a build can lose the evidence.
- In all three, clock 1 (A6) runs from the time Kolwen first knew (A3); for a provider's notice, the time the notice was read, or earlier if Kolwen already knew. Finding it late does not move that start and does not shorten what is owed; clock 5 is the late path.
- "Do not destroy evidence" never means leaving exposed data online: cutting access, or taking a public copy down, stops the harm; keep one copy as evidence. It does not switch off every scheduled deletion either: keep what is evidence of this incident, write down why, and let the rest run on its published periods (PDPA s 37(3)).
- After the steps for the answer, the numbered checklist of the playbook is still followed to its end.
- The one-page cards in `incident-cards/` put these orders on paper. A card adds nothing to this plan; where a card and this plan differ, this plan holds.

**Where each act is done.** Read at the vendors' own documentation pages on 2026-12-23; menus change, so the table is read again at every drill (B1).

| Act | Page or command | What to know |
|---|---|---|
| **GitHub** | | |
| end other sessions | GitHub: Settings > Sessions > See more > Revoke session | GitHub Mobile sessions are listed apart and revoked apart |
| delete an access token | GitHub: Settings > Developer settings > Personal access tokens > Delete | also deletes a deploy key made with it; Fine-grained tokens or Tokens (classic) |
| suspend a connected app | GitHub: organization Settings > GitHub Apps > Configure > Suspend | |
| stop one running workflow | GitHub: Actions > the run > Cancel workflow | that run only |
| stop every workflow of a repository | GitHub: repository Settings > Actions > General > Actions permissions | |
| save a workflow run's log | GitHub: Actions > the run > the job > Download log archive | kept 90 days by default; behind the gear; after a partial re-run the archive holds only the jobs that ran again, so download each earlier attempt too |
| read the account's security log | GitHub: Settings > Security log | the last 90 days |
| read the organization's audit log | GitHub: organization Settings > Logs > Audit log | the last 180 days |
| **Cloudflare** | | |
| end other sessions | Cloudflare: My Profile > Sessions > Revoke | not the session in use |
| replace an API token | Cloudflare: My Profile > API Tokens > Roll | the old value stops working; the permissions stay the same; behind the three-dot menu |
| read the audit log | Cloudflare: Manage Account > Audit Logs | kept 18 months |
| put the last good version back | Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, or `wrangler rollback <version-id>` | behind the three-dot menu; always name the version: without an id the command goes back one deployment, and after two bad deploys that one is bad too. `wrangler deployments list` shows the 10 newest deployments with their version ids; on GitHub, the check `Workers Builds: kolwen` on a commit of `main` gives that commit's "Version ID". The good version is the one whose id stands on the last commit known to have served without the fault (A4a, "Roll back first"). Before anything goes back, close every open Dependabot pull request, so that no bump puts `main` out over the good version. The Rollback reaches the 100 most recently published versions, leaves the data in the bound stores as it is, and is refused where the target has a binding to a KV namespace, bucket or queue that no longer exists. A Worker secret that was replaced since that version is set again after it. It leaves a schedule that stands as it is and does not bring back a deleted one. The button that goes forward to a newer version is called "Promote version", not "Rollback". After a Rollback, run `wrangler triggers deploy` in a clean checkout of the good commit, which sets the Cron Trigger that its `wrangler.jsonc` names (the tool marks this command experimental). It leaves `main` as it is and the next merge deploys `main`: once the schedule and the addresses are back (and, where the builds were disconnected, they are connected again first: "Switching on again"), take back every commit after the good one that carries the fault (`git revert <commit>`), all in one pull request, before anything else is merged. All three `wrangler` commands need a sign-in to the Cloudflare account; run them pinned (`docs/DEPLOY.md`, "Always pin the version") |
| stop the repository from deploying | Cloudflare: the Worker > Settings > Builds > Disconnect | the version already deployed stays up; before the press, write down the production branch and the build settings (the same page), to connect them again with |
| take the Worker off its addresses | Cloudflare: the Worker > Settings > Domains & Routes | the site stops answering; write down every address first, and add each one again once a good version is deployed (the same page > Add), because this repository does not list them; the Worker's Cron Trigger (`triggers.crons` in `wrangler.jsonc`) is not an address: delete it too, and the next good deploy from `main` puts it back; a Rollback does not (the row above on the last good version) |
| read the Worker's logs | Cloudflare: the Worker > Observability | kept 7 days at most |
| read Workers Issues | Cloudflare's dashboard; the path is not yet read | it records an uncaught exception, a failed invocation, a 5xx response or an error-level log; an occurrence can hold the request's details, kept 7 days, and an issue stays listed after its occurrences expire ([`PRIVACY.md`](../PRIVACY.md)) |
| **Package registries** | | |
| mark a bad Python version | PyPI: the project's Releases page > Options > Yank | an install that names that exact version still gets it |
| remove a bad Python version | PyPI: the project's Releases page > Options > Delete | an install that names that exact version fails; it cannot be undone, and the same file cannot be uploaded again |
| remove PyPI's trusted publisher | PyPI: Your projects > Manage > Publishing | |
| warn users off a bad npm version | `npm deprecate kolwen@<version> "<message>"` | it stays installable |
| remove a bad npm version | `npm unpublish kolwen@<version>` | within 72 hours only if no other package depends on it; after that also under 300 downloads in the last week and one owner; the number can never be used again |
| remove npm's trusted publisher | npmjs.com: the package > Settings > Trusted Publisher | |
| **Repository** | | |
| find a text in the whole history | `git log -S"<text>" --all` | search with the first characters of a key, never the whole key |
| fingerprint a file | `sha256sum <file>`, or on Windows `certutil -hashfile <file> SHA256` | |

A provider that is only planned (A5) has no row yet; its rows are added here when its account is opened.

*Sources: docs.github.com, developers.cloudflare.com, docs.pypi.org, docs.npmjs.com, git-scm.com, all read 2026-12-23; for the `wrangler` commands, the help and code of Wrangler 4.176.0, read 2026-12-26; the way back was walked by the maintainer on 2027-01-02; Cloudflare's pages on rollbacks and on Workers Builds, read again 2026-12-30.*

**Switching on again.** Write down what each thing was set to when it is switched off, and tick it off on that list when it is on again. After a tampered build nothing goes back until the whole of Playbook 9, step 3, and its step 4 (the credentials replaced) are done. For the site, in this order: every open Dependabot pull request closed (so that no bump puts `main` out over the good version), then the last good version by its id, then, if the repository's builds were disconnected, connect them again (the Worker > Settings > Builds) with the settings written down when they were switched off; on Connect, Cloudflare fills in the Build command by itself: empty it, then compare every other field with the picture or note taken before the press (then look at the build history. Walked once, on 2027-01-02: no build started by itself in the ten minutes watched. No build of `main`: go on. One has started: after a plain bad deploy, let it end and put the good version back once more; where the build or the deploy itself did the harm, or the code was tampered with, disconnect again at once, take the build's credential as read and replace it once more (Playbook 9, step 4), put the good version back, and stop: no way forward from there is written yet), then the Cron Trigger with `wrangler triggers deploy` (both in the table above), then every address (the Worker > Settings > Domains & Routes > Add), then, where the workflows were switched off, switch them on again (a merge to `main` waits for checks that run in them; one that does the harm stays off until its fault is reverted), then on `main`, in one pull request and before anything else is merged, the reverts of every commit after the good one that carries the fault (that pull request is made, or pushed to once more, after the builds are connected again). Then look that a build of `main` ran and is live: the check `Workers Builds: kolwen` on the newest commit of `main` gives its "Version ID", and `wrangler deployments list` shows whether that version is deployed. The workflows: GitHub: repository Settings > Actions > General > Actions permissions, set back to what it was. The trusted publishers of PyPI and npm: created again on the page they were removed from, with the same workflow file and environment, only after the review in Playbook 9, step 3. A key or token that was revoked does not come back: a new one takes its place (Playbook 3). A feature, a component, a tool or an agent: after its flaw is fixed and its keys are replaced (Playbook 5, step 8, for a component). A machine: on the network again only after it is cleaned or restored and hardened (Playbook 8). A blocked phone number or account: by its operator or provider, reached through the contact on your printed sheet.

**Playbook 1: a provider tells Kolwen of a breach on its side.**
1. Write down the time the notice was read and who sent it; keep the original.
2. Open the register entry; start the clock sheet (A6); take the provider's own term from A5.
3. Verify: is the notice genuine (a known contact, a known channel, not a link in a message)? Do not act on a message that asks for a credential or a click.
4. Ask the provider for what it knows: what data, how many people, when, what it has done, what it needs from Kolwen. Record the answers as they arrive, in phases.
5. Work out what Kolwen data is in the affected system (the inventory) and set the data-breach level (A4).
6. Contain on Kolwen's side: revoke sessions, then rotate the credentials and keys the provider held or could see; pause the affected feature if needed.
7. Decide clocks 1, 3, 4 from the facts and write the decision and its reason in the register.
8. Prepare the notices (A8); the maintainer sends.
9. Recover; check restored data before use (A10).
10. Conclude: after-action report (A10); update A5 with what the provider's behaviour taught.

By when it was noticed:
- (a) Step 1, then the check in step 3 without waiting for the reply, and step 6 at once: end the sessions, then replace the keys the provider holds or can see, and pause the affected feature if needed, before the scope is known. Then steps 2, 4, 5 and 7 to 10.
- (b) Step 1, then save Kolwen's own logs for the days the provider names. Then steps 2 to 10.
- (c) Step 1, the check in step 3 and step 6; then save Kolwen's own logs that are left and write down which are gone; ask the provider (step 4) when it began and whether it has stopped; read those logs from today back to that day. Then steps 2, 5 and 7 to 10.

**Playbook 2: Kolwen's own breach (a service, an account, a deploy).**
1. Record the time of the first report and how it came (A11).
2. Verify the facts (A3); if the facts are not yet clear, keep investigating and write down why.
3. Contain: disable the affected component or account; end the sessions, then revoke and rotate credentials; preserve logs and the deployed commit before changing anything.
4. If the breach touches mail Kolwen sends through an e-mail-sending provider (the sending credentials, the list of addresses, or the content of mail sent or queued), tell that provider at once through its security contact and ask it, as the case needs, to stop misuse of Kolwen's sending account, stop affected sends still queued, preserve its logs for the incident, and help contain exposed addresses or content; record the time Kolwen told it in the register (A9). Kolwen owes this step from its own duty to contain a breach across every provider that holds customer data (A1, A5), whatever that provider's own terms say.
5. Declare the incident and start the clock sheet at the time Kolwen first knew (A3).
6. Scope: which people, which records, which kinds of data (confidentiality, integrity, availability); look beyond the first target for the same activity elsewhere.
7. Set the data-breach level (A4) and, where the service is affected, the SEV (A4a); decide clocks 1, 3, 4; draft and send notices (A8).
8. Eradicate: remove the cause and the entry points; fix the flaw.
9. Recover: restore from a tested backup; check it for compromise; verify; declare the end of recovery on stated criteria.
10. Conclude with the after-action report.

By when it was noticed:
- (a) Step 1, then step 3 in this order: end the sessions, replace the keys, switch off the affected part or account if it still does harm, write down the deployed commit, save the logs, and only then put the last good version back, with every address that was taken off (where the bad deploy is not Kolwen's, Playbook 9 instead, which takes the deploy down). Then steps 2 and 4 to 10.
- (b) Step 1, then download the logs (the first part of step 3) before anything else. Then the rest of step 3, ending the other sessions before the keys are replaced, and steps 2 and 4 to 10.
- (c) Steps 1 and 2, then take the data as read and the keys as used: end the other sessions, then replace the keys, and save the logs that are left (step 3); look for sessions, tokens and deploys nobody in Kolwen made, end them and switch off any part still in use (a deploy that is not Kolwen's: Playbook 9), and work back to the first sign. Then steps 4 to 10.

**Playbook 3: a leaked key or secret.**
1. Treat any key that appeared in a public place, a log, a ticket or a message as compromised from the time it was exposed.
2. Revoke it at its issuer at once, end the sessions it could have opened, and only then make the new key; do not wait to learn whether it was used.
3. Find what it could reach and read the provider's access log for use of it since the exposure; preserve the log.
4. If personal data could have been read with it, this is Playbook 2 from step 2.
5. Find how it leaked and remove that route; search the repository history and the deployed artifacts for the same secret.
6. Record the key's name (never its value), the exposure and revocation times, and what the log showed.

By when it was noticed:
- (a) Steps 1 and 2 first; where revoking already made a new key (Cloudflare's Roll), make another once the sessions are ended. Then steps 3 to 6.
- (b) Steps 1 and 2 first, the sessions ended before the new key, then save the issuer's log before it rolls away. Then steps 3 to 6.
- (c) Steps 1 and 2 first, the sessions ended before the new key, then save the logs that are left and write down which are gone; take the key as used from the day it was exposed: look for other keys, tokens or sessions made with it that still live, and find that day with `git log -S`. Then steps 3 to 6.

**Playbook 4: data loss or unavailability.**
1. Record the start time and what is unavailable.
2. Decide whether personal data is unavailable or destroyed (an availability breach, PDPC notice ข้อ 4(3)): if people cannot reach their data for longer than a normal outage, treat it as Playbook 2.
3. Restore from the last tested backup; check the restored data for integrity and compromise before use.
4. If no usable backup exists, say so in the register: that is a finding for the after-action report and a likely notifiable breach (the Office's example 4, ransomware with no backup, is notifiable).
5. Test backups on a schedule so that step 3 is known to work (B3).

By when it was noticed:
- (a) Step 1, then stop what is deleting or overwriting (the workflow, the deploy or the job) before any restore; restore over nothing until it has stopped. Then steps 2 to 5.
- (b) Step 1, then save the logs, and list what is missing and whose it is. Then steps 2 to 5.
- (c) Step 1, then save the logs that are left and write down which are gone; take the data as lost since the last day it was seen whole, check that nothing is still deleting, and choose the newest backup from before the loss, check that it is whole, then restore from it (step 3); write down which backups have already been overwritten. Then steps 2, 4 and 5.

*Sources: NIST SP 800-61 Rev. 3 RS.MA to RS.MI, RC.RP; CISA Cybersecurity Incident and Vulnerability Response Playbooks (November 2021); ISO/IEC 27035-3:2020 (abstract); the PDPC Office's guide v1.0 (15 December B.E. 2565), examples 2, 4, 7.*

**Playbook 5: a critical vulnerability with a short exploit window (a dependency, a provider, the platform).**
1. Write down the time the advisory was read, the component and its version, and who read it.
2. Triage: is it critical, does Kolwen run it, is it being exploited, and can it be reached from outside? Set the data-breach level (A4).
3. Read the advisory and any provider patch notice. Do not run published exploit code unless an expert has assessed that it contains no backdoor or other malicious behaviour.
4. Where no fix exists yet, isolate the component or disable it.
5. Update external-facing systems first, then internal ones; within each, update the systems that are not business-critical first, through accelerated rings.
6. Check the dependency pins and lock files for the component's version.
7. If the component held a key or token, rotate it (Playbook 3, from step 2).
8. Investigate for compromise while updating; harden, re-enable, then hunt through the logs for the component's exploit window.
9. Record each step's time. Clock 1 runs once there are grounds to believe that personal data was breached, at whatever step that comes, and it is counted from the time Kolwen first knew (A3); record both times. The level (A4) says whether a notice is sent. Each other clock in A6 starts from its own trigger there.
10. Where the flaw is actively exploited (reliable evidence that somebody has used it without permission) and sits in a product with digital elements that Kolwen supplies in the European Union, the Cyber Resilience Act runs (Regulation (EU) 2024/2847, Art. 14(1), (2) and (8)): an early warning without undue delay and in any event within 24 hours of first knowing of that use, a notification without undue delay and in any event within 72 hours of it, a final report no later than 14 days after a corrective or mitigating measure is available, and the users told. Whether a Kolwen piece is such a product is [to be confirmed with counsel before this plan is final].

By when it was noticed:
- (a) Steps 1 and 2, then step 4 first: isolate or switch off the component. Then steps 3 and 5 to 10.
- (b) Steps 1 and 2, then save the logs of the days between the advisory and the fix. Then steps 3 to 10.
- (c) Steps 1 and 2, then save the logs that are left and write down which are gone; take the component as used against Kolwen, check for signs that someone is still in, and read the logs back to the day the flaw became public. Then steps 3 to 10, isolating first and updating after.

*Sources: NCSC (UK), "Responding to active exploitation of vulnerabilities" v2.1 (1 May 2026); NCSC (UK) blogs "Preparing for a 'vulnerability patch wave'" (1 May 2026), "Why cyber defenders need to be ready for frontier AI" (30 March 2026) and "Retaining defensive advantage in the age of frontier AI cyber capabilities" (15 April 2026); FS-ISAC Sector Risk Advisory "Preparing the Enterprise for AI-Enabled Vulnerability Discovery" (19 April 2026); Canadian Centre for Cyber Security, ITSAP.10.050 "Frontier artificial intelligence" (May 2026); Bank of England, FCA and HM Treasury joint statement (15 May 2026); European Central Bank, Banking Supervision letter SSM-2026-0301 (7 July 2026).*

**Playbook 6: a fake call, message or file that asks the maintainer to run a command, share a key or change an account.**
1. Write down the time and the channel it came through, and keep the original.
2. Verify out of band: call back on a number already known to belong to the requester, or use a channel already in use. Never use a number, link or address that the message itself gave.
3. Run no command, change no account and open no file on the request of the message or call.
4. Share no key or credential on a call. If a secret was shared, it is Playbook 3 from step 1.
5. Check whether anything was done; if an account or file was touched, treat it as Playbook 2 from step 2.
6. Record it in the register even when nothing was lost.

By when it was noticed:
- (a) Step 1, then end the call or chat. Before step 4: if anything was run or opened, close it and take the computer off the network. Then step 4, straight after: if a secret was shared, Playbook 3 at once (from the second device named on your printed sheet, if anything was run or opened). Then steps 2, 3, 5 and 6.
- (b) First, if anything was run or opened, close it and take the computer off the network. Then step 1, keep the message, the number and the time, and list everything said, opened, run or shared. Then step 4 (from the second device named on your printed sheet, if anything was run or opened), then steps 2, 3, 5 and 6.
- (c) Step 1, then, if anything was run or opened, close it and take the computer off the network first; then take what was shared as used (Playbook 3 at once, from the second device named on your printed sheet if anything was run or opened) and what was run as still there; save the logs that are left and write down which are gone; look for sessions and keys made since that day. Then steps 2, 3, 5 and 6.
- In all three, where a one-time code or a password was given away, call the bank or the service it belongs to on a number you already had (a bank: the number on the back of your card).

*Sources: Canadian Centre for Cyber Security, ITSAP.10.050 "Frontier artificial intelligence" (May 2026).*

**Playbook 7: an attack on Kolwen's AI service itself (prompt injection, tool or agent misuse, extraction, abuse of keys and quota)** (to check against ISO/IEC 27090 when bought)
1. Write down the time and how it was found: a report, a log, or an output.
2. Verify the facts: which input, which tool or agent, and which output.
3. Preserve the logs before changing anything. Prompts may hold personal data, so handle them as sensitive.
4. Contain: disable the tool or the agent, narrow its permissions, rotate the keys it used, and tighten the rate limits.
5. Scope what the output exposed: which users, which records, which kinds of data.
6. Set the data-breach level (A4). Clock 1 runs once there are grounds to believe that personal data was breached, at whatever step that comes, and it is counted from the time Kolwen first knew (A3); record both times. The level (A4) says whether a notice is sent. Each other clock in A6 starts from its own trigger there.
7. Tell the downstream stakeholders who rely on the service, as the GOVERN 2.1 line of NIST AI 600-1 asks.
8. Recover, then review the response after the fact, as the MANAGE 4.3 line of NIST AI 600-1 asks: was each step followed, and was it effective?

By when it was noticed:
- (a) Step 4 first, all of it: switch the tool or the agent off, replace the keys it used, narrow its permissions and tighten the rate limits. Then steps 1 to 3 and 5 to 8.
- (b) Steps 1 and 3 first: save the logs, handled as sensitive. Then step 2, the inputs, the tools and the outputs, and steps 4 to 8.
- (c) Steps 1 and 3 first: save the logs that are left and write down which are gone. Then step 2; take what the output showed as read by someone, check that the same input no longer works (if it still works, step 4 at once), and work back to the first such input. Then steps 4 to 8.

*Sources: NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (March 2025); NIST AI 600-1, "Generative Artificial Intelligence Profile" (26 July 2024); OWASP Top 10 for LLM Applications 2025; OWASP Top 10 for Agentic Applications 2026 (Version 2026, December 2025); NCSC (UK) and partners, "Guidelines for secure AI system development" (27 November 2023); CISA and partners, "Careful Adoption of Agentic Artificial Intelligence (AI) Services" (1 May 2026).*

**ISO/IEC 27090.** The rows marked "(to check against ISO/IEC 27090 when bought)" wait on ISO/IEC 27090:2026 (Edition 1, October 2026, 56 pages), which is not bought now. It is bought when a real-world AI attack, at Kolwen or elsewhere, needs to be traced against it, and then with ISO's separate licence for machine-learning use, because AI tools take part in a response (A2): ISO's Customer Licence Agreement bars using a publication for or related to machine learning without that licence (section 7(b)), and a single-user copy cannot be shared (section 4(i)). Until then the patterns of real attacks come from MITRE ATLAS (release v2026.10, 28 October 2026, 77 case studies) and the OWASP lists cited above.

**Playbook 8: ransomware or a destructive event (encrypted, wiped or deleted data; a wiper; a destructive insider or agent).**
1. Write down the time it was found, how it was found, and what is unavailable or changed.
2. Verify the facts (A3). Isolate the affected systems at once, and use the out-of-band channel in A11 for every message about the event.
3. Preserve the deployed state and the logs before changing anything.
4. Look for tools that impair backups (for example vssadmin, wbadmin and bcdedit), and record what was found.
5. Scope the event and check for exfiltration: data copied out is a second breach, handled as Playbook 2.
6. Check the backups for integrity and for dropper malware before restoring. "Care must be taken to identify such dropper malware before rebuilding from backups to prevent continuing compromises."
7. Restore in priority order from the offline or immutable copy (A1). **None exists yet:** until one does, restore this repository from GitHub or from a clone that the event did not reach, check it against a commit known to be good from before the first sign, and write in the register that there was no offline copy.
8. Harden before reconnecting.
9. Record each decision and each restore time. Clock 1 runs once there are grounds to believe that personal data was breached, at whatever step that comes, and it is counted from the time Kolwen first knew (A3); record both times. The level (A4) says whether a notice is sent. Each other clock in A6 starts from its own trigger there. The availability reading of an encrypted-then-restored store is at the end of A3. A plain loss with no attacker is Playbook 4, and is not handled here.

**A machine under attack: off the network first, then left on or powered off.**
1. Cut the machine from the network, always first.
2. Then look whether files still change (the lines to look with are below). If they have stopped, leave it on. If they are still changing, or the network cannot be cut, power it off. Where nobody can tell, or the look takes too long, a stop is not found, so power it off.
   - Windows, in that folder (and below), twice, 10 s apart, the same five lines = no change seen: `"clock $((Get-Date).ToString('HH:mm:ss'))"; Get-ChildItem -Recurse -File | Sort-Object LastWriteTime -Descending | Select-Object -First 5 | ForEach-Object { "$($_.LastWriteTime.ToString('HH:mm:ss')) $($_.FullName)" }`
   - Linux (tried in Git Bash, while changing): `find . -mmin -1 -type f | wc -l`.
3. A powered-off machine loses what is only in its memory: what ran, what it was connected to, perhaps a key. So the choice, its minute and why go into the register (A9).

The reason: while the attack still runs, a machine left on keeps losing files; once it has stopped, powering off saves no file and loses the memory. The numbers behind this are from our own drill and are not a measure of a real attack: a scratch tree of 200 small files, overwritten by a stand-in program on one Windows machine. Left running to the end, all 200 were lost (5 runs). Ended after 20 seconds, a median of 96 were lost (3 runs). With the stand-in stopping by itself after 50 files and the machine left on, 50 were lost and 150 untouched (3 runs). A real power cut was not tried. A look by time does not show a change that sets the old time back (1 run: all 200 were lost in the end, and the rewritten file that was looked for was not among the five newest), so "nothing new" is not proof; the drill's one sign that still showed it was a file that no longer reads as itself.

By when it was noticed:
- (a) Step 2 first, the isolation before the check of the facts: take the affected systems off the network, and make sure no backup copy is connected to them; delete nothing and wipe nothing; then, for a machine, the rule above. Then steps 1, 3 and 4, and the rest in order.
- (b) Cut the network first: take the affected systems off it (the isolation of step 2). Then steps 1 and 3: save the logs and the deployed state, and list what is changed or gone. Then the rest of step 2, and steps 4 to 9.
- (c) Cut the network first, as in (b); then steps 1 and 3, then take the data as copied out (Playbook 2) until the logs show otherwise, and choose a backup from before the first sign. Then the rest of step 2, and steps 4 to 9.

*Sources: NIST IR 8374 Rev. 1, "Ransomware Risk Management: A CSF 2.0 Community Profile" (June 2026); NIST SP 800-184, Guide for Cybersecurity Event Recovery (December 2016); NIST SP 800-61 Rev. 3 (April 2025); CISA #StopRansomware Guide (September 2023, the web page read).*

**Playbook 9: a tampered build of Kolwen's own product reaches users (a package, an extension, a download or a deploy that carries code Kolwen did not write or release).**
1. Write down the time it was found, how it was found, and which artifact, version and channel it is.
2. Freeze publishing first (the freeze in step 3), or do both in one step: whoever holds the pipeline puts up another meanwhile. Then pull the build and stop the channel: remove the bad versions where the registry or store allows it, and take down the download or the deploy, after writing down every address it answered on. If it is the site, delete the Worker's Cron Trigger too (`triggers.crons` in `wrangler.jsonc`): it runs every 15 minutes whether or not an address answers. The addresses, and the Cron Trigger before them, go back only when steps 3 and 4 are done and the last good version is the one deployed ("Switching on again", above).
3. Freeze publishing on every path until the way in is found and closed; audit who and what could publish, and confirm that no other artifact was changed. Suspend or remove the registry's trusted-publisher record for the affected project (PyPI, and npm for `kolwen`) until the way in is found and closed; re-create it only after the publishing workflow has been reviewed. The PyPI and npm publish workflows use Trusted Publishing with no stored token (`SECURITY.md`; `governance/access-control.md`; `CONTRIBUTING.md`), so rotating credentials (step 4) does not end the trust the registry places in the workflow.
4. End the other sessions, then rotate every credential the build and publishing pipeline held or could read, from the second device named on your printed sheet, and treat anything else the pipeline's environment could read as exposed.
5. Publish the bad versions' hashes, a check script users can run, and the indicators of compromise.
6. Tell users plainly that uninstalling the bad version may not be enough where it left something running, and what to look for and remove.
7. Set the data-breach level (A4). Clock 1 runs once there are grounds to believe that personal data was breached, at whatever step that comes, and it is counted from the time Kolwen first knew (A3); record both times. The level (A4) says whether a notice is sent. Each other clock in A6 starts from its own trigger there. Where the piece is a product with digital elements made available in the European Union, a build that "has led or is capable of leading to the introduction or execution of malicious code" is a severe incident under the Cyber Resilience Act (Regulation (EU) 2024/2847, Art. 14(5)(b)): an early warning "without undue delay and in any event within 24 hours", an incident notification within 72 hours and a final report "within one month", sent to the CSIRT designated as coordinator and to ENISA (Art. 14(3), (4)). Whether a Kolwen piece is such a product is [to be confirmed with counsel before this plan is final].
8. Record each decision and its time, and write the after-action report (A10).

By when it was noticed:
- (a) Freeze publishing (step 3), keep one copy of the bad build and its fingerprint, then pull it (step 2). Then steps 1 and 3 to 8.
- (b) Step 1 first, then save the publishing run's log and the bad build. Then the freeze of step 3, then step 2, then steps 3 to 8.
- (c) Save the logs that are left and one copy of each bad build with its fingerprint, and write down which are gone; then steps 2 and 3 at once, with step 4: freeze publishing, pull the bad versions, end the other sessions, then take every credential the pipeline held or could read as used and replace it. Then check every version published since the first bad one, not only the last; then steps 1 and 5 to 8.

*Sources: Cursor, "Security notice — malicious version of Anthropic.claude-code (2.1.312 and 2.1.313) identified in the Cursor VS Code Extension Marketplace" (29 October 2026, updated 30 October 2026); Codecov's security update on its Bash Uploader (15 April 2021); CISA's alert on the supply chain compromise of the npm ecosystem (23 September 2025); Regulation (EU) 2024/2847 (Cyber Resilience Act), Art. 14.*

### A8. Notices drafted in advance

Templates with blanks. The maintainer sends; each is read by counsel before the plan is final.

**The Office's form.** A notice to the Office is written on the Office's own form, แบบฟอร์มการแจ้งเหตุการละเมิดข้อมูลส่วนบุคคล, and e-mailed to saraban@pdpc.or.th, the address the form itself gives (read 2026-12-23 at the form linked from <https://www.pdpc.or.th/17259/>). The form does not say whether English is accepted, so it is written in Thai. For ransomware it asks for a check of the computer traffic data to be attached where possible. Still open: who the coordinator is (the form wants a data protection officer, a coordinator or an authorised person, with a copy of the appointment), and how a person without a company fills the item on legal standing.

**(i) To the Office (PDPC notice ข้อ 6, four content items "as far as can be stated").** Notice of a personal data breach by Kolwen, a data controller. Time we first knew: \_\_\_ (and how). Time there were grounds to believe: \_\_\_. 1. Nature and kind of the breach (confidentiality, integrity or availability); number of people or records affected: \_\_\_ (approximate figures are allowed). 2. Contact for more information: \_\_\_. 3. Likely effects on the people: \_\_\_. 4. Measures taken or planned to prevent, stop or fix the breach and to reduce harm: \_\_\_. Information not yet known and when it will follow: \_\_\_. If sent after 72 hours: the reasons: \_\_\_.

**(ii) A request to be excused for lateness (ข้อ 7).** The facts and the reasons the notice could not be made within 72 hours: \_\_\_; the time we became aware: \_\_\_; what we have done since: \_\_\_. Sent promptly and not later than 15 days after awareness.

**(iii) To a customer, where Kolwen is the processor (clock 3).** A dedicated message, not combined with other news. What happened and when: \_\_\_. What data of yours was involved: \_\_\_. What we have done: \_\_\_. What you may need to do as the controller of that data: \_\_\_. Contact: \_\_\_. Where the controller channel is not safe to use (compromised), a second channel is used.

**(iv) To the people affected, high risk (clock 4; ข้อ 10; GDPR Art 34(2)).** A dedicated message in plain language in the language of the person's last contact: a summary of what happened; contact for questions; the likely effects; what Kolwen has done; and what the person can do to protect themselves (for example, change a password). Not sent through a channel the breach compromised. Not only a press release or a blog post. Where individual notice is impossible (no contact details), a group or public notice by mass media, online social media or electronic means, which must not cause harm (ข้อ 11).

**(v) Media holding line.** One paragraph, approved by the maintainer: that an incident is being handled, what is known, what people should do, where updates will appear. No speculation about cause or number.

**(vi) The exemption file (ข้อ 9).** Where Kolwen will claim that no notice to the Office is needed, it records at once the proof: for example data that cannot identify a person, or data not in a usable state because of adequate technical measures such as encryption, with the key intact. A decision not to notify is written down with its reason (EDPB para 125). For data an attacker encrypted and Kolwen restored from a copy, the claim is no risk, not the encryption example above, and its proof is the exfiltration check and the restore log (A3). The file also holds the severity assessment of A4, with the ข้อ 12 factors weighed, and the record of the check that the restored data is clean and usable before it is relied on (Playbook 8, step 6; A10) [to be confirmed with counsel before this plan is final].

**(vii) Public service notice (SEV-1 and SEV-2; A4b), in English and in Thai with the same content.** Times are given in UTC and in Thai time (UTC+7). Each blank is filled before posting.

English:

- *First notice:* "[SEV-n] [what is affected] since [time, UTC and Thai time]. What still works: \_\_\_. What we are doing: \_\_\_. The cause is under investigation. Next update by [time, UTC and Thai time]."
- *Update:* "[SEV-n] Update at [time, UTC and Thai time]. [what is affected] since [time, UTC and Thai time]. What changed since the last update: \_\_\_. [Or: Nothing has changed since the last update.] What we are doing: \_\_\_. The cause is under investigation. [Or, once it is known: Cause: \_\_\_. For a vulnerability not yet disclosed, say only that details follow under SECURITY.md.] Next update by [time, UTC and Thai time]."
- *Closing notice:* "[SEV-n] Closed at [time, UTC and Thai time]. [what was affected] was affected from [time, UTC and Thai time] to [time, UTC and Thai time]. What we did: \_\_\_. Cause: \_\_\_ [if known; if not, say it is still under investigation. For a vulnerability not yet disclosed, say only that details follow under SECURITY.md]. Data: \_\_\_ [lost, changed, or seen by someone who should not have seen it; none of these; or not yet known, and when we will say. A personal-data breach is also told under A6]. We aim to publish the postmortem by [date, 5 business days after closing, A4b]; if it will take longer, we will say here when it will come."

ภาษาไทย:

- *ประกาศแรก:* "[SEV-n] [สิ่งที่ได้รับผลกระทบ] ตั้งแต่ [เวลา UTC และเวลาประเทศไทย] ที่ยังใช้งานได้: \_\_\_ สิ่งที่เรากำลังดำเนินการ: \_\_\_ สาเหตุอยู่ระหว่างตรวจสอบ อัปเดตครั้งถัดไปภายใน [เวลา UTC และเวลาประเทศไทย]"
- *อัปเดต:* "[SEV-n] อัปเดตเมื่อ [เวลา UTC และเวลาประเทศไทย] [สิ่งที่ได้รับผลกระทบ] ตั้งแต่ [เวลา UTC และเวลาประเทศไทย] สิ่งที่เปลี่ยนตั้งแต่อัปเดตครั้งก่อน: \_\_\_ [หรือ: ยังไม่มีอะไรเปลี่ยนตั้งแต่อัปเดตครั้งก่อน] สิ่งที่เรากำลังดำเนินการ: \_\_\_ สาเหตุอยู่ระหว่างตรวจสอบ [หรือเมื่อทราบแล้ว: สาเหตุ: \_\_\_ หากเป็นช่องโหว่ที่ยังไม่เปิดเผย ให้แจ้งเพียงว่ารายละเอียดจะตามมาตาม SECURITY.md] อัปเดตครั้งถัดไปภายใน [เวลา UTC และเวลาประเทศไทย]"
- *ประกาศปิดเหตุการณ์:* "[SEV-n] ปิดเหตุการณ์เมื่อ [เวลา UTC และเวลาประเทศไทย] [สิ่งที่ได้รับผลกระทบ] ได้รับผลกระทบตั้งแต่ [เวลา UTC และเวลาประเทศไทย] ถึง [เวลา UTC และเวลาประเทศไทย] สิ่งที่เราดำเนินการไปแล้ว: \_\_\_ สาเหตุ: \_\_\_ [หากทราบแล้วให้ระบุ หากยังไม่ทราบ ให้แจ้งว่ายังอยู่ระหว่างตรวจสอบ หากเป็นช่องโหว่ที่ยังไม่เปิดเผย ให้แจ้งเพียงว่ารายละเอียดจะตามมาตาม SECURITY.md] ข้อมูล: \_\_\_ [สูญหาย ถูกแก้ไข หรือถูกผู้ไม่มีสิทธิ์เข้าถึง หรือไม่มีทั้งสามอย่าง หรือยังไม่ทราบ และจะแจ้งเมื่อใด หากเป็นเหตุละเมิดข้อมูลส่วนบุคคล ให้แจ้งตาม A6 ด้วย] เราตั้งเป้าเผยแพร่รายงานหลังเหตุการณ์ (postmortem) ภายในวันที่ [วันที่ 5 วันทำการหลังปิดเหตุการณ์ ตาม A4b] หากจะใช้เวลานานกว่านั้น เราจะแจ้งที่นี่ว่าจะเผยแพร่เมื่อใด"

*Sources: PDPC notice B.E. 2565 ข้อ 6, 7, 9, 10, 11, 12; GDPR Arts 33(3), 34(2); EDPB Guidelines 9/2022 v2.0 paras 85 to 92, 125; NIST SP 800-61 Rev. 3 RS.CO-02.*

**(viii) Closing notices, one for each kind of reader, in English and in Thai with the same content.** Closing notices go to everyone who was sent a notice of this incident, and to nobody else through this door: the public has its own closing notice in (vii). Another authority or agency that was told (A6) has no template here: counsel says what closing or final report it is sent, and in what words. Each one goes through the channel the first notice used or, where the breach compromised that channel, through a second one, as in (iii); never through a channel the breach compromised. A closing notice gives no new cause for alarm and hides none: what is still not known is said, with when it will be said. A fact still owed to the Office, to a customer or to the people affected goes at once, under the clocks of A6; it never waits for a closing notice. Kolwen sends these by its own choice, except where a law or an agreement asks for a closing or final report. The EU Cyber Resilience Act asks a manufacturer for a final report to the CSIRT and ENISA (Art. 14(2)(c), 14(4)(c)); that is a separate report with its own clock, and these templates do not serve as it. A customer agreement may ask for one too. The first notices to the Office, to a customer and to the people affected stay in (i) to (iv). [to be confirmed with counsel before this plan is final]

The blanks, the same names in every template: incident id; when it happened (the Office's, the customer's and the person's notices; the provider's leaves it out); what happened, in one sentence; what was affected; the people and records affected, as finally counted (the Office's and the customer's notices; the other two leave it out); what was done; what the reader may need to do, or that nothing is asked of them (the Office's notice asks nothing of it, so it leaves that blank out); the day it closed; what is still not known, and when we will write about it; where to ask. Times are in UTC and in Thai time (UTC+7), as in (vii). To the Office the Thai text is the one sent, and the English is for reading. Every other reader gets the language of their last contact with us.

Of each pair in square brackets one is kept. A line that there is no risk is written only where the facts in the message show it. For a vulnerability not yet disclosed, a closing notice says only that details follow under `SECURITY.md`.

ในวงเล็บเหลี่ยมแต่ละคู่ ให้เหลือไว้อย่างเดียว ผู้ร่างเขียนว่าไม่มีความเสี่ยงได้ ต่อเมื่อข้อเท็จจริงในข้อความนั้นแสดงให้เห็นเท่านั้น หากเป็นช่องโหว่ที่ยังไม่เปิดเผย หนังสือแจ้งปิดเหตุการณ์แจ้งเพียงว่ารายละเอียดจะตามมาตาม `SECURITY.md` ข้อเท็จจริงที่ยังค้างแจ้งต่อสำนักงาน ลูกค้า หรือผู้ได้รับผลกระทบ ให้แจ้งทันทีตามกำหนดเวลาใน A6 ไม่รอหนังสือแจ้งปิดเหตุการณ์

English:

- *(a) To the Office:* "Kolwen, as data controller, reports further on the incident it first notified on \_\_\_ (the Office's reference number, if it gave one: \_\_\_). Kolwen has finished its handling of the incident. Incident id: \_\_\_. Day it closed: \_\_\_. When it happened (from \_\_\_ to \_\_\_, as finally known). What happened, in one sentence: \_\_\_. Kind of breach: \_\_\_. What was affected: \_\_\_. What was done: \_\_\_. Likely effects on the people, as finally judged: \_\_\_. The people affected were told: [on \_\_\_, how many: \_\_\_ / not told, because: \_\_\_]. Facts that differ from what we first sent, how, and the day we sent you each: \_\_\_. The people and records affected, as finally counted: \_\_\_. Measures that stay in place: \_\_\_. What is still not known, and when we will write about it: [\_\_\_ / nothing]. We will write again if any of this changes. Where to ask: \_\_\_."
- *(b) To a customer, where Kolwen is the processor:* "On \_\_\_ we told you of an incident that involved data you send through our service. Incident id: \_\_\_. When it happened (from \_\_\_ to \_\_\_, as finally known). What happened, in one sentence: \_\_\_. What was affected (your data, as finally known): \_\_\_. The people and records affected, as finally counted: \_\_\_. What differs from what we first told you, and the day we told you each: \_\_\_. What was done: \_\_\_. What you may need to do as the controller of that data: [\_\_\_ / we ask nothing of you]. Day it closed: \_\_\_. What is still not known, and when we will write about it: [\_\_\_ / nothing]. We will write again if any of this changes. Where to ask: \_\_\_."
- *(c) To a person whose data was affected:* a message of its own, in the language of the person's last contact with us. "On \_\_\_ we told you about incident \_\_\_. That incident was closed on \_\_\_. When it happened (from \_\_\_ to \_\_\_, as finally known). What happened, in one sentence: \_\_\_. What was affected: \_\_\_. What was done: \_\_\_. What you may need to do: [\_\_\_ / we ask nothing more of you]. What is still not known, and when we will write about it: [\_\_\_ / nothing]. If we learn something new that matters to you, we will tell you, or say it publicly where we can no longer reach you one by one. Where to ask: \_\_\_."
- *(d) To a provider:* "Closing of an incident. Incident id: \_\_\_. What happened, in one sentence: \_\_\_. What was affected (of Kolwen's, at your service): \_\_\_. What was done: \_\_\_. What you did, or we asked you to do: \_\_\_. What you may need to do: [\_\_\_ (for example, a log kept or a report you still owe) / nothing is open]. Day it closed: \_\_\_. What is still not known, and when we will write about it: [\_\_\_ / nothing]. We will write again if any of this changes. Where to ask: \_\_\_."

ภาษาไทย:

- *(a) ถึงสำนักงาน:* "Kolwen ในฐานะผู้ควบคุมข้อมูลส่วนบุคคล ขอรายงานเพิ่มเติมต่อจากที่ได้แจ้งเหตุครั้งแรกเมื่อวันที่ \_\_\_ (เลขที่อ้างอิงที่สำนักงานออกให้ ถ้ามี: \_\_\_) Kolwen ได้ดำเนินการต่อเหตุการณ์นี้เสร็จสิ้นแล้ว รหัสเหตุการณ์: \_\_\_ วันที่ปิดเหตุการณ์: \_\_\_ ช่วงเวลาที่เกิดเหตุ (ตั้งแต่ \_\_\_ ถึง \_\_\_ ตามที่ทราบในขั้นสุดท้าย) สิ่งที่เกิดขึ้น (หนึ่งประโยค): \_\_\_ ลักษณะของเหตุละเมิด: \_\_\_ สิ่งที่ได้รับผลกระทบ: \_\_\_ สิ่งที่ดำเนินการแล้ว: \_\_\_ ผลกระทบที่น่าจะเกิดกับบุคคล ตามที่ประเมินขั้นสุดท้าย: \_\_\_ การแจ้งผู้ได้รับผลกระทบ: [แจ้งแล้วเมื่อวันที่ \_\_\_ จำนวน \_\_\_ ราย / ไม่ได้แจ้ง เพราะ \_\_\_] ข้อเท็จจริงที่แตกต่างจากที่แจ้งไว้ครั้งแรก ต่างอย่างไร และวันที่เราแจ้งแต่ละข้อให้ทราบ: \_\_\_ จำนวนบุคคลและรายการข้อมูลที่ได้รับผลกระทบ ตามที่นับได้ในขั้นสุดท้าย: \_\_\_ มาตรการที่ยังคงอยู่: \_\_\_ สิ่งที่ยังไม่ทราบ และเราจะแจ้งเมื่อใด: [\_\_\_ / ไม่มี] หากข้อมูลข้างต้นเปลี่ยนแปลง เราจะแจ้งให้สำนักงานทราบอีกครั้ง ช่องทางสอบถาม: \_\_\_"
- *(b) ถึงลูกค้าเมื่อ Kolwen เป็นผู้ประมวลผล:* "เมื่อวันที่ \_\_\_ เราได้แจ้งให้ท่านทราบถึงเหตุการณ์ที่เกี่ยวกับข้อมูลที่ท่านส่งผ่านบริการของเรา รหัสเหตุการณ์: \_\_\_ ช่วงเวลาที่เกิดเหตุ (ตั้งแต่ \_\_\_ ถึง \_\_\_ ตามที่ทราบในขั้นสุดท้าย) สิ่งที่เกิดขึ้น (หนึ่งประโยค): \_\_\_ สิ่งที่ได้รับผลกระทบ (ข้อมูลของท่าน ตามที่ทราบในขั้นสุดท้าย): \_\_\_ จำนวนบุคคลและรายการข้อมูลที่ได้รับผลกระทบ ตามที่นับได้ในขั้นสุดท้าย: \_\_\_ สิ่งที่แตกต่างจากที่เราแจ้งครั้งแรก และวันที่เราแจ้งท่านแต่ละข้อ: \_\_\_ สิ่งที่ดำเนินการแล้ว: \_\_\_ สิ่งที่ท่านอาจต้องทำในฐานะผู้ควบคุมข้อมูลส่วนบุคคล: [\_\_\_ / เราไม่ขอให้ท่านดำเนินการใด] วันที่ปิดเหตุการณ์: \_\_\_ สิ่งที่ยังไม่ทราบ และเราจะแจ้งเมื่อใด: [\_\_\_ / ไม่มี] หากข้อมูลข้างต้นเปลี่ยนแปลง เราจะแจ้งให้ท่านทราบอีกครั้ง ช่องทางสอบถาม: \_\_\_"
- *(c) ถึงผู้ที่ข้อมูลได้รับผลกระทบ:* เป็นข้อความของตัวเอง ใช้ภาษาที่บุคคลนั้นใช้ติดต่อกับเราครั้งล่าสุด "เมื่อวันที่ \_\_\_ เราแจ้งคุณเรื่องเหตุการณ์รหัส \_\_\_ เหตุการณ์นี้ปิดแล้วเมื่อวันที่ \_\_\_ ช่วงเวลาที่เกิดเหตุ (ตั้งแต่ \_\_\_ ถึง \_\_\_ ตามที่ทราบในขั้นสุดท้าย) สิ่งที่เกิดขึ้น (หนึ่งประโยค): \_\_\_ สิ่งที่ได้รับผลกระทบ: \_\_\_ สิ่งที่ดำเนินการแล้ว: \_\_\_ สิ่งที่คุณอาจต้องทำ: [\_\_\_ / เราไม่ขอให้คุณดำเนินการเพิ่มเติม] สิ่งที่ยังไม่ทราบ และเราจะแจ้งเมื่อใด: [\_\_\_ / ไม่มี] หากเราทราบข้อมูลใหม่ที่สำคัญต่อคุณ เราจะแจ้งให้คุณทราบ หรือประกาศต่อสาธารณะในกรณีที่เราติดต่อคุณเป็นรายบุคคลไม่ได้แล้ว ช่องทางสอบถาม: \_\_\_"
- *(d) ถึงผู้ให้บริการ:* "แจ้งปิดเรื่อง รหัสเหตุการณ์: \_\_\_ สิ่งที่เกิดขึ้น (หนึ่งประโยค): \_\_\_ สิ่งที่ได้รับผลกระทบ (ของ Kolwen ที่บริการของท่าน): \_\_\_ สิ่งที่ดำเนินการแล้ว: \_\_\_ สิ่งที่ท่านได้ดำเนินการ หรือที่เราขอให้ท่านดำเนินการ: \_\_\_ สิ่งที่ท่านอาจต้องทำ: [\_\_\_ (เช่น บันทึกที่ต้องเก็บรักษาไว้ หรือรายงานที่ท่านยังต้องส่ง) / ไม่มีเรื่องค้างอยู่] วันที่ปิดเหตุการณ์: \_\_\_ สิ่งที่ยังไม่ทราบ และเราจะแจ้งเมื่อใด: [\_\_\_ / ไม่มี] หากข้อมูลข้างต้นเปลี่ยนแปลง เราจะแจ้งให้ท่านทราบอีกครั้ง ช่องทางสอบถาม: \_\_\_"

### A9. The breach register

One register of every breach, notified or not, kept by the incident lead, readable only by those authorized (NIST SP 800-61 Rev. 3 RS.AN-06 R1). Each entry: id; times (first report, awareness, each decision, each notice, end of recovery); source of the report; the kinds and numbers of people and records; the facts, effects and remedial action; for a machine under attack, whether it was left on or powered off, the minute, and why; the data-breach level (A4), the SEV (A4a) where one was set, and their changes; the clock sheet; for each notice sent its text and the time; for each notice not sent its reason; for each kind of reader, how many were told at closing and on which day (people by count or internal id, never by name), and who was told before and not at closing, with the reason; the provider's contact and what it said; the incident class, named by the OWASP or NIST AI 100-2 class name where one fits (to check against ISO/IEC 27090 when bought); the after-action report (or, where A4b files it in the governance folder, a link to it) and its improvement items. It is kept for the period set as the last paragraph of this section says [to be confirmed with counsel before this plan is final].

*Sources: GDPR Art 33(5); EDPB paras 121 to 126; NIST SP 800-53 IR-5; NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" (March 2025); NIST AI 600-1, "Generative Artificial Intelligence Profile" (26 July 2024); OWASP Top 10 for LLM Applications 2025; OWASP Top 10 for Agentic Applications 2026 (Version 2026, December 2025).*

[pending legal review] The incident register records the facts of each breach, its effects, the remedial action and the times Kolwen knew, decided and told whom (GDPR Art. 33(5)), with only as much about the people affected as is needed to show that (Art. 5(1)(c)): counts, kinds of data and an internal account or ticket id, never the leaked data itself. Their names, e-mail addresses and messages stay out of any git repository, because git keeps every version and a deletion does not reach the history. A contact list needed for notices lives in a file outside git and is deleted 30 days after the incident, and any claim or request about it, is closed, as `PRIVACY.md` says; the closing notices are sent and recorded before that day [to be confirmed with counsel before this plan is final]. The paper notes of the first hour follow the same limits, are copied into the register, and are then destroyed. Kolwen has found no number of days for this register in the GDPR or in its notes on Thailand's PDPA and the breach notice under it. So Kolwen sets the period itself, writes down the reason (to show an authority that the duty was met) and reviews it each year; counsel confirms the period, and whether a possible claim justifies a longer one, before it is relied on.

### A10. Recovery and the after-action report

Recovery starts when the incident lead says so, on stated criteria, and checks: backups are created, protected, kept and tested; restoration assets are checked for compromise and integrity before use; restored systems are checked and watched; the end of recovery is declared. The after-action report records the incident, the response and recovery actions, and what was learned (NIST SP 800-61 Rev. 3 RC.RP-03, RC.RP-05, RC.RP-06 R1, PR.DS-11). It names improvement items with an owner and a date (B4). For a SEV-1 or SEV-2 incident the report is the postmortem of A4b, on the target set there. Business continuity and incident response are kept in step; a change in one reviews the other.

**Closing an incident.** The incident lead declares it closed once recovery has ended and the checks above are done, and writes the day and the minute in the register. The lead then fills the blanks of A8 (viii) for each kind of reader that was told. Before they go, a second look: by counsel for the notice to the Office and, until counsel has read these templates, for all four [to be confirmed with counsel]. The maintainer sends them and, for a SEV-1 or SEV-2, posts the public closing notice of (vii); the register records each kind of reader, how many, and the day. If a new fact comes after closing, the incident is opened again under the same id, and everyone who was told of the closing is told; once the list is deleted, people who can no longer be reached one by one are told as A8 (iv) says, by a public notice.

**Backup inventory and recovery catalog.** Every maintained backup is listed with its media, its key identifiers and versions and where each key is held, its configuration and its retention, and each copy is catalogued with its anti-malware scan result; obsolete snapshots are removed. *Sources: NIST SP 800-209 (October 2020), DP-SS-R1, R3(c) and R11; CISA Cross-Sector Cybersecurity Performance Goals 2.0 (December 2025), goal 3.O.*

**Backup retention and erasure.** Backup retention is set against the deletion rule. An erasure on a data subject's request "must cover" the copies or backups too (PDPC notice B.E. 2567, ข้อ 3 para 2); where data cannot be deleted in time, such as data kept in a backup until it is overwritten, ข้อ 4 requires it to be kept in a form that makes it difficult to collect, use or disclose. A locked copy therefore needs a short lock window, or per-customer keys that can be destroyed. That consequence is an inference, not a source's, and is for counsel [to be confirmed with counsel before this plan is final]. CISA's #StopRansomware Guide (September 2023) says: "Use immutable storage with caution as it does not meet compliance criteria for certain regulations and misconfiguration can impose significant cost." *Sources: PDPC notice B.E. 2567 on erasure, destruction and de-identification (Royal Gazette vol. 141, special part 217 ง, 13 August B.E. 2567), ข้อ 3 and ข้อ 4; CISA #StopRansomware Guide (September 2023).*

### A11. Reports in, evidence, sharing, media

- **Reports in.** Anyone can tell Kolwen of a problem through the channels in `## Today` (private vulnerability reporting; `security@kolwen.com`; `/.well-known/security.txt`). A report is taken seriously, read, and answered; the register records the time it was received (NIST SP 800-61 Rev. 3 RS.MA-02 R2).
- **Reporting inside Kolwen.** Anyone working on Kolwen who suspects an incident tells the incident lead at once; the number of hours is [to be confirmed with counsel before this plan is final].
- **Evidence.** What is collected, how long it is kept and who may see it follows Kolwen's retention rules; collected incident data is evidence even where no one will be prosecuted (NIST SP 800-61 Rev. 3 RS.AN-07). Deleting is narrow: named items, never a wide sweep.
- **Information sharing.** Voluntary: Kolwen may share indicators with other providers or a sector body when it helps others; nothing is required today.
- **Media.** Only the maintainer speaks; the holding line is A8(v).
- **AI service output.** Harmful or leaking output from Kolwen's AI service is a reportable event, through the same channels as any report (OWASP Top 10 for LLM Applications 2025; NIST AI 600-1). (to check against ISO/IEC 27090 when bought)
- **Out-of-band channel.** A channel plan for when the normal channels are down or watched: "a strategy for out of band communications should normal business communication channels be disrupted by the ransomware event" (NIST IR 8374 Rev. 1, June 2026). An offline copy of this plan is kept where the responder can reach it with the normal channels gone: "Ensure a hard copy of the plan and an offline version is available." (CISA #StopRansomware Guide, September 2023). Playbook 6 and queue scenario a3 already touch out-of-band channels. The ten incident cards are kept printed beside the offline copy of this plan. Card 8 leaves a blank for the channel, written by hand on the printed copy, never in this repository.

### A12. The plan against NIST SP 800-53 IR-8

| IR-8 asks the plan to | Where |
|---|---|
| provide a roadmap for the incident response capability | this plan, A1 to A12 |
| describe the structure and organization of the capability | A2 |
| fit the organization's mission, size, structure and functions | A2 (one person); A5 |
| define reportable incidents | A3, A4, A6 |
| provide metrics | A1 |
| define resources and management support | A2; B (the drill is the maintainer's time) |
| address the sharing of incident information | A11 |
| be reviewed and approved by a named role; designate responsibility | A1, A2 |
| be distributed, updated after incidents, drills or change, and protected from unauthorized change | A1; this file is in a repository: every change is a commit, checked by the required status checks, with no bypass for any actor on the default branch ([`SECURITY.md`](../SECURITY.md)) |

*Source: NIST SP 800-53 Rev. 5.2.0 IR-8 (catalog of 2026-10-22).*

### A13. Sources and editions

| Source | Edition read | URL |
|---|---|---|
| NIST SP 800-61 Rev. 3 | April 2025 | <https://csrc.nist.gov/pubs/sp/800/61/r3/final> |
| NIST SP 800-84 | September 2006 | <https://csrc.nist.gov/pubs/sp/800/84/final> |
| NIST SP 800-53 Rev. 5.2.0 | catalog last modified 2026-10-22 | <https://github.com/usnistgov/oscal-content/tree/main/nist.gov/SP800-53/rev5> |
| ISO/IEC 27035-1:2023, -2:2023, -3:2020, -4:2024; ISO 22398:2013 | publisher pages (abstract and scope only; the standards' clauses are not public and are not quoted) | <https://www.iso.org/standard/78973.html> and the pages for the others |
| CISA, Cybersecurity Incident and Vulnerability Response Playbooks | November 2021 | <https://www.cisa.gov/resources-tools/resources/federal-government-cybersecurity-incident-and-vulnerability-response-playbooks> |
| FEMA, HSEEP doctrine | January 2020 | <https://www.fema.gov/emergency-managers/national-preparedness/exercises/hseep> |
| EDPB, Guidelines 9/2022 on personal data breach notification, version 2.0 | adopted 2023 | <https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-92022-personal-data-breach-notification-under_en> |
| GDPR Arts 33, 34 | as read through the EDPB guideline and UK GDPR | <https://www.legislation.gov.uk/eur/2016/679/article/33> |
| PDPA B.E. 2562, ss 37(4), 40 | MDES unofficial translation | <https://mdes.go.th/law/detail/1905-Personal-Data-Protection-Act--B-E--2562--2019-> |
| PDPC notice on criteria and procedures for personal data breach notification B.E. 2565 | Royal Gazette vol. 139, special part 292 ง, 15 December B.E. 2565 | <https://www.mdes.go.th/law/detail/6336> |
| PDPC Office, guide to risk assessment and notification v1.0 | 15 December B.E. 2565 (guidance, not law) | the Office's guide on the same site |
| ECB Banking Supervision letter SSM-2026-0301 | 7 July 2026, to significant institutions | <https://www.bankingsupervision.europa.eu/press/letterstobanks/shared/pdf/2026/ssm.2026_letter_on_AI_enabled_cybersecurity_threats.en.pdf> |
| Bank of England, FCA and HM Treasury joint statement | 15 May 2026 | <https://www.bankofengland.co.uk/news/2026/may/boe-fca-and-hm-treasury-joint-statement-on-frontier-ai-models-and-cyber-resilience> |
| HKMA circular "Strengthening Cyber Resilience amid Artificial Intelligence-Empowered Cyber Threats" | 2 June 2026 | <https://brdr.hkma.gov.hk/eng/doc-ldg/docId/getPdf/20260529-8-EN/20260529-8-EN.pdf> |
| Canadian Centre for Cyber Security, ITSAP.10.050 "Frontier artificial intelligence" | May 2026 (modified 29 May 2026) | <https://www.cyber.gc.ca/en/guidance/frontier-artificial-intelligence> |
| NCSC (UK), "Responding to active exploitation of vulnerabilities" | v2.1, 1 May 2026 | <https://www.ncsc.gov.uk/collection/vulnerability-management/guidance/responding-to-active-exploitation> |
| NCSC (UK) blogs: "Preparing for a 'vulnerability patch wave'" (1 May 2026); "Why cyber defenders need to be ready for frontier AI" (30 March 2026); "Retaining defensive advantage in the age of frontier AI cyber capabilities" (15 April 2026) | the three blog pages | <https://www.ncsc.gov.uk/blogs/prepare-for-vulnerability-patch-wave>; <https://www.ncsc.gov.uk/blogs/why-cyber-defenders-need-to-be-ready-for-frontier-ai>; <https://www.ncsc.gov.uk/blogs/retaining-defensive-advantage-in-the-age-of-frontier-ai-cyber-capabilities> |
| FS-ISAC Sector Risk Advisory "Preparing the Enterprise for AI-Enabled Vulnerability Discovery" | 19 April 2026 | <https://www.fsisac.com/hubfs/Knowledge/AI/SectorRiskAdvisory_PreparingtheEnterpriseforAI-EnabledVulnerabilityDiscovery.pdf> |
| NIST AI 100-2 E2025, "Adversarial Machine Learning: A Taxonomy and Terminology of Attacks and Mitigations" | March 2025 (03/24/25 Final) | <https://csrc.nist.gov/pubs/ai/100/2/e2025/final> |
| NIST AI 600-1, "Generative Artificial Intelligence Profile" | 26 July 2024 (page updated 8 April 2026) | <https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence> |
| OWASP Top 10 for LLM Applications | 2025 | <https://genai.owasp.org/llm-top-10/> |
| OWASP Top 10 for Agentic Applications | 2026 (Version 2026, December 2025) | <https://genai.owasp.org/resource/owasp-top-10-for-agentic-applications-for-2026/> |
| NCSC (UK) and partners, "Guidelines for secure AI system development" | 27 November 2023 | <https://www.ncsc.gov.uk/collection/guidelines-secure-ai-system-development> |
| CISA and partners, "Careful Adoption of Agentic Artificial Intelligence (AI) Services" | 1 May 2026 | <https://www.cisa.gov/news-events/news/cisa-us-and-international-partners-release-guide-secure-adoption-agentic-ai> |
| OWASP GenAI Red Teaming Manual | Version 1.0, 20 October 2026 | <https://genai.owasp.org/resource/genai-red-teaming-manual-version-1-0/> |
| EU General-Purpose AI Code of Practice | published 10 July 2025 | <https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai> |
| Prometheus, "Alerting" practices (what to alert on) | page read 2026-11-15 | <https://prometheus.io/docs/practices/alerting/> |
| NIST IR 8374 Rev. 1, "Ransomware Risk Management: A CSF 2.0 Community Profile" | June 2026 (final 11 June 2026) | <https://csrc.nist.gov/pubs/ir/8374/r1/final> |
| NIST SP 800-184, Guide for Cybersecurity Event Recovery | December 2016 | <https://csrc.nist.gov/pubs/sp/800/184/final> |
| NIST SP 800-209, Security Guidelines for Storage Infrastructure | October 2020 | <https://csrc.nist.gov/pubs/sp/800/209/final> |
| CISA #StopRansomware Guide | September 2023; the web page read, not the PDF | <https://www.cisa.gov/stopransomware/ransomware-guide> |
| CISA Cross-Sector Cybersecurity Performance Goals, Version 2.0 | December 2025 | <https://www.cisa.gov/sites/default/files/2025-12/CPG_Report_2.0_508c.pdf> |
| NCSC (UK), "Mitigating malware and ransomware attacks" | v3.0, 13 February 2020 (reviewed 9 September 2021) | <https://www.ncsc.gov.uk/guidance/mitigating-malware-and-ransomware-attacks> |
| NCSC (UK), "Offline backups in an online world" | 13 August 2019 | <https://www.ncsc.gov.uk/blog-post/offline-backups-in-an-online-world> |
| ENISA, Threat Landscape for Ransomware Attacks | July 2022 | <https://www.enisa.europa.eu/sites/default/files/publications/ENISA%20Threat%20Landscape%20for%20Ransomware%20Attacks.pdf> |
| US-CERT (Carnegie Mellon), "Data Backup Options" | 2012 | <https://www.cisa.gov/sites/default/files/publications/data_backup_options.pdf> |
| PDPC notice on erasure, destruction and de-identification B.E. 2567 | Royal Gazette vol. 141, special part 217 ง, 13 August B.E. 2567 | the Royal Gazette's own pages (URL not yet recorded) |
| Cursor, "Security notice — malicious version of Anthropic.claude-code (2.1.312 and 2.1.313) identified in the Cursor VS Code Extension Marketplace" | 29 October 2026, updated 30 October 2026 | <https://cursor.com/blog/claude-code-extension-security-notice> |
| Codecov, security update on its Bash Uploader | 15 April 2021 | <https://about.codecov.io/security-update/> |
| CISA, alert on the supply chain compromise of the npm ecosystem | 23 September 2025 | <https://www.cisa.gov/news-events/alerts/2025/09/23/widespread-supply-chain-compromise-impacting-npm-ecosystem> |
| Regulation (EU) 2024/2847 (Cyber Resilience Act) | Official Journal L, 20 November 2024; reporting obligations apply from 11 September 2026 | the Official Journal text (URL not yet recorded); the dates of application as the Commission's page gives them, <https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act> |
| Tennessee, Public Chapter No. 91 (2017), Senate Bill 547, amending Tenn. Code Ann. 47-18-2107 | passed 20 March 2017; amendments after 2017 not checked. It names an account, credit card or debit card number held with the person's name and with the code or password that opens the account, so such a detail can trigger a notice but does not always | <https://publications.tnsosfiles.com/acts/110/pub/pc0091.pdf> |

International standards and guides come first; Thai law is the local layer on top. The Thai notice is quoted in the section where it applies; its text was read in the Gazette's own pages.

## Drill

*Status: draft, preliminary. A drill rehearses the plan on paper or on a test; it never touches live customer data, and a notice drafted in a drill is never sent.*

### B1. When a drill runs: events only

There is no calendar. A drill runs when one of these happens:
1. once, before Kolwen first accepts a customer's personal data;
2. each time a new provider will hold customer data (the provider's own breach term is re-read at its pages at the same time);
3. each time a new sensitive system is born (an inference gateway, an access log, a data lifecycle, abuse handling);
   A new sensitive system's birth picks this topic up (abuse handling for misuse of the service, the inference gateway for attacks on the service itself), and its study visit reads the then-current OWASP lists and NIST taxonomy.
4. after every real incident, whether Kolwen's own or one at a provider Kolwen uses (a short drill of the lesson, within the review of the incident);
5. one drill in any year in which none of the above occurred.

Each drill leaves a record (B6) and changes to the plan (B4).

### B2. The shape of a drill

*Sources: NIST SP 800-84 (September 2006) sections 2 and 4; HSEEP (January 2020) chapters 3 to 6; ISO 22398:2013 (page and abstract only).*

- **Type and order.** A discussion-based **tabletop** first: a facilitator walks the participants through a short scenario with timed injects, and they decide aloud what they would do. A tabletop "does not involve deploying equipment or other resources" (NIST SP 800-84, section 4). Later a **functional** step: carry out one real action from the plan in a test setting (send a drafted notice to a test address; restore a backup to a test system) and time it. And a **test** with a measurable result of backup and recovery (NIST SP 800-84, section 6).
- **Objectives** (set before the drill, specific and measurable): validate the content of the plan (NIST SP 800-84, 4.2.3); validate that each role knows what to do; validate that the clocks are identified and started correctly; validate that the notice drafts can be completed inside 72 hours.
- **Scenario.** Short and concise, "often more effective" than long; a facilitator redirects the discussion to the objectives when the group starts dissecting the scenario (NIST SP 800-84, 4.3). Timed injects add facts.
- **Roles.** Facilitator (leads the discussion, not the incident lead); the participants (the maintainer as incident lead, counsel by invitation); a **data collector** who records every time and decision; an **evaluator** who scores the criteria. Where nobody else is available, the maintainer runs the drill from the written script, records the times as the drill goes, and a second reader checks the record afterwards. This is stated, not hidden: it is weaker evidence than a drill with another person.
- **Documents.** A one-page briefing; the facilitator's script (purpose, scope, objectives, scenario, injects, questions, the plan); the evaluation criteria fixed in advance; an after-action report template. A scenario package from CISA's Tabletop Exercise Packages (a page read; the packages themselves not yet read) may be the starting skeleton.
- **No live data.** No customer data is used; names, numbers and addresses are invented.
- **Ready.** The second-device, recovery-code and contact checks of B6 are done before the drill.

### B3. Tests that sit beside the drills

Backups: restore a backup to a test system on a schedule the maintainer sets, check the restored data, and record the time it took and what failed (NIST SP 800-84, section 6; NIST SP 800-61 Rev. 3 PR.DS-11).

**Restore drill.** The drill restores from the offline or immutable copy to a test system, checks the integrity of what it restores, times it against a target the maintainer sets, and records failures. It runs at least once a year (CISA Cross-Sector Cybersecurity Performance Goals 2.0, goal 3.O, December 2025) and at least monthly for critical data (NIST SP 800-209, DP-SS-R3(b)). NIST SP 800-184 asks that recovery capabilities be validated by tests and exercises. There is no such copy yet, so this drill cannot be run as written today.

### B4. After the drill: hotwash, report, improvement items

1. **Hotwash**, straight after: what went well; which role was unclear; was the plan followed and was it enough; which policy or procedure should change; which training or tool is missing; which indicator should be watched (CISA playbooks, post-incident questions).
2. **After-action report**, written from the data collector's record and the evaluator's scores: background, objectives, participants, scenario, observations, and recommendations.
3. **Improvement items**: each finding becomes a corrective action that is specific, measurable, achievable, relevant and time-bound, with an owner and a date (HSEEP chapter 6). Items are tracked until done and checked at the next drill that the fix worked.
4. The plan is changed where the drill showed it must be (A1, review).

### B5. The first drill

**Scenario: a provider tells Kolwen of a breach at its side, from the login door (Supabase).** *Why this one:* the login and identity provider is the first provider that will hold customer data (account identity and password hashes; its account and addendum do not yet exist), and Kolwen is the controller of that account data; a provider's notice is the case the Thai authority itself uses as its example of a processor telling a controller (the Office's example 7); it exercises clocks 1, 2 and 4 and the late path, and playbook 1; the drill is also the first of B1's events (before the first customer data) and the second (a new provider). It sits before any real account exists, so no live data is at risk. A tabletop is the right first type: nothing in the plan has been run yet. The first drill is run from card 1, and what the reader could not follow on the card is changed after it.

**Participants:** the maintainer (incident lead); counsel by invitation; a facilitator and a data collector (B2). **Objectives:** (1) every clock identified and the start time written down within the first 10 minutes of the exercise's own time; (2) the first check before awareness done as A3 says; (3) the Office's notice drafted from template A8(i) with what is known, in phases; (4) the high-risk decision reasoned and recorded; (5) the customer-facing notice avoids a channel the breach compromised; (6) the register entry complete.

**Injects (all invented):**
- *T+0:* an e-mail arrives from the provider's security contact: it has found unauthorized access to a database in the project's region; the data may include account identifiers and password hashes of Kolwen's users; it is investigating and will write again in 24 hours. Questions: who reads it; is it genuine; is Kolwen "aware" now; which clocks start; what does Kolwen do in the first hour?
- *T+6 hours:* the provider confirms that hashes of a number of accounts were copied, names the hashing method, and says no plaintext passwords were stored. Questions: what data-breach level now; does the method change the risk to people (the exemption file, A8(vi)); what is rotated?
- *T+20 hours:* a user writes to the published address that they received a phishing e-mail using the address they signed up with. Questions: is that a second incident or evidence for this one; does it change the severity; is the user's channel safe to answer on?
- *T+30 hours:* the provider says it has already told its own authority and asks Kolwen to coordinate any public statement. Questions: what does Kolwen say, and who says it?
- *T+60 hours:* the facts are still incomplete and clock 1 ends in 12 hours. Questions: what goes to the Office now, in phases; what reasons are given for what is missing?

**Criteria (set in advance, scored by the evaluator):** the awareness time is written; the clock sheet is started and correct for each clock; the data-breach level is set with a reason, and the SEV with its reason where the service is affected; the Office notice is complete as to what is known and marked as phase 1; the notice to people is in plain language, names what to do, and avoids the compromised channel; the register entry is complete; the decisions not to notify, if any, carry reasons.

**Queue after the first drill.** Each scenario runs on a B1 event.
- a1: a critical vulnerability in a component Kolwen runs is exploited in the wild within hours of disclosure (Playbook 5).
- a2: a fake video call asks the maintainer to run "troubleshooting" commands, and a provider key leaks (Playbook 6, then Playbook 3).
- a3: an attacker tries to read the incident notes while the response runs, so the response moves to a channel the attacker cannot read. This is a design test, not a cited fact.
- b1: a prompt injected through user content makes the service return another user's data (Playbook 7; the clocks in A6). (to check against ISO/IEC 27090 when bought)
- b2: an agent with a broad key is steered into a destructive tool call (Playbook 7). (to check against ISO/IEC 27090 when bought)
- b3: a stolen provider key drains the quota (Playbook 7; Playbook 3). (to check against ISO/IEC 27090 when bought)
- c1: a third party reports that Kolwen's service is writing scam scripts for a fraud ring. This is a drill only; its procedures belong to the abuse-handling system's own design.
- d1: ransomware reaches the backup host, and the copies held there are encrypted (Playbook 8).
- d2: a destructive agent deletes a storage bucket (Playbook 8; Playbook 7).

*Sources: European Central Bank, Banking Supervision letter SSM-2026-0301 (7 July 2026), its exercise paragraph; HKMA circular "Strengthening Cyber Resilience amid Artificial Intelligence-Empowered Cyber Threats" (2 June 2026); OWASP GenAI Red Teaming Manual, Version 1.0 (20 October 2026); for d1 and d2, NIST IR 8374 Rev. 1 (June 2026), NIST SP 800-209 (October 2020) and CISA Cross-Sector Cybersecurity Performance Goals 2.0 (December 2025), goal 3.O.*

### B6. The drill checklist

Before: [ ] the trigger recorded; [ ] objectives written; [ ] scenario and injects written; [ ] roles filled (or the single-person arrangement stated); [ ] evaluation criteria fixed; [ ] the notice templates (A8) present; [ ] the provider table (A5) re-read at the providers' pages; [ ] the card printed and the table of pages (A7) read again; [ ] the printed sheet names the second device, what it cannot do and the day that was written; [ ] for each provider the cards name, a sign-in from the second device works without the main computer; [ ] each way of contact on the printed sheet read against the providers' own pages, and it needs no sign-in (where a provider has none, the sheet says so); [ ] a printed recovery code exists for each provider that gives one; [ ] invented data only.
During: [ ] the data collector records the time of each inject, each decision and each draft; [ ] the facilitator keeps to the objectives; [ ] no real notice is sent.
After: [ ] hotwash held; [ ] after-action report written; [ ] each improvement item has an owner, a date and a check; [ ] the plan changed where needed; [ ] the record filed in the repository's governance folder with the date, scenario, participants, times and findings.
