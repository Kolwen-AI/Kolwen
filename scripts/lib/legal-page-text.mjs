// The text the generated pages ADD to what their sources say (the three legal sources, and CHANGELOG.md for the changelog page; data only; scripts/lib/legal-render.mjs and scripts/legal-pages.mjs use it).
//
// Everything a page shows is one of three things: a source passage shown as written, a pending line standing in for a held passage, or
// a line below. Nothing below states a legal conclusion: each line is a status, a fact the repository backs, or a pending line.
// One exception, by name: the refund page's R7-CREDIT gives the refund rules for bought credit, in words drafted for that page and not yet reviewed, under the pending marker.
// Every pending line begins with the counsel-pending marker of its language, and render() refuses a pending row that does not.
// LANGUAGE_PAIRS names the source passages that stand in two languages: each is shown on its own language page only, and a draft pair is shown in full under its mark.

export const MARK_EN = '[pending legal review]';
export const MARK_TH = '[รอที่ปรึกษากฎหมาย]';

export const PAGES = {
  terms: {
    file: 'web/terms.html', path: '/terms', job: 'prose',
    metaTitleEn: 'Kolwen terms of use: a draft that is not yet in force', metaTitleTh: 'ข้อกำหนดการใช้งาน Kolwen: ฉบับร่างที่ยังไม่มีผลบังคับใช้',
    titleEn: 'Terms', titleTh: 'ข้อกำหนด',
    descEn: 'Kolwen terms: a draft, not in force. Nothing is for sale, and parts of it wait for review by counsel.',
    descTh: 'ข้อกำหนดของ Kolwen: ฉบับร่าง ยังไม่มีผลใช้บังคับ ยังไม่มีสินค้าให้ซื้อ และบางส่วนรอที่ปรึกษากฎหมายตรวจสอบ',
  },
  privacy: {
    file: 'web/privacy.html', path: '/privacy', job: 'prose',
    metaTitleEn: 'Kolwen privacy notice: what the site does today (draft)', metaTitleTh: 'ประกาศความเป็นส่วนตัวของ Kolwen: เว็บไซต์ทำอะไรในวันนี้ (ฉบับร่าง)',
    titleEn: 'Privacy', titleTh: 'ความเป็นส่วนตัว',
    // A notice tells what happens today, so its banner does not say "not in force" as the two contract drafts do.
    banner: {
      en: 'This page is a draft. Nothing is for sale, and parts of it wait for review by counsel.',
      th: 'หน้านี้เป็นฉบับร่าง ยังไม่มีสินค้าให้ซื้อ และบางส่วนรอที่ปรึกษากฎหมายตรวจสอบ',
    },
    descEn: 'Kolwen privacy notice: a draft. It states what this site does today, and parts of it wait for review by counsel.',
    descTh: 'ประกาศความเป็นส่วนตัวของ Kolwen: ฉบับร่าง ระบุสิ่งที่เว็บไซต์ทำในวันนี้ และบางส่วนรอที่ปรึกษากฎหมายตรวจสอบ',
  },
  refund: {
    file: 'web/refund.html', path: '/refund', job: 'prose',
    metaTitleEn: 'Kolwen refund terms: a draft, and nothing is for sale yet', metaTitleTh: 'การคืนเงินของ Kolwen: ฉบับร่าง และยังไม่มีสินค้าขาย',
    titleEn: 'Refunds', titleTh: 'การคืนเงิน',
    descEn: 'Kolwen refund terms: a draft. Nothing is for sale yet, and parts of it wait for review by counsel.',
    descTh: 'การคืนเงินของ Kolwen: ฉบับร่าง ยังไม่มีสินค้าให้ซื้อ และบางส่วนรอที่ปรึกษากฎหมายตรวจสอบ',
  },
};

