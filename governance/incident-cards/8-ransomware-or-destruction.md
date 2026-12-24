# Card 8: Ransomware or destruction
**Draft, not yet signed off by counsel.**

Channel (write it on the printed copy, never in this file): ________________________

## When did you notice?
### A. It is happening now
1. Take the machine off the network.
2. Make sure no backup copy is connected to it.
3. Do **NOT** destroy evidence: delete nothing and wipe nothing on the machine.
4. Talk only on a channel the attacker cannot see, **NOT** our usual mail or chat.
5. Write down the time, and what is changed or gone.
### B. It is just over
1. Save the logs and the deployed state. Then take the machine off the network. Talk only on a channel the attacker cannot see.
2. List what is changed or gone, backup tools included.
3. Check whether data was copied out. If so, card 2 as well.
4. Check the backups for hidden malware **before** restoring.
5. Restore from a copy the attacker could not reach. **No offline copy exists yet:** use GitHub, or a clean clone, checked first. Harden **before** reconnecting.
### C. We found it late
1. Save the logs and the deployed state that are left. Write down which are gone. Talk only on a channel the attacker cannot see.
2. Check it is not still going on. Isolate the machine.
3. Take the data as copied out until the logs show otherwise: card 2 as well.
4. Work back to the first sign. Choose a backup from before it, and write down which backups are gone.
5. Check that backup, then restore from it. **No offline copy exists yet:** if the chosen backup is not offline, check it against a commit known to be good from before the first sign before use.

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
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 8; the register is plan A9.

---

# การ์ดที่ 8: แรนซัมแวร์หรือการทำลาย
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**

ช่องทาง (เขียนลงบนฉบับที่พิมพ์แล้วเท่านั้น ห้ามเขียนในไฟล์นี้): ________________________

## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถอดเครื่องออกจากเครือข่าย
2. ตรวจว่าไม่มีสำเนาสำรองต่ออยู่กับเครื่องนี้
3. **ห้าม**ทำลายหลักฐาน อย่าลบและอย่าล้างอะไรบนเครื่องนั้น
4. คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น **ไม่ใช่**อีเมลหรือแชตที่ใช้ประจำ
5. จดเวลา และสิ่งที่ถูกเปลี่ยนหรือหายไป
### ข. เพิ่งจบไป
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานอยู่ แล้วถอดเครื่องออกจากเครือข่าย คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ลิสต์สิ่งที่ถูกเปลี่ยนหรือหายไป รวมถึงเครื่องมือสำรองข้อมูล
3. ตรวจว่ามีข้อมูลถูกคัดลอกออกไปหรือไม่ ถ้ามี ทำการ์ดที่ 2 ด้วย
4. ตรวจสำเนาสำรองหามัลแวร์ที่ซ่อนอยู่ **ก่อน**คืนค่า
5. คืนค่าจากสำเนาที่ผู้โจมตีเข้าไม่ถึง **ตอนนี้ยังไม่มีสำเนานอกเครือข่าย** ให้ใช้สำเนาบน GitHub หรือ clone ที่สะอาด โดยตรวจก่อน แล้วเสริมความปลอดภัย**ก่อน**ต่อกลับ
### ค. พบช้า
1. เก็บบันทึกและสถานะที่นำขึ้นใช้งานที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว คุยผ่านช่องทางที่ผู้โจมตีมองไม่เห็นเท่านั้น
2. ตรวจว่าเหตุหยุดแล้วหรือยัง แยกเครื่องนั้นออก
3. ถือว่าข้อมูลถูกคัดลอกออกไปแล้ว จนกว่าบันทึกจะแสดงว่าไม่ใช่: ทำการ์ดที่ 2 ด้วย
4. ย้อนกลับไปหาสัญญาณแรก เลือกสำเนาสำรองจากก่อนหน้านั้น แล้วจดไว้ว่าสำเนาสำรองใดหายไปแล้ว
5. ตรวจสำเนาสำรองนั้น แล้วจึงคืนค่าจากสำเนานั้น **ตอนนี้ยังไม่มีสำเนานอกเครือข่าย** หากสำเนาที่เลือกไม่ได้อยู่นอกเครือข่าย ให้ตรวจกับ commit ที่รู้ว่าดีจากก่อนสัญญาณแรก ก่อนใช้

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
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 8 ทะเบียนคือแผน A9
