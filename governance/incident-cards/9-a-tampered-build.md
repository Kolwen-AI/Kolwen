# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** freeze publishing on the path it came by: go to step A2 now, then come back. Delete no file, log or build; after that, anything exposed in public: keep one copy, then take it down. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
## When did you notice?
### A. It is happening now
1. Write down the time, the version and the channel. Keep one copy of the bad build and its fingerprint.
2. If you have not yet, freeze publishing on the path it came by: stop the workflows (GitHub: repository Settings > Actions > General > Actions permissions), disconnect the site's builds (Cloudflare: the Worker > Settings > Builds > Disconnect), and remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher).
3. Pull it. PyPI: the project's Releases page > Options > Delete (it **cannot be undone**; you kept a copy in step A1). npm: `npm unpublish kolwen@<version>`; if that is not allowed, `npm deprecate kolwen@<version> "<message>"` (only a warning: it still installs). If it is the site: Cloudflare: the Worker > Settings > Domains & Routes: delete each (write all down first), and the Cron Trigger. Put **NOTHING** back yet (step A6). Then freeze every other path, as in step A2.
4. End other sessions (card 2, step A1), then replace every credential the pipeline held, from the second device on your sheet.
5. Tell users which versions. Uninstalling may not be enough.
6. If you took the site down: bring it back **only when** step A4 and the whole of Playbook 9, step 3, are done. First close every open Dependabot pull request, then follow “Switching on again” in the plan.
### B. It is just over
1. Save the logs and the bad build.
2. Freeze publishing, if you have not yet, until the way in is found and closed.
3. Pull it, as in step A3. List the versions, the channels and the times.
4. End other sessions, then replace every credential the pipeline held (step A4).
5. Publish the fingerprints and what to look for. Tell users. Uninstalling may not be enough.
6. If you took the site down, bring it back as in step A6.
### C. We found it late
1. Save the logs that are left, and one copy of each bad build with its fingerprint. Write down which logs are gone.
2. Freeze publishing (step A2) if you have not yet. Pull any bad version still up (step A3). End other sessions, then replace credentials (step A4).
3. Check every version published since the first bad one, not only the last.
4. Write down the time. Publish the bad versions' hashes.
5. Tell users which versions. Uninstalling may not be enough.
6. If you took the site down, bring it back as in step A6.
## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The people affected, without delay, if the risk is high.
  4. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  5. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 9; the register is plan A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกดัดแปลง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** หยุดการเผยแพร่ในทางที่บิลด์นั้นออกมา: ไปข้อ ก.2 เดี๋ยวนี้ แล้วกลับมา ห้ามลบไฟล์ บันทึก บิลด์ แต่ของที่เปิดสาธารณะ: สำเนาไว้แล้วเอาลง ทำไม่ได้ โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค.
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลา เวอร์ชัน และช่องทาง เก็บสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลง และลายนิ้วมือของมัน
2. ถ้ายังไม่ได้ทำ หยุดการเผยแพร่ในทางที่บิลด์นั้นออกมา: หยุดเวิร์กโฟลว์ (GitHub: repository Settings > Actions > General > Actions permissions) ตัดการเชื่อมต่อบิลด์ของเว็บไซต์ (Cloudflare: the Worker > Settings > Builds > Disconnect) และถอนผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher)
3. ถอนออก PyPI: หน้า Releases ของโปรเจกต์ > Options > Delete (**กู้คืนไม่ได้** คุณเก็บสำเนาไว้ในข้อ ก.1 แล้ว) npm: `npm unpublish kolwen@<version>` ถ้าไม่อนุญาต ใช้ `npm deprecate kolwen@<version> "<message>"` (เป็นคำเตือนเท่านั้น ยังติดตั้งได้อยู่) ถ้าเป็นเว็บไซต์: Cloudflare: the Worker > Settings > Domains & Routes: ลบทุกที่อยู่ (จดให้ครบก่อน) และลบ Cron Trigger ของ Worker ตอนนี้**ห้าม**คืนอะไรกลับ (ข้อ ก.6) แล้วหยุดทางที่เหลือ (ข้อ ก.2)
4. ยกเลิกเซสชันอื่น (การ์ดที่ 2 ข้อ ก.1) แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากอุปกรณ์เครื่องที่สองในแผ่นพิมพ์
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
6. ถ้าเอาเว็บไซต์ลงไว้: คืนกลับได้**ก็ต่อเมื่อ**ทำข้อ ก.4 และ Playbook 9 ขั้นที่ 3 ครบแล้ว ปิด pull request ของ Dependabot ที่เปิดอยู่ทุกรายการก่อน แล้วทำตาม “Switching on again” ในแผน
### ข. เพิ่งจบไป
1. เก็บบันทึกและบิลด์ที่ถูกดัดแปลง
2. ถ้ายังไม่ได้ทำ หยุดการเผยแพร่จนกว่าจะพบและปิดทางเข้า
3. ถอนออกตามข้อ ก.3 ลิสต์เวอร์ชัน ช่องทาง และเวลา
4. ยกเลิกเซสชันอื่น แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ (ข้อ ก.4)
5. เผยแพร่ค่าลายนิ้วมือ และบอกผู้ใช้ว่าให้มองหาอะไร การถอนการติดตั้งอาจไม่พอ
6. ถ้าเอาเว็บไซต์ลงไว้ คืนกลับตามข้อ ก.6
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ และสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลงทุกตัวพร้อมลายนิ้วมือ แล้วจดไว้ว่าบันทึกส่วนไหนหายไปแล้ว
2. หยุดการเผยแพร่ (ข้อ ก.2) ถ้ายังไม่ได้ทำ ถอนเวอร์ชันที่ถูกดัดแปลงที่ยังอยู่ (ข้อ ก.3) ยกเลิกเซสชันอื่น เปลี่ยนความลับทุกตัวของไปป์ไลน์ (ข้อ ก.4)
3. ตรวจทุกเวอร์ชันที่เผยแพร่ตั้งแต่เวอร์ชันที่ถูกดัดแปลงแรก ไม่ใช่เฉพาะเวอร์ชันล่าสุด
4. จดเวลา และเผยแพร่ค่าแฮชของเวอร์ชันที่ถูกดัดแปลง
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
6. ถ้าเอาเว็บไซต์ลงไว้ คืนกลับตามข้อ ก.6
## ทุกการ์ด
- **แจ้งใคร** (maintainer คนตัดสินใจและส่ง เป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งประชาชน (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  4. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  5. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 9 ทะเบียนคือแผน A9
