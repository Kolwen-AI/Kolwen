# Card 2: Our own breach
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** end every session that is not yours: go to step A1 now, then come back. Then switch off a part only if that part itself still does harm (a tampered site: card 9). Delete no file, log or build; after that, anything exposed in public: keep one copy, then take it down. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
## When did you notice?
### A. It is happening now
1. End the other sessions. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke. Revoke GitHub Mobile sessions too.
2. Replace or delete the keys. GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll.
3. Write down the commit that is deployed. Bad deploy not ours, or you cannot tell whose: go to card 9 instead of step A5 here.
4. Do **NOT** destroy evidence. Save the logs (GitHub: Actions > the run > the job > Download log archive; after a partial re-run, each earlier attempt too). Worker log (7 days at most): the Worker > Observability. If mail we send is touched, tell the mail provider now.
5. **Only then**: pin `wrangler` (`docs/DEPLOY.md`, "Always pin the version"). Close every open Dependabot pull request (GitHub: Pull requests > the pull request > Close pull request), so no bump can put `main` over the good version. Then put the last good version back, by its id. Cloudflare: Workers & Pages > the Worker > Deployments > Rollback (forward: Promote version), or `wrangler rollback <version-id>`. `wrangler deployments list` shows the ids. On GitHub, the check `Workers Builds: kolwen` on a commit of `main` shows that commit's "Version ID". If you disconnected the builds, connect them again as noted, Build command emptied (the Worker > Settings > Builds; then see “Switching on again”; may not deploy). Then put the schedule back: `wrangler triggers deploy`, in a clean checkout of the good commit. Then put back every address taken off; switch stopped workflows on (the harmful one after the revert). Then revert on `main` every commit after the good one that carries the fault (`git revert <commit>`), all in one pull request. Merge nothing else first, or the bad version goes up again. Then check a build of `main` ran (`Workers Builds: kolwen`) and is live (`wrangler deployments list`).
### B. It is just over
1. Save the logs (step A4). Write down the deployed commit and the times.
2. End the other sessions, then replace the keys (steps A1 and A2). Close the way in. Sent mail touched: tell the mail provider.
3. List who and what was touched. Look beyond the first place. Set the level (plan A4). Start the clock sheet (plan A6).
### C. We found it late
1. Take the data as read and the keys as used. End the other sessions, then replace the keys (steps A1 and A2). Sent mail touched: tell the mail provider.
2. Save the logs that are left. Write down which are gone.
3. Look for sessions, tokens and deploys that are not ours. End those sessions and tokens; for a deploy, card 9 first.
4. Work back to the first sign. List who was touched. Set the level (plan A4).
## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow): SEV-1/2 (plan A4a): public status post as in A4b, aim 1 h.
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The people affected, without delay, if the risk is high.
  4. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  5. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait. Past 72 hours? Still send the authority its notice, with why it is late. Thai Office: also ask to be excused, at once, within 15 days of first knowing.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 2; log steps, notices and open items in plan A9.

---

