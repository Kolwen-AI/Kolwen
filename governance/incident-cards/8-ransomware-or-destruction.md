# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**

Channel (write it on the printed copy, never in this file): ________________________

## When did you notice?
### A. It is happening now
1. Take the machine off the network, always first, and disconnect any backup copy.
2. Files still changing? Stopped: leave **ON**. Changing, or cannot cut network: **POWER OFF** (memory is lost). Note it and the minute (A9). No change seen does not prove it stopped: open a file and see it is still itself. Cannot tell in time: not found stopped, power off.
   - Windows, in that folder (and below), twice, 10 s apart, the same five lines = stopped: `"clock $((Get-Date).ToString('HH:mm:ss'))"; Get-ChildItem -Recurse -File | Sort-Object LastWriteTime -Descending | Select-Object -First 5 | ForEach-Object { "$($_.LastWriteTime.ToString('HH:mm:ss')) $($_.FullName)" }`
   - Linux (tried in Git Bash, while changing): `find "$D" -mmin -1 -type f | wc -l`.
3. Do **NOT** delete or wipe anything on the machine: it is evidence.
4. Talk only where the attacker cannot see, **NOT** usual mail or chat. Write down the time and what is changed or gone.
### B. It is just over
1. Take the machine off the network first, then save logs and deployed state. Talk only where the attacker cannot see.
2. List what is changed or gone, backup tools included. Data copied out? Card 2 as well.
3. Check the backups for hidden malware **before** restoring.
4. Restore from a copy the attacker could not reach (none offline yet: GitHub or a clean clone, checked). Harden before reconnecting.
### C. We found it late
1. Isolate the machine first. Save what is left of logs and deployed state; note what is gone. Talk only where the attacker cannot see.
2. Check it is not still going on (A, step 2).
3. Take data as copied out until logs show otherwise: card 2 too.
4. Find the first sign. Pick a backup from before it; note which backups are gone.
5. Check it against a good commit from before the first sign, then restore. No offline copy yet.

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
  - Maryland (attorney general) and New Jersey (State Police): tell them before the people affected.
  - Minnesota: **within 48 hours** of discovering that more than 500 people must be told, tell the credit reporting agencies.
  - Massachusetts: a separate notice. It must not give the nature of the breach or the number of people; Rhode Island requires both.
  - Health, ID, card or financial account details, or a login with its password, typed into a chat can trigger a notice. A card or account number can, even without its code.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 8; the register is plan A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**

ช่องทาง (เขียนลงบนฉบับที่พิมพ์แล้วเท่านั้น ห้ามเขียนในไฟล์นี้): ________________________

## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถอดเครื่องออกจากเครือข่ายก่อนเสมอ แล้วตัดสำเนาสำรองออก
2. ดูว่าไฟล์ยังเปลี่ยนไหม ถ้าหยุดแล้ว: **เปิดเครื่องไว้** ถ้ายังเปลี่ยน หรือตัดเครือข่ายไม่ได้: **ปิดเครื่อง** (หน่วยความจำหาย) จดที่เลือกกับนาที (A9) ไม่เห็นการเปลี่ยน ไม่ได้แปลว่าหยุดแล้ว เปิดไฟล์ดูว่ายังเหมือนเดิม ดูไม่ออก หรือดูนานเกินไป: ยังไม่พบว่าหยุด จึงปิดเครื่อง
   - Windows ในโฟลเดอร์นั้น (รวมข้างใน) สองครั้ง ห่าง 10 วินาที ห้าบรรทัดเหมือนเดิม = หยุด: `"clock $((Get-Date).ToString('HH:mm:ss'))"; Get-ChildItem -Recurse -File | Sort-Object LastWriteTime -Descending | Select-Object -First 5 | ForEach-Object { "$($_.LastWriteTime.ToString('HH:mm:ss')) $($_.FullName)" }`
   - Linux (ลองใน Git Bash ตอนไฟล์เปลี่ยน): `find "$D" -mmin -1 -type f | wc -l`
3. **ห้าม**ลบหรือล้างอะไรบนเครื่องนั้น มันเป็นหลักฐาน
4. คุยช่องทางที่ผู้โจมตีมองไม่เห็น **ไม่ใช่**อีเมลหรือแชตประจำ จดเวลากับสิ่งที่เปลี่ยนหรือหาย
### ข. เพิ่งจบไป
1. ถอดเครื่องออกจากเครือข่ายก่อน แล้วเก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่ คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ลิสต์สิ่งที่เปลี่ยนหรือหาย รวมเครื่องมือสำรอง ถ้าข้อมูลถูกคัดลอกออกไป ทำการ์ดที่ 2 ด้วย
3. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ **ก่อน**คืนค่า
4. คืนค่าจากสำเนาที่ผู้โจมตีเข้าไม่ถึง (ยังไม่มีสำเนานอกเครือข่าย: ใช้ GitHub หรือ clone สะอาด ตรวจก่อน) เสริมความปลอดภัยก่อนต่อกลับ
### ค. พบช้า
1. แยกเครื่องนั้นออกก่อน แล้วเก็บบันทึกและสถานะที่นำขึ้นใช้งานที่ยังเหลืออยู่ จดไว้ว่าส่วนไหนหายไปแล้ว คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ตรวจว่าเหตุหยุดแล้วหรือยัง (ก. ข้อ 2)
3. ถือว่าข้อมูลถูกคัดลอกออกไปแล้ว จนกว่าบันทึกจะแสดงว่าไม่ใช่: ทำการ์ดที่ 2 ด้วย
4. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น แล้วจดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนานั้นกับ commit ที่รู้ว่าดีก่อนสัญญาณแรก แล้วจึงคืนค่า ตอนนี้ยังไม่มีสำเนานอกเครือข่าย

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
  - แมริแลนด์ (อัยการรัฐ) และนิวเจอร์ซีย์ (ตำรวจรัฐ): แจ้งหน่วยงานก่อนแจ้งผู้ได้รับผลกระทบ
  - มินนิโซตา: **ภายใน 48 ชั่วโมง**นับจากที่พบว่าต้องแจ้งเกิน 500 คน แจ้งบริษัทข้อมูลเครดิต
  - แมสซาชูเซตส์: ใช้หนังสือแจ้งแยกฉบับ ห้ามบอกลักษณะของเหตุและจำนวนคน ส่วนโรดไอแลนด์บังคับให้บอกทั้งสองอย่าง
  - ข้อมูลสุขภาพ เลขประจำตัวหรือข้อมูลเอกสารประจำตัว ข้อมูลบัตรชำระเงินหรือบัญชีการเงิน หรือชื่อผู้ใช้หรืออีเมลกับรหัสผ่านที่พิมพ์ไว้ในแชต อาจทำให้ต้องแจ้ง เลขบัตรชำระเงินหรือเลขบัญชี แม้ไม่มีรหัสประกอบ ก็อาจทำให้ต้องแจ้ง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 8 ทะเบียนคือแผน A9
