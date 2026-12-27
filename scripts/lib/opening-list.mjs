// The opening list: sentences that wait for the service's opening are marked where they stand, and
// legal/opening-list.json keeps one row for each. Node built-ins only. The rule finds MARKS and ROWS;
// it never finds a sentence that should have been marked, so an unmarked sentence passes silently.
// Its limit, stated here because the gate's list of record points at this file.
//
// Two forms. A MARK is a line of an HTML comment in a Markdown source: `<!-- at-opening: <id> -->`,
// the id in small letters, digits and hyphens. A reader of the page never sees it (the page renderer
// drops comments before any text is cut). A Markdown row has `file`, `id`, `now` and `atOpening`; its
// mark stands in the file it names, in the block of text between blank lines that `now` begins in, or in the block
// before it. A LANGUAGE row (a `web-src/i18n/*.json` file) has no mark: it names the file and the dotted
// `key` of the string, and `now` must stand in that string. A Markdown row may not carry a key, and a
// language row must.
//
// `openedOn` is null until the service opens. While it is null the rule passes and reports how many
// sentences wait. Once it holds a date, every mark left in the tree, and every language string that is not
// its `atOpening`, is a failure. A row and its mark taken out together leave the sentence unread.

export const LIST_FILE = 'legal/opening-list.json';
const SCHEMA = 1;
const ID_RE = /^[a-z0-9][a-z0-9-]*$/;
const TOP_KEYS = new Set(['schema', 'openedOn', 'sentences']);
const ROW_KEYS = new Set(['id', 'file', 'now', 'atOpening', 'key']);
const I18N_RE = /^web-src\/i18n\/[^/]+\.json$/;
const COMMENT_OPEN = '<!--';
const COMMENT_CLOSE_RE = /--!?>/;
const LOOSE_WORD_RE = /at[-_ ]?opening/i;
const GOOD_MARK_RE = /^<!-- at-opening: ([a-z0-9][a-z0-9-]*) -->$/;
const CUT = 120;
const MIN_NOW = 15;

