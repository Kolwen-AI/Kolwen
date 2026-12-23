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
5. Read the logs for signs of use. If you find any, go to card 2.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take it as used: isolate it, then update.
3. Replace every key it held.
4. Check nobody is still in: sessions, tokens, deploys. If you find any, go to card 2.
5. Read the logs back to the day the flaw became public.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 5; the register is A9.

---

# การ์ดที่ 5: ช่องโหว่ร้ายแรง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. แยกส่วนที่มีช่องโหว่ออก หรือปิดมัน
2. อย่าลบอะไร เก็บบันทึก
3. อัปเดตส่วนที่หันหน้าสู่อินเทอร์เน็ตก่อน แล้วส่วนที่เหลือ
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. หาสัญญาณว่ามีคนเข้ามาแล้ว ถ้าพบ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. เก็บบันทึกตั้งแต่วันที่ประกาศจนถึงวันแก้
2. ตรวจเวอร์ชันของเราในไฟล์ lock ของแพ็กเกจ
3. อัปเดต อย่ารันโค้ดโจมตีที่เผยแพร่
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. อ่านบันทึกหาร่องรอยการใช้งาน ถ้าพบ ไปการ์ดที่ 2
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าถูกใช้โจมตีเราแล้ว แยกส่วนนั้นออก แล้วอัปเดต
3. เปลี่ยนกุญแจทุกดอกที่ส่วนนั้นถืออยู่
4. ตรวจว่าไม่มีใครยังอยู่ข้างใน: เซสชัน โทเค็น การนำขึ้นใช้งาน ถ้าพบ ไปการ์ดที่ 2
5. อ่านบันทึกย้อนกลับไปถึงวันที่ช่องโหว่เป็นที่รู้ทั่วไป
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 5 ทะเบียนคือ A9
