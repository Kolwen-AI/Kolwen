# Card 4: Lost or unreachable data
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** Files on a machine vanishing or changing, and you suspect somebody? Card 8 first. Otherwise stop what deletes or overwrites: go to step A2 now, then come back. Delete no file, log or build. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
## When did you notice?
### A. It is happening now
1. Write down the start time and what is unavailable.
2. If you have not yet, stop what is deleting or overwriting: the workflow, the deploy or the job. GitHub: Actions > the run > Cancel workflow. A scheduled job: also the workflow > ··· > Disable workflow. Cloudflare: the Worker > Settings > Builds > Disconnect, and delete the Cron Trigger. Check it stopped. Worker still at it: take it off its addresses (card 9, step A3, the site part). Note what you switch off; afterwards, "Switching on again" in the plan.
3. Cut access, but do **NOT** destroy evidence. Restore over **NOTHING** until it has stopped.
4. If people's data is lost or out of reach for long, do card 2 as well, then step A5.
5. Restore from the last tested backup (none yet: GitHub or a clean clone, code only, no customer’s rows; the plan names no copy of rows), and check it **before** use.
### B. It is just over
1. Do step A1, then save the logs.
2. List what is missing, and whose it is.
3. If people's data is missing or out of reach, do card 2 as well, then step B4.
4. Restore from the last tested backup (step A5). Check it before use.
5. No usable backup: write it down. That is a likely notifiable breach.
### C. We found it late
1. Do step A1, then save the logs that are left. Write down which are gone.
2. Take the data as lost since the last day it was seen whole. Check nothing is still deleting or overwriting (if so, step A2).
3. Choose the newest backup from before the loss, check it is whole, then restore from it. None usable: step B5.
4. Write down which backups are gone.
5. If people's data is missing or out of reach, do card 2 as well.
## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow): SEV-1/2 (plan A4a): public status post as in A4b, aim 1 h.
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The people affected, without delay, if the risk is high.
  4. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  5. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait. Past 72 hours? Still send the authority its notice, with why it is late. Thai Office: also ask to be excused, at once, within 15 days of first knowing.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 4; log steps, notices and open items in plan A9.

---

# การ์ดที่ 4: ข้อมูลหายหรือเข้าไม่ได้
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** ถ้าไฟล์บนเครื่องหายหรือเปลี่ยน และคุณสงสัยว่ามีคนทำ: การ์ดที่ 8 ก่อน ถ้าไม่ใช่ หยุดสิ่งที่ลบหรือเขียนทับ: ไปข้อ ก.2 เดี๋ยวนี้ แล้วกลับมา ห้ามลบไฟล์ บันทึก บิลด์ ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับ 72 ชั่วโมงจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค.
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลาที่เริ่ม และสิ่งที่ใช้ไม่ได้
2. ถ้ายังไม่ได้ทำ หยุดสิ่งที่กำลังลบหรือเขียนทับ: เวิร์กโฟลว์ การนำขึ้นใช้งาน หรืองาน GitHub: Actions > the run > Cancel workflow งานตามเวลา: ที่เวิร์กโฟลว์ > ··· > Disable workflow ด้วย Cloudflare: the Worker > Settings > Builds > Disconnect และลบ Cron Trigger แล้วตรวจว่าหยุดแล้ว ถ้า Worker ยังทำอยู่ ถอดออกจากที่อยู่ (การ์ดที่ 9 ข้อ ก.3 ส่วนของเว็บไซต์) จดสิ่งที่ปิดไว้ ภายหลังทำตาม “Switching on again” ในแผน
3. ตัดการเข้าถึง แต่**ห้าม**ลบหลักฐาน **ห้าม**คืนค่าทับอะไรจนกว่าจะหยุดแล้ว
4. ถ้าข้อมูลคนหายหรือเข้าไม่ได้นาน ทำการ์ดที่ 2 ด้วย แล้วกลับมาข้อ ก.5
5. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ (ตอนนี้ยังไม่มี ใช้ GitHub หรือ clone สะอาด ซึ่งมีแต่โค้ด ไม่มีข้อมูลลูกค้า แผนยังไม่ระบุสำเนาข้อมูล) แล้วตรวจ**ก่อน**ใช้
### ข. เพิ่งจบไป
1. ทำข้อ ก.1 แล้วเก็บบันทึก
2. ลิสต์ว่าอะไรหายไป และเป็นของใคร
3. ถ้าข้อมูลคนหายหรือเข้าไม่ได้ ทำการ์ดที่ 2 ด้วย แล้วกลับมาข้อ ข.4
4. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ (ข้อ ก.5) ตรวจก่อนใช้
5. ถ้าไม่มีสำเนาสำรองที่ใช้ได้: จดไว้ นั่นคือการละเมิดที่น่าจะต้องแจ้ง
### ค. พบช้า
1. ทำข้อ ก.1 แล้วเก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าข้อมูลหายตั้งแต่วันสุดท้ายที่เห็นว่าครบ ตรวจว่าไม่มีอะไรยังลบหรือเขียนทับ (ถ้ามี ทำข้อ ก.2)
3. เลือกสำเนาสำรองล่าสุดจากก่อนข้อมูลหาย ตรวจว่าครบ แล้วจึงคืนค่าจากสำเนานั้น ถ้าไม่มีชุดที่ใช้ได้ ทำข้อ ข.5
4. จดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ถ้าข้อมูลคนหายหรือเข้าไม่ได้ ทำการ์ดที่ 2 ด้วย
## ทุกการ์ด
- **แจ้งใคร** (ผู้ดูแลส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้): SEV-1/2 (แผน A4a): โพสต์สถานะสาธารณะตาม A4b ตั้งเป้า 1 ชม.
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม โทรหาที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  4. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  5. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ เกิน 72 ชั่วโมงแล้วก็ยังต้องแจ้งหน่วยงาน พร้อมเหตุผลที่ล่าช้า สำหรับ สคส. ให้ขอยกเว้นเรื่องแจ้งช้าด้วย โดยเร็ว ไม่เกิน 15 วันนับแต่ทราบเหตุ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 4 บันทึกสิ่งที่ทำ การแจ้ง และงานค้างในแผน A9
