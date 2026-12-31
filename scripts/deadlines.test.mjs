// Witness for the deadline rule in the tracked Node scripts: every outbound call and every child-process wait in a .mjs, .js or .cjs file,
// and each node --test line of a workflow, carries a
// deadline set in code (the house deadline rule: a deadline set in code, never the library default).
// Node: fetch needs a signal; execSync, execFileSync and spawnSync need a timeout; an async child (spawn, exec, execFile)
// needs a timeout or a kill timer named in EXEMPT. The PowerShell half (Invoke-RestMethod, Invoke-WebRequest and their Windows PowerShell 5.1
// aliases, which need -TimeoutSec) is NOT read here: a .ps1 file is read by the tools witness, tools/cli-surface.test.ps1, by its parse tree,
// so this file never reads one.
// READ: .mjs/.js/.cjs files (fetch; execSync, execFileSync, spawnSync; spawn, exec, execFile), and the command of a workflow run line (a node --test
// at a command position). NOT READ: Python (subprocess), curl and other shell inside workflow steps, and every other language. The known sites outside
// the read set carry their deadlines in place: tools/step-zero/test_measure.py (subprocess.run, timeout=60) and .github/workflows/publish-npm.yml,
// publish-pypi.yml (curl --max-time 60).
// NOT READ, so a pass is not read as more than this: a quoted YAML run scalar (`run: "node --test x"`); quotes when a line is split at && || ;
// (a false red only); a command behind a prefix (`VAR=1 node`, `env`, `timeout`, `xvfb-run`); and inside maskCode, a nested template brace and a
// regex literal holding a backtick.
// Workflows: a node --test line needs --test-timeout. Per input, never in aggregate: each kind is proven by an inline
// fixture the scanner must flag and one it must pass, and the real tree must hold at least one call of each kind.
// Run: node --test scripts/deadlines.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { stripComments } from './lib/entry-scan.mjs';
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
    reason: 'forwards the options of subsetChild, which sets timeout; the test of the subsetter child holds that' },
  { file: 'scripts/availability-log.test.mjs', match: 'spawn(process.execPath, [`--max-old-space-size=${HEAP_MB}`', proof: "const kill = setTimeout(() => child.kill('SIGKILL'), KILL_MS);",
    reason: 'async child with a SIGKILL timer in the same function' },
  { file: 'scripts/lib/browser.mjs', match: 'const child = spawn(binary, args', proof: "c.killer = setTimeout(() => { if (!c.exited && child.kill('SIGKILL')) console.error(",
    reason: 'async browser child with a kill timer in the same function (lifetimeMs)' },
  { file: 'scripts/lib/wsl-route.mjs', match: 'const child = spawn(systemWslExe(env)', proof: 'String(port), String(lifetimeS)]',
    reason: 'the distro script bounds its own life: it is passed lifetimeS and runs `timeout -k 5 "$LIFETIME"` (scripts/wsl/browser-run.sh line 64, checked 2026-11-30); the caller also kills the child' },
];

// The mask keeps every newline and blanks the text of comments, strings and template literals, so a call is matched only in code.
// A quote ends at its line's end, so a regex literal holding a quote cannot blank the rest of the file. One holding a backtick can: it opens a template there. With `regexes` a regex
// literal is blanked too (a slash that follows no value, up to its closing slash on that line), so the code after it is still seen; the heap cap rule asks for that.
const REGEX = /\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/[\\\n])+\//y;
export function maskCode(src, regexes = false) {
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
          piece += blank(lit) + '${' + maskCode(src.slice(j + 2, closed ? k - 1 : k), regexes) + (closed ? '}' : '');
          lit = '';
          j = k;
        } else { lit += src[j] === '\n' ? '\n' : ' '; j += 1; }
      }
      piece += blank(lit);
      const closed = j < n;
      out += closed ? piece + '`' : piece;
      i = closed ? j + 1 : n;
    } else if (regexes && c === '/' && /(?:^|[^\w$)\]}]|\breturn)$/.test(out.slice(-200).trimEnd()) && (REGEX.lastIndex = i, REGEX.test(src))) {
      out += blank(src.slice(i, REGEX.lastIndex));
      i = REGEX.lastIndex;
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
});

