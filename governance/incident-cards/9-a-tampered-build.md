# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** freeze publishing on every path: go to step A2 now; keep one copy (step A1), then pull it (step A3). Delete no file, log or build; after that, anything exposed in public: keep one copy, then take it down. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count the hours of the numbered items from then, in A, B and C alike. The shortest may be 24 hours.
## When did you notice?
### A. It is happening now
1. Write down the time, the version and the channel. Keep one copy of the bad build and its fingerprint.
2. If not yet, freeze publishing on every path: stop workflows (GitHub: repository Settings > Actions > General > Actions permissions), disconnect site builds (Cloudflare: the Worker > Settings > Builds > Disconnect), remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher).
3. Pull it. PyPI (**cannot be undone**): the project's Releases page > Options > Delete. npm: `npm unpublish kolwen@<version>`; if not allowed, `npm deprecate kolwen@<version> "<message>"` (a warning only: still installs; note in A9). If it is the site: Cloudflare: the Worker > Settings > Domains & Routes: write all down first, then delete each, and the Cron Trigger. Put **NOTHING** back yet (step A5).
4. End other sessions (card 2, step A1), then replace every secret the pipeline held or could read, from the second device (plan A2).
5. Site down: bring it back **only when** A4 and Playbook 9, step 3, are done. Close open Dependabot PRs, then “Switching on again” in the plan.
### B. It is just over
1. Note time, version, channel. Save every attempt's log and the bad build. Freeze every path (step A2) until the way in is closed.
2. Pull it (step A3); list versions, channels, times. Then step A4.
### C. We found it late
1. Save the logs left and one copy of each bad build with its fingerprint. Note which logs are gone.
2. Do steps A2 to A4 where not yet done.
3. Check every version since the first bad one, not just the last. Note the time.
## On every card
- **In A, B and C:** publish bad hashes and signs to look for; tell users which versions. Uninstalling may not be enough.
- **Tell** (only the maintainer sends; send what is known, the rest can follow): SEV-1/2 (plan A4a): public status post as in A4b, aim 1 h.
  1. **Only for a Kolwen product supplied to people in the European Union in the course of business** (a package, extension or app, and a Kolwen back end that one of its functions needs), where the build could put or run harmful code, or weaken its security: an early warning **without delay, within 24 hours** of first knowing, through the EU's single reporting platform (Cyber Resilience Act, Article 14); a fuller notice without delay, within 72 hours; a final report within one month after that notice; and warn the users at once, with what to do (nothing about their data before item 2).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  4. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why). People in the European Union or the United Kingdom affected too: their data protection authority has the same 72 hours; ask counsel which one.
  5. The people affected, without delay, if the risk is high.
  6. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait. Past 72 hours? Still send the authority its notice, with why it is late. Thai Office: also ask to be excused, at once, within 15 days of first knowing.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 9 (step 7: the EU clock). Stay frozen until its step 3 is done; log all in A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกดัดแปลง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** หยุดการเผยแพร่ทุกทาง: ไปข้อ ก.2 เดี๋ยวนี้ เก็บสำเนาหนึ่งชุด (ข้อ ก.1) แล้วถอนออก (ข้อ ก.3) ห้ามลบไฟล์ บันทึก บิลด์ แต่ของที่เปิดสาธารณะ: สำเนาไว้แล้วเอาลง ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับชั่วโมงของข้อที่มีหมายเลขข้างล่างจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค. เวลาที่สั้นที่สุดอาจเป็น 24 ชั่วโมง
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลา เวอร์ชัน และช่องทาง เก็บสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลง และลายนิ้วมือของมัน
2. ถ้ายังไม่ได้ทำ หยุดการเผยแพร่ทุกทาง: หยุดเวิร์กโฟลว์ (GitHub: repository Settings > Actions > General > Actions permissions) ตัดการเชื่อมต่อบิลด์ของเว็บไซต์ (Cloudflare: the Worker > Settings > Builds > Disconnect) และถอนผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher)
3. ถอนออก PyPI (**กู้คืนไม่ได้**): หน้า Releases ของโปรเจกต์ > Options > Delete ส่วน npm: `npm unpublish kolwen@<version>` ถ้าไม่อนุญาต ใช้ `npm deprecate kolwen@<version> "<message>"` (เป็นคำเตือนเท่านั้น ยังติดตั้งได้อยู่ จดไว้ในแผน A9) ถ้าเป็นเว็บไซต์: Cloudflare: the Worker > Settings > Domains & Routes: จดให้ครบก่อน แล้วลบทุกที่อยู่ และลบ Cron Trigger ของ Worker ตอนนี้**ห้าม**คืนอะไรกลับ (ข้อ ก.5)
4. ยกเลิกเซสชันอื่น (การ์ดที่ 2 ข้อ ก.1) แล้วเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่หรืออ่านได้ จากอุปกรณ์เครื่องที่สองในแผ่นพิมพ์ (แผน A2)
5. ถ้าเอาเว็บไซต์ลง: คืนกลับได้**ก็ต่อเมื่อ**ทำข้อ ก.4 และ Playbook 9 ขั้นที่ 3 ครบ ปิด pull request ของ Dependabot ที่เปิดอยู่ก่อน แล้วทำตาม “Switching on again” ในแผน
### ข. เพิ่งจบไป
1. จดเวลา เวอร์ชัน ช่องทาง เก็บบันทึก (ของรอบก่อน ๆ ด้วย) กับบิลด์ที่ถูกดัดแปลง หยุดการเผยแพร่ทุกทาง (ข้อ ก.2) จนกว่าจะปิดทางเข้า
2. ถอนออก (ข้อ ก.3) ลิสต์เวอร์ชัน ช่องทาง เวลา แล้วทำข้อ ก.4
### ค. พบช้า
1. เก็บบันทึกที่เหลือ และสำเนาของบิลด์ที่ถูกดัดแปลงทุกตัวพร้อมลายนิ้วมือ จดว่าบันทึกส่วนไหนหาย
2. ทำข้อ ก.2 ถึง ก.4 ที่ยังไม่ได้ทำ
3. ตรวจทุกเวอร์ชันที่เผยแพร่ตั้งแต่ตัวแรกที่ถูกดัดแปลง ไม่ใช่เฉพาะล่าสุด จดเวลา
## ทุกการ์ด
- **ทั้ง ก. ข. ค.:** เผยแพร่ค่าแฮชของเวอร์ชันที่ถูกดัดแปลงและจุดที่ให้มองหา บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
- **แจ้งใคร** (ผู้ดูแลส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้): SEV-1/2 (แผน A4a): โพสต์สถานะสาธารณะตาม A4b ตั้งเป้า 1 ชม.
  1. **เฉพาะผลิตภัณฑ์ของ Kolwen ที่จัดให้ผู้ใช้ในสหภาพยุโรปในทางธุรกิจ** (แพ็กเกจ ส่วนขยาย หรือแอป รวมถึงระบบหลังบ้านของ Kolwen ที่ฟังก์ชันของผลิตภัณฑ์ต้องใช้) เมื่อบิลด์นั้นอาจทำให้โค้ดอันตรายเข้าไปหรือทำงานได้ หรือทำให้ความปลอดภัยของผลิตภัณฑ์อ่อนลง: แจ้งเตือนเบื้องต้น **โดยไม่ชักช้า ภายใน 24 ชั่วโมง**นับจากที่รู้ครั้งแรก ผ่านแพลตฟอร์มรายงานกลางของสหภาพยุโรป (Cyber Resilience Act มาตรา 14) แจ้งรายละเอียดโดยไม่ชักช้า ภายใน 72 ชั่วโมง ส่งรายงานฉบับสุดท้ายภายในหนึ่งเดือนหลังการแจ้งรายละเอียดนั้น และเตือนผู้ใช้ทันทีว่าต้องทำอะไร (เรื่องข้อมูลของเขา รอทำข้อ 2 ก่อน)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม โทรหาที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  4. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้) ถ้ามีผู้ได้รับผลกระทบในสหภาพยุโรปหรือสหราชอาณาจักรด้วย หน่วยงานคุ้มครองข้อมูลของที่นั่นมีกำหนด 72 ชั่วโมงเช่นกัน ถามที่ปรึกษากฎหมายว่าต้องแจ้งหน่วยงานใด
  5. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  6. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ เกิน 72 ชั่วโมงแล้วก็ยังต้องแจ้งหน่วยงาน พร้อมเหตุผลที่ล่าช้า สำหรับ สคส. ให้ขอยกเว้นเรื่องแจ้งช้าด้วย โดยเร็ว ไม่เกิน 15 วันนับแต่ทราบเหตุ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 9 (ขั้นที่ 7: นาฬิกาของสหภาพยุโรป) หยุดการเผยแพร่ไว้จนกว่าจะครบขั้นที่ 3 บันทึกทั้งหมดในแผน A9
