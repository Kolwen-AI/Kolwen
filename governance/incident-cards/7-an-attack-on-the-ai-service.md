# Card 7: An attack on the AI service
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Switch the tool or the agent off.
2. Replace the keys it used.
3. Narrow its permissions. Tighten the rate limits.
4. Delete nothing. Save the logs, and treat prompts as private.
5. Write down which input, which tool, which output.
### B. It is just over
1. Save the logs. Treat prompts as private.
2. List the inputs, the tools, the outputs.
3. List whose data the output showed. Then card 2.
4. Narrow permissions. Replace keys.
5. Tell those who rely on the service.
### C. We found it late
1. Take what the output showed as read by someone: card 2.
2. Check the same input no longer works. If it does, switch the tool off.
3. Work back to the first such input.
4. Write down which logs are gone.
5. Tell those who rely on the service.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 7; the register is A9.

---

# การ์ดที่ 7: การโจมตีบริการ AI
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. ปิดเครื่องมือหรือตัวแทน AI
2. เปลี่ยนกุญแจที่ใช้
3. ลดสิทธิ์ลง เข้มกำหนดอัตราการเรียกใช้
4. อย่าลบอะไร เก็บบันทึก และถือว่าพรอมป์ตเป็นความลับ
5. จดว่าอินพุตไหน เครื่องมือไหน เอาต์พุตไหน
### ข. เพิ่งจบไป
1. เก็บบันทึก ถือว่าพรอมป์ตเป็นความลับ
2. ลิสต์อินพุต เครื่องมือ และเอาต์พุต
3. ลิสต์ว่าข้อมูลของใครปรากฏในเอาต์พุต แล้วไปการ์ดที่ 2
4. ลดสิทธิ์ลง เปลี่ยนกุญแจ
5. แจ้งผู้ที่พึ่งพาบริการ
### ค. พบช้า
1. ถือว่าเอาต์พุตถูกคนอ่านแล้ว ไปการ์ดที่ 2
2. ตรวจว่าอินพุตเดิมยังใช้ได้หรือไม่ ถ้ายังได้ ปิดเครื่องมือ
3. ย้อนกลับไปหาอินพุตแรกแบบนี้
4. จดไว้ว่าบันทึกวันไหนหายไปแล้ว
5. แจ้งผู้ที่พึ่งพาบริการ

## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 7 ทะเบียนคือ A9
