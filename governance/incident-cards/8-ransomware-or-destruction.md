# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Take the machine off the network.
2. Make sure no backup copy is connected to it.
3. Delete nothing. Wipe nothing.
4. Talk only on the out-of-band channel.
5. Write down the time, and what is changed or gone.
### B. It is just over
1. Save the logs and the deployed state.
2. List what is changed or gone, backup tools included.
3. Check whether data was copied out. If so, card 2.
4. Check the backups for hidden malware before restoring.
5. Restore from the offline copy. Harden before reconnecting.
### C. We found it late
1. Take the data as copied out: card 2 as well.
2. Check it is not still going on. Isolate the machine.
3. Work back to the first sign. Choose a backup from before it.
4. Write down which logs and backups are gone.
5. Check that backup, then restore.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 8; the register is A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถอดเครื่องออกจากเครือข่าย
2. ตรวจว่าไม่มีสำเนาสำรองต่ออยู่กับเครื่องนี้
3. อย่าลบอะไร อย่าล้างอะไร
4. คุยเฉพาะทางช่องทางนอกแถบ (out-of-band)
5. จดเวลา และสิ่งที่ถูกเปลี่ยนหรือหายไป
### ข. เพิ่งจบไป
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่
2. ลิสต์สิ่งที่ถูกเปลี่ยนหรือหายไป รวมถึงเครื่องมือสำรองข้อมูล
3. ตรวจว่ามีข้อมูลถูกคัดลอกออกไปหรือไม่ ถ้ามี ไปการ์ดที่ 2
4. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ ก่อนคืนค่า
5. คืนค่าจากสำเนานอกเครือข่าย แล้วเสริมความปลอดภัยก่อนต่อกลับ
### ค. พบช้า
1. ถือว่าข้อมูลถูกคัดลอกออกไปแล้ว ไปการ์ดที่ 2 ด้วย
2. ตรวจว่ายังไม่ยังดำเนินอยู่ แยกเครื่องออก
3. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น
4. จดไว้ว่าบันทึกและสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนาสำรองนั้น แล้วจึงคืนค่า
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 8 ทะเบียนคือ A9
