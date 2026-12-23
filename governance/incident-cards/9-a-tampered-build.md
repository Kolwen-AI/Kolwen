# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Write down the time, the version and the channel. Keep one copy of the bad build and its fingerprint.
2. Pull it. PyPI: the project's Releases page > Options > Delete (it cannot be undone; you kept a copy in step A1). npm: `npm unpublish kolwen@<version>`; if that is not allowed, `npm deprecate kolwen@<version> "<message>"` (a warning only: it can still be installed). If it is the site: Cloudflare: the Worker > Settings > Builds > Disconnect, then Domains & Routes. Put nothing back yet.
3. Freeze publishing on every path: stop the workflows (GitHub: repository Settings > Actions > General > Actions permissions), disconnect the site's builds (Cloudflare: the Worker > Settings > Builds > Disconnect), and remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher).
4. Replace every credential the pipeline held, from a trusted computer.
5. Tell users which versions. Uninstalling may not be enough.
### B. It is just over
1. Save the logs and the bad build.
2. Pull it, as in step A2. List the versions, the channels and the times.
3. Freeze publishing until the way in is found and closed.
4. Replace every credential the pipeline held, from a trusted computer.
5. Publish the fingerprints and what to look for. Tell users.
### C. We found it late
1. Save the logs that are left, and one copy of each bad build with its fingerprint. Write down which logs are gone.
2. Pull any bad version still up (step A2). Freeze publishing (step A3). Replace every credential the pipeline held (step A4).
3. Check every version published since the first bad one, not only the last.
4. Write down the time. Publish the bad versions' hashes.
5. Tell users which versions. Uninstalling may not be enough.
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
1. The Thai data protection Office, without delay, within 72 hours, unless there is no risk to people (write why).
2. The people affected, without delay, if the risk is high.
3. The customer, without delay, within 48 hours of first knowing (all of it within 72), if the data is a customer's that we process.
4. The provider whose system or key is involved.
- **US:** if anyone affected lives in the US, each state has its own deadline and some also want the attorney general or an agency told. Call counsel on day one.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 9; the register is plan A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกดัดแปลง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลา เวอร์ชัน และช่องทาง เก็บสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลง และลายนิ้วมือของมัน
2. ถอนออก PyPI: หน้า Releases ของโปรเจกต์ > Options > Delete (กู้คืนไม่ได้ คุณเก็บสำเนาไว้ในข้อ ก.1 แล้ว) npm: `npm unpublish kolwen@<version>` ถ้าไม่อนุญาต ใช้ `npm deprecate kolwen@<version> "<message>"` (เป็นคำเตือนเท่านั้น ยังติดตั้งได้อยู่) ถ้าเป็นเว็บไซต์: Cloudflare: the Worker > Settings > Builds > Disconnect แล้ว Domains & Routes ยังไม่คืนอะไรกลับ
3. หยุดการเผยแพร่ทุกทาง: หยุดเวิร์กโฟลว์ (GitHub: repository Settings > Actions > General > Actions permissions) ตัดการเชื่อมต่อบิลด์ของเว็บไซต์ (Cloudflare: the Worker > Settings > Builds > Disconnect) และถอนผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted Publisher)
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากคอมพิวเตอร์ที่ไว้ใจได้
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
### ข. เพิ่งจบไป
1. เก็บบันทึกและบิลด์ที่ถูกดัดแปลง
2. ถอนออกตามข้อ ก.2 ลิสต์เวอร์ชัน ช่องทาง และเวลา
3. หยุดการเผยแพร่จนกว่าจะพบและปิดทางเข้า
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากคอมพิวเตอร์ที่ไว้ใจได้
5. เผยแพร่ค่าลายนิ้วมือ และบอกผู้ใช้ว่าให้มองหาอะไร
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ และสำเนาหนึ่งชุดของบิลด์ที่ถูกดัดแปลงทุกตัวพร้อมลายนิ้วมือ แล้วจดไว้ว่าบันทึกส่วนไหนหายไปแล้ว
2. ถอนเวอร์ชันที่ถูกดัดแปลงที่ยังเผยแพร่อยู่ (ข้อ ก.2) หยุดการเผยแพร่ (ข้อ ก.3) และเปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ (ข้อ ก.4)
3. ตรวจทุกเวอร์ชันที่เผยแพร่ตั้งแต่เวอร์ชันที่ถูกดัดแปลงแรก ไม่ใช่เฉพาะเวอร์ชันล่าสุด
4. จดเวลา และเผยแพร่ค่าแฮชของเวอร์ชันที่ถูกดัดแปลง
5. บอกผู้ใช้ว่าเวอร์ชันไหน การถอนการติดตั้งอาจไม่พอ
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) โดยไม่ชักช้า ภายใน 72 ชั่วโมง เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
3. ลูกค้า โดยไม่ชักช้า ภายใน 48 ชั่วโมงนับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ:** ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ แต่ละรัฐมีกำหนดของตัวเอง บางรัฐต้องแจ้งอัยการรัฐหรือหน่วยงานด้วย เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 9 ทะเบียนคือแผน A9
