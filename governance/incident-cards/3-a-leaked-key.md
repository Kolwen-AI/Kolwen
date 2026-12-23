# Card 3: A leaked key
**Draft, not yet signed off by counsel.**
Write the key's name, never its value.
## When did you notice?
### A. It is happening now
1. Revoke the key at its issuer, at once (for another issuer: plan A5). GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (this also makes the new key).
2. End the sessions it could have opened.
3. Make a new key and put it in place.
4. Cut access, but do not destroy evidence. Save the issuer's log: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs.
5. If the key could read people's data, go to card 2.
### B. It is just over
1. Revoke it now, then replace it, even with no sign of use.
2. Save the issuer's log (step A4).
3. List what the key could reach.
4. Find how it leaked, and close that way.
5. If people's data was in reach, go to card 2.
### C. We found it late
1. Take it as used since the day it was exposed: revoke it, then replace it.
2. Save the logs that are left. Write down which are gone.
3. Look for other keys and sessions made with it (step A4).
4. Find the day it was exposed (`git log -S"<text>" --all`, with the first characters of a key only).
5. If people's data was in reach, go to card 2.
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
1. The Thai data protection Office, without delay, within 72 hours, unless there is no risk to people (write why).
2. The people affected, without delay, if the risk is high.
3. The customer, without delay, within 48 hours of first knowing (all of it within 72), if the data is a customer's that we process.
4. The provider whose system or key is involved.
- **US:** if anyone affected lives in the US, each state has its own deadline and some also want the attorney general or an agency told. Call counsel on day one.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 3; the register is plan A9.

---

# การ์ดที่ 3: กุญแจรั่ว
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
จดชื่อกุญแจไว้ อย่าจดค่าของกุญแจ
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกกุญแจที่ผู้ออกกุญแจนั้นตอนนี้เลย (ผู้ออกรายอื่น: แผน A5) GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (ข้อนี้ได้กุญแจใหม่ด้วย)
2. ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้
3. สร้างกุญแจใหม่และนำไปใช้แทน
4. ตัดการเข้าถึงได้ แต่ยังไม่ลบหลักฐาน เก็บบันทึกของผู้ออกกุญแจ: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs
5. ถ้ากุญแจนั้นอ่านข้อมูลคนได้ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. ยกเลิกทันที แล้วเปลี่ยนใหม่ แม้ยังไม่พบการใช้
2. เก็บบันทึกของผู้ออกกุญแจ (ข้อ ก.4)
3. ลิสต์ว่ากุญแจนั้นเข้าถึงอะไรได้บ้าง
4. หาว่ารั่วไปได้อย่างไร แล้วปิดทางนั้น
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
### ค. พบช้า
1. ถือว่ากุญแจถูกใช้ตั้งแต่วันที่รั่ว ยกเลิกแล้วเปลี่ยนใหม่
2. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
3. หากุญแจอื่นและเซสชันที่ถูกสร้างด้วยกุญแจนี้ (ข้อ ก.4)
4. หาวันที่รั่ว (`git log -S"<text>" --all` ใช้เฉพาะตัวอักษรไม่กี่ตัวแรกของกุญแจ)
5. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) โดยไม่ชักช้า ภายใน 72 ชั่วโมง เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
3. ลูกค้า โดยไม่ชักช้า ภายใน 48 ชั่วโมงนับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ:** ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ แต่ละรัฐมีกำหนดของตัวเอง บางรัฐต้องแจ้งอัยการรัฐหรือหน่วยงานด้วย เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 3 ทะเบียนคือแผน A9
