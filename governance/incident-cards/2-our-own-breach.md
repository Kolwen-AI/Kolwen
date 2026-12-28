# Card 2: Our own breach
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. End the other sessions. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke.
2. Replace or delete the keys. GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll. Switch off the part that still does harm. If it is the site, write down every address, then take them off (Cloudflare: the Worker > Settings > Domains & Routes).
3. Write down the commit that is deployed. If the bad deploy is not ours, go to card 9.
4. Cut access, but do **NOT** destroy evidence. Save the logs (GitHub: Actions > the run > the job > Download log archive). If mail we send is touched, tell the mail provider now.
5. **Only then** close every open Dependabot pull request (GitHub: Pull requests > the pull request > Close pull request), so that no bump can put `main` out over the good version. Then put the last good version back, by its id. Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, or `wrangler rollback <version-id>`. `wrangler deployments list` shows the ids. On GitHub, the check `Workers Builds: kolwen` on a commit of `main` shows that commit's "Version ID". Then put the schedule back: `wrangler triggers deploy` (marked experimental), in a clean checkout of the good commit. Then put back every address you took off. Then revert on `main` every commit after the good one that carries the fault (`git revert <commit>`), all in one pull request. Merge nothing else first, or the bad version goes up again. Last, if you disconnected the builds, connect them again (the Worker > Settings > Builds) and look that a build of `main` ran and is live (the check `Workers Builds: kolwen`); if none ran, the next merge starts one. Pin `wrangler`: `docs/DEPLOY.md`, "Always pin the version".
### B. It is just over
1. Save the logs (GitHub: Actions > the run > the job > Download log archive).
2. Write down the deployed commit and the times.
3. End the other sessions, then replace the keys. Close the way in.
4. List who and what was touched. Look beyond the first place.
5. Set the level (plan A4). Start the clock sheet (plan A6).
### C. We found it late
1. Take the data as read and the keys as used. End the other sessions, then replace the keys.
2. Save the logs that are left. Write down which are gone.
3. Look for sessions, tokens and deploys that are not ours. End them; for a deploy, card 9 first.
4. Work back to the first sign.
5. List who was touched. Set the level (plan A4).
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. The people affected, without delay, if the risk is high.
  3. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  4. The provider whose system or key is involved.
- **US (if anyone affected lives there):** call counsel on day one; every other state has its own rules.
  - Tell the people affected within **30 days** of finding the breach. For New York, count from the day of the breach for now.
  - Vermont: tell the attorney general within **14 business days, or sooner** if the people affected are told sooner.
  - Maryland (attorney general) and New Jersey (State Police): tell them **before** the people affected.
  - Minnesota: **within 48 hours** of discovering that more than 500 people must be told, tell the credit reporting agencies.
  - Massachusetts: a separate notice. It must not give the nature of the breach or the number of people; Rhode Island requires both.
  - Health, ID, card or financial account details, or a login with its password, typed into a chat can trigger a notice. A card or account number can, even without its code.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 2; the register is plan A9.

---

