// Witness for the deadline rule: every outbound call and every child-process wait in a tracked script carries a
// deadline set in code (the house deadline rule: a deadline set in code, never the library default).
// Node: fetch needs a signal; execSync, execFileSync and spawnSync need a timeout; an async child (spawn, exec, execFile)
// needs a timeout or a kill timer named in EXEMPT. PowerShell: Invoke-RestMethod and Invoke-WebRequest need -TimeoutSec, and so do
// their Windows PowerShell 5.1 aliases irm, iwr, curl and wget (5.1 defines curl and wget as aliases of Invoke-WebRequest, and an alias
// wins over a program of the same name). A name is a call only at a COMMAND position: the start of a statement or pipeline element,
// after the operators & and . (dot), after = or (, after a block's { (not ${ or @{), or after the words return, throw and exit, which take a
// pipeline in 5.1 (checked with the 5.1 parser: the word after them is a command). A name after a command or a parameter (Get-Alias curl)
// is an argument. A deadline is -TimeoutSec in the same element as its call. An element ends at a line break not continued by a backtick,
// and at ; or | outside ( ), { } and @{ } (so a ; inside a hashtable or a script block does not split it). A second request's deadline does
// not clear the first. A module qualifier (Microsoft.PowerShell.Utility\irm) is part of the same name.
// PowerShell limits, stated: a command name quoted or built at run time (& 'irm', & $cmd) is not read; break and continue take a label, not a
// pipeline, so the word after them is not read; a splatted deadline (irm @p, with -TimeoutSec inside @p) is a false red; a line break inside
// a multi-line argument ends the element, so a deadline on a later line of that argument is a false red; a name as a hashtable value
// (@{ a = curl }) is read as a call, since its value runs.
// READ: .mjs/.js/.cjs files (fetch; execSync, execFileSync, spawnSync; spawn, exec, execFile), .ps1 files (Invoke-RestMethod,
// Invoke-WebRequest and the aliases above), and the command of a workflow run line (a node --test at a command position). NOT READ: Python (subprocess), curl and
// other shell inside workflow steps, curl.exe and wget.exe run by name (native programs, not the alias), and every other language. The known sites outside the read set carry their deadlines in place:
// tools/step-zero/test_measure.py (subprocess.run, timeout=60) and .github/workflows/publish-npm.yml, publish-pypi.yml (curl --max-time 60).
// NOT READ, so a pass is not read as more than this: a quoted YAML run scalar (`run: "node --test x"`); quotes when a line is split at && || ;
// (a false red only); a command behind a prefix (`VAR=1 node`, `env`, `timeout`, `xvfb-run`); and inside maskCode, a nested template brace and a
// regex literal holding a backtick.
// Workflows: a node --test line needs --test-timeout. Per input, never in aggregate: each kind is proven by an inline
// fixture the scanner must flag and one it must pass, and the real tree must hold at least one call of each kind.
// Run: node --test scripts/deadlines.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GIT_TIMEOUT_MS = 30_000;

// This file is the witness: its fixtures are strings and its patterns are text, so it is read by its own fixture test, not by the tree scan.
const EXCLUDED = new Map([
  ['scripts/deadlines.test.mjs', 'the witness itself: its fixtures are strings and its patterns are text; the fixture test below proves each kind'],
]);

