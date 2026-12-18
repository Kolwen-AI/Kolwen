// Two layout checks of scripts/rendered-check.mjs: `billing` (the chosen billing period on the pricing page) and `large-text` (every page on a narrow screen with 200% text).
import { reportField } from './report-field.mjs';
import { pause } from './rendered-header.mjs';

const forced = (page, on) => page.send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: on ? 'active' : 'none' }] });
const guard = async (check, fail, body) => {
  try { await body(); }
  catch (e) { fail(check, 'the check threw, so its readings are missing: ' + reportField(String(e && e.message ? e.message : e)).slice(0, 160)); }
};

// The two labels of the billing period, the plan cards, and what the radio group holds. A mark counts only if it can be seen (not hidden, not transparent, not scaled to nothing), and the group holds nothing but its two radios, their labels and what is inside a label.
const BILLING = `(() => {
  const box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); };
  const inputs = [...document.querySelectorAll('.bill input[type="radio"]')];
  const group = document.querySelector('.bill[role="radiogroup"], .bill [role="radiogroup"]');
  const labels = inputs.map(i => i.nextElementSibling);
  const own = new Set([...inputs, ...labels, ...labels.flatMap(l => [...l.querySelectorAll('*')])]);
  // The alpha of a computed colour, and the area a computed transform leaves (a matrix whose determinant is 0 draws nothing).
  const alpha = c => { const m = /^rgba?\\(([^)]*)\\)$/.exec(c); if (!m) return 1; const p = m[1].includes('/') ? m[1].split('/') : m[1].split(','); return p.length === 4 || m[1].includes('/') ? parseFloat(p[p.length - 1]) : 1; };
  const flat = t => { if (!t || t === 'none') return false; const n = t.replace(/^matrix3?d?\\(|\\)$/g, '').split(',').map(Number); return n.length === 6 ? Math.abs(n[0] * n[3] - n[1] * n[2]) < 1e-9 : n.length === 16 ? Math.abs(n[0] * n[5] - n[1] * n[4]) < 1e-9 : false; };
  const seen = (l, s) => l.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && s.content !== 'none' && s.display !== 'none' && s.visibility === 'visible' && Number(s.opacity) > 0
    && alpha(s.borderTopColor) > 0 && !flat(s.transform) && !(s.scale !== 'none' && s.scale.split(' ').some(v => parseFloat(v) === 0));
  return {
    labels: inputs.map(i => { const l = i.nextElementSibling, s = getComputedStyle(l, '::before'); return { checked: i.checked, mark: seen(l, s) ? parseFloat(s.borderTopWidth) : 0, top: Math.round(l.getBoundingClientRect().top) }; }),
    boxes: [...inputs.map(i => box(i.nextElementSibling)), ...[...document.querySelectorAll('.pcard')].map(box)].join(';'),
    radios: group ? group.querySelectorAll('input[type="radio"]').length : 0,
    others: group ? [...group.querySelectorAll('*')].filter(e => !own.has(e)).map(e => e.tagName.toLowerCase()) : [],
  };
})()`;

export async function billingCheck(page, open, tag, fail, measured) {
  await guard('billing', fail, async () => {
    await open(320);
    for (const on of [false, true]) {
      await forced(page, on);
      await page.evaluate(`document.querySelector('.bill input[value="m"]').click()`);
      const monthly = await page.evaluate(BILLING);
      await page.evaluate(`document.querySelector('.bill input[value="y"]').click()`);
      const yearly = await page.evaluate(BILLING);
      const where = on ? 'with forced colours' : 'with forced colours off';
      measured.push({ ...tag, check: 'billing', forced: on, monthly: monthly.labels, yearly: yearly.labels, radios: monthly.radios, others: monthly.others });
      for (const r of [monthly, yearly]) {
        const chosen = r.labels.find(l => l.checked), other = r.labels.find(l => !l.checked);
        if (r.labels.length !== 2 || !chosen || !other || !(other.mark >= 1 && chosen.mark - other.mark >= 2)) fail('billing', `${where}, the chosen billing period differs from the other by no mark (${r.labels.map(l => l.mark + 'px').join(' and ')})`);
        if (r.labels.length === 2 && r.labels[0].top !== r.labels[1].top) fail('billing', `${where}, the two billing labels are on two rows at 320 px`);
      }
      if (monthly.boxes !== yearly.boxes) fail('billing', `${where}, changing the billing period moves a label or a plan card`);
      if (monthly.radios !== 2 || monthly.others.length) fail('billing', `the billing radio group holds ${monthly.radios} radios and ${monthly.others.length} other element(s) (${reportField(monthly.others.slice(0, 4).join(' '))}), not two radios, their labels and nothing else`);
    }
    await forced(page, false);
  });
}

