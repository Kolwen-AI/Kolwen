# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Take the machine off the network.
2. Make sure no backup copy is connected to it.
3. Do not destroy evidence: delete nothing and wipe nothing on the machine.
4. Talk only on a channel the attacker cannot see, not our usual mail or chat.
5. Write down the time, and what is changed or gone.
### B. It is just over
1. Save the logs and the deployed state. Then take the machine off the network. Talk only on a channel the attacker cannot see.
2. List what is changed or gone, backup tools included.
3. Check whether data was copied out. If so, card 2 as well.
4. Check the backups for hidden malware before restoring.
5. Restore from the offline copy. Harden before reconnecting.
### C. We found it late
1. Save the logs and the deployed state that are left. Write down which are gone. Talk only on a channel the attacker cannot see.
2. Check it is not still going on. Isolate the machine.
3. Take the data as copied out until the logs show otherwise: card 2 as well.
4. Work back to the first sign. Choose a backup from before it, and write down which backups are gone.
5. Check that backup, then restore from it.
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
1. The Thai data protection Office, without delay, within 72 hours, unless there is no risk to people (write why).
2. The people affected, without delay, if the risk is high.
3. The customer, without delay, within 48 hours of first knowing (all of it within 72), if the data is a customer's that we process.
4. The provider whose system or key is involved.
- **US:** if anyone affected lives in the US, each state has its own deadline and some also want the attorney general or an agency told. Call counsel on day one.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 8; the register is plan A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถอดเครื่องออกจากเครือข่าย
2. ตรวจว่าไม่มีสำเนาสำรองต่ออยู่กับเครื่องนี้
3. ยังไม่ทำลายหลักฐาน อย่าลบและอย่าล้างอะไรบนเครื่องนั้น
4. คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น ไม่ใช่อีเมลหรือแชตที่ใช้ประจำ
5. จดเวลา และสิ่งที่ถูกเปลี่ยนหรือหายไป
### ข. เพิ่งจบไป
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่ แล้วถอดเครื่องออกจากเครือข่าย คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ลิสต์สิ่งที่ถูกเปลี่ยนหรือหายไป รวมถึงเครื่องมือสำรองข้อมูล
3. ตรวจว่ามีข้อมูลถูกคัดลอกออกไปหรือไม่ ถ้ามี ทำการ์ดที่ 2 ด้วย
4. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ ก่อนคืนค่า
5. คืนค่าจากสำเนานอกเครือข่าย แล้วเสริมความปลอดภัยก่อนต่อกลับ
### ค. พบช้า
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ตรวจว่าเหตุหยุดแล้วหรือยัง แยกเครื่องนั้นออก
3. ถือว่าข้อมูลถูกคัดลอกออกไปแล้ว จนกว่าบันทึกจะแสดงว่าไม่ใช่: ทำการ์ดที่ 2 ด้วย
4. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น แล้วจดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนาสำรองนั้น แล้วจึงคืนค่าจากสำเนานั้น
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) โดยไม่ชักช้า ภายใน 72 ชั่วโมง เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
3. ลูกค้า โดยไม่ชักช้า ภายใน 48 ชั่วโมงนับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ:** ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ แต่ละรัฐมีกำหนดของตัวเอง บางรัฐต้องแจ้งอัยการรัฐหรือหน่วยงานด้วย เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 8 ทะเบียนคือแผน A9