// Exemptions. Each names the file, a substring of the line, the reason, and proof: text that must still be in the file, so a stale entry fails.
const EXEMPT = [
  { file: 'scripts/front-door-links.test.mjs', match: 'return fetch(u, o);', proof: 'const counting = (u, o) => { calls++; return fetch(u, o); };',
    reason: 'a canon copy (TheColliery/.github): a counting wrapper that forwards the engine\'s own options; scripts/lib/front-door-links.mjs passes a signal on every fetch, and that file is read' },
  { file: 'scripts/lib/legal-render.mjs', match: "fetch('/status.json'", proof: "fetch('/status.json', { cache: 'no-store' })",
    reason: 'runs in the reader\'s browser inside the served page script (a string); item 6 binds CLI scripts, gates and release tooling, not a served page' },
  { file: 'scripts/rendered-check.test.mjs', match: "fetch('/', { method: 'HEAD' })", proof: "page.evaluate(`(async () => { const h = await fetch('/', { method: 'HEAD' })",
    reason: 'runs in the headless page through page.evaluate (a string); the page is local and the browser has its own clock' },
  { file: 'scripts/domain-seams.test.mjs', match: 'fetch() { const r = new Response', proof: 'export default { fetch() { const r = new Response',
    reason: 'a fixture source string handed to the domain-seam checker; it is never run' },
  { file: 'worker/index.mjs', match: 'env.ASSETS.fetch(', proof: 'return env.ASSETS.fetch(request);',
    reason: 'a Workers binding called in-process; member calls are not the global fetch (the lookbehind in the scanner skips them)' },
  { file: 'scripts/worker-routes.test.mjs', match: 'worker.default.fetch(', proof: 'await worker.default.fetch(new Request(',
    reason: 'the Worker called in-process by the test; a member call, not the global fetch' },
  { file: 'scripts/worker-headers.test.mjs', match: 'worker.fetch(', proof: 'await worker.fetch(request, env);',
    reason: 'the Worker called in-process by the test; a member call, not the global fetch' },
  { file: 'scripts/worker-status.test.mjs', match: 'worker.fetch(', proof: "await worker.fetch(new Request('https://kolwen.com/status.json'), env);",
    reason: 'the Worker called in-process by the test; a member call, not the global fetch' },
  { file: 'scripts/worker-monitor.test.mjs', match: 'worker.fetch(', proof: 'const res = await worker.fetch(req, env);',
    reason: 'the Worker called in-process by the test; a member call, not the global fetch' },
  { file: 'scripts/font-coverage.test.mjs', match: 'return spawnSync(process.execPath, args, options);', proof: 'return spawnSync(process.execPath, args, options);',
    reason: 'forwards its caller\'s options; the callers at lines 30, 318 and 483 pass timeout (each names it)' },
  { file: 'scripts/availability-log.test.mjs', match: 'spawn(process.execPath, [`--max-old-space-size=${HEAP_MB}`', proof: "const kill = setTimeout(() => child.kill('SIGKILL'), KILL_MS);",
    reason: 'async child with a SIGKILL timer in the same function' },
  { file: 'scripts/lib/browser.mjs', match: 'const child = spawn(binary, args', proof: 'c.killer = setTimeout(() => { if (!c.exited) child.kill(); }, lifetimeMs);',
    reason: 'async browser child with a kill timer in the same function (lifetimeMs)' },
  { file: 'scripts/lib/wsl-route.mjs', match: 'const child = spawn(systemWslExe(env)', proof: 'String(port), String(lifetimeS)]',
    reason: 'the distro script bounds its own life: it is passed lifetimeS and runs `timeout -k 5 "$LIFETIME"` (scripts/wsl/browser-run.sh line 64, checked 2026-11-30); the caller also kills the child' },
];

// The mask keeps every newline and blanks the text of comments, strings and template literals, so a call is matched only in code.
// A quote ends at its line's end, so a regex literal holding a quote cannot blank the rest of the file.
export function maskCode(src) {
  const n = src.length;
  const blank = s => s.replace(/[^\n]/g, ' ');
  let out = '';
  let i = 0;
  while (i < n) {
    const c = src[i];
    const d = src[i + 1];
    if (c === '/' && d === '/') {
      const e = src.indexOf('\n', i);
      const end = e < 0 ? n : e;
      out += blank(src.slice(i, end));
      i = end;
    } else if (c === '/' && d === '*') {
      const e = src.indexOf('*/', i + 2);
      const end = e < 0 ? n : e + 2;
      out += blank(src.slice(i, end));
      i = end;
    } else if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      const end = Math.min(j + 1, n);
      out += blank(src.slice(i, end));
      i = end;
    } else if (c === '`') {
      // Literal template text is blanked; each ${...} is code, masked recursively, so a call inside it is seen.
      let j = i + 1;
      let lit = '';
      let piece = '`';
      while (j < n && src[j] !== '`') {
        if (src[j] === '\\') { lit += '  '; j += 2; } else if (src[j] === '$' && src[j + 1] === '{') {
          let depth = 1;
          let k = j + 2;
          while (k < n && depth > 0) { if (src[k] === '{') depth += 1; else if (src[k] === '}') depth -= 1; k += 1; }
          const closed = depth === 0;
          piece += blank(lit) + '${' + maskCode(src.slice(j + 2, closed ? k - 1 : k)) + (closed ? '}' : '');
          lit = '';
          j = k;
        } else { lit += src[j] === '\n' ? '\n' : ' '; j += 1; }
      }
      piece += blank(lit);
      const closed = j < n;
      out += closed ? piece + '`' : piece;
      i = closed ? j + 1 : n;
    } else {
      out += c;
      i += 1;
    }
  }
  return out;
}