// The footer's columns, its words that a line break cuts in two, how far the page reaches past the screen, and every text line of the page (to see that a rule changed none).
const LAYOUT = `(() => {
  const footer = document.querySelector('.site-footer'), grid = footer.querySelector('.fgroups');
  const cut = [], words = new Intl.Segmenter(document.documentElement.lang, { granularity: 'word' });
  const walk = document.createTreeWalker(footer, NodeFilter.SHOW_TEXT);
  let read = 0;
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    for (const s of words.segment(node.data)) {
      if (!s.isWordLike) continue;
      const range = document.createRange();
      range.setStart(node, s.index); range.setEnd(node, s.index + s.segment.length);
      const tops = new Set([...range.getClientRects()].filter(r => r.width > 0).map(r => Math.round(r.top)));
      read++;
      if (tops.size > 1) cut.push(s.segment);
    }
  }
  return { cut, read, columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length, reach: document.documentElement.scrollWidth - document.documentElement.clientWidth };
})()`;
const LINES = `(() => { const out = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); for (let n = walk.nextNode(); n; n = walk.nextNode()) { const r = document.createRange(); r.selectNodeContents(n); for (const b of r.getClientRects()) out.push(Math.round(b.left) + ':' + Math.round(b.top) + ':' + Math.round(b.width)); } return out.join(); })()`;

export async function largeTextCheck(page, open, tag, fail, measured) {
  await guard('large-text', fail, async () => {
    await open(320);
    await page.evaluate('document.fonts.ready.then(() => true)');
    for (const width of [320, 360]) {
      for (const percent of [100, 200]) {
        await page.setViewport(width, 800);
        await page.evaluate(`document.documentElement.style.setProperty('font-size', '${percent}%', 'important')`);
        await pause(50);
        const want = percent === 100 ? 2 : 1, at = `at ${width} px and ${percent}% text`;
        const plain = await page.evaluate(LAYOUT);
        // Fonts differ between machines, so the same must hold with every footer column a little narrower: 2 px at 100% text (a scrollbar already takes some), 4 at 200%.
        await page.evaluate(`(() => { const g = document.querySelector('.site-footer .fgroups'); g.style.width = g.getBoundingClientRect().width - ${(percent === 100 ? 2 : 4) * want} + 'px'; })()`);
        const narrow = await page.evaluate(LAYOUT);
        await page.evaluate(`document.querySelector('.site-footer .fgroups').style.width = ''`);
        measured.push({ ...tag, check: 'large-text', width, percent, columns: plain.columns, words: plain.read, cut: [...plain.cut, ...narrow.cut], reach: plain.reach });
        for (const [m, how] of [[plain, ''], [narrow, ', columns narrowed']]) {
          if (m.columns !== want) fail('large-text', `${at}${how}, the footer has ${m.columns} column(s), not ${want}`);
          if (m.cut.length) fail('large-text', `${at}${how}, a footer word is cut in two: ${reportField(m.cut.slice(0, 3).join(' '))}`);
          if (!m.read) fail('large-text', `${at}, no footer word was read`);
        }
        if (percent === 200 && plain.reach > 0) fail('large-text', `${at}, the page is ${plain.reach} px wider than the screen`);
      }
    }
    // Between the two phone widths and the desktop, on one page in each language: two columns below 640 px, three from 640, five from 1024.
    if (tag.page === 'index.html' || tag.page === 'th/index.html') {
      await page.evaluate(`document.documentElement.style.removeProperty('font-size')`);
      for (const [width, want] of [[480, 2], [600, 2], [639, 2], [640, 3], [1024, 5]]) {
        await page.setViewport(width, 800);
        await pause(50);
        const { columns } = await page.evaluate(LAYOUT);
        measured.push({ ...tag, check: 'large-text', step: 'columns', width, columns });
        if (columns !== want) fail('large-text', `at ${width} px and 100% text, the footer has ${columns} column(s), not ${want}`);
      }
    }
    // The rule that lets an overlong word break changes no line at 100% text.
    for (const width of [320, 1280]) {
      await page.setViewport(width, 800);
      await page.evaluate(`document.documentElement.style.removeProperty('font-size')`);
      await pause(50);
      // Both readings in one evaluate, so nothing the page does later (the status line's answer) can come between them.
      const changed = await page.evaluate(`(() => { const main = document.querySelector('main'), withRule = ${LINES}; main.style.overflowWrap = 'normal'; const without = ${LINES}; main.style.overflowWrap = ''; return withRule !== without; })()`);
      if (changed) fail('large-text', `at ${width} px and 100% text, letting a long word break changes a line of the page`);
    }
  });
}
