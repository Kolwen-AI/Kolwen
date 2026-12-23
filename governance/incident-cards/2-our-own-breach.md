# Card 2: Our own breach
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. End the other sessions. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke.
2. Replace or delete the keys. GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll.
3. Write down the commit that is deployed. If the bad deploy is not ours, go to card 9.
4. Delete nothing. Save the logs (GitHub: Actions > the run > the job > Download log archive). If mail we send is touched, tell the mail provider now.
5. Only then put the last good version back: Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, or `wrangler rollback`.
### B. It is just over
1. Save the logs (GitHub: Actions > the run > the job > Download log archive).
2. Write down the deployed commit and the times.
3. Replace the keys. Close the way in.
4. List who and what was touched. Look beyond the first place.
5. Set the level (A4). Start the clock sheet (A6).
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take the data as read and the keys as used. Replace the keys.
3. Look for sessions, tokens and deploys that are not ours.
4. Work back to the first sign.
5. List who was touched. Set the level (A4).
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told** (only the maintainer sends):
1. The Thai Personal Data Protection Committee's Office, within 72 hours, unless the breach is unlikely to risk people's rights and freedoms.
2. The people affected, without delay, when the risk to them is high.
3. A customer whose content was touched, within 48 hours (planned).
4. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 2; the register is A9.

---

# การ์ดที่ 2: การละเมิดของเราเอง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกเซสชันอื่นทั้งหมด GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke
2. เปลี่ยนหรือลบกุญแจ GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll
3. จดคอมมิตที่นำขึ้นใช้งานอยู่ ถ้าการนำขึ้นที่ผิดพลาดไม่ใช่ของเรา ไปการ์ดที่ 9
4. อย่าลบอะไร เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive) ถ้าอีเมลที่เราส่งถูกแตะต้อง แจ้งผู้ให้บริการส่งอีเมลตอนนี้
5. ค่อยคืนเวอร์ชันดีล่าสุด: Cloudflare: Workers & Pages > the Worker > Deployments > Rollback หรือ `wrangler rollback`
### ข. เพิ่งจบไป
1. เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive)
2. จดคอมมิตที่นำขึ้นใช้งานและเวลา
3. เปลี่ยนกุญแจ ปิดทางเข้า
4. ลิสต์ว่าใครและอะไรถูกแตะต้อง ดูให้เกินจุดแรกที่พบ
5. ตั้งระดับ (A4) และเริ่มแผ่นนับเวลา (A6)
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าข้อมูลถูกอ่านและกุญแจถูกใช้ไปแล้ว เปลี่ยนกุญแจ
3. หาเซสชัน โทเค็น และการนำขึ้นใช้งานที่ไม่ใช่ของเรา
4. ย้อนกลับไปหาสัญญาณแรก
5. ลิสต์ว่าใครถูกแตะต้อง แล้วตั้งระดับ (A4)
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (เวลาที่เริ่มมีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ต้องแจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว):
1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล ภายใน 72 ชั่วโมง เว้นแต่เหตุนี้ไม่น่าจะเสี่ยงต่อสิทธิและเสรีภาพของบุคคล
2. ผู้ได้รับผลกระทบ โดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง
3. ลูกค้าที่เนื้อหาถูกแตะต้อง ภายใน 48 ชั่วโมง (ตามแผน)
4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 2 ทะเบียนคือ A9