// The text a reader sees: each line's leading quote markers and surrounding white space dropped, runs of white space folded.
export function foldText(text) {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map(line => line.replace(/^\s*(?:>\s*)+/, ''))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// A message prints a file's text as one short JSON string: a line break or a control character cannot start a line of its own.
const shown = s => JSON.stringify(String(s).slice(0, CUT));

function isRealDate(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Every comment that carries the fixed words in any form, with its position. { pos, raw, good, id }.
// A comment ends at its first `-->` or `--!>`, or at the end of its line when it never closes.
export function marksIn(text) {
  const out = [];
  let at = text.indexOf(COMMENT_OPEN);
  while (at >= 0) {
    const rest = text.slice(at);
    const close = COMMENT_CLOSE_RE.exec(rest);
    const raw = close ? rest.slice(0, close.index + close[0].length) : rest.split('\n')[0];
    if (LOOSE_WORD_RE.test(raw)) {
      const m = GOOD_MARK_RE.exec(raw);
      out.push(m ? { pos: at, raw, id: m[1] } : { pos: at, raw, malformed: true });
    }
    at = text.indexOf(COMMENT_OPEN, at + COMMENT_OPEN.length);
  }
  return out;
}

// The block of text a mark stands in, and the block before it: blocks are split by blank lines.
function blocksAround(text, pos) {
  const starts = [];
  const re = /\n\s*\n/g;
  let last = 0, m;
  while ((m = re.exec(text))) { starts.push([last, m.index]); last = m.index + m[0].length; }
  starts.push([last, text.length]);
  const i = starts.findIndex(([s, e]) => pos >= s && pos <= e);
  const cur = i < 0 ? '' : text.slice(starts[i][0], starts[i][1]);
  const prev = i > 0 ? text.slice(starts[i - 1][0], starts[i - 1][1]) : '';
  return { cur, prev };
}

// The dotted key's string, or null: own keys only, every level.
function stringAt(obj, key) {
  let node = obj;
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object' || Array.isArray(node) || !Object.hasOwn(node, part)) return null; // own keys only
    node = node[part];
  }
  return typeof node === 'string' ? node : null;
}

// problems: [{ file, msg }] for the gate's failure list. waiting: how many sentences the list holds while the service is not open.
// listText: the text of legal/opening-list.json, or null when it is missing. markdown: { path: text } for every tracked .md file.
// json: { path: text } for every tracked web-src/i18n/*.json file.
export function openingProblems({ listText, markdown, json = {} }) {
  const problems = [];
  const bad = (file, msg) => problems.push({ file, msg });
  const has = (map, p) => typeof p === 'string' && Object.hasOwn(map, p);
  const paths = Object.keys(markdown).sort();

  // 1. The marks, wherever they stand.
  const found = new Map(); // id -> [{ file, pos, raw }]
  for (const path of paths) {
    for (const mk of marksIn(markdown[path])) {
      if (mk.malformed) { bad(path, `a malformed opening mark (${shown(mk.raw)}): the form is <!-- at-opening: <id> --> with small letters, digits and hyphens in the id`); continue; }
      if (!found.has(mk.id)) found.set(mk.id, []);
      found.get(mk.id).push({ file: path, pos: mk.pos, raw: mk.raw });
    }
  }

  if (listText === null) {
    for (const [id, where] of found) for (const w of where) bad(w.file, `opening mark ${id} has no row in ${LIST_FILE} (the list is missing)`);
    return { problems, waiting: 0 };
  }

  // 2. The list itself.
  let list;
  try { list = JSON.parse(listText.charCodeAt(0) === 0xfeff ? listText.slice(1) : listText); }
  catch (e) { bad(LIST_FILE, `is not valid JSON (${shown(e.message)})`); return { problems, waiting: 0 }; }
  if (list === null || typeof list !== 'object' || Array.isArray(list)) { bad(LIST_FILE, 'must be a JSON object'); return { problems, waiting: 0 }; }
  for (const k of Object.keys(list)) if (!TOP_KEYS.has(k)) bad(LIST_FILE, `unknown key ${shown(k)}`);
  if (list.schema !== SCHEMA) bad(LIST_FILE, `schema must be ${SCHEMA}`);
  const opened = list.openedOn;
  if (opened !== null && !(typeof opened === 'string' && isRealDate(opened))) bad(LIST_FILE, 'openedOn must be null or a real YYYY-MM-DD date');
  if (!Array.isArray(list.sentences)) { bad(LIST_FILE, 'sentences must be an array'); return { problems, waiting: 0 }; }

  const jsonParsed = new Map();
  const parsedJson = path => {
    if (!jsonParsed.has(path)) {
      try { jsonParsed.set(path, JSON.parse(json[path].charCodeAt(0) === 0xfeff ? json[path].slice(1) : json[path])); }
      catch { jsonParsed.set(path, undefined); }
    }
    return jsonParsed.get(path);
  };

  const seen = new Set();
  const rows = new Map(); // id -> row
  list.sentences.forEach((row, i) => {
    if (row === null || typeof row !== 'object' || Array.isArray(row)) { bad(LIST_FILE, `sentences[${i}] must be an object`); return; }
    for (const k of Object.keys(row)) if (!ROW_KEYS.has(k)) bad(LIST_FILE, `sentences[${i}] has an unknown key ${shown(k)}`);
    if (typeof row.id !== 'string' || !ID_RE.test(row.id)) { bad(LIST_FILE, `sentences[${i}] has a bad id`); return; }
    if (seen.has(row.id)) bad(LIST_FILE, `id ${row.id} occurs twice`);
    seen.add(row.id);
    rows.set(row.id, row);
    const isI18n = typeof row.file === 'string' && I18N_RE.test(row.file);
    if (typeof row.file !== 'string' || !(has(markdown, row.file) || has(json, row.file))) { bad(LIST_FILE, `${row.id}: the file ${shown(row.file)} is not a tracked Markdown or language file`); return; }
    if (typeof row.now !== 'string' || typeof row.atOpening !== 'string') { bad(LIST_FILE, `${row.id}: now and atOpening must be strings`); return; }
    if (row.now.trim() === '' || row.atOpening.trim() === '') { bad(LIST_FILE, `${row.id}: now and atOpening must not be empty`); return; }
    if (foldText(row.now) === foldText(row.atOpening)) { bad(LIST_FILE, `${row.id}: atOpening is the same as now, so nothing changes at the opening`); return; }
    if (foldText(row.now).length < MIN_NOW) { bad(LIST_FILE, `${row.id}: now folds to fewer than ${MIN_NOW} characters, too short to find its place`); return; }
    if ('key' in row) {
      if (!isI18n || !has(json, row.file)) { bad(LIST_FILE, `${row.id}: a key needs a tracked web-src/i18n/*.json file, and ${shown(row.file)} is not one`); return; }
      if (typeof row.key !== 'string' || row.key === '') { bad(LIST_FILE, `${row.id}: key must be a dotted path`); return; }
      const data = parsedJson(row.file);
      if (data === undefined) { bad(row.file, 'is not valid JSON, so its key cannot be read'); return; }
      const s = stringAt(data, row.key);
      if (s === null) { bad(LIST_FILE, `${row.id}: the key ${shown(row.key)} does not lead to a string in ${row.file}`); return; }
      if (opened === null && !foldText(s).includes(foldText(row.now))) bad(LIST_FILE, `${row.id}: the string at ${shown(row.key)} in ${row.file} does not hold now word for word`);
      return;
    }
    if (isI18n) { bad(LIST_FILE, `${row.id}: a row in ${row.file} needs a key`); return; }
    if (!has(markdown, row.file)) { bad(LIST_FILE, `${row.id}: the file ${shown(row.file)} is not a tracked Markdown file`); return; }
    if (opened === null && !foldText(markdown[row.file]).includes(foldText(row.now))) bad(LIST_FILE, `${row.id}: the sentence "now" does not stand word for word in ${row.file}`);
  });

  // 3. Marks and rows, one to one, in the file each names. A language row has no mark.
  for (const [id, where] of found) {
    if (where.length > 1) for (const w of where) bad(w.file, `opening mark ${id} occurs ${where.length} times`);
    const row = rows.get(id);
    if (!row) { for (const w of where) bad(w.file, `opening mark ${id} has no row in ${LIST_FILE}`); continue; }
    if ('key' in row) { for (const w of where) bad(w.file, `opening mark ${id} is here, but its row names a key and needs no mark`); continue; }
    for (const w of where) {
      if (w.file !== row.file) { bad(w.file, `opening mark ${id} is in this file, but its row names ${row.file}`); continue; }
      const { cur, prev } = blocksAround(markdown[w.file], w.pos);
      const now = foldText(row.now);
      if (!foldText(cur).includes(now) && !foldText(prev).includes(now)) bad(w.file, `opening mark ${id}: now does not begin in the block of text it stands in, or in the block before`);
    }
  }
  for (const [id, row] of rows) {
    if ('key' in row) continue;
    if ((found.get(id) ?? []).length === 0) bad(LIST_FILE, `${id} has no mark in ${row.file}`);
  }

  // 4. Once the service is open, nothing may still wait.
  if (opened !== null) {
    for (const [id, row] of rows) {
      if ('key' in row) {
        const s = stringAt(parsedJson(row.file) ?? {}, row.key);
        if (s === null) { bad(row.file, `${id}: ${shown(row.key)} does not lead to a string after the opening`); continue; }
        if (foldText(s) !== foldText(row.atOpening)) bad(row.file, `${id}: ${shown(row.key)} must hold the words it goes back to after the opening: ${shown(row.atOpening)}`);
        continue;
      }
      if ((found.get(id) ?? []).length > 0) bad(row.file, `opening mark ${id} is still here after the opening; it goes back to: ${shown(row.atOpening)}`);
    }
    for (const [id, where] of found) if (!rows.has(id)) for (const w of where) bad(w.file, `opening mark ${id} is still here after the opening`);
  }

  return { problems, waiting: opened === null ? list.sentences.length : 0 };
}
