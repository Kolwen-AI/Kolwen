# Card 5: A critical flaw
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Isolate the component, or switch it off.
2. Delete nothing. Save the logs.
3. Update what faces the internet first, then the rest.
4. Replace any key it held (card 3).
5. Look for signs that someone got in. If you find any, go to card 2.
### B. It is just over
1. Save the logs from the advisory to the fix.
2. Check our version in the lock files.
3. Update. Run no published attack code.
4. Replace any key it held (card 3).
5. Read the logs for signs of use.
### C. We found it late
1. Take it as used against us: isolate it, then update.
2. Replace every key it held.
3. Check nobody is still in: sessions, tokens, deploys.
4. Read the logs back to the day the flaw became public.
5. Write down which logs are gone.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 5; the register is A9.

---

# การ์ดที่ 5: ช่องโหว่ร้ายแรง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. แยกส่วนที่มีช่องโหว่ออก หรือปิดมัน
2. อย่าลบอะไร เก็บบันทึก
3. อัปเดตส่วนที่หันหน้าสู่อินเทอร์เน็ตก่อน แล้วส่วนที่เหลือ
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. หาสัญญาณว่ามีคนเข้ามาแล้ว ถ้าพบ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. เก็บบันทึกตั้งแต่วันที่ประกาศจนถึงวันแก้
2. ตรวจเวอร์ชันของเราในไฟล์ล็อก
3. อัปเดต อย่ารันโค้ดโจมตีที่เผยแพร่
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. อ่านบันทึกหาร่องรอยการใช้งาน
### ค. พบช้า
1. ถือว่าถูกใช้โจมตีเราแล้ว แยกส่วนนั้นออก แล้วอัปเดต
2. เปลี่ยนกุญแจทุกดอกที่ส่วนนั้นถืออยู่
3. ตรวจว่าไม่มีใครยังอยู่ข้างใน: เซสชัน โทเค็น การนำขึ้นใช้งาน
4. อ่านบันทึกย้อนกลับไปถึงวันที่ช่องโหว่เป็นที่รู้ทั่วไป
5. จดไว้ว่าบันทึกวันไหนหายไปแล้ว
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 5 ทะเบียนคือ A9
