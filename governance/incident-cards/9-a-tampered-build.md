# Card 9: A tampered build
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Keep one copy of the bad build and its fingerprint.
2. PyPI: the project's Releases page > Options > Yank. npm: `npm unpublish kolwen@<version>`; if that is not allowed, `npm deprecate kolwen@<version> "<message>"`. Restore the last good version.
3. Freeze publishing: stop the workflows, and remove the trusted publisher (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted publishing).
4. Replace every credential the pipeline held.
5. Tell users which versions, and that uninstalling may not be enough.
### B. It is just over
1. Save the publishing run's log and the bad build.
2. List the versions, the channels and the times.
3. Freeze publishing until the way in is found.
4. Replace every credential the pipeline held.
5. Publish the fingerprints, and tell users what to look for.
### C. We found it late
1. Take every credential the pipeline held as used: replace them.
2. Check no bad version is still up. Freeze publishing.
3. Check every version since the first bad one.
4. Write down which logs are gone.
5. Tell users, and that uninstalling may not be enough.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 9; the register is A9.

---

# การ์ดที่ 9: ซอฟต์แวร์ที่ถูกแก้ไข
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. เก็บสำเนาหนึ่งชุดของบิลด์ที่ผิดพลาด และลายนิ้วมือของมัน
2. ถอนออก PyPI: the project's Releases page > Options > Yank npm: `npm unpublish kolwen@<version>` หรือ `npm deprecate` ถ้าไม่อนุญาต คืนเวอร์ชันดีล่าสุดบนเว็บไซต์
3. หยุดการเผยแพร่: หยุดเวิร์กโฟลว์ ลบผู้เผยแพร่ที่เชื่อถือได้ (PyPI: Your projects > Manage > Publishing; npm: npmjs.com: the package > Settings > Trusted publishing)
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่ จากคอมพิวเตอร์ที่ไว้ใจได้
5. บอกผู้ใช้ว่าเวอร์ชันไหน และการถอนการติดตั้งอาจไม่พอ
### ข. เพิ่งจบไป
1. เก็บบันทึกการเผยแพร่และบิลด์ที่ผิดพลาด
2. ลิสต์เวอร์ชัน ช่องทาง และเวลา
3. หยุดการเผยแพร่จนกว่าจะพบและปิดทางเข้า
4. เปลี่ยนความลับทุกตัวที่ไปป์ไลน์ถืออยู่
5. เผยแพร่ค่าลายนิ้วมือ และบอกผู้ใช้ว่าให้มองหาอะไร
### ค. พบช้า
1. ถือว่าความลับทุกตัวที่ไปป์ไลน์ถือถูกใช้แล้ว เปลี่ยนทั้งหมด
2. ตรวจว่าไม่มีเวอร์ชันผิดพลาดยังอยู่ หยุดการเผยแพร่
3. ตรวจทุกเวอร์ชันตั้งแต่เวอร์ชันผิดพลาดแรก
4. จดไว้ว่าบันทึกวันไหนหายไปแล้ว
5. บอกผู้ใช้ และการถอนการติดตั้งอาจไม่พอ
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 9 ทะเบียนคือ A9