PAGES.changelog = {
  file: 'web/changelog.html', path: '/changelog', job: 'prose',
  metaTitleEn: 'Kolwen changelog: the changes recorded in the repository', metaTitleTh: 'บันทึกการเปลี่ยนแปลงของ Kolwen จากคลังโค้ด',
  titleEn: 'Changelog', titleTh: 'บันทึกการเปลี่ยนแปลง',
  // The log is kept in English; the Thai view says so (a status statement, no obligation).
  noteTh: 'บันทึกการเปลี่ยนแปลงนี้เขียนเป็นภาษาอังกฤษ',
  descEn: "Kolwen's changelog, rendered from the repository's CHANGELOG.md. No product has shipped yet.",
  descTh: 'บันทึกการเปลี่ยนแปลงของ Kolwen แสดงจากไฟล์ CHANGELOG.md ของคลังโค้ด ยังไม่มีผลิตภัณฑ์ใดออกสู่สาธารณะ',
};

// The last-changed line of the Terms, Refunds and Privacy pages (scripts/lib/legal-render.mjs, lastChangedLine). The date is the page's own lastmod in scripts/lib/sitemap-content.json,
// written day, month name, year (the Thai year in the Buddhist era, as the site writes a date in Thai); the link opens the public history on main of the page's own built file.
export const VERSIONS = {
  en: { label: 'Last changed:', link: 'Earlier versions', months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], year: 0 },
  th: { label: 'แก้ไขล่าสุด:', link: 'ฉบับก่อนหน้า', months: ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'], year: 543 },
  history: 'https://github.com/Kolwen-AI/Kolwen/commits/main/',
};

export const BANNER = {
  en: 'This page is a draft. It is not in force, nothing is for sale, and parts of it wait for review by counsel.',
  th: 'หน้านี้เป็นฉบับร่าง ยังไม่มีผลใช้บังคับ ยังไม่มีสินค้าให้ซื้อ และบางส่วนรอที่ปรึกษากฎหมายตรวจสอบ',
};

// Stands in for ONE held passage; the passage text itself is never shown.
export const PENDING = {
  en: MARK_EN + ' This part is waiting for legal review and is not shown yet.',
  th: MARK_TH + ' ส่วนนี้รอที่ปรึกษากฎหมายตรวจสอบ จึงยังไม่แสดง',
};

// Once at the foot of every legal page.
export const THAI_OWED = {
  en: MARK_EN + ' Full Thai versions of the Terms, the Refunds and the Privacy pages, equal in substance to the English, are still to come.',
  th: MARK_TH + ' ฉบับภาษาไทยเต็มของข้อกำหนด การคืนเงิน และความเป็นส่วนตัว ที่เนื้อหาเท่ากับฉบับภาษาอังกฤษ ยังจะตามมา',
};

