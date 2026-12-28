# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Write down the time, the version and the channel. Keep one copy of the bad build and its fingerprint.
2. Pull it. PyPI: the project's Releases page > Options > Delete (it **cannot be undone**; you kept a copy in step A1). npm: `npm unpublish kolwen@<version>`; if that is not allowed, `npm deprecate kolwen@<version> "<message>"` (only a warning: it still installs). If it is the site: Cloudflare: the Worker > Settings > Builds > Disconnect, then Domains & Routes: delete each (write all down first), and the Cron Trigger. Put **NOTHING** back yet (step A6).
3. Freeze publishing on every path: stop the workflows (GitHub: repository Settings > Actions > General > Actions permissions), disconnect the site's builds (Cloudflare: the Worker > Settings > Builds > Disconnect), and remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher).
4. End other sessions (card 2, step A1), then replace every credential the pipeline held, from the second device on your sheet.
5. Tell users which versions. Uninstalling may not be enough.
6. If you took the site down: bring it back **only when** the whole of Playbook 9, step 3, and step A4 above are done. One act at a time:
   1. Close every open Dependabot pull request (GitHub: Pull requests > the pull request > Close pull request), so that no bump can put `main` out over the good version.
   2. Put back the last good version by its "Version ID" (card 2, step A5, says where to find it).
   3. Put back the Cron Trigger: `wrangler triggers deploy` (marked experimental), in a clean checkout of the good commit.
   4. Put back every address you wrote down.
   5. For the rest (the workflows, the reverts, the builds), follow "Switching on again" in the plan.

   Pin `wrangler`: `docs/DEPLOY.md`, "Always pin the version".
### B. It is just over
1. Save the logs and the bad build.
2. Pull it, as in step A2. List the versions, the channels and the times.
3. Freeze publishing until the way in is found and closed.
4. End other sessions, then replace every credential the pipeline held (step A4).
5. Publish the fingerprints and what to look for. Tell users.
6. If you took the site down, bring it back as in step A6.
### C. We found it late
1. Save the logs that are left, and one copy of each bad build with its fingerprint. Write down which logs are gone.
2. Pull any bad version still up (step A2). Freeze publishing (step A3). End sessions, then replace credentials (step A4).
3. Check every version published since the first bad one, not only the last.
4. Write down the time. Publish the bad versions' hashes.
5. Tell users which versions. Uninstalling may not be enough.
6. If you took the site down, bring it back as in step A6.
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
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 9; the register is plan A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกดัดแปลง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลา เวอร์ชัน และช่องทาง เก็บสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลง และลายนิ้วมือของมัน
2. ถอนออก PyPI: หน้า Releases ของโปรเจกต์ > Options > Delete (**กู้คืนไม่ได้** คุณเก็บสำเนาไว้ในข้อ ก.1 แล้ว) npm: `npm unpublish kolwen@<version>` ถ้าไม่อนุญาต ใช้ `npm deprecate kolwen@<version> "<message>"` (เป็นคำเตือนเท่านั้น ยังติดตั้งได้อยู่) ถ้าเป็นเว็บไซต์: Cloudflare: the Worker > Settings > Builds > Disconnect แล้ว Domains & Routes: ลบทุกที่อยู่ (จดให้ครบก่อน) และลบ Cron Trigger ของ Worker ตอนนี้**ห้าม**คืนอะไรกลับ (ข้อ ก.6)
3. หยุดการเผยแพร่ทุกทาง: หยุดเวิร์กโฟลว์ (GitHub: repository Settings > Actions > General > Actions permissions) ตัดการเชื่อมต่อบิลด์ของเว็บไซต์ (Cloudflare: the Worker > Settings > Builds > Disconnect) และถอนผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher)
4. ยกเลิกเซสชันอื่น (การ์ดที่ 2 ข้อ ก.1) แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากอุปกรณ์เครื่องที่สองในแผ่นพิมพ์
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
6. ถ้าเอาเว็บไซต์ลงไว้: คืนกลับได้**ก็ต่อเมื่อ**ทำ Playbook 9 ขั้นที่ 3 ครบทั้งหมด และทำข้อ ก.4 ข้างบนแล้ว ทำทีละอย่าง:
   1. ปิด pull request ของ Dependabot ที่เปิดอยู่ทุกรายการ (GitHub: Pull requests > the pull request > Close pull request) เพื่อไม่ให้การอัปเดตใดนำ `main` ขึ้นทับเวอร์ชันดี
   2. คืนเวอร์ชันดีล่าสุดด้วย "Version ID" ของเวอร์ชันนั้น (การ์ดที่ 2 ข้อ ก.5 บอกว่าหาได้จากไหน)
   3. คืน Cron Trigger ด้วย `wrangler triggers deploy` (เครื่องมือระบุว่า experimental) ใน checkout ที่สะอาดของคอมมิตที่ดี
   4. ใส่ที่อยู่ที่จดไว้กลับคืนให้ครบ
   5. ขั้นที่เหลือ (เวิร์กโฟลว์ การ revert และบิลด์) ทำตาม “Switching on again” ในแผน

   เรียก `wrangler` แบบระบุเวอร์ชันตาม “Always pin the version” ใน `docs/DEPLOY.md`
### ข. เพิ่งจบไป
1. เก็บบันทึกและบิลด์ที่ถูกดัดแปลง
2. ถอนออกตามข้อ ก.2 ลิสต์เวอร์ชัน ช่องทาง และเวลา
3. หยุดการเผยแพร่จนกว่าจะพบและปิดทางเข้า
4. ยกเลิกเซสชันอื่น (การ์ดที่ 2 ข้อ ก.1) แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากอุปกรณ์เครื่องที่สองในแผ่นพิมพ์
5. เผยแพร่ค่าลายนิ้วมือ และบอกผู้ใช้ว่าให้มองหาอะไร
6. ถ้าเอาเว็บไซต์ลงไว้ คืนกลับตามข้อ ก.6
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ และสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลงทุกตัวพร้อมลายนิ้วมือ แล้วจดไว้ว่าบันทึกส่วนไหนหายไปแล้ว
2. ถอนเวอร์ชันที่ถูกดัดแปลงที่ยังเผยแพร่อยู่ (ข้อ ก.2) หยุดการเผยแพร่ (ข้อ ก.3) และยกเลิกเซสชันอื่น แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ (ข้อ ก.4)
3. ตรวจทุกเวอร์ชันที่เผยแพร่ตั้งแต่เวอร์ชันที่ถูกดัดแปลงแรก ไม่ใช่เฉพาะเวอร์ชันล่าสุด
4. จดเวลา และเผยแพร่ค่าแฮชของเวอร์ชันที่ถูกดัดแปลง
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
6. ถ้าเอาเว็บไซต์ลงไว้ คืนกลับตามข้อ ก.6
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
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 9 ทะเบียนคือแผน A9
