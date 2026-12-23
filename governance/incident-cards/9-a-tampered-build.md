# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Write down the time, the version and the channel. Keep one copy of the bad build and its fingerprint.
2. Pull it. PyPI: the project's Releases page > Options > Delete (it cannot be undone; you kept a copy in step 1). npm: `npm unpublish kolwen@<version>`; if that is not allowed, `npm deprecate kolwen@<version> "<message>"`. If it is the site: Cloudflare: the Worker > Settings > Builds > Disconnect, then Domains & Routes. Put nothing back yet.
3. Freeze publishing: stop the workflows (GitHub: repository Settings > Actions > General > Actions permissions), and remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher).
4. Replace every credential the pipeline held, from a trusted computer.
5. Tell users which versions. Uninstalling may not be enough.
### B. It is just over
1. Save the logs and the bad build.
2. Pull it, as in A2. List the versions, the channels and the times.
3. Freeze publishing until the way in is found and closed.
4. Replace every credential the pipeline held, from a trusted computer.
5. Publish the fingerprints and what to look for. Tell users.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Pull any bad version still up (A2). Freeze publishing (A3). Replace every credential the pipeline held (A4).
3. Check every version published since the first bad one, not only the last.
4. Write down the time, keep a copy of the bad build and its fingerprint, and publish the bad versions' hashes.
5. Tell users which versions. Uninstalling may not be enough.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 9; the register is A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกดัดแปลง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลา เวอร์ชัน และช่องทาง เก็บสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลง และลายนิ้วมือของมัน
2. ถอนออก PyPI: หน้า Releases ของโปรเจกต์ > Options > Delete (กู้คืนไม่ได้ คุณเก็บสำเนาไว้ในข้อ 1 แล้ว) npm: `npm unpublish kolwen@<version>` ถ้าไม่อนุญาต ใช้ `npm deprecate kolwen@<version> "<message>"` ถ้าเป็นเว็บไซต์: Cloudflare: the Worker > Settings > Builds > Disconnect แล้ว Domains & Routes ยังไม่คืนอะไรกลับ
3. หยุดการเผยแพร่: หยุดเวิร์กโฟลว์ (GitHub: repository Settings > Actions > General > Actions permissions) และถอนผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher)
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากคอมพิวเตอร์ที่ไว้ใจได้
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
### ข. เพิ่งจบไป
1. เก็บบันทึกและบิลด์ที่ถูกดัดแปลง
2. ถอนออกตามข้อ ก.2 ลิสต์เวอร์ชัน ช่องทาง และเวลา
3. หยุดการเผยแพร่จนกว่าจะพบและปิดทางเข้า
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากคอมพิวเตอร์ที่ไว้ใจได้
5. เผยแพร่ค่าลายนิ้วมือ และบอกผู้ใช้ว่าให้มองหาอะไร
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถอนเวอร์ชันที่ถูกดัดแปลงที่ยังเผยแพร่อยู่ (ข้อ ก.2) หยุดการเผยแพร่ (ข้อ ก.3) และเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ (ข้อ ก.4)
3. ตรวจทุกเวอร์ชันที่เผยแพร่ตั้งแต่เวอร์ชันที่ถูกดัดแปลงแรก ไม่ใช่เฉพาะเวอร์ชันล่าสุด
4. จดเวลา เก็บสำเนาของบิลด์ที่ถูกดัดแปลงพร้อมลายนิ้วมือ และเผยแพร่ค่าแฮชของเวอร์ชันที่ถูกดัดแปลง
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 9 ทะเบียนคือ A9
