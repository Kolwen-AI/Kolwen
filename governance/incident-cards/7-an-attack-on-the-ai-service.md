# Card 7: An attack on the AI service
**Draft, not yet signed off by counsel.** For the day the AI service runs; none runs today.
## When did you notice?
### A. It is happening now
1. Switch the tool or the agent off.
2. Replace the keys it used.
3. Narrow its permissions and tighten the rate limits.
4. Delete nothing. Save the logs; handle prompts as private.
5. Write down which input, which tool, which output.
### B. It is just over
1. Save the logs. Handle prompts as private.
2. List the inputs, the tools and the outputs.
3. List whose data the output showed. Then card 2.
4. Narrow the permissions. Replace the keys.
5. Tell those who rely on the service.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take what the output showed as read by someone: card 2.
3. Check the same input no longer works. If it does, switch the tool off.
4. Work back to the first such input.
5. Tell those who rely on the service.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 7; the register is A9.

---

# การ์ดที่ 7: การโจมตีบริการ AI
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม** ใช้ในวันที่บริการ AI เปิดแล้ว วันนี้ยังไม่เปิด
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ปิดเครื่องมือหรือตัวแทน AI
2. เปลี่ยนกุญแจที่ใช้
3. ลดสิทธิ์ลง และจำกัดอัตราการเรียกใช้ให้เข้มขึ้น
4. อย่าลบอะไร เก็บบันทึก ถือว่าพรอมป์ตเป็นความลับ
5. จดว่าอินพุตไหน เครื่องมือไหน เอาต์พุตไหน
### ข. เพิ่งจบไป
1. เก็บบันทึก ถือว่าพรอมป์ตเป็นความลับ
2. ลิสต์อินพุต เครื่องมือ และเอาต์พุต
3. ลิสต์ว่าข้อมูลของใครปรากฏในเอาต์พุต แล้วไปการ์ดที่ 2
4. ลดสิทธิ์ลง เปลี่ยนกุญแจ
5. แจ้งผู้ที่พึ่งพาบริการ
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าเอาต์พุตถูกคนอ่านแล้ว ไปการ์ดที่ 2
3. ตรวจว่าอินพุตเดิมยังใช้ได้หรือไม่ ถ้ายังได้ ปิดเครื่องมือ
4. ย้อนกลับไปหาอินพุตแรกแบบนี้
5. แจ้งผู้ที่พึ่งพาบริการ
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 7 ทะเบียนคือ A9
