# Card 2: Our own breach
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. End the other sessions. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke.
2. Replace or delete the keys. GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll. Switch off the part that still does harm.
3. Write down the commit that is deployed. If the bad deploy is not ours, go to card 9.
4. Cut access, but do not destroy evidence. Save the logs (GitHub: Actions > the run > the job > Download log archive). If mail we send is touched, tell the mail provider now.
5. Only then put the last good version back: Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, or `wrangler rollback`.
### B. It is just over
1. Save the logs (GitHub: Actions > the run > the job > Download log archive).
2. Write down the deployed commit and the times.
3. Replace the keys. Close the way in.
4. List who and what was touched. Look beyond the first place.
5. Set the level (plan A4). Start the clock sheet (plan A6).
### C. We found it late
1. Take the data as read and the keys as used. Replace the keys.
2. Save the logs that are left. Write down which are gone.
3. Look for sessions, tokens and deploys that are not ours. End them.
4. Work back to the first sign.
5. List who was touched. Set the level (plan A4).
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
1. The Thai data protection Office, without delay, within 72 hours, unless there is no risk to people (write why).
2. The people affected, without delay, if the risk is high.
3. The customer, without delay, within 48 hours of first knowing (all of it within 72), if the data is a customer's that we process.
4. The provider whose system or key is involved.
- **US:** if anyone affected lives in the US, each state has its own deadline and some also want the attorney general or an agency told. Call counsel on day one.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 2; the register is plan A9.

---

# การ์ดที่ 2: การละเมิดของเราเอง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกเซสชันอื่นทั้งหมด GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke
2. เปลี่ยนหรือลบกุญแจ GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll ปิดส่วนที่ยังก่อความเสียหายอยู่
3. จดคอมมิตที่นำขึ้นใช้งานอยู่ ถ้าการนำขึ้นที่ผิดพลาดไม่ใช่ของเรา ไปการ์ดที่ 9
4. ตัดการเข้าถึงได้ แต่ยังไม่ลบหลักฐาน เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive) ถ้าอีเมลที่เราส่งถูกแตะต้อง แจ้งผู้ให้บริการส่งอีเมลตอนนี้
5. ค่อยคืนเวอร์ชันดีล่าสุด: Cloudflare: Workers & Pages > the Worker > Deployments > Rollback หรือ `wrangler rollback`
### ข. เพิ่งจบไป
1. เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive)
2. จดคอมมิตที่นำขึ้นใช้งานและเวลา
3. เปลี่ยนกุญแจ ปิดทางเข้า
4. ลิสต์ว่าใครและอะไรถูกแตะต้อง ดูให้เกินจุดแรกที่พบ
5. ตั้งระดับ (แผน A4) และเริ่มแผ่นนับเวลา (แผน A6)
### ค. พบช้า
1. ถือว่าข้อมูลถูกอ่านและกุญแจถูกใช้ไปแล้ว เปลี่ยนกุญแจ
2. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
3. หาเซสชัน โทเค็น และการนำขึ้นใช้งานที่ไม่ใช่ของเรา แล้วยกเลิก
4. ย้อนกลับไปหาสัญญาณแรก
5. ลิสต์ว่าใครถูกแตะต้อง แล้วตั้งระดับ (แผน A4)
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) โดยไม่ชักช้า ภายใน 72 ชั่วโมง เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
3. ลูกค้า โดยไม่ชักช้า ภายใน 48 ชั่วโมงนับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ:** ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ แต่ละรัฐมีกำหนดของตัวเอง บางรัฐต้องแจ้งอัยการรัฐหรือหน่วยงานด้วย เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 2 ทะเบียนคือแผน A9