// The workflow and Node readers: a run line is judged at its command position, and an option counts only at its own level.
test('a node --test line and a Node call are judged by their command, and an option counts only at its own level', () => {
  assert.equal(scanYml('w.yml', '      - run: node --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'node --test with no --test-timeout');
  assert.equal(scanYml('w.yml', '      - run: node --test --test-timeout=300000 scripts/a.test.mjs').filter(c => !c.ok).length, 0, 'with --test-timeout');
  // RED-first for the review's findings: options before --test are still a run; a quoted word is data; a key in a payload is not the option.
  assert.equal(scanYml('w.yml', '      - run: node --max-old-space-size=1024 --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'a node option before --test');
  assert.equal(scanYml('w.yml', '      - run: npm ci && node --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'a run inside a shell chain');
  assert.equal(scanYml('w.yml', "      roster=$(grep -F 'x' ci.yml | sed -e 's/.*- run: node --test //')").length, 0, 'a sed pattern that quotes node --test is data');
  assert.equal(scanYml('w.yml', '        node --test --experimental-test-coverage --test-timeout=300000 \\').filter(c => !c.ok).length, 0, 'a run block line with its timeout');
  // RED-first: an option that sits in a shell comment is no option; a real option followed by a comment still is.
  assert.equal(scanYml('w.yml', '      - run: node --test scripts/a.test.mjs # --test-timeout=1').filter(c => !c.ok).length, 1, 'a timeout inside a shell comment is not the option');
  assert.equal(scanYml('w.yml', '      - run: node --test --test-timeout=300000 scripts/a.test.mjs # the roster').filter(c => !c.ok).length, 0, 'a real timeout before a comment');
  assert.equal(scanNode('f.mjs', 'await fetch(url, { body: JSON.stringify({ signal: true }) });').filter(c => !c.ok).length, 1, 'a signal key in a payload is not the option');
  assert.equal(scanNode('f.mjs', "execSync('x', { env: { timeout: 1 } });").filter(c => !c.ok).length, 1, 'a timeout key in a nested object is not the option');
  assert.equal(scanNode('f.mjs', "execSync('x', { timeout: 0 });").filter(c => !c.ok).length, 1, 'timeout 0 is no clock');
  assert.equal(scanNode('f.mjs', 'const text = `${await fetch(url)}`;').filter(c => !c.ok).length, 1, 'a call inside a template interpolation is code');
  assert.equal(scanNode('f.mjs', 'const text = `fetch(url) is only words`;').length, 0, 'the words of a template are text');
});

test('every outbound call and child-process wait in the tracked Node scripts carries a deadline, or is exempt by name', () => {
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
  for (const kind of ['fetch', 'exec', 'spawn', 'yml']) {
    assert.ok(calls.some(c => c.kind === kind), `no ${kind} call found in the tree: that check would pass on nothing`);
  }
});

// A test that starts Node gives the child a heap cap, so one runaway child cannot take the machine: in its arguments, or through NODE_OPTIONS in its environment.
// The cap counts in the leading flags of the argument list (Node hands what follows the script's name to the script) or as NODE_OPTIONS.
// What this does not see: a stand-in program started by the code under test; a command held in a variable; a member call such as cp.spawnSync;
// an import under another name; a helper of the test under another name than run; fork() of a file; a shell string, as with execSync.
const CAPPED_ARGS = /^\w+\(\s*(?:process\.execPath|['"]node['"])\s*,\s*\[\s*(?:(['"`])-[^'"`]*\1\s*,\s*)*?['"`]--max-old-space-size=/;
const CAPPED_ENV = /NODE_OPTIONS['"]?\s*:\s*['"`][^'"`]*--max-old-space-size=/;
function uncappedChildren(src) {
  const code = maskCode(src, true), found = [];
  for (const m of code.matchAll(/(?<![\w.$])(?:spawnSync|spawn|execFileSync|execFile|fork|run)\(/g)) {
    let depth = 1, i = m.index + m[0].length;
    for (; i < code.length && depth; i++) depth += code[i] === '(' ? 1 : code[i] === ')' ? -1 : 0;
    const call = src.slice(m.index, i);
    if (/^\w+\(\s*(?:process\.execPath|['"]node['"])/.test(call) && !CAPPED_ARGS.test(call) && !CAPPED_ENV.test(stripComments(call))) found.push({ line: src.slice(0, m.index).split('\n').length, call });
  }
  return found;
}

test('each Node child a test starts has a heap cap', () => {
  const files = execFileSync('git', ['ls-files', '*.test.mjs'], { cwd: ROOT, encoding: 'utf8', timeout: 60000 }).split('\n').filter(Boolean);
  assert.ok(files.length > 30, 'the test files were not listed');
  const named = [];
  for (const file of files) {
    const src = readFileSync(join(ROOT, file), 'utf8');
    for (const { line, call } of uncappedChildren(src)) {
      // the one call whose arguments are built elsewhere: subsetChild, which carries the cap
      if (file === 'scripts/font-coverage.test.mjs' && call === 'spawnSync(process.execPath, args, options)' && src.includes("args: ['--max-old-space-size=")) continue;
      named.push(`${file}:${line}`);
    }
  }
  assert.deepEqual(named, [], 'a Node child with no heap cap');
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs'], { timeout: 1 });").length, 1);
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs'], { env: { NODE_OPTIONS: '--max-old-space-size=64' } });").length, 0);
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['--input-type=module', '--max-old-space-size=64', '-e', code]);").length, 0);
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs', '--max-old-space-size=64']);").length, 1, 'after the script name Node hands it to the script');
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs']); // max-old-space-size").length, 1);
  assert.equal(uncappedChildren("run(process.execPath, ['x.mjs']);").length, 1, 'a helper of the test that hands its arguments on');
  assert.equal(uncappedChildren("run(process.execPath, ['--max-old-space-size=64', 'x.mjs']);").length, 0);
  assert.equal(uncappedChildren("const a = s => !/^[|#>`]/.test(s), b = 6 / 2;\nrun(process.execPath, ['x.mjs']);").length, 1, 'behind a regex literal that holds a backtick');
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs' /* --max-old-space-size */]);").length, 1, 'a word in a comment');
  assert.equal(uncappedChildren("spawnSync(process.execPath, ['x.mjs'], { /* NODE_OPTIONS: '--max-old-space-size=64' */ });").length, 1, 'an environment cap in a comment');
});
