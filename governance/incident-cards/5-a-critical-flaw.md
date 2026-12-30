# Card 5: A critical flaw
**Draft, not yet signed off by counsel.**
**FIRST, if it is still going on or you cannot tell:** isolate the component, or switch it off, if we run that version. Delete no file, log or build. Cannot do it? Call the person who has the logins: ________________.
- **Clock:** write down now the day, date and hour when you first knew: ________________________ Count the hours of the numbered items from then, in A, B and C alike. The shortest may be 24 hours.
**In every case: run NO published attack code.**
## When did you notice?
### A. It is happening now
1. If we run that version (check the lock files), isolate the component or switch it off, if you have not yet.
2. Cut access, but do **NOT** destroy evidence. Save the logs.
3. Update what faces the internet first, then the rest.
4. Replace any key it held (card 3).
5. Look for signs that someone got in. If you find any, go to card 2.
### B. It is just over
1. Save the logs from the advisory to now (and again after step B2).
2. Check our version in the lock files, then update.
3. Replace any key it held (card 3).
4. Read the logs for signs that the flaw was used. If you find any, go to card 2.
### C. We found it late
1. Save the logs that are left. Write down which are gone.
2. Take it as used against us. Check nobody is still in: sessions, tokens or deploys not ours. If you find any, do card 2 as well.
3. Read the logs back to the day the flaw became public. Signs it was used: card 2.
4. Isolate it if you have not yet, then update.
5. Replace every key it held (card 3).
## On every card
- **Tell** (only the maintainer sends; send what is known, the rest can follow): SEV-1/2 (plan A4a): public status post as in A4b, aim 1 h.
  1. **Only for a flaw that somebody is reliably known to have used without permission, in a Kolwen product supplied to people in the European Union in the course of business** (its own code, a part built into it, or a Kolwen back end that one of its functions needs): an early warning **without delay, within 24 hours** of first knowing **of that use**, through the EU's single reporting platform (Cyber Resilience Act, Article 14); a fuller notice without delay, within 72 hours; a final report within 14 days after a fix or a way to limit the harm is available; and tell the users affected what to do (nothing about their data before item 2). Ask counsel if unsure.
  2. Whatever the risk: anyone affected in the United States, or you do not know? Call counsel on day one and read card 10 **first**, before any notice to people goes out: one clock there is 48 hours.
  3. The customer, **without delay, within 48 hours** of first knowing (all of it within 72), if the data is a customer's that we process.
  4. The Thai data protection Office, **without delay, within 72 hours**, unless there is no risk to people (write why). People in the European Union or the United Kingdom affected too: their data protection authority has the same 72 hours; ask counsel which one.
  5. The people affected, without delay, if the risk is high.
  6. The provider whose system or key is involved.
- Unsure? Ask counsel; the clock keeps running while you wait. Past 72 hours? Still send the authority its notice, with why it is late. Thai Office: also ask to be excused, at once, within 15 days of first knowing.
- **Full plan:** `governance/incident-response.md`, plan A7, Playbook 5, step 10; log all in A9.

---

