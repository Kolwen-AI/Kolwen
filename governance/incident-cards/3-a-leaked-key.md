# Card 3: A leaked key
**Draft, not yet signed off by counsel.**
**Sign-in code goes to a second device in doubt?** Ask for none. Computer with nothing run or opened on it: revoke there, by recovery code if signed out. Both in doubt: use neither; ask providers to block the account; borrow a trusted clean device (plan A2).
A leaked password: change it at its service from a device that is not in doubt, then end the sessions.
Write the key's name, **NEVER** its value.
**FIRST, if it is still going on or you cannot tell:** revoke the key at its issuer and end the sessions it could have opened: go to steps A1 and A2 now, then come back. Delete no file, log or build; after that, anything exposed in public: keep one copy, then take it down. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
## When did you notice?
### A. It is happening now
1. Ran/opened something here? Use 2nd device. If you have not yet, revoke the key at its issuer (other issuers: plan A5). GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (new key, not for use yet).
2. End the sessions it could have opened, if you have not yet. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke. Revoke GitHub Mobile sessions too.
3. Make a new key once and put it in place (from a clean device, plan A2). At Cloudflare, Roll again: the key from step A1 was made before the sessions ended.
4. Cut access, but do **NOT** destroy evidence. Save the issuer's log: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs.
5. Keep one copy, then take the leaked copy down and close how it leaked.
6. If the key could read people's data, go to card 2.
### B. It is just over
1. Revoke it now, end the sessions it could have opened, then make a new key (steps A1 to A3), even with no sign of use.
2. Save the issuer's log (step A4). List what the key could reach.
3. Find how it leaked, then do step A5.
4. If people's data was in reach, go to card 2.
### C. We found it late
1. Take it as used since the day it was exposed: revoke it, end the sessions it could have opened, then make a new key (steps A1 to A3, if you have not yet).
2. Save the logs left (step A4); note which are gone. Revoke keys or sessions made with it.
3. Find the day it was exposed: use only the first characters of a key in `git log -S"<text>" --all`. Then step A5.
4. If people's data was in reach, go to card 2.
## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow): SEV-1/2 (plan A4a): public status post as in A4b, aim 1 h.
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The people affected, without delay, if the risk is high.
  4. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  5. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait. Past 72 hours? Still send the authority its notice, with why it is late. Thai Office: also ask to be excused, at once, within 15 days of first knowing.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 3; log steps, notices and open items in plan A9.

---

# การ์ดที่ 3: กุญแจรั่ว
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ถ้ารหัสลงชื่อเข้าใช้ส่งไปอุปกรณ์เครื่องที่สองที่น่าสงสัย:** อย่าขอรหัส ถ้าคอมพิวเตอร์ไม่ได้รันหรือเปิดอะไร ให้ยกเลิกกุญแจจากเครื่องนั้น (ถ้าไม่ได้ลงชื่อค้างไว้ ใช้รหัสกู้คืน) ถ้าสงสัยทั้งสองเครื่อง อย่าใช้เครื่องใดเลย ขอให้ผู้ให้บริการระงับบัญชี ยืมเครื่องสะอาดจากคนที่ไว้ใจ (แผน A2)
ถ้ารหัสผ่านรั่ว: เปลี่ยนที่บริการนั้นจากอุปกรณ์ที่ไม่น่าสงสัย แล้วยกเลิกเซสชัน
จดชื่อกุญแจไว้ **อย่า**จดค่าของกุญแจ
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** ยกเลิกกุญแจที่ผู้ออกกุญแจ และยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้: ไปข้อ ก.1 และ ก.2 เดี๋ยวนี้ แล้วกลับมา ห้ามลบไฟล์ บันทึก บิลด์ แต่ของที่เปิดสาธารณะ: สำเนาไว้แล้วเอาลง ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับ 72 ชั่วโมงจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค.
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถ้ารันหรือเปิดอะไรในคอมพิวเตอร์เครื่องนี้ไปแล้ว ให้ทำจากเครื่องที่สอง ถ้ายังไม่ได้ทำ ยกเลิกกุญแจที่ผู้ออกกุญแจนั้น (ผู้ออกรายอื่น: แผน A5) GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll (ข้อนี้ได้กุญแจใหม่ด้วย ยังไม่ต้องใช้)
2. ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้ ถ้ายังไม่ได้ทำ GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke เซสชันของ GitHub Mobile แยกต่างหาก ยกเลิกด้วย
3. สร้างกุญแจใหม่ครั้งเดียวแล้วนำไปใช้แทน (จากเครื่องที่สะอาด แผน A2) ที่ Cloudflare ให้ Roll อีกครั้ง เพราะกุญแจจากข้อ ก.1 สร้างก่อนยกเลิกเซสชัน
4. ตัดการเข้าถึง แต่**ห้าม**ลบหลักฐาน เก็บบันทึกของผู้ออกกุญแจ: GitHub: Settings > Security log. Cloudflare: Manage Account > Audit Logs
5. เก็บสำเนาหนึ่งชุดก่อน แล้วเอาสำเนาที่รั่วลงและปิดทางที่รั่ว
6. ถ้ากุญแจนั้นอ่านข้อมูลคนได้ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. ยกเลิกกุญแจทันที ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้ แล้วจึงสร้างกุญแจใหม่ (ข้อ ก.1 ถึง ก.3) แม้ยังไม่พบการใช้
2. เก็บบันทึกของผู้ออกกุญแจ (ข้อ ก.4) ลิสต์ว่ากุญแจนั้นเข้าถึงอะไรได้บ้าง
3. หาว่ารั่วได้อย่างไร แล้วทำข้อ ก.5
4. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
### ค. พบช้า
1. ถือว่ากุญแจถูกใช้ตั้งแต่วันที่รั่ว ยกเลิกกุญแจ ยกเลิกเซสชันที่กุญแจนั้นอาจเปิดได้ แล้วจึงสร้างกุญแจใหม่ (ข้อ ก.1 ถึง ก.3 ถ้ายังไม่ได้ทำ)
2. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว (ข้อ ก.4) หาและยกเลิกกุญแจหรือเซสชันที่สร้างด้วยกุญแจนี้
3. หาวันที่รั่ว: ใช้เฉพาะตัวอักษรไม่กี่ตัวแรกของกุญแจ ใน `git log -S"<text>" --all` แล้วทำข้อ ก.5
4. ถ้าข้อมูลคนอยู่ในวงเข้าถึง ไปการ์ดที่ 2
## ทุกการ์ด
- **แจ้งใคร** (ผู้ดูแลส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้): SEV-1/2 (แผน A4a): โพสต์สถานะสาธารณะตาม A4b ตั้งเป้า 1 ชม.
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม โทรหาที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  4. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  5. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ เกิน 72 ชั่วโมงแล้วก็ยังต้องแจ้งหน่วยงาน พร้อมเหตุผลที่ล่าช้า สำหรับ สคส. ให้ขอยกเว้นเรื่องแจ้งช้าด้วย โดยเร็ว ไม่เกิน 15 วันนับแต่ทราบเหตุ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 3 บันทึกสิ่งที่ทำ การแจ้ง และงานค้างในแผน A9