// A TEXT passage whose Thai twin is supplied here. The English must equal the source passage (checked at render, so a source edit cannot drift from it).
// The Thai twin is read by the same inline reader as the source, so it may carry a Markdown link to an https address, bold, italic and code; all else in it is escaped.
export const TEXT_TWINS = [
  {
    anchor: "No account, no sign-up, and nothing to log",
    en: "No account, no sign-up, and nothing to log in to.",
    th: "ไม่มีบัญชี ไม่มีการสมัคร และไม่มีอะไรให้เข้าสู่ระบบ",
  },
  {
    anchor: "`privacy@kolwen.com` reaches the maintainer. Automated tools, including tools",
    en: "privacy@kolwen.com reaches the maintainer. Automated tools, including tools from Anthropic, read the mail sent there, and the maintainer looks through it in passing, so not every message is read in full by a person. A message that asks for something is read by a person before it is answered: no reply goes out unless the maintainer says so.",
    th: "`privacy@kolwen.com` ส่งถึงผู้ดูแล อีเมลที่ส่งมาที่นั่นมีเครื่องมืออัตโนมัติอ่าน รวมถึงเครื่องมือของ Anthropic และผู้ดูแลเปิดดูคร่าว ๆ จึงไม่ใช่ทุกข้อความที่มีคนอ่านทั้งฉบับ ข้อความที่มีคำขอจะมีคนอ่านก่อนตอบ เพราะไม่มีการตอบกลับใดส่งออกโดยที่ผู้ดูแลไม่ได้สั่ง"
  },
  {
    anchor: "The right to end and be refunded in",
    en: "The right to end and be refunded in the sentence before does not apply to a change of price, which has its own rule; that rule waits for legal review.",
    th: "สิทธิยุติสัญญาและรับเงินคืนในประโยคก่อนหน้าไม่ใช้กับการเปลี่ยนราคา ซึ่งมีกฎของตัวเอง และกฎนั้นรอที่ปรึกษากฎหมายตรวจ",
  },
  {
    anchor: "A refund under Refunds is not a cash-out.",
    en: "A refund under Refunds is not a cash-out.",
    th: "การคืนเงินตามหัวข้อการคืนเงินไม่ถือเป็นการแลกเป็นเงินสด",
  },
  {
    anchor: "The site itself writes nothing to your browser's",
    en: "The site itself writes nothing to your browser's storage and sets no cookie. It keeps no language choice: English and Thai are two addresses, and the switch between them is a link. An earlier version kept your language choice in your browser's localStorage, under one key, kolwen-lang. Each page now tries to remove that one key when it loads. The attempt works only where the page's script runs and your browser lets it reach localStorage. If scripts or storage are blocked, or the removal fails, the key stays, and you can delete it yourself in your browser's site data settings. No page reads or writes that key, and our pages do nothing else with your browser's storage.",
    th: "ตัวเว็บไซต์เองไม่เขียนสิ่งใดลงในที่เก็บข้อมูลของเบราว์เซอร์ของคุณ และไม่ตั้งคุกกี้ ไม่จำภาษาที่คุณเลือก ภาษาอังกฤษกับภาษาไทยเป็นสองที่อยู่แยกกัน และการสลับระหว่างสองภาษาเป็นเพียงลิงก์ เวอร์ชันก่อนหน้าเคยจำภาษาที่คุณเลือกไว้ใน localStorage ของเบราว์เซอร์ภายใต้คีย์เดียวคือ kolwen-lang ตอนนี้ทุกหน้าจะพยายามลบคีย์นั้นเมื่อโหลดหน้า การลบทำงานได้เฉพาะเมื่อสคริปต์ของหน้าทำงานและเบราว์เซอร์อนุญาตให้หน้าเข้าถึง localStorage หากสคริปต์หรือที่เก็บข้อมูลถูกบล็อก หรือการลบล้มเหลว คีย์จะยังอยู่ และคุณลบเองได้ในการตั้งค่าข้อมูลเว็บไซต์ของเบราว์เซอร์ ไม่มีหน้าใดอ่านหรือเขียนคีย์นั้น และหน้าของเราไม่ทำสิ่งอื่นใดกับที่เก็บข้อมูลของเบราว์เซอร์",
  },
  {
    anchor: "*Measured on 2026-11-18: in `web/`, the one storage",
    en: "Measured on 2026-11-18: in web/, the one storage call is localStorage.removeItem('kolwen-lang'), which each of the 22 pages runs inside a try that ignores a failure; nothing calls setItem or getItem, and no page sets a cookie. No code in web/ uses sessionStorage, indexedDB or document.cookie.",
    th: "วัดผลเมื่อ 2026-11-18: ใน web/ การเรียกใช้ที่เก็บข้อมูลมีเพียงจุดเดียวคือ localStorage.removeItem('kolwen-lang') ซึ่งแต่ละหน้าทั้ง 22 หน้ารันภายใน try ที่ไม่สนใจความล้มเหลว ไม่มีส่วนใดเรียก setItem หรือ getItem และไม่มีหน้าใดตั้งคุกกี้ โค้ดใน web/ ไม่ใช้ sessionStorage, indexedDB หรือ document.cookie",
  },
  {
    anchor: "Static pages, served by a Cloudflare Worker. **The",
    en: "Static pages, served by a Cloudflare Worker. The Worker runs one small script of ours (worker/index.mjs). It hands every request for a path with no static file to the pages, so a missing page gets the 404 page, except that it answers /status.json and /subscribe itself, and /.well-known/mta-sts.txt on the host mta-sts.kolwen.com, and every 15 minutes it requests sixteen of our own addresses, the eight pages in English and the same eight in Thai, to check that they answer. It does not log, keep or store a visitor's request itself (the exception is under “Worker logs” below), and there is no database and no storage of visitor data on our side. The status record holds only the time, each page check's result, and which result Kolwen was last told of, or that this is not known. A subscriber store is built and switched off: while it is switched off, no address can be stored, and no mail goes to a subscriber in this build. Once an alert address is set, the Worker tries to mail Kolwen when the result of its checks changes, or when it cannot know what it last told Kolwen. The mail reports either the failures, with each failed check's path, HTTP status or error (a timeout or a network error), timing and content-type result, the number of failed checks and the UTC time, or that all checks pass, with their number and the UTC time, and no visitor data is in either mail. A send that fails is tried again by the next run while the mail is still due, and is logged by its error class only. Until an address is set, nothing is sent.",
    th: "หน้าคงที่ให้บริการโดย Cloudflare Worker Worker ทำงานด้วยสคริปต์ขนาดเล็กของเราหนึ่งไฟล์ (worker/index.mjs) สำหรับทุกคำขอไปยังพาธที่ไม่มีไฟล์คงที่ Worker ส่งคำขอนั้นไปยังหน้าเว็บ ดังนั้นพาธที่ไม่มีหน้าจะได้หน้า 404 ยกเว้นที่ Worker ตอบเองที่ /status.json และ /subscribe และที่ /.well-known/mta-sts.txt บนโฮสต์ mta-sts.kolwen.com และทุก 15 นาที Worker ขอที่อยู่ของเราสิบหกรายการ คือแปดหน้าภาษาอังกฤษและแปดหน้าชุดเดียวกันในภาษาไทย เพื่อตรวจว่าตอบสนองหรือไม่ ตัว Worker เองไม่บันทึก ไม่เก็บ และไม่จัดเก็บคำขอของผู้เข้าชม (ข้อยกเว้นอยู่ในหัวข้อ “Worker logs” ด้านล่าง ซึ่งเป็นภาษาอังกฤษ) ไม่มีฐานข้อมูล และไม่มีการจัดเก็บข้อมูลของผู้เข้าชมฝั่งเรา บันทึกสถานะเก็บเพียงเวลา ผลการตรวจของแต่ละหน้า และผลที่ Kolwen ได้รับแจ้งครั้งล่าสุด หรือข้อความว่าไม่ทราบ ระบบเก็บผู้สมัครรับข่าวสารถูกสร้างไว้แต่ปิดอยู่ ขณะที่ปิด ไม่มีที่อยู่ใดถูกเก็บ และในเว็บไซต์รุ่นนี้ไม่มีอีเมลส่งถึงผู้สมัคร เมื่อตั้งที่อยู่สำหรับการแจ้งเตือนแล้ว Worker พยายามส่งอีเมลถึง Kolwen เมื่อผลการตรวจเปลี่ยน หรือเมื่อ Worker ไม่อาจรู้ได้ว่าครั้งล่าสุดแจ้ง Kolwen ไว้อย่างไร อีเมลรายงานความล้มเหลว โดยระบุพาธ สถานะ HTTP หรือข้อผิดพลาดของแต่ละรายการที่ล้มเหลว (เวลาหมดหรือข้อผิดพลาดของเครือข่าย) เวลาที่ใช้ ผลประเภทเนื้อหา จำนวนรายการที่ล้มเหลว และเวลา UTC หรือรายงานว่าทุกรายการผ่าน พร้อมจำนวนรายการและเวลา UTC อีเมลทั้งสองแบบไม่มีข้อมูลของผู้เข้าชม การส่งที่ล้มเหลวจะถูกลองใหม่ในรอบถัดไปตราบที่ยังต้องแจ้ง และระบบบันทึกไว้เฉพาะประเภทของข้อผิดพลาด จนกว่าจะตั้งที่อยู่ ไม่มีอีเมลใดถูกส่ง",
  },
  {
    anchor: "**Analytics.** The site uses Cloudflare Web Analytics, which",
    en: "Analytics. The site uses Cloudflare Web Analytics, which counts visits without cookies and without browser storage. It gives us aggregate statistics only, such as which page was viewed, the referring site, the visitor's country and the browser. No one is identified by them. A visitor's ad-blocker can block the counter, so the counts run low.",
    th: "เว็บไซต์ใช้ Cloudflare Web Analytics ซึ่งนับการเข้าชมโดยไม่ใช้คุกกี้และไม่เก็บข้อมูลในเบราว์เซอร์ ให้เราเห็นเฉพาะสถิติรวม เช่น หน้าที่ถูกเปิด เว็บที่พามา ประเทศของผู้เข้าชม และเบราว์เซอร์ โดยไม่ระบุตัวบุคคลใด ตัวบล็อกโฆษณาอาจบล็อกตัวนับนี้ ตัวเลขจึงอาจต่ำกว่าความจริง",
  },
  {
    anchor: "The counter is a script that Cloudflare adds",
    en: "The counter is a script that Cloudflare adds to our pages. Your browser loads it from static.cloudflareinsights.com, an address of Cloudflare's. As of 25 December 2026, our visitor counter is set to leave out visitors whom Cloudflare estimates, from their IP address, to be in the European Economic Area, the United Kingdom or Switzerland. According to Cloudflare's documentation, the counter script is not added to their pages and the counter processes no performance data about their visit.",
    th: "ตัวนับเป็นสคริปต์ที่ Cloudflare เพิ่มเข้ามาในหน้าเว็บของเรา เบราว์เซอร์ของคุณโหลดสคริปต์นี้จาก `static.cloudflareinsights.com` ซึ่งเป็นที่อยู่ของ Cloudflare ณ วันที่ 25 ธันวาคม 2569 ตัวนับผู้เข้าชมของเราตั้งให้เว้นผู้เข้าชมที่ Cloudflare ประมาณจากที่อยู่ IP ว่าอยู่ในเขตเศรษฐกิจยุโรป สหราชอาณาจักร หรือสวิตเซอร์แลนด์ ตามเอกสารของ Cloudflare สคริปต์ของตัวนับไม่ถูกเพิ่มในหน้าที่ผู้เข้าชมกลุ่มนี้ได้รับ และตัวนับไม่ประมวลผลข้อมูลประสิทธิภาพจากการเข้าชมของผู้เข้าชมกลุ่มนี้",
  },
  {
    anchor: "From 15 January 2027 Cloudflare also uses the",
    en: "From 15 January 2027 Cloudflare also uses the network data it derives from requests for its own purposes (see \"Who else sees your request\").",
    th: "ตั้งแต่ 15 มกราคม 2570 Cloudflare ยังใช้ข้อมูลเครือข่าย (“Network Data”) ที่ Cloudflare สร้างขึ้นจากคำขอ เพื่อวัตถุประสงค์ของ Cloudflare เองด้วย (ดู “Who else sees your request”)",
  },
  {
    anchor: "Cloudflare's network is worldwide, so your request may",
    en: "Cloudflare's network is worldwide, so your request may be processed on servers outside Thailand.",
    th: "เครือข่ายของ Cloudflare กระจายอยู่ทั่วโลก คำขอของคุณจึงอาจถูกประมวลผลบนเซิร์ฟเวอร์นอกประเทศไทย",
  },
  {
    anchor: 'Payment for a subscription or credits is taken',
    en: "Payment for a subscription or credits is taken by Paddle as the merchant of record (the legal seller), under Paddle's own buyer terms. These Terms cover the licence to use Kolwen and Kolwen's own policies; the purchase contract itself sits with Paddle.",
    th: 'Paddle เป็นผู้รับชำระเงินสำหรับการสมัครสมาชิกหรือเครดิต ในฐานะผู้ขายตามกฎหมาย (merchant of record) ตามข้อกำหนดผู้ซื้อของ Paddle เอง ข้อกำหนดนี้ครอบคลุมสิทธิใช้ Kolwen และนโยบายของ Kolwen เอง ส่วนสัญญาซื้อขายอยู่กับ Paddle',
  },
  {
    anchor: "Mail sent to a kolwen.com address is received",
    en: "Mail sent to a kolwen.com address is received and held by Microsoft 365, Microsoft's e-mail service. Mail sent to Kolwen's addresses is also read with AI tools from Anthropic. Some of that reading runs on its own schedule, without a request for each message. Kolwen's subprocessors page has a row for Anthropic.",
    th: "อีเมลที่ส่งถึงที่อยู่ @kolwen.com จะถูกรับและเก็บไว้ใน Microsoft 365 ซึ่งเป็นบริการอีเมลของ Microsoft อีเมลที่ส่งถึงที่อยู่ของ Kolwen ยังถูกอ่านด้วยเครื่องมือ AI ของ Anthropic ด้วย การอ่านบางส่วนทำตามรอบของเครื่องมือเอง โดยไม่มีการสั่งเป็นรายข้อความ [หน้าผู้ประมวลผลช่วงของ Kolwen](https://kolwen.com/th/subprocessors) มีแถวของ Anthropic แล้ว",
  },
  {
    anchor: "Kolwen's own systems—the site and its Worker—collect and",
    en: "Kolwen's own systems—the site and its Worker—collect and store nothing about a visitor, except what \"Worker logs\" above describes, so there is nothing there to sell or share. Parties outside those systems do handle data: Cloudflare handles every request; Microsoft 365 holds the mail you send to the contact address, and that mail is also read with AI tools from Anthropic; and GitHub holds what you post there, which is also read with AI tools from Anthropic. What each retains cannot be measured from this repository.",
    th: "ระบบของ Kolwen เอง คือเว็บไซต์และ Worker ไม่ได้เก็บรวบรวมหรือจัดเก็บข้อมูลเกี่ยวกับผู้เข้าชม เว้นแต่ที่อธิบายไว้ในหัวข้อ “Worker logs” ข้างต้น จึงไม่มีข้อมูลในระบบนั้นให้ขายหรือแบ่งปัน **แต่มีบุคคลภายนอกระบบดังกล่าวที่จัดการข้อมูล** ได้แก่ Cloudflare จัดการคำขอทุกรายการ Microsoft 365 เก็บอีเมลที่คุณส่งถึงที่อยู่ติดต่อ และอีเมลนั้นยังถูกอ่านด้วยเครื่องมือ AI ของ Anthropic ด้วย ส่วน GitHub เก็บสิ่งที่คุณโพสต์ที่นั่น ซึ่งถูกอ่านด้วยเครื่องมือ AI ของ Anthropic เช่นกัน ดูจากคลังโค้ดนี้ไม่ได้ว่าแต่ละรายเก็บอะไรไว้",
  },
];

