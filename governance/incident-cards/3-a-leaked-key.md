# Card 3: A leaked key
**Draft, not yet signed off by counsel.**
Write the key's name, never its value.
## When did you notice?
### A. It is happening now
1. Revoke the key at its issuer, at once (for another issuer: section A5). GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (this also makes the new key).
2. End the sessions it could have opened.
3. Make a new key and put it in place.
4. Delete nothing. Save the issuer's log: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs.
5. If the key could read people's data, go to card 2.
### B. It is just over
1. Revoke it now, then replace it, even with no sign of use.
2. Save the issuer's log (pages: A4).
3. List what the key could reach.
4. Find how it leaked, and close that way.
5. If people's data was in reach, go to card 2.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take it as used since the day it was exposed: revoke it, then replace it.
3. Look for other keys and sessions made with it (pages: A4).
4. Find the day it was exposed (`git log -S"<text>" --all`, with the first characters of a key only).
5. If people's data was in reach, go to card 2.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 3; the register is A9.

---

# การ์ดที่ 3: กุญแจรั่ว
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
จดชื่อกุญแจไว้ อย่าจดค่าของกุญแจ
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกกุญแจที่ผู้ออกกุญแจนั้นตอนนี้เลย (ผู้ออกรายอื่น: ส่วน A5) GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (ข้อนี้ได้กุญแจใหม่ด้วย)
2. ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้
3. สร้างกุญแจใหม่และนำไปใช้แทน
4. อย่าลบอะไร เก็บบันทึกของผู้ออกกุญแจ: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs
5. ถ้ากุญแจนั้นอ่านข้อมูลคนได้ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. ยกเลิกทันที แล้วเปลี่ยนใหม่ แม้ยังไม่พบการใช้
2. เก็บบันทึกของผู้ออกกุญแจ (หน้า: ส่วน A4)
3. ลิสต์ว่ากุญแจนั้นเข้าถึงอะไรได้บ้าง
4. หาว่ารั่วไปได้อย่างไร แล้วปิดทางนั้น
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่ากุญแจถูกใช้ตั้งแต่วันที่รั่ว ยกเลิกแล้วเปลี่ยนใหม่
3. หากุญแจอื่นและเซสชันที่ถูกสร้างด้วยกุญแจนี้ (หน้า: ส่วน A4)
4. หาวันที่รั่ว (`git log -S"<text>" --all` ใช้เฉพาะตัวอักษรไม่กี่ตัวแรกของกุญแจ)
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 3 ทะเบียนคือ A9
