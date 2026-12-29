# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** take the machine off the network and unplug the backup. Files still changing, it cannot be cut off, or you looked and cannot tell: power off (go to step A2 now, then come back). Delete no file, log or build. Cannot do it? Call the person who has the logins: ________________.

Channel (write it on the printed copy, never in this file): ________________________

- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
## When did you notice?
### A. It is happening now
1. If you have not yet, take the machine off the network and disconnect any backup copy.
2. Files still changing? Stopped: leave **ON**. Changing, or cannot cut network: **POWER OFF** (memory is lost). Note it and the minute (A9). No change seen does not prove it stopped: open a file and see it is still itself. Cannot tell in time: not found stopped, power off.
   - The lines to look with (Windows, Linux) are in the plan: “A machine under attack”.
3. Do **NOT** delete or wipe anything on the machine: it is evidence.
4. Talk only where the attacker cannot see, **NOT** usual mail or chat. Write down the time and what is changed or gone.
### B. It is just over
1. Take the machine off the network if you have not yet, then save logs and deployed state. Do **NOT** delete or wipe anything on it: it is evidence. Talk only where the attacker cannot see.
2. List what is changed or gone, backup tools included. Data copied out? Card 2 as well.
3. Check the backups for hidden malware **before** restoring.
4. Restore from a copy the attacker could not reach (none offline yet: GitHub or a clean clone, checked). Harden before reconnecting.
### C. We found it late
1. Isolate the machine if you have not yet. Save what is left of logs and deployed state; note what is gone. Do NOT delete or wipe anything on it: it is evidence. Talk only where the attacker cannot see.
2. Check it is not still going on (A, step 2).
3. Take data as copied out until logs show otherwise: card 2 too.
4. Find the first sign. Pick a backup from before it; note which backups are gone.
5. Check it against a good commit from before the first sign, then restore. No offline copy yet.

## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
  1. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why).
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The people affected, without delay, if the risk is high.
  4. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  5. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 8; the register is plan A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** ถอดเครื่องออกจากเครือข่าย และตัดสำเนาสำรองออก ถ้าไฟล์ยังเปลี่ยน ตัดเครือข่ายไม่ได้ หรือดูแล้วบอกไม่ได้ ปิดเครื่อง (ไปข้อ ก.2 เดี๋ยวนี้ แล้วกลับมา) ห้ามลบไฟล์ บันทึก บิลด์ ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________

ช่องทาง (เขียนลงบนฉบับที่พิมพ์แล้วเท่านั้น ห้ามเขียนในไฟล์นี้): ________________________

- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับ 72 ชั่วโมงจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค.
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถ้ายังไม่ได้ทำ ถอดเครื่องออกจากเครือข่าย แล้วตัดสำเนาสำรองออก
2. ดูว่าไฟล์ยังเปลี่ยนไหม ถ้าหยุดแล้ว: **เปิดเครื่องไว้** ถ้ายังเปลี่ยน หรือตัดเครือข่ายไม่ได้: **ปิดเครื่อง** (หน่วยความจำหาย) จดที่เลือกกับนาที (A9) ไม่เห็นการเปลี่ยน ไม่ได้แปลว่าหยุดแล้ว เปิดไฟล์ดูว่ายังเหมือนเดิม ถ้าดูไม่ออก หรือดูนานเกินไป: ยังไม่พบว่าหยุด จึงปิดเครื่อง
   - คำสั่งสำหรับดู (Windows, Linux) อยู่ในแผน หัวข้อ “A machine under attack”
3. **ห้าม**ลบหรือล้างอะไรบนเครื่องนั้น มันเป็นหลักฐาน
4. คุยช่องทางที่ผู้โจมตีมองไม่เห็น **ไม่ใช่**อีเมลหรือแชตประจำ จดเวลากับสิ่งที่เปลี่ยนหรือหาย
### ข. เพิ่งจบไป
1. ถอดเครื่องออกจากเครือข่ายถ้ายังไม่ได้ทำ แล้วเก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่ คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น **ห้าม**ลบหรือล้างอะไรบนเครื่องนั้น มันเป็นหลักฐาน
2. ลิสต์สิ่งที่เปลี่ยนหรือหาย รวมเครื่องมือสำรอง ถ้าข้อมูลถูกคัดลอกออกไป ทำการ์ดที่ 2 ด้วย
3. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ **ก่อน**คืนค่า
4. คืนค่าจากสำเนาที่ผู้โจมตีเข้าไม่ถึง (ถ้ายังไม่มีสำเนานอกเครือข่าย: ใช้ GitHub หรือ clone สะอาด ตรวจก่อน) เสริมความปลอดภัยก่อนต่อกลับ
### ค. พบช้า
1. แยกเครื่องนั้นออกถ้ายังไม่ได้ทำ แล้วเก็บบันทึกและสถานะที่นำขึ้นใช้งานที่ยังเหลืออยู่ จดไว้ว่าส่วนไหนหายไปแล้ว คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น ห้ามลบหรือล้างอะไรบนเครื่องนั้น มันเป็นหลักฐาน
2. ตรวจว่าเหตุหยุดแล้วหรือยัง (ก. ข้อ 2)
3. ถือว่าข้อมูลถูกคัดลอกออกไปแล้ว จนกว่าบันทึกจะแสดงว่าไม่ใช่: ทำการ์ดที่ 2 ด้วย
4. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น แล้วจดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนานั้นกับ commit ที่รู้ว่าดีก่อนสัญญาณแรก แล้วจึงคืนค่า ตอนนี้ยังไม่มีสำเนานอกเครือข่าย

## ทุกการ์ด
- **แจ้งใคร** (ผู้ส่งคือ maintainer คนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  4. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  5. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 8 ทะเบียนคือแผน A9