// A passage and its Thai partner, named by their first eight words: the English one is shown on the English page only, the Thai one on the Thai page only.
// With draft: true the anchor names the head of a block quote and stands for the whole quote; the head must carry the counsel-pending marker, and the
// quote is shown in full as a marked draft. Without draft, neither member may carry a marker. The renderer refuses each breach.
export const LANGUAGE_PAIRS = [
  {
    file: 'PRIVACY.md',
    en: "From 15 January 2027 Cloudflare's own terms treat",
    th: 'ตั้งแต่ 15 มกราคม 2570 ข้อตกลงของ Cloudflare ถือว่าข้อมูลที่ Cloudflare',
  },
  {
    file: 'PRIVACY.md', draft: true,
    en: '[pending legal review] You may ask Kolwen, by',
    th: '[รอที่ปรึกษากฎหมาย] **สิทธิของคุณ**',
  },
  {
    file: 'TERMS.md', draft: true,
    en: '[pending legal review] **By Kolwen for your fault**',
    th: '[รอที่ปรึกษากฎหมาย] **เมื่อ Kolwen ยุติสัญญาเพราะคุณเป็นฝ่ายผิด** (การฝ่าฝืนกฎการใช้งาน ซึ่งตัดสินตามกระบวนการด้านล่าง) เรื่องนี้ดำเนินเป็นกระบวนการ ไม่ใช่การลงโทษแบบรวบรัด',
  },
];

