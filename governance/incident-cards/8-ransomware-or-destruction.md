# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Take the machine off the network.
2. Make sure no backup copy is connected to it.
3. Delete nothing. Wipe nothing.
4. Talk only on a channel the attacker cannot see, not our usual mail or chat.
5. Write down the time, and what is changed or gone.
### B. It is just over
1. Save the logs and the deployed state. Then take the machine off the network.
2. List what is changed or gone, backup tools included.
3. If data was copied out, go to card 2.
4. Check the backups for hidden malware before restoring.
5. Restore from the offline copy. Harden before reconnecting.
### C. We found it late
1. Save the logs and the deployed state that are left. Write down which are gone.
2. If data was copied out, go to card 2.
3. Check it is not still going on. Isolate the machine.
4. Work back to the first sign. Choose a backup from before it, and write down which backups are gone.
5. Check that backup, then restore from it.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 8; the register is A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถอดเครื่องออกจากเครือข่าย
2. ตรวจว่าไม่มีสำเนาสำรองต่ออยู่กับเครื่องนี้
3. อย่าลบอะไร อย่าล้างอะไร
4. คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น ไม่ใช่อีเมลหรือแชตที่ใช้ประจำ
5. จดเวลา และสิ่งที่ถูกเปลี่ยนหรือหายไป
### ข. เพิ่งจบไป
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่ แล้วถอดเครื่องออกจากเครือข่าย
2. ลิสต์สิ่งที่ถูกเปลี่ยนหรือหายไป รวมถึงเครื่องมือสำรองข้อมูล
3. ถ้าข้อมูลถูกคัดลอกออกไป ไปการ์ดที่ 2
4. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ ก่อนคืนค่า
5. คืนค่าจากสำเนานอกเครือข่าย แล้วเสริมความปลอดภัยก่อนต่อกลับ
### ค. พบช้า
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถ้าข้อมูลถูกคัดลอกออกไป ไปการ์ดที่ 2
3. ตรวจว่าเหตุหยุดแล้วหรือยัง ถอดเครื่องออกจากเครือข่าย
4. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น แล้วจดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนาสำรองนั้น แล้วจึงคืนค่าจากสำเนานั้น
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 8 ทะเบียนคือ A9
