// Witness for the deadline rule: every outbound call and every child-process wait in a tracked script carries a
// deadline set in code (common/coding-style.md Error Handling item 6; common/testing.md Determinism; powershell/runtime.md §1).
// Node: fetch needs a signal; execSync, execFileSync and spawnSync need a timeout; an async child (spawn, exec, execFile)
// needs a timeout or a kill timer named in EXEMPT. PowerShell: Invoke-RestMethod and Invoke-WebRequest need -TimeoutSec.
// Workflows: a node --test line needs --test-timeout. Per input, never in aggregate: each kind is proven by an inline
// fixture the scanner must flag and one it must pass, and the real tree must hold at least one call of each kind.
// Run: node --test scripts/deadlines.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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
      let j = i + 1;
      while (j < n && src[j] !== '`') j += src[j] === '\\' ? 2 : 1;
      const end = Math.min(j + 1, n);
      out += blank(src.slice(i, end));
      i = end;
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

const NODE_KINDS = [
  { kind: 'fetch', re: /(?<![\w$.])fetch\s*\(/g, ok: span => /\bsignal\b/.test(span) },
  { kind: 'exec', re: /(?<![\w$.])(?:execSync|execFileSync|spawnSync)\s*\(/g, ok: span => /\btimeout\b/.test(span) },
  { kind: 'spawn', re: /(?<![\w$.])(?:spawn|execFile|exec)\s*\(/g, ok: span => /\btimeout\b/.test(span) },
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

// Every Invoke-RestMethod or Invoke-WebRequest call in one .ps1 file. Comments and function definitions are not calls.
export function scanPs(file, src) {
  const lines = src.split(/\r?\n/);
  const calls = [];
  lines.forEach((raw, idx) => {
    const t = raw.trim();
    if (t.startsWith('#') || /^function\s+Invoke-/i.test(t)) return;
    if (!/\bInvoke-(?:RestMethod|WebRequest)\b/i.test(raw)) return;
    let stmt = raw;
    for (let j = idx; j + 1 < lines.length && /[`|]\s*$/.test(lines[j]); j += 1) stmt += '\n' + lines[j + 1];
    calls.push({ file, line: idx + 1, kind: 'ps', text: t, ok: /-TimeoutSec\b/i.test(stmt) });
  });
  return calls;
}

// Every node --test line in one workflow file.
export function scanYml(file, src) {
  const calls = [];
  src.split(/\r?\n/).forEach((raw, idx) => {
    const t = raw.trim();
    if (t.startsWith('#') || !/\bnode --test\b/.test(raw)) return;
    calls.push({ file, line: idx + 1, kind: 'yml', text: t, ok: /--test-timeout=\d+/.test(raw) });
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
  assert.equal(scanYml('w.yml', '      - run: node --test scripts/a.test.mjs').filter(c => !c.ok).length, 1, 'node --test with no --test-timeout');
  assert.equal(scanYml('w.yml', '      - run: node --test --test-timeout=300000 scripts/a.test.mjs').filter(c => !c.ok).length, 0, 'with --test-timeout');
});

test('every outbound call and child-process wait in the tracked tree carries a deadline, or is exempt by name', () => {
  const missing = treeCalls().filter(c => !c.ok && !exemptionFor(c));
  assert.equal(missing.length, 0,
    `${missing.length} call(s) with no deadline:\n${missing.map(c => `  ${c.file}:${c.line} [${c.kind}] ${c.text}`).join('\n')}`);
});

test('each exemption is still in the file it names, with its proof text, and states a reason', () => {
  for (const e of EXEMPT) {
    assert.ok(e.reason && e.reason.length > 0, `${e.file}: a reason is stated`);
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