// A held passage that shows a specific pending line instead of the generic one. Each line states a status only.
export const PENDING_LINES = [
  {
    // The owner's own rule for the term, held as a pending line: only legal working days in Thailand count; counsel words the definition.
    file: 'TERMS.md', anchor: '**Business days.** In this section a business day',
    en: MARK_EN + ' In this section only legal working days in Thailand count as business days. The exact definition is waiting for review.',
    th: MARK_TH + ' ในหัวข้อนี้นับเฉพาะวันทำการตามกฎหมายของประเทศไทยเป็นวันทำการ คำจำกัดความที่แน่นอนรอการตรวจสอบ',
  },
];

// The refund page: rows in order. kind 'text' is a statement shown as written; kind 'pending' is a pending line whose content is a status (R7-CREDIT alone gives a draft rule, as the header says).
// A row with `from` (the first eight words of a TERMS.md passage) IS that passage: its English is the passage's text and it follows the passage's hold,
// so the refund page cannot keep promising what the terms page no longer says. `en` then records the wording the Thai `th` was written against.
export const REFUND_ROWS = [
  {
    id: 'R2', kind: 'text', from: '**When Kolwen ends the contract without cause**, it',
    en: "When Kolwen ends the contract without cause, it refunds the unused part: a subscription's remaining current period, and unused credits at the price paid.",
    th: 'เมื่อ Kolwen เลิกสัญญาโดยไม่มีเหตุ Kolwen คืนเงินส่วนที่ยังไม่ได้ใช้ ได้แก่รอบปัจจุบันที่เหลือของการสมัครสมาชิก และเครดิตที่ยังไม่ได้ใช้ตามราคาที่จ่าย',
  },
  {
    id: 'R3', kind: 'text',
    en: "Payments are taken by Paddle as the merchant of record (the legal seller). Paddle's standard refund policy is at https://www.paddle.com/legal/refund-policy.",
    th: 'Paddle เป็นผู้รับชำระเงินในฐานะผู้ขายตามกฎหมาย (merchant of record) นโยบายคืนเงินมาตรฐานของ Paddle อยู่ที่ https://www.paddle.com/legal/refund-policy',
  },
  {
    id: 'R4', kind: 'pending',
    en: MARK_EN + ' To ask for a refund, you can use Paddle, the merchant of record, or write to Kolwen at support@kolwen.com.',
    th: MARK_TH + ' หากต้องการขอเงินคืน ใช้ Paddle ผู้ขายตามกฎหมาย หรือเขียนถึง Kolwen ที่ support@kolwen.com ได้',
  },
  {
    id: 'R5', kind: 'pending',
    en: MARK_EN + " How Paddle's refund policy and the 14-day refund request below fit together is waiting for review.",
    th: MARK_TH + ' วิธีที่นโยบายคืนเงินของ Paddle กับสิทธิขอคืนเงินภายใน 14 วันด้านล่างทำงานร่วมกันนั้น รอการตรวจสอบ',
  },
  {
    // Neutral by the head's ruling: the page promises neither a deduction nor no deduction.
    id: 'R6', kind: 'pending',
    en: MARK_EN + ' Whether a refund of a subscription requested within 7 days of purchase deducts the days you used is waiting for review.',
    th: MARK_TH + ' การขอเงินคืนค่าสมัครสมาชิกภายใน 7 วันหลังวันซื้อ จะหักวันที่คุณใช้ไปแล้วหรือไม่ รอการตรวจสอบ',
  },
  {
    id: 'R7', kind: 'pending',
    en: MARK_EN + ' The refund rule for days used after the first 7 days is waiting for review.',
    th: MARK_TH + ' กฎการคืนเงินเกี่ยวกับวันที่ใช้ไปหลัง 7 วันแรก รอการตรวจสอบ',
  },
  {
    id: 'R7-CREDIT', kind: 'pending',
    en: MARK_EN + " Within 14 days of buying credit with money, you can ask for a refund of the part you have not used, at the price you paid, including the tax paid on that part; a refund you ask for is rounded down to the whole cent. Credit you have already used and promotional credit are not refunded. As an exception to that, if you live in the European Union, another state of the European Economic Area or the United Kingdom, you have 14 days from buying credit to ask for a full refund of the amount you paid for it, tax included, including the credit you have used, unless at the checkout you asked us to start at once and acknowledged that you then lose the refund of what you use. For what this page does not say about refunds, see the Terms; what their refund rules do not decide is decided by Paddle's refund policy and by the law that applies to you. With no 14-day limit, Kolwen refunds the part you have not used, at the price you paid, including the tax paid on that part, when Kolwen closes your account, ends the contract when you are not at fault or shuts the service down, or when you end the contract because you reject a change to the Terms other than a price change; the total of that refund is rounded up once to the whole cent. If Kolwen closes your account because you broke the acceptable-use rules, it may set off (deduct) from that refund only what the Terms allow. Promotional credit expires 12 months after the day Kolwen gives it to you.",
    th: MARK_TH + ' ภายใน 14 วันหลังซื้อเครดิตด้วยเงิน คุณขอคืนเงินส่วนที่ยังไม่ได้ใช้ได้ ตามราคาที่คุณจ่าย รวมภาษีที่จ่ายสำหรับส่วนนั้น เมื่อคุณขอคืนเงิน ยอดที่คืนจะปัดลงเป็นเซนต์เต็มหน่วย เครดิตที่ใช้ไปแล้วและเครดิตโปรโมชันไม่คืน เป็นข้อยกเว้น หากคุณอาศัยอยู่ในสหภาพยุโรป รัฐอื่นในเขตเศรษฐกิจยุโรป หรือสหราชอาณาจักร คุณขอคืนเงินที่จ่ายซื้อเครดิตได้เต็มจำนวนรวมภาษี ภายใน 14 วันหลังวันซื้อ รวมถึงเครดิตส่วนที่ใช้ไปแล้ว เว้นแต่ตอนชำระเงินคุณได้ขอให้เราเริ่มให้บริการทันที และรับทราบว่าจะไม่ได้เงินคืนสำหรับส่วนที่ใช้ไป สำหรับเรื่องการคืนเงินที่หน้านี้ไม่ได้บอก ให้ดูข้อกำหนด โดยเรื่องที่กฎการคืนเงินในข้อกำหนดไม่ได้กำหนด ให้เป็นไปตามนโยบายคืนเงินของ Paddle และกฎหมายที่ใช้กับคุณ Kolwen คืนเงินส่วนที่ยังไม่ได้ใช้ ตามราคาที่คุณจ่าย รวมภาษีที่จ่ายสำหรับส่วนนั้น โดยไม่มีกำหนด 14 วัน เมื่อ Kolwen ปิดบัญชีของคุณ ยุติสัญญาโดยที่คุณไม่ได้เป็นฝ่ายผิด หรือปิดบริการ หรือเมื่อคุณยุติสัญญาเพราะไม่ยอมรับการเปลี่ยนแปลงข้อกำหนดที่ไม่ใช่การเปลี่ยนแปลงราคา และปัดยอดรวมของการคืนเงินนั้นขึ้นหนึ่งครั้งเป็นเซนต์เต็มหน่วย ถ้า Kolwen ปิดบัญชีเพราะคุณฝ่าฝืนกฎการใช้งาน Kolwen หักจากเงินคืนนั้นได้เฉพาะรายการที่ข้อกำหนดอนุญาต เครดิตโปรโมชันหมดอายุเมื่อครบ 12 เดือนนับจากวันที่ Kolwen ให้คุณ',
  },
  {
    // Kept here as a draft and on no page: a page may say that it shows what was counted only when a page of the account does.
    id: 'R7-COUNTED', kind: 'pending', dark: true,
    en: MARK_EN + ' ' + "When we work out your refund, this month's use that we have counted up to the moment we receive your request, but not yet charged, counts as used. We price it as the monthly line is priced, rounded down to a whole credit, we show you what we counted, and we do not charge it again.",
    th: MARK_TH + ' ' + "เวลาคิดเงินคืน การใช้ของเดือนนี้ที่เรานับไว้ถึงเวลาที่ได้รับคำขอของคุณแต่ยังไม่ได้หัก ถือว่าใช้แล้ว เราคิดราคาแบบเดียวกับรายการรายเดือนและปัดลงเป็นเครดิตเต็ม แสดงให้คุณเห็นว่านับอะไรไปบ้าง และไม่หักส่วนนี้ซ้ำ",
  },
  {
    // Shown while the legal-state record says the Thai 7-day clause is not in force; replaced by the dated clause when it is.
    id: 'R8', kind: 'pending',
    en: MARK_EN + ' A clause on the Thai 7-day cancellation right is drafted. It is not in force yet and will show here only when it is.',
    th: MARK_TH + ' ข้อกำหนดเรื่องสิทธิยกเลิกภายใน 7 วันตามกฎหมายไทยร่างไว้แล้ว ยังไม่มีผลใช้บังคับ และจะแสดงที่นี่เมื่อมีผลเท่านั้น',
  },
  {
    id: 'R9', kind: 'pending',
    en: MARK_EN + ' Refund terms on this page are a draft.',
    th: MARK_TH + ' ข้อกำหนดการคืนเงินในหน้านี้เป็นฉบับร่าง',
  },
];