// The text from the opening parenthesis to its match, in masked code.
function argSpan(masked, open) {
  let depth = 0;
  for (let i = open; i < masked.length; i += 1) {
    if (masked[i] === '(') depth += 1;
    else if (masked[i] === ')') {
      depth -= 1;
      if (depth === 0) return masked.slice(open, i + 1);
    }
  }
  return masked.slice(open);
}

const lineOf = (src, index) => src.slice(0, index).split('\n').length;
const lineTextAt = (src, index) => {
  const start = src.lastIndexOf('\n', index - 1) + 1;
  const e = src.indexOf('\n', index);
  return src.slice(start, e < 0 ? src.length : e).trim();
};

// The top-level arguments of a masked call: the text between its outer parentheses, split at commas at depth 0.
function callArgs(span) {
  const args = [];
  let depth = 0;
  let cur = '';
  for (const ch of span.slice(1, span.endsWith(')') ? -1 : undefined)) {
    if ('([{'.includes(ch)) depth += 1;
    else if (')]}'.includes(ch)) depth -= 1;
    if (ch === ',' && depth === 0) { args.push(cur); cur = ''; } else cur += ch;
  }
  args.push(cur);
  return args;
}

// The option keys of an object-literal argument at its top level only: nested groups are removed, so a key inside a payload does not count.
function topLevelOf(arg) {
  const s = arg.trim().replace(/^\{/, '').replace(/\}$/, '');
  let out = '';
  let depth = 0;
  for (const ch of s) {
    if ('([{'.includes(ch)) { depth += 1; continue; }
    if (')]}'.includes(ch)) { depth = Math.max(0, depth - 1); continue; }
    if (depth === 0) out += ch;
  }
  return out;
}

// True when the call passes an object-literal option named `key` (signal, or timeout with a value that is not a literal 0: Node reads 0 as no clock).
function hasOption(span, key) {
  const keyText = key === 'signal'
    ? /(^|[,\s])signal\s*(?:[,:]|$)/
    : /(^|[,\s])timeout\s*(?:,|$|:(?!\s*0\s*(?:,|$)))/;
  return callArgs(span).some(a => a.trim().startsWith('{') && keyText.test(topLevelOf(a)));
}

