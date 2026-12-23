# Card 4: Lost or unreachable data
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Stop what is deleting or overwriting: the workflow, the deploy, the job. GitHub: Actions > the run > Cancel workflow.
2. Delete nothing. Restore over nothing yet.
3. Write down the start time and what is missing.
4. If people's data is missing or out of reach for long, go to card 2 as well.
5. When it has stopped, restore from the last tested backup, and check it.
### B. It is just over
1. Save the logs.
2. List what is missing and whose it is.
3. People's data: card 2 as well.
4. Restore from the last tested backup. Check it before use.
5. No usable backup: write that down. It is likely one to report.
### C. We found it late
1. Take the data as lost since the last day it was seen whole.
2. Check nothing is still deleting.
3. Choose a backup from before that day. Check it.
4. Write down which backups and logs are gone.
5. People's data: card 2 as well.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 4; the register is A9.

---

# การ์ดที่ 4: ข้อมูลหายหรือเข้าไม่ได้
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. หยุดสิ่งที่กำลังลบหรือเขียนทับ: เวิร์กโฟลว์ การนำขึ้นใช้งาน หรืองาน GitHub: Actions > the run > Cancel workflow
2. อย่าลบอะไร ยังไม่คืนค่าทับอะไร
3. จดเวลาที่เริ่ม และสิ่งที่หายไป
4. ถ้าข้อมูลคนหายหรือเข้าไม่ได้นาน ไปการ์ดที่ 2 ด้วย
5. เมื่อหยุดแล้ว คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ แล้วตรวจ
### ข. เพิ่งจบไป
1. เก็บบันทึก
2. ลิสต์ว่าอะไรหายไป และเป็นของใคร
3. ข้อมูลคน: ไปการ์ดที่ 2 ด้วย
4. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ ตรวจก่อนใช้
5. ไม่มีสำเนาสำรองที่ใช้ได้: จดไว้ เรื่องนี้น่าจะต้องรายงาน
### ค. พบช้า
1. ถือว่าข้อมูลหายตั้งแต่วันสุดท้ายที่เห็นว่าครบ
2. ตรวจว่าไม่มีอะไรยังลบอยู่
3. เลือกสำเนาสำรองจากก่อนวันนั้น แล้วตรวจ
4. จดไว้ว่าสำเนาสำรองและบันทึกใดหายไปแล้ว
5. ข้อมูลคน: ไปการ์ดที่ 2 ด้วย
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 4 ทะเบียนคือ A9