# การ์ดที่ 2: การละเมิดของเราเอง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกเซสชันอื่นทั้งหมด GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke
2. เปลี่ยนหรือลบกุญแจ GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll ปิดส่วนที่ยังก่อความเสียหายอยู่ ถ้าเป็นเว็บไซต์ ให้จดที่อยู่ทุกรายการก่อน แล้วจึงถอดออก (Cloudflare: the Worker > Settings > Domains & Routes)
3. จดคอมมิตที่นำขึ้นใช้งานอยู่ ถ้าการนำขึ้นที่ผิดพลาดไม่ใช่ของเรา ไปการ์ดที่ 9
4. ตัดการเข้าถึงได้ แต่**ห้าม**ลบหลักฐาน เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive) ถ้าอีเมลที่เราส่งถูกแตะต้อง แจ้งผู้ให้บริการส่งอีเมลตอนนี้
5. **หลังจากนั้นเท่านั้น** จึงปิด pull request ของ Dependabot ที่เปิดอยู่ทุกรายการ (GitHub: Pull requests > the pull request > Close pull request) เพื่อไม่ให้การอัปเดตใดนำ `main` ขึ้นทับเวอร์ชันดี จากนั้นคืนเวอร์ชันดีล่าสุดด้วยรหัสของเวอร์ชันนั้น Cloudflare: Workers & Pages > the Worker > Deployments > Rollback หรือ `wrangler rollback <version-id>` คำสั่ง `wrangler deployments list` แสดงรหัสเวอร์ชัน บน GitHub การตรวจ `Workers Builds: kolwen` บนคอมมิตของ `main` แสดง "Version ID" ของคอมมิตนั้น จากนั้นคืนตารางเวลาด้วย `wrangler triggers deploy` (เครื่องมือระบุว่า experimental) ใน checkout ที่สะอาดของคอมมิตที่ดี จากนั้นใส่ที่อยู่ที่ถอดออกกลับคืนให้ครบ จากนั้น revert บน `main` ทุกคอมมิตหลังคอมมิตที่ดีซึ่งมีข้อผิดพลาด (`git revert <commit>`) รวมใน pull request เดียว ห้าม merge อย่างอื่นก่อน ไม่อย่างนั้นเวอร์ชันที่ผิดจะขึ้นอีก สุดท้าย ถ้าตัดการเชื่อมต่อบิลด์ไว้ ให้เชื่อมต่อใหม่ (the Worker > Settings > Builds) แล้วดูว่ามีบิลด์ของ `main` ทำงานและขึ้นใช้งานจริง (การตรวจ `Workers Builds: kolwen`) ถ้าไม่มีบิลด์ใดทำงาน การ merge ครั้งถัดไปจะเริ่มให้ เรียก `wrangler` แบบระบุเวอร์ชันตาม “Always pin the version” ใน `docs/DEPLOY.md`
### ข. เพิ่งจบไป
1. เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive)
2. จดคอมมิตที่นำขึ้นใช้งานและเวลา
3. ยกเลิกเซสชันอื่นก่อน แล้วเปลี่ยนกุญแจ ปิดทางเข้า
4. ลิสต์ว่าใครและอะไรถูกแตะต้อง ดูให้เกินจุดแรกที่พบ
5. ตั้งระดับ (แผน A4) และเริ่มแผ่นนับเวลา (แผน A6)
### ค. พบช้า
1. ถือว่าข้อมูลถูกอ่านและกุญแจถูกใช้ไปแล้ว ยกเลิกเซสชันอื่นก่อน แล้วเปลี่ยนกุญแจ
2. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
3. หาเซสชัน โทเค็น และการนำขึ้นใช้งานที่ไม่ใช่ของเรา แล้วยกเลิก ถ้าเป็นการนำขึ้นใช้งาน ทำการ์ดที่ 9 ก่อน
4. ย้อนกลับไปหาสัญญาณแรก
5. ลิสต์ว่าใครถูกแตะต้อง แล้วตั้งระดับ (แผน A4)
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  3. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ (ถ้ามีผู้ได้รับผลกระทบอาศัยอยู่ที่นั่น):** เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก รัฐอื่นทุกรัฐมีข้อกำหนดของตัวเอง
  - แจ้งผู้ได้รับผลกระทบภายใน **30 วัน**นับจากวันที่พบเหตุ นิวยอร์กให้นับจากวันเกิดเหตุไว้ก่อน
  - เวอร์มอนต์: แจ้งอัยการรัฐภายใน **14 วันทำการ หรือเร็วกว่านั้น**ถ้าแจ้งผู้ได้รับผลกระทบก่อน
  - แมริแลนด์ (อัยการรัฐ) และนิวเจอร์ซีย์ (ตำรวจรัฐ): แจ้งหน่วยงาน**ก่อน**แจ้งผู้ได้รับผลกระทบ
  - มินนิโซตา: **ภายใน 48 ชั่วโมง**นับจากที่พบว่าต้องแจ้งเกิน 500 คน แจ้งบริษัทข้อมูลเครดิต
  - แมสซาชูเซตส์: ใช้หนังสือแจ้งแยกฉบับ ห้ามบอกลักษณะของเหตุและจำนวนคน ส่วนโรดไอแลนด์บังคับให้บอกทั้งสองอย่าง
  - ข้อมูลสุขภาพ เลขประจำตัวหรือข้อมูลเอกสารประจำตัว ข้อมูลบัตรชำระเงินหรือบัญชีการเงิน หรือชื่อผู้ใช้หรืออีเมลกับรหัสผ่านที่พิมพ์ไว้ในแชต อาจทำให้ต้องแจ้ง เลขบัตรชำระเงินหรือเลขบัญชี แม้ไม่มีรหัสประกอบ ก็อาจทำให้ต้องแจ้ง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 2 ทะเบียนคือแผน A9
