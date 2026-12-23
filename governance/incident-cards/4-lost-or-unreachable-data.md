# Card 4: Lost or unreachable data
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Write down the start time and what is unavailable.
2. Stop what is deleting or overwriting: the workflow, the deploy or the job. GitHub: Actions > the run > Cancel workflow.
3. Delete nothing. Restore over nothing until it has stopped.
4. If people's data is lost or out of reach for long, go to card 2.
5. Restore from the last tested backup, and check it before use.
### B. It is just over
1. Save the logs.
2. List what is missing, and whose it is.
3. If people's data is missing or out of reach, go to card 2.
4. Restore from the last tested backup. Check it before use.
5. No usable backup: write it down. That is a likely notifiable breach.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take the data as lost since the last day it was seen whole. Check nothing is still deleting.
3. Choose a backup from before that day, check it, then restore from it.
4. Write down which backups are gone.
5. If people's data is missing, go to card 2.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 4; the register is A9.

---

# การ์ดที่ 4: ข้อมูลหายหรือเข้าไม่ได้
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลาที่เริ่ม และสิ่งที่ใช้ไม่ได้
2. หยุดสิ่งที่กำลังลบหรือเขียนทับ: เวิร์กโฟลว์ การนำขึ้นใช้งาน หรืองาน GitHub: Actions > the run > Cancel workflow
3. อย่าลบอะไร ยังไม่คืนค่าทับอะไรจนกว่าจะหยุดแล้ว
4. ถ้าข้อมูลคนหายหรือเข้าไม่ได้นาน ไปการ์ดที่ 2
5. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ แล้วตรวจก่อนใช้
### ข. เพิ่งจบไป
1. เก็บบันทึก
2. ลิสต์ว่าอะไรหายไป และเป็นของใคร
3. ถ้าข้อมูลคนหายหรือเข้าไม่ได้ ไปการ์ดที่ 2
4. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ ตรวจก่อนใช้
5. ไม่มีสำเนาสำรองที่ใช้ได้: จดไว้ นั่นคือการละเมิดที่น่าจะต้องแจ้ง
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าข้อมูลหายตั้งแต่วันสุดท้ายที่เห็นว่าครบ ตรวจว่าไม่มีอะไรยังลบอยู่
3. เลือกสำเนาสำรองจากก่อนวันนั้น ตรวจก่อน แล้วจึงคืนค่าจากสำเนานั้น
4. จดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ถ้าข้อมูลคนหาย ไปการ์ดที่ 2
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 4 ทะเบียนคือ A9
