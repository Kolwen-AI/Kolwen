# Card 2: Our own breach
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. End the other sessions. GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke.
2. Replace or delete the keys. GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll.
3. Write down the commit that is deployed. Then put the last good version back (Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, or `wrangler rollback`), or take the part off.
4. Delete nothing. Save the logs (GitHub: Actions > the run > the job > Download log archive).
5. If mail we send is touched, tell the mail provider now.
### B. It is just over
1. Save the logs, as in A4.
2. Write down the deployed commit and the times.
3. List who and what was touched. Look beyond the first place.
4. Replace the keys. Close the way in.
5. Set the level. Start the clock sheet.
### C. We found it late
1. Take the data as read and the keys as used. Replace them.
2. Look for sessions, tokens and deploys that are not ours.
3. Work back to the first sign.
4. Write down which logs are gone.
5. List who was touched. Set the level.
## On every card
- **Write this time down now:** ______ (the moment there are grounds to believe data was breached). The 72 hours run from it, in A, B and C alike.
- **Who is told:** only the maintainer sends. The Thai data-protection Office within 72 hours, unless the breach is unlikely to risk people's rights and freedoms; the people affected without delay when the risk to them is high; a customer whose content was touched within 48 hours (planned); the provider whose system or key is part of it. Unsure: ask counsel, and do not let the clock wait.
- **The long playbook:** `governance/incident-response.md`, section A7, Playbook 2; the register is A9.

---

# การ์ดที่ 2: การละเมิดของเราเอง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## เมื่อไรที่รู้?
### ก. กำลังเกิดขึ้นตอนนี้
1. ยกเลิกเซสชันอื่นทั้งหมด GitHub: Settings > Sessions > See more > Revoke session. Cloudflare: My Profile > Sessions > Revoke
2. เปลี่ยนหรือลบกุญแจ GitHub: Settings > Developer settings > Personal access tokens > Delete. Cloudflare: My Profile > API Tokens > Roll
3. จดคอมมิตที่ถูกนำขึ้นใช้งานอยู่ แล้วคืนเวอร์ชันดีล่าสุด (Cloudflare: Workers & Pages > the Worker > Deployments > Rollback, หรือ `wrangler rollback`) หรือถอดส่วนนั้นออก
4. อย่าลบอะไร เก็บบันทึก (GitHub: Actions > the run > the job > Download log archive)
5. ถ้าอีเมลที่เราส่งถูกแตะต้อง แจ้งผู้ให้บริการส่งอีเมลตอนนี้
### ข. เพิ่งจบไป
1. เก็บบันทึกตามข้อ ก.4
2. จดคอมมิตที่นำขึ้นใช้งานและเวลา
3. ลิสต์ว่าใครและอะไรถูกแตะต้อง ดูให้เลยจุดแรกที่พบ
4. เปลี่ยนกุญแจ ปิดทางเข้า
5. ตั้งระดับ และเริ่มแผ่นนับเวลา
### ค. พบช้า
1. ถือว่าข้อมูลถูกอ่านและกุญแจถูกใช้ไปแล้ว เปลี่ยนกุญแจ
2. หาเซสชัน โทเค็น และการนำขึ้นใช้งานที่ไม่ใช่ของเรา
3. ย้อนกลับไปหาสัญญาณแรก
4. จดไว้ว่าบันทึกวันไหนหายไปแล้ว
5. ลิสต์ว่าใครถูกแตะต้อง แล้วตั้งระดับ
## ทุกการ์ด
- **จดเวลานี้ไว้ตอนนี้:** ______ (ช่วงเวลาที่มีเหตุให้เชื่อว่าข้อมูลถูกละเมิด) นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **ใครต้องรู้:** เฉพาะผู้ดูแลเท่านั้นที่ส่ง สำนักงานคุ้มครองข้อมูลส่วนบุคคลภายใน 72 ชั่วโมง เว้นแต่การละเมิดไม่น่าจะกระทบสิทธิและเสรีภาพของคน ผู้ที่ได้รับผลกระทบโดยไม่ชักช้า เมื่อความเสี่ยงต่อเขาสูง ลูกค้าที่เนื้อหาถูกแตะต้องภายใน 48 ชั่วโมง (วางแผนไว้) ผู้ให้บริการที่ระบบหรือกุญแจเป็นส่วนหนึ่งของเหตุ ไม่แน่ใจให้ถามที่ปรึกษากฎหมาย และอย่าปล่อยให้นาฬิการอ
- **แผนฉบับเต็ม:** `governance/incident-response.md` ส่วน A7 Playbook 2 ทะเบียนคือ A9