# การ์ดที่ 5: ช่องโหว่ร้ายแรง
**ฉบับร่าง ที่ปรึกษากฎหมายยังไม่ได้ลงนาม**
**ทำก่อน ถ้ายังไม่หยุดหรือบอกไม่ได้:** ถ้าเรารันเวอร์ชันนั้น แยกส่วนที่มีช่องโหว่ออก หรือปิดมัน ห้ามลบไฟล์ บันทึก บิลด์ ถ้าทำไม่ได้ ให้โทรคนที่ถือบัญชีเข้าระบบ ________________
- **นาฬิกา:** จดเดี๋ยวนี้ว่ารู้เรื่องครั้งแรกวันอะไร วันที่เท่าไร กี่โมง ________________________ นับชั่วโมงของข้อที่มีหมายเลขข้างล่างจากเวลาที่จดไว้ ทั้งในกรณี ก. ข. และ ค. เวลาที่สั้นที่สุดอาจเป็น 24 ชั่วโมง
**ทุกกรณี: ห้ามรันโค้ดโจมตีที่เผยแพร่**
## รู้เมื่อไร?
### ก. กำลังเกิดขึ้นตอนนี้
1. ถ้าเรารันเวอร์ชันนั้น (ตรวจในไฟล์ lock) แยกส่วนที่มีช่องโหว่ออกหรือปิดมัน ถ้ายังไม่ได้ทำ
2. ตัดการเข้าถึง แต่**ห้าม**ลบหลักฐาน เก็บบันทึก
3. อัปเดตส่วนที่เข้าถึงได้จากอินเทอร์เน็ตก่อน แล้วส่วนที่เหลือ
4. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
5. หาสัญญาณว่ามีคนเข้ามาแล้ว ถ้าพบ ไปการ์ดที่ 2
### ข. เพิ่งจบไป
1. เก็บบันทึกตั้งแต่วันที่ประกาศจนถึงตอนนี้ (และเก็บซ้ำหลังข้อ ข.2)
2. ตรวจเวอร์ชันของเราในไฟล์ lock ของแพ็กเกจ แล้วอัปเดต
3. เปลี่ยนกุญแจที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
4. อ่านบันทึกหาร่องรอยการใช้ช่องโหว่ ถ้าพบ ไปการ์ดที่ 2
### ค. พบช้า
1. เก็บบันทึกที่ยังเหลืออยู่ แล้วจดไว้ว่าส่วนไหนหายไปแล้ว
2. ถือว่าถูกใช้โจมตีเราแล้ว ตรวจว่าไม่มีใครยังอยู่ข้างใน: หาเซสชัน โทเค็น หรือการนำขึ้นใช้งานที่ไม่ใช่ของเรา ถ้าพบ ทำการ์ดที่ 2 ด้วย
3. อ่านบันทึกย้อนกลับไปถึงวันที่ช่องโหว่เป็นที่รู้ทั่วไป ถ้าพบร่องรอยการใช้ช่องโหว่ ไปการ์ดที่ 2
4. แยกส่วนนั้นออกถ้ายังไม่ได้ทำ แล้วอัปเดต
5. เปลี่ยนกุญแจทุกดอกที่ส่วนนั้นถืออยู่ (การ์ดที่ 3)
## ทุกการ์ด
- **แจ้งใคร** (ผู้ดูแลส่งคนเดียว ส่งเท่าที่รู้ก่อน ส่วนที่เหลือตามไปได้): SEV-1/2 (แผน A4a): โพสต์สถานะสาธารณะตาม A4b ตั้งเป้า 1 ชม.
  1. **เฉพาะช่องโหว่ที่มีหลักฐานเชื่อถือได้ว่ามีคนใช้โดยไม่ได้รับอนุญาตแล้ว และอยู่ในผลิตภัณฑ์ของ Kolwen ที่จัดให้ผู้ใช้ในสหภาพยุโรปในทางธุรกิจ** (โค้ดของเราเอง ส่วนประกอบที่ฝังอยู่ในนั้น หรือระบบหลังบ้านของ Kolwen ที่ฟังก์ชันของผลิตภัณฑ์ต้องใช้): แจ้งเตือนเบื้องต้น **โดยไม่ชักช้า ภายใน 24 ชั่วโมง**นับจากที่รู้ครั้งแรก**ว่ามีการใช้** ผ่านแพลตฟอร์มรายงานกลางของสหภาพยุโรป (Cyber Resilience Act มาตรา 14) แจ้งรายละเอียดโดยไม่ชักช้า ภายใน 72 ชั่วโมง ส่งรายงานฉบับสุดท้ายภายใน 14 วันหลังมีวิธีแก้หรือวิธีลดความเสียหายแล้ว และบอกผู้ใช้ที่ได้รับผลกระทบว่าต้องทำอะไร (เรื่องข้อมูลของเขา รอทำข้อ 2 ก่อน) ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย
  2. ไม่ว่าเสี่ยงระดับใด: ถ้ามีผู้ได้รับผลกระทบอยู่ในสหรัฐฯ หรือไม่รู้ว่ามีไหม โทรหาที่ปรึกษากฎหมายตั้งแต่วันแรก และอ่านการ์ดที่ 10 **ก่อน**แจ้งผู้ได้รับผลกระทบ (มีกำหนดหนึ่งสั้นเพียง 48 ชั่วโมง)
  3. ลูกค้า **โดยไม่ชักช้า ภายใน 48 ชั่วโมง**นับจากที่รู้ครั้งแรก (ครบทั้งหมดภายใน 72 ชั่วโมง) ถ้าเป็นข้อมูลที่เราประมวลผลแทนลูกค้า
  4. สำนักงานคณะกรรมการคุ้มครองข้อมูลส่วนบุคคล (สคส.) **โดยไม่ชักช้า ภายใน 72 ชั่วโมง** เว้นแต่ไม่มีความเสี่ยงต่อเจ้าของข้อมูล (จดเหตุผลไว้) ถ้ามีผู้ได้รับผลกระทบในสหภาพยุโรปหรือสหราชอาณาจักรด้วย หน่วยงานคุ้มครองข้อมูลของที่นั่นมีกำหนด 72 ชั่วโมงเช่นกัน ถามที่ปรึกษากฎหมายว่าต้องแจ้งหน่วยงานใด
  5. เจ้าของข้อมูล โดยไม่ชักช้า ถ้าเสี่ยงสูง
  6. ผู้ให้บริการที่ระบบหรือกุญแจเกี่ยวข้อง
- ถ้าไม่แน่ใจ ถามที่ปรึกษากฎหมาย เวลายังเดินอยู่ระหว่างรอคำตอบ เกิน 72 ชั่วโมงแล้วก็ยังต้องแจ้งหน่วยงาน พร้อมเหตุผลที่ล่าช้า สำหรับ สคส. ให้ขอยกเว้นเรื่องแจ้งช้าด้วย โดยเร็ว ไม่เกิน 15 วันนับแต่ทราบเหตุ
- **แผนฉบับเต็ม:** `governance/incident-response.md` แผน A7 Playbook 5 ขั้นที่ 10 บันทึกทั้งหมดในแผน A9
