# Card 4: Lost or unreachable data
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Write down the start time and what is unavailable.
2. Stop what is deleting or overwriting: the workflow, the deploy or the job. GitHub: Actions > the run > Cancel workflow.
3. Cut access, but do **NOT** destroy evidence. Restore over **NOTHING** until it has stopped.
4. If people's data is lost or out of reach for long, do card 2 as well.
5. Restore from the last tested backup (none yet: use GitHub or a clean clone), and check it **before** use.
### B. It is just over
1. Save the logs.
2. List what is missing, and whose it is.
3. If people's data is missing or out of reach, do card 2 as well.
4. Restore from the last tested backup. Check it before use.
5. No usable backup: write it down. That is a likely notifiable breach.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take the data as lost since the last day it was seen whole. Check nothing is still deleting.
3. Choose the newest backup from before the loss, check it is whole, then restore from it.
4. Write down which backups are gone.
5. If people's data is missing, do card 2 as well.
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. The people affected, without delay, if the risk is high.
  3. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  4. The provider whose system or key is involved.
- **US (if anyone affected lives there):** call counsel on day one; every other state has its own rules.
  - Tell the people affected within **30 days** of finding the breach. For New York, count from the day of the breach for now.
  - Vermont: tell the attorney general within **14 business days, or sooner** if the people affected are told sooner.
  - Maryland (attorney general) and New Jersey (State Police): tell them **before** the people affected.
  - Minnesota: **within 48 hours** of discovering that more than 500 people must be told, tell the credit reporting agencies.
  - Massachusetts: a separate notice. It must not give the nature of the breach or the number of people; Rhode Island requires both.
  - Health, ID, card or financial account details, or a login with its password, typed into a chat can trigger a notice. A card or account number can, even without its code.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 4; the register is plan A9.

---

# การ์ดที่ 4: ข้อมูลหายหรือเข้าไม่ได้
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. จดเวลาที่เริ่ม และสิ่งที่ใช้ไม่ได้
2. หยุดสิ่งที่กำลังลบหรือเขียนทับ: เวิร์กโฟลว์ การนำขึ้นใช้งาน หรืองาน GitHub: Actions > the run > Cancel workflow
3. ตัดการเข้าถึงได้ แต่**ห้าม**ลบหลักฐาน **ห้าม**คืนค่าทับอะไรจนกว่าจะหยุดแล้ว
4. ถ้าข้อมูลคนหายหรือเข้าไม่ได้นาน ทำการ์ดที่ 2 ด้วย
5. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ (ตอนนี้ยังไม่มี ให้ใช้ GitHub หรือ clone ที่สะอาด) แล้วตรวจ**ก่อน**ใช้
### ข. เพิ่งจบไป
1. เก็บบันทึก
2. ลิสต์ว่าอะไรหายไป และเป็นของใคร
3. ถ้าข้อมูลคนหายหรือเข้าไม่ได้ ทำการ์ดที่ 2 ด้วย
4. คืนค่าจากสำเนาสำรองล่าสุดที่เคยทดสอบ ตรวจก่อนใช้
5. ไม่มีสำเนาสำรองที่ใช้ได้: จดไว้ นั่นคือการละเมิดที่น่าจะต้องแจ้ง
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าข้อมูลหายตั้งแต่วันสุดท้ายที่เห็นว่าครบ ตรวจว่าไม่มีอะไรยังลบอยู่
3. เลือกสำเนาสำรองล่าสุดจากก่อนข้อมูลหาย ตรวจว่าครบ แล้วจึงคืนค่าจากสำเนานั้น
4. จดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ถ้าข้อมูลคนหาย ทำการ์ดที่ 2 ด้วย
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  3. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ (ถ้ามีผู้ได้รับผลกระทบอาศัยอยู่ที่นั่น):** เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก รัฐอื่นทุกรัฐมีข้อกำหนดของตัวเอง
  - แจ้งผู้ได้รับผลกระทบภายใน **30 วัน**นับจากวันที่พบเหตุ นิวยอร์กให้นับจากวันเกิดเหตุไว้ก่อน
  - เวอร์มอนต์: แจ้งอัยการรัฐภายใน **14 วันทำการ หรือเร็วกว่านั้น**ถ้าแจ้งผู้ได้รับผลกระทบก่อน
  - แมริแลนด์ (อัยการรัฐ) และนิวเจอร์ซีย์ (ตำรวจรัฐ): แจ้งหน่วยงาน**ก่อน**แจ้งผู้ได้รับผลกระทบ
  - มินนิโซตา: **ภายใน 48 ชั่วโมง**นับจากที่พบว่าต้องแจ้งเกิน 500 คน แจ้งบริษัทข้อมูลเครดิต
  - แมสซาชูเซตส์: ใช้หนังสือแจ้งแยกฉบับ ห้ามบอกลักษณะของเหตุและจำนวนคน ส่วนโรดไอแลนด์บังคับให้บอกทั้งสองอย่าง
  - ข้อมูลสุขภาพ เลขประจำตัวหรือข้อมูลเอกสารประจำตัว ข้อมูลบัตรชำระเงินหรือบัญชีการเงิน หรือชื่อผู้ใช้หรืออีเมลกับรหัสผ่านที่พิมพ์ไว้ในแชต อาจทำให้ต้องแจ้ง เลขบัตรชำระเงินหรือเลขบัญชี แม้ไม่มีรหัสประกอบ ก็อาจทำให้ต้องแจ้ง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 4 ทะเบียนคือแผน A9
