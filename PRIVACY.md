# Privacy

> **Published as a DRAFT with legal gaps by the owner's order of 2026-09-05.** The
> `[pending legal review]` / `[รอที่ปรึกษากฎหมาย]` markers below are the clauses awaiting counsel:
> the five legal gaps, and the statements about cookies, trackers, analytics and age checks marked the
> same way (the cookie and tracker ones because the home page's no-trackers claim was withdrawn).
> **Not yet reviewed by a lawyer.** A measurement about this site's own behaviour names the command that produced it and, where one is written beside it, the day it was taken; every statement that could not be
> measured from this repository is marked ⚠️ and is a question returned to the owner, not a
> guess. **A privacy notice is the last document that should contain an assumption**—which is
> why the unanswered parts are marked rather than filled in.
>
> **เผยแพร่เป็นฉบับร่างที่ยังมีช่องว่างทางกฎหมาย ตามคำสั่งเจ้าของ 2026-09-05** —
> เครื่องหมาย `[รอที่ปรึกษากฎหมาย]` / `[pending legal review]` คือข้อที่ยังรอทนายความ ได้แก่ช่องว่างทางกฎหมายห้าจุด
> และข้อความอื่น ๆ เกี่ยวกับคุกกี้ ตัวติดตาม การวิเคราะห์ และการตรวจอายุ ที่ทำเครื่องหมายแบบเดียวกัน
> (ส่วนของคุกกี้และตัวติดตามเพราะหน้าแรกถอนข้อความว่าไม่มีตัวติดตามแล้ว) **ยังไม่ผ่านการตรวจโดยทนายความ**
> **GAPPED 2026-09-06 (LWK-146, owner ruling of 2026-09-05): every clause below that is a legal
> CONCLUSION—a statutory duty asserted as met, a controller/processor characterisation, a
> DPO/representative status determination, or any other class the lawyer must confirm—is now marked
> `[pending legal review]` at the exact spot, replacing an asserted sentence. Facts this
> repository can already back (what the site does today, the contact) stay asserted,
> unchanged. Five gaps total; the numbered list with the exact question for the lawyer is at
> an internal gaps list held for counsel.**

Kolwen has not launched. This page describes what **kolwen.com** does today. What changes on
the day the assistant itself ships waits for legal review and will be told here.

## What this site is

Static pages, served by a Cloudflare Worker. **The Worker runs one small script of ours** (`worker/index.mjs`). It hands every request for a path with no static file to the pages, so a missing page gets the 404 page, except that it answers `/status.json` and `/subscribe` itself, and `/.well-known/mta-sts.txt` on the host `mta-sts.kolwen.com`, and every 15 minutes it requests sixteen of our own addresses, the eight pages in English and the same eight in Thai, to check that they answer. It does not log, keep or store a visitor's request itself (the exception is under “Worker logs” below), and there is no database and no storage of visitor data on our side. The status record holds only the time, each page check's result, and which result Kolwen was last told of, or that this is not known. A subscriber store is built and switched off: while it is switched off, no address can be stored, and no mail goes to a subscriber in this build. Once an alert address is set, the Worker tries to mail Kolwen when the result of its checks changes, or when it cannot know what it last told Kolwen. The mail reports either the failures, with each failed check's path, HTTP status or error (a timeout or a network error), timing and content-type result, the number of failed checks and the UTC time, or that all checks pass, with their number and the UTC time, and no visitor data is in either mail. A send that fails is tried again by the next run while the mail is still due, and is logged by its error class only. Until an address is set, nothing is sent.

[pending legal review] One exception sits at Cloudflare: if the Worker fails, or answers with a server error, while answering a visitor's request, Cloudflare's error monitor, Workers Issues, can keep that request's details for seven days (see "Worker logs").

*Measured: `grep -nE '^[[:space:]]*"main"' wrangler.jsonc` returns one line, `"main": "worker/index.mjs",`; the config declares a name, a compatibility date, the `assets` block, a cron trigger (`*/15 * * * *`), the `observability` block with invocation logs off and Workers Issues on, the `send_email` binding, one variable (`ALERT_FROM`), a `kv_namespaces` binding (`STATUS`, the status record), and a `previews` block whose one binding is its own `STATUS` namespace for previews. The alert recipient is a secret set outside the file, so the file holds no recipient address; its one address is the sender, the published `info@kolwen.com` in `ALERT_FROM`.*

## Cookies

**[pending legal review] This site sets no cookies at all.**

*Measured: `curl -sI https://kolwen.com/` and the same on an asset—no `Set-Cookie` header on
either (re-measured 2026-10-08, after the zone's JavaScript Detections were switched off).*

**A note on what could change that:** per Cloudflare's own cookie and clearance pages (read 2026-10-08),
Bot Fight Mode sets the `__cf_bm` cookie, and Turnstile sets `cf_clearance` only when its pre-clearance option is
enabled. If either is ever switched on for this site, what this section says about cookies would be
reworded the same day. Both are off today.

The site itself writes nothing to your browser's storage and sets no cookie. It keeps no language choice: English and
Thai are two addresses, and the switch between them is a link. An earlier version kept your language choice in your
browser's `localStorage`, under one key, `kolwen-lang`. Each page now tries to remove that one key when it loads. The
attempt works only where the page's script runs and your browser lets it reach `localStorage`. If scripts or storage
are blocked, or the removal fails, the key stays, and you can delete it yourself in your browser's site data settings.
No page reads or writes that key, and our pages do nothing else with your browser's storage.

*Measured on 2026-11-18: in `web/`, the one storage call is `localStorage.removeItem('kolwen-lang')`, which each of
the 22 pages runs inside a `try` that ignores a failure; nothing calls `setItem` or `getItem`, and no page sets a
cookie. No code in `web/` uses `sessionStorage`, `indexedDB` or `document.cookie`.*

### When the assistant ships, this changes

The chat will set **one strictly necessary cookie** so that a conversation works. [pending legal review] There will be no advertising cookie and no advertising tracker. The visit counter under "Analytics" is a script of Cloudflare's, and we use it to count visits.

**GAP 1—[pending legal review]: whether this specific cookie qualifies for the "strictly
necessary" exemption that removes the need for a consent banner is a legal characterisation, not
a fact this repository can measure ahead of the feature existing. Not asserted here as settled.**

> [รอที่ปรึกษากฎหมาย] ไม่มีคุกกี้โฆษณา ไม่มีตัวติดตามเพื่อการโฆษณา มีคุกกี้ที่จำเป็นหนึ่งตัวให้แชตทำงาน ส่วนตัวนับการเข้าชมตามหัวข้อ "Analytics" เป็นสคริปต์ของ Cloudflare ที่เราใช้นับการเข้าชม
>
> [pending legal review] No advertising cookies, no advertising trackers, one necessary cookie so chat works. The visit counter under "Analytics" counts visits.

**Interim position (not legal advice), pending the review above:** until a non-essential cookie
exists, Kolwen sets no non-essential cookie and shows no banner, because there is nothing to
consent to. The one session cookie the chat will need is INTENDED to be strictly necessary, and
Kolwen will not lean on that characterisation to skip a banner for any cookie that is not: the day
a non-essential cookie is added, a banner ships with it.

> จุดยืนชั่วคราว (ไม่ใช่คำแนะนำทางกฎหมาย) ระหว่างรอการตรวจข้างต้น — ตราบที่ยังไม่มี cookie
> ที่ไม่จำเป็น Kolwen จะไม่ตั้ง cookie ประเภทนั้นและไม่แสดงแบนเนอร์ เพราะไม่มีอะไรให้ขอความยินยอม
> cookie ของแชทหนึ่งตัวที่ตั้งใจให้เป็น cookie ที่จำเป็นอย่างยิ่ง Kolwen จะไม่อ้างลักษณะดังกล่าว
> เพื่อเลี่ยงการแสดงแบนเนอร์สำหรับ cookie ตัวใดที่ไม่ได้เป็นเช่นนั้น
> และวันที่เพิ่ม cookie ที่ไม่จำเป็น จะมีแบนเนอร์มาพร้อมกันในวันนั้น

**Retention.** No conversation content is retained today, because no conversational service exists.
When one does, conversation content is retained for **[N days]** and then deleted or anonymised. N
is set before launch, stated here, recorded, and enforced by a deletion mechanism—§23(3), §37(3)
and §39(4) require that a period be stated, recorded and enforced, and no statute supplies the
number.

> ปัจจุบันไม่มีการเก็บเนื้อหาการสนทนา เพราะยังไม่มีบริการสนทนา เมื่อมี เนื้อหาการสนทนาจะถูกเก็บไว้
> **[N วัน]** แล้วลบหรือทำให้ไม่สามารถระบุตัวบุคคลได้ โดย N จะถูกกำหนดก่อนเปิดใช้ ระบุไว้ที่นี่
> บันทึกไว้ และบังคับใช้ด้วยกลไกการลบ มาตรา 23(3) มาตรา 37(3) และมาตรา 39(4) กำหนดให้ต้องระบุ
> บันทึก และบังคับใช้ระยะเวลาการเก็บ และไม่มีกฎหมายฉบับใดกำหนดตัวเลขไว้

[pending legal review] **Held answers.** If your connection breaks while an answer is being produced, we keep your place in the answer, in memory only, so that you can pick it up where you left off. We keep it for no longer than 10 minutes from the break. It is deleted when you pick it up, when you cancel, when the 10 minutes pass, and when you ask us to erase your data. Only the API key that made the request can pick it up. It is not written to disk, copied anywhere else, logged, or used for training or testing. Nothing is kept for a request that finishes normally.

> [รอที่ปรึกษากฎหมาย] **คำตอบที่ถือรอไว้** หากการเชื่อมต่อของคุณหลุดระหว่างที่คำตอบกำลังถูกสร้าง เราจะเก็บตำแหน่งของคุณในคำตอบไว้ในหน่วยความจำเท่านั้น เพื่อให้คุณรับต่อได้จากจุดที่หลุด เราเก็บไว้ไม่เกิน 10 นาทีนับจากที่สายหลุด และจะลบเมื่อคุณรับคำตอบ เมื่อคุณยกเลิก เมื่อครบ 10 นาที และเมื่อคุณขอให้ลบข้อมูลของคุณ เฉพาะ API key ที่สร้างคำขอนั้นเท่านั้นที่รับต่อได้ เราไม่เขียนลงดิสก์ ไม่คัดลอกไปที่อื่น ไม่บันทึกใน log และไม่นำไปเทรนหรือทดสอบ คำขอที่จบตามปกติจะไม่มีการเก็บอะไรไว้

[pending legal review] **Evidence and claims.** If there is a security incident, or a legal claim or request we must answer, we may keep the data that concerns it for longer than the periods this notice states. We keep it only for that matter, until the matter is closed and 30 days after. Then we delete it, unless its own period is still running. This does not reach held answers: they are always deleted as "Held answers" says.

> [รอที่ปรึกษากฎหมาย] **หลักฐานและข้อเรียกร้อง** หากเกิดเหตุด้านความมั่นคงปลอดภัย หรือมีข้อเรียกร้องหรือคำขอตามกฎหมายที่เราต้องตอบ เราอาจเก็บข้อมูลที่เกี่ยวข้องนานกว่าระยะเวลาที่ระบุในประกาศนี้ โดยเก็บเพื่อเรื่องนั้นเท่านั้น จนกว่าเรื่องจะจบและต่ออีก 30 วัน แล้วจึงลบ เว้นแต่ระยะเวลาเก็บตามปกติของข้อมูลนั้นยังไม่ครบ ข้อนี้ไม่ใช้กับคำตอบที่ถือรอไว้ ซึ่งลบตามที่ข้อ "คำตอบที่ถือรอไว้" ระบุเสมอ

**Worker logs.** Today the Worker logs the result of each of its own page checks (the path, status, timing and error class) and, on each run with a result Kolwen has not yet been told of, or where it cannot know what it last told Kolwen, one line saying whether an alert was sent, not sent because no alert address is set, or failed (with the error's class only), and one line when the status record cannot be read or when a save of it is first refused (again the error's class only), and one more line if the run gives up saving it; never a visitor's request, except that a request during which the Worker fails, or which it answers with a server error, can leave an occurrence in Workers Issues. Invocation logs are switched off in `wrangler.jsonc`. When
invocation logs are switched on, Cloudflare Workers Logs will record each visitor's request that the Worker answers with code of ours (/status.json, /subscribe and /.well-known/mta-sts.txt, or later an API, a payment-provider webhook or a chat endpoint). Switching it on is Cloudflare's setting, and the page says "All newly created Workers
will come with the observability setting enabled by default". Cloudflare's documentation (https://developers.cloudflare.com/workers/observability/logs/workers-logs/,
read 2026-12-28 in its source file in Cloudflare's public repository `cloudflare/cloudflare-docs`) says an invocation log contains details such as the request, the
response and related metadata, that a fetch request's message shows the request method and the request URL, and that
anything the Worker prints with console.log is stored too. Workers Logs, the Worker's own log lines, are kept for seven days by default, according to Cloudflare's Observability pricing page in its public documentation (cloudflare/cloudflare-docs), read 2026-12-28.

[pending legal review] According to that page, an invocation log of a fetch request holds the request headers, with some sensitive values replaced, and can retain client IP addresses in headers such as `cf-connecting-ip`. It is to be measured on a live log line when the Worker ships. [pending legal review] Workers Issues is also on. It records an uncaught exception, a failed invocation, a 5xx response or an error-level log as an occurrence, and groups occurrences into issues (Cloudflare's Issues page, read 2026-11-22). The Worker's own alert-send, status-read and status-write failures are logged at error level in its scheduled run, with the error's class only; while it answers a visitor's request it writes no log line. [pending legal review] An occurrence's diagnostic context can include the request details of that invocation, kept seven days at Cloudflare, and an issue stays listed after its occurrences expire. [pending legal review] The Issues page does not itemise which request details an occurrence keeps while invocation logs are off, so that is not claimed either way here; it is to be read on the first live occurrence. [pending legal review] From 1 December 2026 Issues shares Cloudflare's Observability allowance with Workers Logs, and on the Free plan Cloudflare stops ingesting new data at the daily limit (Cloudflare's Observability pricing page, read 2026-11-22).

**This section is a commitment about a thing that does not exist yet.** It is written here now so
that the claim and the feature ship together rather than the page quietly going out of date.

## Who else sees your request

**Cloudflare** serves this site, so it necessarily handles your request: your IP address, the URL
you asked for, and your browser's user-agent reach their edge before any bytes reach you. That is
how any hosted site works, and it is not something we can turn off while remaining online.
Cloudflare no longer injects its bot-detection script into the served HTML: the zone's JavaScript
Detections setting was switched off on 2026-10-07, and Bot Fight Mode is off.

*Measured 2026-10-08: `curl -s https://kolwen.com/ | grep -c challenge-platform` prints 0.*

Cloudflare's network is worldwide, so your request may be processed on servers outside Thailand.

From 15 January 2027 Cloudflare's own terms treat the data it derives from the traffic on its network, such as IP addresses, network fingerprints (traits of a connection) and records of requests, as Cloudflare's own ("Network Data"), and its Privacy Policy says that for this data Cloudflare acts as an independent data controller. From that day Cloudflare may also inspect traffic and logs to make that data. Kolwen does not control what Cloudflare does with it.
> ตั้งแต่ 15 มกราคม 2570 ข้อตกลงของ Cloudflare ถือว่าข้อมูลที่ Cloudflare สร้างขึ้นจากทราฟฟิกบนเครือข่ายของตน เช่น ที่อยู่ IP ลายนิ้วมือเครือข่าย (ลักษณะทางเทคนิคของการเชื่อมต่อ) และบันทึกคำขอ เป็นของ Cloudflare เอง (“Network Data”) และนโยบายความเป็นส่วนตัวของ Cloudflare ระบุว่าสำหรับข้อมูลนี้ Cloudflare เป็นผู้ควบคุมข้อมูลอิสระ ตั้งแต่วันดังกล่าว Cloudflare อาจตรวจสอบทราฟฟิกและบันทึกเพื่อจัดทำข้อมูลนี้ด้วย Kolwen ไม่ได้ควบคุมว่า Cloudflare ใช้ข้อมูลนี้อย่างไร

**Analytics.** The site uses Cloudflare Web Analytics, which counts visits
without cookies and without browser storage. It gives us aggregate statistics only, such as which page was
viewed, the referring site, the visitor's country and the browser. No one is identified by them. A visitor's ad-blocker can block the counter, so the counts run
low.

The counter is a script that Cloudflare adds to our pages. Your browser loads it from
`static.cloudflareinsights.com`, an address of Cloudflare's. As of 25 December 2026, our visitor counter is set to leave out visitors whom Cloudflare estimates, from their IP address, to be in the European Economic Area, the United Kingdom or Switzerland. According to Cloudflare's documentation, the counter script is not added to their pages and the counter processes no performance data about their visit.

⚠️ **[pending legal review] What Cloudflare retains, and for how long, is a provider-side setting that leaves no
trace in this repository. It cannot be measured from here, and it is not stated as fact.** Returned as a
question for Kolwen.

## Age

[pending legal review] Kolwen is for people who are at least 18, and old enough to make the contract with Kolwen on their own under the law of the place where they live. For a person who lives in Thailand, that is 20. That is the age to make the contract. Whether a younger person can consent to the use of their personal data is a different question, which data protection law answers with its own rules; this notice does not treat the one age as the other. At sign-up we ask for a neutral confirmation of that, and we do not ask for or keep an image of any identity document. If signals in how an account is used show that its holder is under that age, we disable the account and refund the unused part. Should a case ever need a stronger check, it is done by a verification provider that tells us only pass or fail, and we never hold the ID image.

> [รอที่ปรึกษากฎหมาย] Kolwen สำหรับผู้ที่มีอายุอย่างน้อย 18 ปี และมีอายุถึงเกณฑ์ที่ทำสัญญากับ Kolwen ได้ด้วยตนเองตามกฎหมายของที่ที่ผู้นั้นอาศัยอยู่ หากอาศัยอยู่ในประเทศไทย เกณฑ์นั้นคือ 20 ปี
> อายุข้างต้นเป็นเกณฑ์สำหรับทำสัญญา ส่วนผู้ที่อายุน้อยกว่านั้นจะให้ความยินยอมเรื่องข้อมูลส่วนบุคคลได้หรือไม่เป็นอีกคำถามหนึ่ง ซึ่งกฎหมายคุ้มครองข้อมูลส่วนบุคคลกำหนดหลักเกณฑ์ไว้ต่างหาก ประกาศนี้ไม่ถือว่าอายุสองเกณฑ์นี้เป็นเกณฑ์เดียวกัน
> ตอนสมัครเราขอเพียงการยืนยันกลาง ๆ และไม่ขอหรือเก็บภาพเอกสารระบุตัวตนใด ๆ
> หากสัญญาณจากการใช้งานบ่งว่าเจ้าของบัญชีอายุต่ำกว่าเกณฑ์ เราจะปิดบัญชีและคืนเงินส่วนที่ยังไม่ได้ใช้
> หากกรณีใดต้องตรวจเข้มขึ้น ผู้ให้บริการตรวจสอบจะแจ้งเราเพียงผ่านหรือไม่ผ่าน และเราไม่เก็บภาพบัตรไว้

## Contact

`privacy@kolwen.com` reaches the maintainer. Automated tools, including tools from Anthropic, read the mail sent there, and the maintainer looks through it in passing, so not every message is read in full by a person. A message that asks for something is read by a person before it is answered: no reply goes out unless the maintainer says so.

Mail sent to a kolwen.com address is received and held by Microsoft 365, Microsoft's e-mail service. Mail sent to Kolwen's addresses is also read with AI tools from Anthropic. Some of that reading runs on its own schedule, without a request for each message. [Kolwen's subprocessors page](https://kolwen.com/subprocessors) has a row for Anthropic.

> [pending legal review] What reaches Kolwen through GitHub is what a person posts there from their own account: an issue, which anyone can read, or a private report (`SECURITY.md`). GitHub holds it under its own terms with that person, and Kolwen reads it to answer it. What is posted there is also read with AI tools from Anthropic. No fixed number of days can be set; a public post or a private report is expected to stay for as long as the repository on GitHub exists. You may ask for earlier deletion. The basis is Kolwen's legitimate interest in answering the person, in repairing what was reported, and in being able to show why a change was made.
>
> If you ask, we delete the public issue or comment you posted. Copies others have already made are not removed by this. We cannot delete a private vulnerability report ourselves. If you ask, we edit your personal data out of its text as far as GitHub's screen allows, and we close the report. We also ask GitHub to remove it; whether and when it does is GitHub's decision. We tell you what we did, and what GitHub answered if it has answered. Earlier versions of the text may still be kept.
>
> The person who posted, and anyone a post is about, may object at any time to Kolwen keeping or using it on this basis, by writing to `privacy@kolwen.com`.
>
> Please do not put sensitive personal data in a post, such as health, religious belief, political opinion or a criminal record. Where a post holds such data, Kolwen hides or removes it, as far as GitHub allows.

> [รอที่ปรึกษากฎหมาย] สิ่งที่มาถึง Kolwen ผ่าน GitHub คือสิ่งที่บุคคลนั้นโพสต์ที่นั่นจากบัญชีของตนเอง ได้แก่ issue ซึ่งใครก็อ่านได้ หรือรายงานส่วนตัว (`SECURITY.md`) GitHub เก็บสิ่งนั้นไว้ตามข้อกำหนดของตนกับบุคคลนั้น และ Kolwen อ่านเพื่อตอบกลับ สิ่งที่โพสต์ที่นั่นยังถูกอ่านด้วยเครื่องมือ AI ของ Anthropic ด้วย ระยะเวลาเป็นจำนวนวันกำหนดไม่ได้ คาดว่าโพสต์สาธารณะหรือรายงานแบบส่วนตัวจะคงอยู่ตราบเท่าที่คลังบน GitHub ยังมีอยู่ คุณขอให้ลบก่อนหน้านั้นได้ ฐานทางกฎหมายคือประโยชน์โดยชอบด้วยกฎหมายของ Kolwen ในการตอบผู้ที่ติดต่อมา ในการซ่อมสิ่งที่ได้รับแจ้ง และในการแสดงได้ว่าเปลี่ยนแปลงสิ่งใดเพราะเหตุใด
>
> หากคุณขอ เราจะลบ issue หรือความคิดเห็นสาธารณะที่คุณโพสต์ การลบนี้ไม่ลบสำเนาที่ผู้อื่นทำไว้แล้ว เราลบรายงานช่องโหว่แบบส่วนตัวเองไม่ได้ หากคุณขอ เราจะแก้ข้อความในรายงานเพื่อนำข้อมูลส่วนบุคคลของคุณออกเท่าที่หน้าจอของ GitHub เปิดให้ทำได้ แล้วปิดรายงาน และเราจะขอให้ GitHub นำรายงานออก การนำออกหรือไม่และเมื่อใดเป็นการตัดสินใจของ GitHub เราจะแจ้งคุณว่าเราได้ทำอะไร และ GitHub ตอบว่าอย่างไรหากมีคำตอบ ข้อความเดิมก่อนแก้อาจยังถูกเก็บไว้
>
> ผู้โพสต์ และบุคคลที่ถูกกล่าวถึงในโพสต์ มีสิทธิคัดค้านการที่ Kolwen เก็บหรือใช้สิ่งนั้นโดยอาศัยฐานนี้ได้ทุกเมื่อ โดยเขียนถึง `privacy@kolwen.com`
>
> กรุณาอย่าใส่ข้อมูลส่วนบุคคลที่อ่อนไหวในโพสต์ เช่น ข้อมูลสุขภาพ ความเชื่อทางศาสนา ความคิดเห็นทางการเมือง หรือประวัติอาชญากรรม หากโพสต์ใดมีข้อมูลเช่นนั้น Kolwen จะซ่อนหรือลบเท่าที่ GitHub เปิดให้ทำได้

⚠️ **What the mailbox retains, and for how long, is account configuration outside this repository.** Not measurable here; returned rather than described.

> ⚠️ **กล่องจดหมายเก็บอะไรไว้และเก็บนานเท่าไร เป็นการตั้งค่าบัญชีที่อยู่นอกที่เก็บนี้** วัดจากที่นี่ไม่ได้ จึงส่งเรื่องกลับแทนการบรรยาย

The data controller is [legal name: to be filled in], operating under the name Kolwen. Place of contact: [address: to be filled in]. To write to it: `privacy@kolwen.com`. [pending legal review]

> ผู้ควบคุมข้อมูลส่วนบุคคลคือ [ชื่อตามกฎหมาย: รอกรอก] ดำเนินงานภายใต้ชื่อ Kolwen สถานที่ติดต่อ: [ที่อยู่: รอกรอก] เขียนถึงได้ที่ `privacy@kolwen.com` [รอที่ปรึกษากฎหมาย]

## Your rights

> [pending legal review] You may ask Kolwen, by writing to `privacy@kolwen.com`, to:
>
> - show you the personal data it holds about you, give you a copy, and say where it got data that did not come from you, or that you did not consent to;
> - correct data that is wrong, out of date, incomplete or misleading;
> - delete or destroy data, or make it no longer identify you;
> - restrict its use;
> - stop collecting or using it, where Kolwen relies on its legitimate interests, that is, it needs the data for a lawful purpose of its own or of somebody else and not because you consented or a contract requires it (you may object);
> - give you data you provided in a form another service can use, or send it on, where Kolwen relies on your consent or a contract;
> - withdraw a consent you gave, at any time; this does not undo what was done before.
>
> The law sets conditions and limits on these rights. If Kolwen refuses a request, it says why. It may ask for what is needed to confirm that the request comes from the person concerned. We answer within 30 days of receiving your request, and never later than one calendar month after it.
>
> You do not have to send Kolwen anything; if you send nothing, there is nothing to answer. No decision about you is made by automated means alone.
>
> You may also complain to a data protection authority: in Thailand, to the expert committee under the Personal Data Protection Act B.E. 2562, through the Office of the Personal Data Protection Committee; in the European Union, to the supervisory authority of the country where you live or work, or where you think the law was broken.

> [รอที่ปรึกษากฎหมาย] **สิทธิของคุณ**
>
> คุณขอให้ Kolwen ดำเนินการต่อไปนี้ได้ โดยเขียนถึง `privacy@kolwen.com`
>
> - ขอเข้าถึงและขอรับสำเนาข้อมูลส่วนบุคคลของคุณที่ Kolwen ถืออยู่ และขอให้บอกที่มาของข้อมูลที่ไม่ได้มาจากคุณ หรือที่คุณไม่ได้ให้ความยินยอม
> - ขอให้แก้ไขข้อมูลให้ถูกต้อง เป็นปัจจุบัน สมบูรณ์ และไม่ก่อให้เกิดความเข้าใจผิด
> - ขอให้ลบ ทำลาย หรือทำให้ข้อมูลไม่สามารถระบุตัวคุณได้
> - ขอให้ระงับการใช้ข้อมูล
> - ขอให้หยุดเก็บรวบรวมหรือใช้ข้อมูล ในกรณีที่ Kolwen อาศัยประโยชน์โดยชอบด้วยกฎหมาย คือจำเป็นต้องใช้เพื่อประโยชน์ที่ชอบด้วยกฎหมายของ Kolwen หรือของผู้อื่น ไม่ใช่เพราะคุณยินยอมหรือเพราะสัญญากำหนด (คุณมีสิทธิคัดค้าน)
> - ขอรับข้อมูลที่คุณให้ไว้ในรูปแบบที่บริการอื่นใช้ได้ หรือขอให้ส่งต่อ ในกรณีที่ Kolwen อาศัยความยินยอมหรือสัญญา
> - ถอนความยินยอมที่ให้ไว้ได้ทุกเมื่อ การถอนไม่กระทบสิ่งที่ทำไปแล้วก่อนหน้า
>
> สิทธิเหล่านี้มีเงื่อนไขและข้อจำกัดตามกฎหมาย หาก Kolwen ปฏิเสธคำขอ จะแจ้งเหตุผล Kolwen อาจขอข้อมูลเท่าที่จำเป็นเพื่อยืนยันว่าคำขอมาจากเจ้าของข้อมูล เราตอบภายใน 30 วันนับจากวันที่ได้รับคำขอของคุณ และไม่ช้ากว่าหนึ่งเดือนปฏิทินนับจากวันเดียวกัน
>
> คุณไม่จำเป็นต้องส่งสิ่งใดให้ Kolwen หากไม่ส่ง ก็ไม่มีเรื่องให้ตอบกลับ การตัดสินใจเกี่ยวกับคุณไม่มีเรื่องใดที่ทำด้วยวิธีอัตโนมัติเพียงอย่างเดียว
>
> คุณมีสิทธิร้องเรียนต่อหน่วยงานคุ้มครองข้อมูลส่วนบุคคลได้ ในประเทศไทย ร้องเรียนต่อคณะกรรมการผู้เชี่ยวชาญตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 ผ่านสำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ในสหภาพยุโรป ร้องเรียนต่อหน่วยงานกำกับของประเทศที่คุณอาศัยหรือทำงาน หรือที่คุณเห็นว่ามีการฝ่าฝืน

## What we do not do

- [pending legal review] No advertising and no ad networks. The only counter on this page is the Cloudflare
  Web Analytics described above.
- No account, no sign-up, and nothing to log in to.
- Kolwen's own systems—the site and its Worker—collect and store nothing about a visitor, except what "Worker logs" above describes, so there is nothing
  there to sell or share. **Parties outside those systems do handle data:** Cloudflare handles every request; Microsoft 365 holds the mail you send to the contact address, and that mail is also read with AI tools from Anthropic; and GitHub holds what you post there, which is also read with AI tools from Anthropic. What each
  retains cannot be measured from this repository.
- From 15 January 2027 Cloudflare also uses the network data it derives from requests for its own purposes (see "Who else sees your request").

## When the assistant ships

⚠️ **Everything in this section is unwritten and must not be guessed.**

[pending legal review] One part of this section is written, as a draft: "Payments and chargebacks", at its end. The rest is unwritten.

> [รอที่ปรึกษากฎหมาย] หัวข้อนี้มีส่วนที่เขียนแล้วหนึ่งส่วนในฐานะฉบับร่าง คือ "การชำระเงินและ chargeback" ซึ่งอยู่ท้ายหัวข้อ ส่วนที่เหลือยังไม่ได้เขียน

These are the questions a
launch has to answer before this document can describe it:

- What a conversation sends, and to which providers.
- Whether any provider may retain or train on it, and the exact retention period.
- How someone asks for their data or its deletion, and how quickly that is answered.
- **Which Thai PDPA obligations attach once real conversation content is processed—the LAW's
  general shape is answered at primary text (Royal Gazette เล่ม 136 ตอนที่ 69 ก, 27 พฤษภาคม 2562);
  whether and how each provision applies to Kolwen's own specific processing is not yet a product
  or legal decision:**
  - **Retrieval within a conversation**—GAP 2—**[pending legal review]: whether this needs
    separate consent, and whether §24(3) (contract necessity) or §24(5) (legitimate interest),
    read with §21, actually covers Kolwen's own specific processing here, is a legal conclusion
    applying the statute to Kolwen's own facts.** The general shape of these sections is described
    accurately at an internal record of the primary Gazette text; whether they apply to this
    product is counsel's call, not asserted here as settled.

    **Interim position (not legal advice), pending the review above:** Kolwen intends to rely on
    §24(3) (necessity for performance of a contract the data subject is party to), or failing that
    §24(5) (legitimate interest, with the balancing test), read with §21's same-purpose rule, for
    retrieving a user's own message to answer it inside the same conversation—and will state that
    basis in this notice, as §23 requires. Any use beyond answering that conversation is governed
    by the next item.

    > จุดยืนชั่วคราว (ไม่ใช่คำแนะนำทางกฎหมาย) ระหว่างรอการตรวจข้างต้น — Kolwen ตั้งใจอาศัย
    > มาตรา 24(3) (จำเป็นเพื่อปฏิบัติตามสัญญาที่เจ้าของข้อมูลเป็นคู่สัญญา) หรือหากไม่ได้
    > ก็มาตรา 24(5) (ประโยชน์โดยชอบด้วยกฎหมาย พร้อมการชั่งน้ำหนัก) ประกอบหลักเรื่องวัตถุประสงค์
    > เดียวกันตามมาตรา 21 สำหรับการนำข้อความของผู้ใช้มาตอบในการสนทนาเดียวกัน
    > และจะระบุฐานนี้ไว้ในประกาศนี้ตามที่มาตรา 23 กำหนด การใช้เกินกว่าการตอบการสนทนานั้น
    > เป็นไปตามข้อถัดไป
  - **Any use beyond that purpose (training an AI model on conversation content, for example)
    is a NEW purpose under §21 and needs its own explicit, separately-obtained, written or
    electronic consent under §19**—opt-in by construction, never opt-out. *(This states the
    general rule §19/§21 impose on any new purpose; it does not itself characterise Kolwen's own
    processing as compliant—no gap needed on this general statement of law.)*
  - **A third-party AI provider Kolwen routes conversations through**—GAP 3—**[pending legal
    review]: whether such a provider is a "processor" under §40, versus a controller in its own
    right, is a controller/processor characterisation.** §40's general shape (a processor acts
    only on documented instructions; a written agreement is required; a processor that steps
    outside those instructions becomes a controller for that processing, §40 para 2) is accurately
    described at an internal record of the primary Gazette text; which category any specific
    provider falls into, and what the written agreement must say, is counsel's determination.

    **Interim position (not legal advice), pending the review above:** Kolwen will treat any
    provider it routes conversations through as a PROCESSOR under §40, and will route no user
    content to any provider until a written agreement binding it to Kolwen's documented
    instructions is in place. If a provider's own terms let it use that content for its own
    purposes, Kolwen will treat it as a controller for that processing and will not route user
    content to it.

    > จุดยืนชั่วคราว (ไม่ใช่คำแนะนำทางกฎหมาย) ระหว่างรอการตรวจข้างต้น — Kolwen จะถือว่าผู้ให้บริการ
    > ที่ส่งการสนทนาผ่านเป็นผู้ประมวลผลข้อมูลตามมาตรา 40 และจะไม่ส่งเนื้อหาของผู้ใช้ไปยังผู้ให้บริการรายใด
    > จนกว่าจะมีข้อตกลงเป็นลายลักษณ์อักษรที่ผูกมัดให้ทำตามคำสั่งที่บันทึกไว้ของ Kolwen
    > หากเงื่อนไขของผู้ให้บริการเปิดให้ใช้เนื้อหานั้นเพื่อวัตถุประสงค์ของตนเอง
    > Kolwen จะถือว่าผู้ให้บริการนั้นเป็นผู้ควบคุมข้อมูลในการประมวลผลดังกล่าว และจะไม่ส่งเนื้อหาของผู้ใช้ไปให้
  - **Retention has no PDPA-fixed number**—§37(3) requires an erasure/anonymization system once
    the (self-set) retention period lapses; §23(3) requires the period to be stated in the
    notice; §39(4) requires it be recorded. The NUMBER is Kolwen's own product/legal decision,
    not something either PDPA or GDPR supplies. *(This states that no number is set and that the
    Act fixes none—it does not assert any retention number of Kolwen's own as lawful, so no gap
    is needed on this sentence itself.)*
  - **A data breach must be notified to the PDPC within 72 hours of becoming aware, and to
    affected users too where the risk is high (§37(4)).** *(A general statement of the statutory
    duty's own terms—not an assertion that Kolwen has met or will meet it, so no gap.)*
  - **A DPO**—GAP 4—**[pending legal review]: whether Kolwen needs a Data Protection Officer
    under §41 is a DPO-status determination.** §41's general triggers (state agencies per
    Committee designation; regular, systematic large-scale monitoring; processing of §26
    sensitive data, each per Committee-set thresholds) are accurately described at
    an internal record of the primary Gazette text; whether Kolwen's own processing crosses
    any threshold is counsel's determination, not asserted here.

    **Interim position (not legal advice), pending the review above:** Kolwen's own assessment,
    made today and not confirmed by counsel, finds it BELOW the threshold—Kolwen processes no
    conversation content, performs no regular or systematic monitoring, and handles no §26
    sensitive data—so no DPO is appointed. The assessment is re-run before the assistant launches,
    and again if scale or data class changes.

    > จุดยืนชั่วคราว (ไม่ใช่คำแนะนำทางกฎหมาย) ระหว่างรอการตรวจข้างต้น — Kolwen ประเมินเองในวันนี้
    > (ยังไม่ผ่านการยืนยันโดยทนายความ) และพบว่าอยู่ต่ำกว่าเกณฑ์ เพราะไม่ได้ประมวลผลเนื้อหาการสนทนา
    > ไม่ได้ติดตามตรวจสอบอย่างสม่ำเสมอหรือเป็นระบบ และไม่มีข้อมูลอ่อนไหวตามมาตรา 26 จึงยังไม่แต่งตั้ง DPO
    > จะประเมินซ้ำก่อนเปิดตัวผู้ช่วย และอีกครั้งหากขนาดหรือประเภทข้อมูลเปลี่ยน
  - **The PDPA's "small enterprise" exemption (PDPC Notification B.E. 2565) excuses ONLY the
    §39 record-of-processing-activities requirement, and loses even that once processing is
    non-occasional or touches §26 data—a chat product processing messages continuously is not
    "occasional."** Every other obligation above (consent, notice, security, breach notification,
    processor binding) applies regardless of company size. *(A general statement of how the
    exemption's scope works, not a claim that Kolwen qualifies or does not—no gap needed on this
    sentence itself.)*
  - **Source:** main's own primary Gazette read, and this room's legal seat's delta table against
    GDPR. **This list states WHICH obligations attach—it is not the product's own retention
    period, consent-flow copy, or DPO appointment, all of which remain unwritten per this
    section's own header until Kolwen actually ships a conversational feature.**

[pending legal review] **Payments and chargebacks.** This passage describes what the purchase of credits will do, not what the site does today: nothing is on sale. If a payment for credits is charged back, we keep a record that says which pack it was, how many of its credits were bought, refunded and used, the amount recorded as owed, and how the dispute ended. We use it to apply "If a payment is charged back" and "What Kolwen may set off from a refund it owes you" in the Terms, to restore credits, to give Paddle the evidence a dispute needs, to answer a legal claim or a lawful request, and to keep the accounts and tax records the law requires. Paddle receives it, for a dispute. A court or a public authority receives it where a legal claim or a lawful request calls for it. Our legal and accounting advisers see it where their work calls for it. Companies that store or run our records for us handle it on our behalf. We show it to no other customer. We keep it for as long as accounting and tax law require for that sale, and then we delete it. Your rights over it are in the section "Your rights".

> [รอที่ปรึกษากฎหมาย] **การชำระเงินและ chargeback** ข้อความนี้อธิบายสิ่งที่การซื้อเครดิตจะทำ ไม่ใช่สิ่งที่เว็บไซต์ทำในวันนี้ ยังไม่มีอะไรวางขาย หากมี chargeback (ขอเงินคืนผ่านธนาคารผู้ออกบัตร) กับการชำระค่าเครดิต เราเก็บบันทึกที่ระบุว่าเป็นแพ็กใด ซื้อไปกี่เครดิต คืนเงินไปแล้วกี่เครดิต ใช้ไปแล้วกี่เครดิต ยอดที่บันทึกเป็นยอดค้าง และผลของข้อพิพาท เราใช้บันทึกนี้เพื่อทำตามข้อ "หากมี chargeback" และข้อ "สิ่งที่ Kolwen หักออกจากเงินคืนที่ต้องจ่ายให้คุณได้" ในข้อกำหนด เพื่อคืนเครดิต เพื่อส่งหลักฐานที่ Paddle ต้องใช้ในข้อพิพาท เพื่อตอบข้อเรียกร้องทางกฎหมายหรือคำขอที่ชอบด้วยกฎหมาย และเพื่อจัดทำบัญชีและภาษีตามที่กฎหมายกำหนด Paddle ได้รับบันทึกนี้เพื่อใช้ในข้อพิพาท ศาลหรือหน่วยงานของรัฐได้รับเมื่อข้อเรียกร้องทางกฎหมายหรือคำขอที่ชอบด้วยกฎหมายต้องใช้ ที่ปรึกษากฎหมายและที่ปรึกษาบัญชีของเราเห็นเมื่องานของเขาต้องใช้ บริษัทที่เก็บหรือดำเนินระบบบันทึกให้เราจัดการบันทึกนี้ในนามของเรา เราไม่แสดงบันทึกนี้แก่ลูกค้ารายอื่น เราเก็บบันทึกนี้นานเท่าที่กฎหมายบัญชีและภาษีกำหนดสำหรับการขายครั้งนั้น แล้วจึงลบ สิทธิของคุณต่อบันทึกนี้อยู่ในหัวข้อ "Your rights"

**GAP 5—[pending legal review]: which lawful basis carries each of these purposes, and how long
accounting and tax law require the record of a sale to be kept; counsel names the figure before the purchase
switch opens.**

Until those are decided and written, this page describes the static site, the one script described above, and nothing else. **Do not extend it by
inference.**

[pending legal review] Until those are decided and written, this page describes the static site, the one script described above and, as a draft, the record kept if a payment is charged back, and nothing else. **Do not extend it by inference.**

> [รอที่ปรึกษากฎหมาย] จนกว่าเรื่องเหล่านั้นจะตัดสินและเขียนแล้ว หน้านี้อธิบายเว็บไซต์แบบคงที่ สคริปต์หนึ่งตัวที่กล่าวไว้ข้างต้น และบันทึกที่เก็บเมื่อมี chargeback (ในฐานะฉบับร่าง) เท่านั้น ห้ามอนุมานเกินจากนี้

**Note—[pending legal review]: the closing sentence and its marked replacement are swapped only after
counsel has reviewed the payments passage.**

## Changes

This notice is versioned with the site in git. On the site, the date at the top of this page is the day its text
last changed, and the link beside it opens every earlier version of the page.