const NODE_KINDS = [
  { kind: 'fetch', re: /(?<![\w$.])fetch\s*\(/g, ok: span => hasOption(span, 'signal') },
  { kind: 'exec', re: /(?<![\w$.])(?:execSync|execFileSync|spawnSync)\s*\(/g, ok: span => hasOption(span, 'timeout') },
  { kind: 'spawn', re: /(?<![\w$.])(?:spawn|execFile|exec)\s*\(/g, ok: span => hasOption(span, 'timeout') },
];

// Every call of a node kind in one file, with ok = whether its argument span carries the deadline.
export function scanNode(file, src) {
  const masked = maskCode(src);
  const calls = [];
  for (const k of NODE_KINDS) {
    for (const m of masked.matchAll(k.re)) {
      const span = argSpan(masked, m.index + m[0].length - 1);
      calls.push({ file, line: lineOf(src, m.index), kind: k.kind, text: lineTextAt(src, m.index), ok: k.ok(span) });
    }
  }
  return calls;
}

// PowerShell masking (kw290f, class mmm): a string literal or a comment is text, so its words are blanked and every line number is kept.
// A $( ) subexpression inside a double-quoted string is code, so it stays. Here-strings and block comments are text too.
export function maskPs(src) {
  let out = '';
  const stack = [{ m: 'code' }];
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    const nx = src[i + 1];
    const t = stack[stack.length - 1];
    const blank = c => (c === '\n' || c === '\r' || c === undefined ? (c ?? ' ') : ' ');
    if (t.m === 'cmt') { if (ch === '\n') { stack.pop(); out += ch; } else out += ' '; continue; }
    if (t.m === 'blk') { if (ch === '#' && nx === '>') { stack.pop(); out += '  '; i += 1; } else out += blank(ch); continue; }
    if (t.m === 'hs') {
      // kw290i (class ooo): a double-quoted here-string evaluates $( ) like a one-line double-quoted string, so $( opens code here too.
      if (t.q === '"' && ch === '$' && nx === '(') { stack.push({ m: 'code', sub: true, depth: 0 }); out += '$('; i += 1; continue; }
      if (ch === t.q && nx === '@' && (i === 0 || src[i - 1] === '\n')) { stack.pop(); out += '  '; i += 1; } else out += blank(ch);
      continue;
    }
    if (t.m === 'sq') {
      if (ch === "'" && nx === "'") { out += ' ' + blank(nx); i += 1; continue; }
      if (ch === "'") { stack.pop(); out += ' '; continue; }
      out += blank(ch); continue;
    }
    if (t.m === 'dq') {
      if (ch === '`') { out += ' ' + blank(nx); i += 1; continue; }
      if (ch === '"' && nx === '"') { out += ' ' + blank(nx); i += 1; continue; }
      if (ch === '"') { stack.pop(); out += ' '; continue; }
      if (ch === '$' && nx === '(') { stack.push({ m: 'code', sub: true, depth: 0 }); out += '$('; i += 1; continue; }
      out += blank(ch); continue;
    }
    // code
    if (ch === '@' && (nx === "'" || nx === '"') && (src[i + 2] === '\r' || src[i + 2] === '\n')) { stack.push({ m: 'hs', q: nx }); out += '  '; i += 1; continue; }
    if (ch === '<' && nx === '#') { stack.push({ m: 'blk' }); out += '  '; i += 1; continue; }
    if (ch === "'") { stack.push({ m: 'sq' }); out += ' '; continue; }
    if (ch === '"') { stack.push({ m: 'dq' }); out += ' '; continue; }
    if (ch === '#') { stack.push({ m: 'cmt' }); out += ' '; continue; }
    if (t.sub && ch === '(') { t.depth += 1; out += ch; continue; }
    if (t.sub && ch === ')') { if (t.depth === 0) { stack.pop(); out += ' '; continue; } t.depth -= 1; out += ch; continue; }
    out += ch;
  }
  return out;
}

// A PowerShell command name that is one of the two cmdlets or one of their 5.1 aliases (see the header). The lookbehind keeps out a
// variable ($irm), a switch (-irm), a dotted or native name (curl.exe), and a definition (function irm); the optional qualifier
// (Microsoft.PowerShell.Utility\) is part of the same command.
// A call is a name at a COMMAND position: the start of a statement or pipeline element, or right after the call operators & and .,
// after = (an assignment), after ( or a block's {, or after return, throw or exit (each takes a pipeline; checked with the 5.1 parser).
// A ${ or @{ opens a variable or a hashtable, not a block, so a name there is not read.
// The lookahead keeps out a key (curl = 1) and a longer word (curl.exe). A name after a command or a parameter (Get-Alias curl) is an argument.
const PS_CALL = /(?:^\s*|&\s*|(?:^|\s)\.\s+|=\s*|\(\s*|(?<![$@])\{\s*|(?<![\w$.\-])(?:return|throw|exit)\s+)((?:[\w.]+\\)?)(Invoke-RestMethod|Invoke-WebRequest|irm|iwr|curl|wget)(?![\w.\-])(?!\s*=(?!=))/gi;

// The statements and pipeline elements of masked code. An unescaped line break always ends one; a ; or a | ends one only outside ( ), { } and
// @{ } (depth zero), so a ; inside a call's own hashtable or script block does not split it. A deadline is judged within its own element,
// so a second request's -TimeoutSec does not clear the first. A backtick at a line end continues the element.
function psElements(masked) {
  const out = [];
  let start = 0;
  let depth = 0;
  for (let i = 0; i < masked.length; i += 1) {
    const ch = masked[i];
    if (ch === '(' || ch === '{') depth += 1;
    else if ((ch === ')' || ch === '}') && depth > 0) depth -= 1;
    const lineBreak = ch === '\n' && masked[i - 1] !== '`' && !(masked[i - 1] === '\r' && masked[i - 2] === '`');
    const separator = depth === 0 && (ch === ';' || ch === '|');
    if (separator || lineBreak) { out.push({ start, text: masked.slice(start, i) }); start = i + 1; }
  }
  out.push({ start, text: masked.slice(start) });
  return out;
}

// Every call of those names in one .ps1 file. Comments, quoted text and variables are not calls, and a deadline is -TimeoutSec in the same element.
// The call's line is read from the masked code, which keeps every line break, so a word inside a string never counts as either.
export function scanPs(file, src) {
  const raw = src.split(/\r?\n/);
  const masked = maskPs(src);
  const calls = [];
  for (const el of psElements(masked)) {
    const ok = /-TimeoutSec\b/i.test(el.text);
    for (const m of el.text.matchAll(PS_CALL)) {
      const nameAt = el.start + m.index + m[0].length - m[2].length;
      const line = (masked.slice(0, nameAt).match(/\n/g) || []).length + 1;
      calls.push({ file, line, kind: 'ps', text: raw[line - 1].trim(), ok });
    }
  }
  return calls;
}

// A shell comment ends the command text: a # that starts a word, outside quotes, cuts the rest of the segment.
function stripComment(s) {
  let quote = null;
  for (let i = 0; i < s.length; i += 1) {
    const ch = s[i];
    if (quote) { if (ch === quote) quote = null; } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#' && (i === 0 || /\s/.test(s[i - 1]))) return s.slice(0, i);
  }
  return s;
}

// Every node --test line in one workflow file.
// A node --test is read at a command position only: the command of a run line (after run:), or a line that starts with node. A word
// inside a quoted argument (a sed pattern, an echo) is data, not a run. Each segment split at && || ; is one command.
export function scanYml(file, src) {
  const calls = [];
  src.split(/\r?\n/).forEach((raw, idx) => {
    const t = raw.trim();
    if (t.startsWith('#')) return;
    const cmd = /^(?:-\s*)?run:\s*(.*)$/.exec(t)?.[1] ?? t;
    for (const seg of cmd.split(/&&|\|\||;/)) {
      const s = stripComment(seg).trim();
      if (!/^node\b/.test(s) || !/(^|\s)--test(\s|$)/.test(s)) continue;
      calls.push({ file, line: idx + 1, kind: 'yml', text: t, ok: /--test-timeout=\d+/.test(s) });
    }
  });
  return calls;
}

const trackedFiles = () => execFileSync('git', ['ls-files'], { cwd: ROOT, encoding: 'utf8', timeout: GIT_TIMEOUT_MS })
  .split('\n').filter(Boolean);

// Every call in the real tree, scanned by its family.
function treeCalls() {
  const calls = [];
  for (const f of trackedFiles()) {
    if (EXCLUDED.has(f)) continue;
    if (/\.(?:mjs|js|cjs)$/.test(f)) calls.push(...scanNode(f, readFileSync(join(ROOT, f), 'utf8')));
    else if (/\.ps1$/.test(f)) calls.push(...scanPs(f, readFileSync(join(ROOT, f), 'utf8')));
    else if (/^\.github\/workflows\/[^/]+\.ya?ml$/.test(f)) calls.push(...scanYml(f, readFileSync(join(ROOT, f), 'utf8')));
  }
  return calls;
}

const exemptionFor = c => EXEMPT.find(e => e.file === c.file && c.text.includes(e.match));

test('the witness flags each kind on a red fixture and passes the same kind written with its deadline', () => {
  assert.equal(scanNode('f.mjs', 'const r = await fetch(url);').filter(c => !c.ok).length, 1, 'fetch with no signal');
  assert.equal(scanNode('f.mjs', 'await fetch(url, { signal: AbortSignal.timeout(5) });').filter(c => !c.ok).length, 0, 'fetch with a signal');
  assert.equal(scanNode('f.mjs', "execSync('git ls-files');").filter(c => !c.ok).length, 1, 'execSync with no timeout');
  assert.equal(scanNode('f.mjs', "execSync('git ls-files', { timeout: 5 });").filter(c => !c.ok).length, 0, 'execSync with a timeout');
  assert.equal(scanNode('f.mjs', "spawnSync('x', []);").filter(c => !c.ok).length, 1, 'spawnSync with no timeout');
  assert.equal(scanNode('f.mjs', "spawn('x', []);").filter(c => !c.ok).length, 1, 'async spawn with no timeout');
  assert.equal(scanNode('f.mjs', "spawn('x', [], { timeout: 5 });").filter(c => !c.ok).length, 0, 'async spawn with a timeout');
  assert.equal(scanNode('f.mjs', 'const s = "fetch(url)";').length, 0, 'a call written inside a string is not a call');
  assert.equal(scanNode('f.mjs', '// fetch(url)').length, 0, 'a call written in a comment is not a call');
  assert.equal(scanNode('f.mjs', 'await worker.fetch(request, env);').length, 0, 'a member call is not the global fetch');
  assert.equal(scanPs('f.ps1', '$r = Invoke-RestMethod -Uri $u').filter(c => !c.ok).length, 1, 'Invoke-RestMethod with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = Invoke-RestMethod -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'with -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = Invoke-WebRequest `\n  -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'the deadline on a continuation line');
  assert.equal(scanPs('f.ps1', 'function Invoke-RestMethod { }').length, 0, 'a function definition is not a call');
  // RED-first: the Windows PowerShell 5.1 aliases of the two cmdlets are the same calls, module-qualified or not.
  assert.equal(scanPs('f.ps1', '$r = irm -Uri $u').filter(c => !c.ok).length, 1, 'irm with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = irm -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'irm with -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = iwr -Uri $u').filter(c => !c.ok).length, 1, 'iwr with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = iwr -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'iwr with -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = curl -Uri $u').filter(c => !c.ok).length, 1, 'curl (an alias of Invoke-WebRequest on 5.1) with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = curl -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'curl with -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = wget -Uri $u').filter(c => !c.ok).length, 1, 'wget (an alias of Invoke-WebRequest on 5.1) with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = wget -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'wget with -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = Microsoft.PowerShell.Utility\\irm -Uri $u').filter(c => !c.ok).length, 1, 'a module-qualified alias with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = Microsoft.PowerShell.Utility\\Invoke-WebRequest -Uri $u').filter(c => !c.ok).length, 1, 'a module-qualified full name with no -TimeoutSec');
  assert.equal(scanPs('f.ps1', '$r = irm `\n  -Uri $u -TimeoutSec 60').filter(c => !c.ok).length, 0, 'an alias with its deadline on a continuation line');
  assert.equal(scanPs('f.ps1', '$irm = 1; $curl = 2; $x = $wget').length, 0, 'a variable named like an alias is not a call');
  assert.equal(scanPs('f.ps1', '& curl.exe -s $u').length, 0, 'curl.exe names the native program, not the alias');
  assert.equal(scanPs('f.ps1', 'wget.exe -O out.txt $u').length, 0, 'wget.exe names the native program, not the alias');
  assert.equal(scanPs('f.ps1', 'function irm { }').length, 0, 'a function named like an alias is a definition, not a call');
  assert.equal(scanPs('f.ps1', 'Write-Output "irm -Uri x"; # curl -Uri y').length, 0, 'an alias inside a string or a comment is text');
});

// RED-first: a deadline is judged within its own statement, and a name is a call only at a command position.
test('a PowerShell call is judged by its own statement, and a name is a call only at a command position', () => {
  const bad = src => scanPs('f.ps1', src).filter(c => !c.ok).length;
  const all = src => scanPs('f.ps1', src).length;
  // F2: the second request's deadline does not clear the first request on the same line.
  assert.equal(bad('$a = irm -Uri $u; $b = irm -Uri $v -TimeoutSec 5'), 1, 'two requests on one line: the first has no deadline of its own');
  assert.equal(bad('$a = irm -Uri $u -TimeoutSec 5; $b = iwr -Uri $v -TimeoutSec 5'), 0, 'two requests, each with its own deadline, pass');
  // F1: a name that is an argument, a key or a braced variable is not a command.
  assert.equal(all('Get-Command -Name irm'), 0, 'a name passed as a parameter value is an argument');
  assert.equal(all('Get-Alias curl'), 0, 'a name passed as an argument is not a command');
  assert.equal(all('$h = @{ curl = 1 }'), 0, 'a hashtable key named like an alias is not a command');
  assert.equal(all('Set-Alias irm Foo'), 0, 'a name that sets an alias is an argument');
  assert.equal(all('Write-Output curl'), 0, 'a name written after a command is an argument');
  assert.equal(all('${irm} = 1'), 0, 'a braced variable named like an alias is not a call');
  // Pins that keep their verdict.
  assert.equal(bad('$p = @{ Uri = $u; TimeoutSec = 60 }\nirm @p'), 1, 'a splatted deadline is not read: a false red, stated in the header');
  assert.equal(bad('irm -Uri ($u) -TimeoutSec 60'), 0, 'a parenthesised argument does not end the statement');
  assert.equal(bad('$r = (irm -Uri $u)'), 1, 'a call after ( is a command: no deadline, so flagged');
  assert.equal(all('& "irm" -Uri $u'), 0, 'a quoted command name is a string, not read: a stated limit');
  // F3: return, throw and exit take a pipeline, so the word after them is a command (checked with the 5.1 parser).
  assert.equal(bad('return irm -Uri $u'), 1, 'return takes a pipeline: the call after it is read');
  assert.equal(bad('function Get-X { return Invoke-RestMethod -Uri $u }'), 1, 'a full name after return in a function is read');
  assert.equal(bad('throw irm -Uri $u'), 1, 'throw takes a pipeline: the call after it is read');
  assert.equal(bad('exit iwr -Uri $u'), 1, 'exit takes a pipeline: the call after it is read');
  assert.equal(bad('RETURN irm -Uri $u'), 1, 'the keyword is case-insensitive');
  assert.equal(all('returned irm -Uri $u'), 0, 'a word that only begins with return is not the keyword');
  assert.equal(all('$return = 1; Write-Output exit'), 0, 'return and exit as a variable name or an argument are not keywords');
  assert.equal(bad('return irm -Uri $u -TimeoutSec 60'), 0, 'return with its deadline passes');
  // break and continue take a label, not a pipeline: the word after them is not a command.
  assert.equal(all('break irm -Uri $u'), 0, 'break takes a label, so the word after it is not read');
  assert.equal(all('continue irm -Uri $u'), 0, 'continue takes a label, so the word after it is not read');
  // N1: a ; inside a call's own hashtable or script block does not end its element.
  assert.equal(bad('$r = irm -Uri $u -Headers @{ a = 1; b = 2 } -TimeoutSec 60'), 0, 'a ; inside a hashtable does not split the call from its deadline');
  assert.equal(bad('$r = irm -Uri $u -Filter { $a; $b } -TimeoutSec 60'), 0, 'a ; inside a script block does not split the call from its deadline');
  assert.equal(bad('$a = irm -Uri $u -Headers @{ x = 1 }; $b = irm -Uri $v -TimeoutSec 5'), 1, 'a ; at depth zero still splits: the first call has no deadline');
  // A name as a hashtable value runs, so it is read as a call (the header says so).
  assert.equal(all('$h = @{ a = curl }'), 1, 'a name as a hashtable value runs, so it is a call');
  assert.equal(scanYml('w.yml', '      - run: node --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'node --test with no --test-timeout');
  assert.equal(scanYml('w.yml', '      - run: node --test --test-timeout=300000 scripts/a.test.mjs').filter(c => !c.ok).length, 0, 'with --test-timeout');
  // RED-first for the review's findings: options before --test are still a run; a quoted word is data; a key in a payload is not the option.
  assert.equal(scanYml('w.yml', '      - run: node --max-old-space-size=1024 --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'a node option before --test');
  assert.equal(scanYml('w.yml', '      - run: npm ci && node --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'a run inside a shell chain');
  assert.equal(scanYml('w.yml', "      roster=$(grep -F 'x' ci.yml | sed -e 's/.*- run: node --test //')").length, 0, 'a sed pattern that quotes node --test is data');
  assert.equal(scanYml('w.yml', '        node --test --experimental-test-coverage --test-timeout=300000 \\').filter(c => !c.ok).length, 0, 'a run block line with its timeout');
  // RED-first for CodeRabbit 4736630180: an option that sits in a shell comment is no option; a real option followed by a comment still is.
  assert.equal(scanYml('w.yml', '      - run: node --test scripts/a.test.mjs # --test-timeout=1').filter(c => !c.ok).length, 1, 'a timeout inside a shell comment is not the option');
  assert.equal(scanYml('w.yml', '      - run: node --test --test-timeout=300000 scripts/a.test.mjs # the roster').filter(c => !c.ok).length, 0, 'a real timeout before a comment');
  assert.equal(scanNode('f.mjs', 'await fetch(url, { body: JSON.stringify({ signal: true }) });').filter(c => !c.ok).length, 1, 'a signal key in a payload is not the option');
  assert.equal(scanNode('f.mjs', "execSync('x', { env: { timeout: 1 } });").filter(c => !c.ok).length, 1, 'a timeout key in a nested object is not the option');
  assert.equal(scanNode('f.mjs', "execSync('x', { timeout: 0 });").filter(c => !c.ok).length, 1, 'timeout 0 is no clock');
  assert.equal(scanNode('f.mjs', 'const text = `${await fetch(url)}`;').filter(c => !c.ok).length, 1, 'a call inside a template interpolation is code');
  assert.equal(scanNode('f.mjs', 'const text = `fetch(url) is only words`;').length, 0, 'the words of a template are text');
});

// kw290f (class mmm): a PowerShell string literal is text. A cmdlet name or a -TimeoutSec inside one is not a call or a deadline; a call inside $( ) in a double-quoted string is code.
test('a PowerShell call name inside a quoted string is text, not a call; a real call still needs its deadline', () => {
  const calls = (src) => scanPs('f.ps1', src);
  assert.equal(calls("$legOut.Add('function Invoke-WebRequest { throw ''x'' }')").length, 0, 'a stub inside a single-quoted string is not a call');
  assert.equal(calls('$m = "Invoke-RestMethod -Uri x"').length, 0, 'a call name inside a double-quoted string is not a call');
  assert.equal(calls("$s = 'it''s Invoke-RestMethod'; $r = Invoke-RestMethod -Uri $u").filter(c => !c.ok).length, 1, 'a doubled quote does not end the string: the real call after it is still a call with no deadline');
  assert.equal(calls("$s = 'a Invoke-RestMethod '' b'").length, 0, 'a doubled quote inside a string keeps the string open: the name after it is still text');
  assert.equal(calls("$s = '-TimeoutSec 5'; $r = Invoke-RestMethod -Uri $u").filter(c => !c.ok).length, 1, 'a -TimeoutSec inside a string is not the deadline of the real call');
  assert.equal(calls('$r = Invoke-RestMethod -Uri "https://api.github.com/x"').filter(c => !c.ok).length, 1, 'a real call whose argument is a quoted URL is still a call, and still needs -TimeoutSec');
  assert.equal(calls('$r = Invoke-RestMethod -Uri "https://api.github.com/x" -TimeoutSec 60').filter(c => !c.ok).length, 0, 'with its deadline, the same call passes');
  assert.equal(calls('$x = "$(Invoke-RestMethod -Uri $u)"').filter(c => !c.ok).length, 1, 'a call inside $( ) in a double-quoted string is code, and needs its deadline');
  assert.equal(calls('$x = "say `"Invoke-RestMethod`" here"').length, 0, 'a backtick-escaped quote does not end the string');
  assert.equal(calls('<#\nInvoke-RestMethod -Uri $u\n#>\n$r = 1').length, 0, 'a name inside a block comment is text');
  // kw290i (class ooo): a double-quoted here-string evaluates $( ) like a one-line double-quoted string, so a call inside it is code.
  assert.equal(calls('$m = @"\nstatus: $(Invoke-RestMethod -Uri $u)\n"@\n').filter(c => !c.ok).length, 1, 'a call inside $( ) in a double-quoted here-string is code, and needs its deadline');
  assert.equal(calls("$m = @'\nstatus: $(Invoke-RestMethod -Uri $u)\n'@\n").length, 0, 'a single-quoted here-string keeps $( ) as text');
});

test('every outbound call and child-process wait in the tracked tree carries a deadline, or is exempt by name', () => {
  const missing = treeCalls().filter(c => !c.ok && !exemptionFor(c));
  assert.equal(missing.length, 0,
    `${missing.length} call(s) with no deadline:\n${missing.map(c => `  ${c.file}:${c.line} [${c.kind}] ${c.text}`).join('\n')}`);
});

test('each exemption is still in the file it names, with its proof text, and states a reason', () => {
  for (const e of EXEMPT) {
    assert.ok(e.reason && e.reason.length > 0, `${e.file}: a reason is stated`);
    if (!existsSync(join(ROOT, e.file))) continue; // a file this tree does not hold cannot be stale; the other branch carries it
    const src = readFileSync(join(ROOT, e.file), 'utf8');
    assert.ok(src.includes(e.match), `${e.file}: the exempt call is still there (${e.match})`);
    assert.ok(src.includes(e.proof), `${e.file}: the proof is still there (${e.proof})`);
  }
});

test('each kind is found in the real tree, so no check passes on nothing (non-vacuity per kind)', () => {
  const calls = treeCalls();
  for (const kind of ['fetch', 'exec', 'spawn', 'ps', 'yml']) {
    assert.ok(calls.some(c => c.kind === kind), `no ${kind} call found in the tree: that check would pass on nothing`);
  }
});