# การ์ดที่ 2: การละเมิดของเราเอง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** ยกเลิกเซสชันทุกอันที่ไม่ใช่ของคุณ: ไปข้อ ก.1 เดี๋ยวนี้ แล้วกลับมา จากนั้นปิดเฉพาะส่วนที่ยังก่อความเสียหาย (ถ้าเว็บถูกดัดแปลง: การ์ด 9) ห้ามลบไฟล์ บันทึก บิลด์ แต่ของที่เปิดสาธารณะ: สำเนาไว้แล้วเอาลง ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับ 72 ชั่วโมงจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค.
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกเซสชันอื่น GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke เซสชันของ GitHub Mobile แยกต่างหาก ยกเลิกด้วย
2. เปลี่ยนหรือลบกุญแจ GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll
3. จดคอมมิตที่นำขึ้นใช้งานอยู่ ถ้าการนำขึ้นที่ผิดพลาดไม่ใช่ของเรา หรือบอกไม่ได้ว่าของใคร ไปการ์ดที่ 9 แทนข้อ ก.5 ในการ์ดนี้
4. **ห้าม**ลบหลักฐาน เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive หลังรันซ้ำบางส่วน เก็บของรอบก่อน ๆ ด้วย) บันทึกของ Worker (อยู่ไม่เกิน 7 วัน): the Worker > Observability ถ้าเมลที่เราส่งถูกแตะ ให้ผู้ดูแลแจ้งผู้ให้บริการเมลเลย
5. **หลังจากนั้นเท่านั้น** เรียก `wrangler` แบบระบุเวอร์ชันตาม “Always pin the version” ใน `docs/DEPLOY.md` แล้วจึงปิด pull request ของ Dependabot ที่เปิดอยู่ทุกรายการ (GitHub: Pull requests > the pull request > Close pull request) เพื่อไม่ให้การอัปเดตใดนำ `main` ขึ้นทับเวอร์ชันดี จากนั้นคืนเวอร์ชันดีล่าสุดด้วยรหัสของเวอร์ชันนั้น Cloudflare: Workers & Pages > the Worker > Deployments > Rollback (ไปเวอร์ชันใหม่กว่า: Promote version) หรือ `wrangler rollback <version-id>` คำสั่ง `wrangler deployments list` แสดงรหัสเวอร์ชัน บน GitHub การตรวจ `Workers Builds: kolwen` บนคอมมิตของ `main` แสดง "Version ID" ของคอมมิตนั้น ถ้าตัดการเชื่อมต่อบิลด์ไว้ ให้เชื่อมต่อใหม่ตามค่าที่จดไว้ โดยลบช่อง Build command ให้ว่าง (the Worker > Settings > Builds แล้วดู “Switching on again” ระบบอาจไม่ deploy เอง) จากนั้นคืนตารางเวลาด้วย `wrangler triggers deploy` ใน checkout ที่สะอาดของคอมมิตที่ดี จากนั้นใส่ที่อยู่ที่ถอดออกกลับคืนให้ครบ และเปิดเวิร์กโฟลว์ที่หยุดไว้อีกครั้ง (ตัวที่ก่อความเสียหาย เปิดหลัง revert) จากนั้น revert บน `main` ทุกคอมมิตหลังคอมมิตที่ดีซึ่งมีข้อผิดพลาด (`git revert <commit>`) รวมใน pull request เดียว ห้าม merge อย่างอื่นก่อน ไม่อย่างนั้นเวอร์ชันที่ผิดจะขึ้นอีก สุดท้าย ตรวจว่ามีบิลด์ของ `main` ทำงาน (การตรวจ `Workers Builds: kolwen`) และขึ้นใช้งานจริง (`wrangler deployments list`)
### ข. เพิ่งจบไป
1. เก็บบันทึก (ข้อ ก.4) จดคอมมิตที่นำขึ้นใช้งานและเวลา
2. ยกเลิกเซสชันอื่นก่อน แล้วเปลี่ยนกุญแจ (ข้อ ก.1 และ ก.2) ปิดทางเข้า ถ้าเมลที่ส่งถูกแตะ แจ้งผู้ให้บริการเมล
3. ลิสต์ว่าใครและอะไรถูกแตะต้อง ดูให้เกินจุดแรกที่พบ ตั้งระดับ (แผน A4) และเริ่มแผ่นนับเวลา (แผน A6)
### ค. พบช้า
1. ถือว่าข้อมูลถูกอ่านและกุญแจถูกใช้ไปแล้ว ยกเลิกเซสชันอื่นก่อน แล้วเปลี่ยนกุญแจ (ข้อ ก.1 และ ก.2) ถ้าเมลที่ส่งถูกแตะ แจ้งผู้ให้บริการเมล
2. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
3. หาเซสชัน โทเค็น และการนำขึ้นใช้งานที่ไม่ใช่ของเรา ยกเลิกเซสชันและโทเค็นนั้น ถ้าเป็นการนำขึ้นใช้งาน ทำการ์ดที่ 9 ก่อน
4. ย้อนกลับไปหาสัญญาณแรก ลิสต์ว่าใครถูกแตะต้อง แล้วตั้งระดับ (แผน A4)
## ทุกการ์ด
- **แจ้งใคร** (ผู้ดูแลส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้): SEV-1/2 (แผน A4a): โพสต์สถานะสาธารณะตาม A4b ตั้งเป้า 1 ชม.
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม โทรหาที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  4. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  5. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ เกิน 72 ชั่วโมงแล้วก็ยังต้องแจ้งหน่วยงาน พร้อมเหตุผลที่ล่าช้า สำหรับ สคส. ให้ขอยกเว้นเรื่องแจ้งช้าด้วย โดยเร็ว ไม่เกิน 15 วันนับแต่ทราบเหตุ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 2 บันทึกสิ่งที่ทำ การแจ้ง และงานค้างในแผน A9
