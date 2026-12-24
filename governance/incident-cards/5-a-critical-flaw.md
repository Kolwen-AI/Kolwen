# Card 5: A critical flaw
**Draft, not yet signed off by counsel.**
## When did you notice?
### A. It is happening now
1. Isolate the component, or switch it off.
2. Cut access, but do **NOT** destroy evidence. Save the logs.
3. Update what faces the internet **first**, then the rest.
4. Replace any key it held (card 3).
5. Look for signs that someone got in. If you find any, go to card 2.
### B. It is just over
1. Save the logs from the advisory to the fix.
2. Check our version in the lock files.
3. Update. Run **NO** published attack code.
4. Replace any key it held (card 3).
5. Read the logs for signs of use. If you find any, go to card 2.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take it as used against us: isolate it, then update.
3. Replace every key it held.
4. Check nobody is still in: sessions, tokens, deploys. If you find any, go to card 2.
5. Read the logs back to the day the flaw became public.
## On every card
- **Clock:** write down now when you first knew: ________________________ Count 72 hours from then, in A, B and C alike.
- **Tell** (only the maintainer sends; send what is known, the rest can follow):
  1. The Thai data protection Office, without delay, within **72 hours**, unless there is no risk to people (write why).
  2. The people affected, without delay, if the risk is high.
  3. The customer, without delay, within **48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  4. The provider whose system or key is involved.
- **US (if anyone affected lives there):** call counsel on day one; every other state has its own rules.
  - Tell the people affected within **30 days** of finding the breach. For New York, count from the day of the breach for now.
  - Vermont: tell the attorney general within **14 business days**, or sooner if the people affected are told sooner.
  - Maryland (attorney general) and New Jersey (State Police): tell them **before** the people affected.
  - Minnesota: within **48 hours** of discovering that more than 500 people must be told, tell the credit reporting agencies.
  - Massachusetts: a separate notice. It must not give the nature of the breach or the number of people; Rhode Island requires both.
  - Health, ID, card or financial account details, or a login with its password, typed into a chat can trigger a notice. A card or account number can, even without its code.
- Unsure? Ask counsel; the clock keeps running while you wait.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 5; the register is plan A9.

---

# การ์ดที่ 5: ช่องโหว่ร้ายแรง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. แยกส่วนที่มีช่องโหว่ออก หรือปิดมัน
2. ตัดการเข้าถึงได้ แต่**ยังไม่**ลบหลักฐาน เก็บบันทึก
3. อัปเดตส่วนที่หันหน้าสู่อินเทอร์เน็ต**ก่อน** แล้วส่วนที่เหลือ
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. หาสัญญาณว่ามีคนเข้ามาแล้ว ถ้าพบ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. เก็บบันทึกตั้งแต่วันที่ประกาศจนถึงวันแก้
2. ตรวจเวอร์ชันของเราในไฟล์ lock ของแพ็กเกจ
3. อัปเดต **อย่า**รันโค้ดโจมตีที่เผยแพร่
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. อ่านบันทึกหาร่องรอยการใช้งาน ถ้าพบ ไปการ์ดที่ 2
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าถูกใช้โจมตีเราแล้ว แยกส่วนนั้นออก แล้วอัปเดต
3. เปลี่ยนกุญแจทุกดอกที่ส่วนนั้นถืออยู่
4. ตรวจว่าไม่มีใครยังอยู่ข้างใน: เซสชัน โทเค็น การนำขึ้นใช้งาน ถ้าพบ ไปการ์ดที่ 2
5. อ่านบันทึกย้อนกลับไปถึงวันที่ช่องโหว่เป็นที่รู้ทั่วไป
## ทุกการ์ด
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกเมื่อไร ________________________ นับ 72 ชั่วโมงจากเวลานี้ ทั้งในกรณี ก. ข. และ ค.
- **แจ้งใคร** (ผู้ดูแลเป็นผู้ส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้):
  1. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) โดยไม่ชักช้า ภายใน **72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้)
  2. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  3. ลูกค้า โดยไม่ชักช้า ภายใน **48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  4. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- **สหรัฐฯ (ถ้ามีผู้ได้รับผลกระทบอาศัยอยู่ที่นั่น):** เรียกที่ปรึกษากฎหมายตั้งแต่วันแรก รัฐอื่นทุกรัฐมีข้อกำหนดของตัวเอง
  - แจ้งผู้ได้รับผลกระทบภายใน **30 วัน**นับจากวันที่พบเหตุ นิวยอร์กให้นับจากวันเกิดเหตุไว้ก่อน
  - เวอร์มอนต์: แจ้งอัยการรัฐภายใน **14 วันทำการ** หรือเร็วกว่านั้นถ้าแจ้งผู้ได้รับผลกระทบก่อน
  - แมริแลนด์ (อัยการรัฐ) และนิวเจอร์ซีย์ (ตำรวจรัฐ): แจ้งหน่วยงาน**ก่อน**แจ้งผู้ได้รับผลกระทบ
  - มินนิโซตา: ภายใน **48 ชั่วโมง**นับจากที่พบว่าต้องแจ้งเกิน 500 คน แจ้งบริษัทข้อมูลเครดิต
  - แมสซาชูเซตส์: ใช้หนังสือแจ้งแยกฉบับ ห้ามบอกลักษณะของเหตุและจำนวนคน ส่วนโรดไอแลนด์บังคับให้บอกทั้งสองอย่าง
  - ข้อมูลสุขภาพ เลขประจำตัวหรือข้อมูลเอกสารประจำตัว ข้อมูลบัตรชำระเงินหรือบัญชีการเงิน หรือชื่อผู้ใช้กับรหัสผ่านที่พิมพ์ไว้ในแชต อาจทำให้ต้องแจ้ง เลขบัตรชำระเงินหรือเลขบัญชี แม้ไม่มีรหัสประกอบ ก็อาจทำให้ต้องแจ้ง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 5 ทะเบียนคือแผน A9
