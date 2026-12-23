# Card 3: A leaked key
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Revoke the key at its issuer, at once. GitHub: Settings > Developer settings > Personal access tokens > Delete. Do not wait to learn whether it was used.
2. End the sessions it could have opened.
3. Make a new key and put it in place.
4. Delete nothing. Save the issuer's log.
5. If the key could read people's data, go to card 2.
### B. It is just over
1. Revoke it now, even with no sign of use.
2. Save the issuer's log.
3. List what the key could reach.
4. Find how it leaked, and close that way.
5. If people's data was in reach, go to card 2.
### C. We found it late
1. Take it as used since the day it was exposed: revoke it.
2. Look for other keys and sessions made with it.
3. Find the day it was exposed (`git log -S"<text>" --all`, with the first characters of a key only).
4. Write down which logs are gone.
5. If people's data was in reach, go to card 2.
Write the key's name, never its value.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 3; the register is A9.

---

# การ์ดที่ 3: กุญแจรั่ว
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกกุญแจที่ผู้ออกกุญแจนั้นตอนนี้เลย GitHub: Settings > Developer settings > Personal access tokens > Delete อย่ารอดูว่ามีการใช้หรือยัง
2. ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้
3. สร้างกุญแจใหม่และนำไปใช้แทน
4. อย่าลบอะไร เก็บบันทึกของผู้ออกกุญแจ
5. ถ้ากุญแจนั้นอ่านข้อมูลคนได้ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. ยกเลิกทันที แม้ยังไม่พบการใช้
2. เก็บบันทึกของผู้ออกกุญแจ
3. ลิสต์ว่ากุญแจนั้นเข้าถึงอะไรได้บ้าง
4. หาว่ารั่วไปได้อย่างไร แล้วปิดทางนั้น
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
### ค. พบช้า
1. ถือว่ากุญแจถูกใช้ตั้งแต่วันที่รั่ว ยกเลิกทันที
2. หากุญแจอื่นและเซสชันที่ถูกสร้างด้วยกุญแจนี้ที่ยังใช้ได้
3. หาวันที่รั่ว (`git log -S"<text>" --all` ใช้เฉพาะตัวอักษรไม่กี่ตัวแรกของกุญแจ)
4. จดไว้ว่าบันทึกวันไหนหายไปแล้ว
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2

จดชื่อกุญแจไว้ อย่าจดค่าของกุญแจ
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 3 ทะเบียนคือ A9
