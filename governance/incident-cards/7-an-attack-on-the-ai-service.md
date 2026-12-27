# Card 7: An attack on the AI service
**Draft, not yet signed off by counsel.** For the day the AI service runs; none runs today.
## When did you notice?
### A. It is happening now
1. Switch the tool or the agent off.
2. Replace the keys it used.
3. Narrow its permissions and tighten the rate limits.
4. Cut access, but do **NOT** destroy evidence. Save the logs; handle prompts as private.
5. Write down which input, which tool, which output.
### B. It is just over
1. Save the logs. Handle prompts as private.
2. List the inputs, the tools and the outputs.
3. List whose data the output showed. Then card 2.
4. Narrow the permissions. Replace the keys.
5. Tell those who rely on the service.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take what the output showed as read by someone: card 2.
3. Check the same input no longer works. If it still works, do steps A1 to A3 now.
4. Work back to the first such input.
5. Tell those who rely on the service.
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
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 7; the register is plan A9.

---

# การ์ดที่ 7: การโจมตีบริการ AI
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม** ใช้ในวันที่บริการ AI เปิดแล้ว วันนี้ยังไม่เปิด
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ปิดเครื่องมือหรือตัวแทน AI
2. เปลี่ยนกุญแจที่ใช้
3. ลดสิทธิ์ลง และจำกัดอัตราการเรียกใช้ให้เข้มขึ้น
4. ตัดการเข้าถึงได้ แต่**ห้าม**ลบหลักฐาน เก็บบันทึก ถือว่าพรอมป์ตเป็นความลับ
5. จดว่าอินพุตไหน เครื่องมือไหน เอาต์พุตไหน
### ข. เพิ่งจบไป
1. เก็บบันทึก ถือว่าพรอมป์ตเป็นความลับ
2. ลิสต์อินพุต เครื่องมือ และเอาต์พุต
3. ลิสต์ว่าข้อมูลของใครปรากฏในเอาต์พุต แล้วไปการ์ดที่ 2
4. ลดสิทธิ์ลง เปลี่ยนกุญแจ
5. แจ้งผู้ที่พึ่งพาบริการ
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าเอาต์พุตถูกคนอ่านแล้ว ไปการ์ดที่ 2
3. ตรวจว่าอินพุตเดิมยังใช้ได้หรือไม่ ถ้ายังได้ ทำข้อ ก.1 ถึง ก.3 ทันที
4. ย้อนกลับไปหาอินพุตแรกแบบนี้
5. แจ้งผู้ที่พึ่งพาบริการ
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
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 7 ทะเบียนคือแผน A9
