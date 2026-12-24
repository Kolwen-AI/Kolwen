// The room's test entry. It runs every *.test.mjs that a workflow under .github/workflows/ names, in waves.
// Node built-ins only. Before any test runs it fails loud, printing each problem, if a listed file is not on disk
// or a tracked (or untracked, not ignored) *.test.mjs is named by no workflow.
// Usage: node scripts/test.mjs [--list] [-h|--help]   (--list checks and prints the list, runs nothing)
import { existsSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isMainModule } from './lib/entry-guard.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// The reporter that writes one JSON line per test; a file URL, because a Windows path with a drive letter is not a module specifier.
const REPORTER = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), 'lib', 'test-report.mjs')).href;
const SOLO = 'scripts/rendered-check.test.mjs'; // the longest file runs as a wave of its own
const TEST_TIMEOUT_MS = 600000; // passed to node --test as --test-timeout
const WAVE_TIMEOUT_MS = 3600000; // a kill bound for one whole wave, so a hung child cannot hold the run
const LIST_TIMEOUT_MS = 30000; // a bound on the git ls-files call, so a hung git cannot hold the check
const USAGE = 'usage: node scripts/test.mjs [--list] [-h|--help]\n'
  + '  runs every *.test.mjs that .github/workflows names, in waves; --list prints the list and runs nothing';

// A test path a workflow names on a command line: a full path with a slash, on a line that is not a comment.
// Exported, with the root as an argument, so a test can run it on a fixture tree.
export function namedTests(root = ROOT) {
  const named = new Set();
  const workflows = join(root, '.github', 'workflows');
  for (const file of readdirSync(workflows).filter(n => /\.ya?ml$/.test(n))) {
    for (const line of readFileSync(join(workflows, file), 'utf8').split(/\r?\n/)) {
      if (/^\s*#/.test(line)) continue;
      for (const m of line.matchAll(/[\w./-]+\.test\.mjs/g)) if (m[0].includes('/')) named.add(m[0]);
    }
  }
  return named;
}

// Tracked, plus untracked files that git does not ignore: a new test file counts as a test before it is committed.
export function trackedTests(root = ROOT) {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8', timeout: LIST_TIMEOUT_MS });
  return out.split(/\r?\n/).filter(p => p.endsWith('.test.mjs')).map(p => p.replace(/\\/g, '/'));
}

// Returns the problems; an empty list means the set is sound. The tracked list and the root are arguments, so a test can pass its own.
export function checkSet(listed, tracked = trackedTests(), root = ROOT) {
  const problems = [];
  for (const p of listed) if (!existsSync(join(root, p))) problems.push('missing on disk, named by a workflow: ' + p);
  for (const p of tracked) if (!listed.includes(p)) problems.push('a test file no workflow names: ' + p);
  return problems;
}

// The top-level tests a file declares with a plain string: a line that begins with test( and a quoted name. A template name is not expected by name.
export function expectedNames(source) {
  const names = [];
  // A name counts only when a comma follows its closing quote: test('a ' + 'b', ...) is not a plain name.
  for (const m of source.matchAll(/^test\((?:'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)")(?=[ \t]*,)/gm)) names.push(unescapeName(m[1] ?? m[2]));
  return names;
}

const ESCAPES = { n: '\n', t: '\t', r: '\r', b: '\b', f: '\f', v: '\v', '0': '\0' };
function unescapeName(text) {
  return text.replace(/\\(u\{[0-9a-fA-F]+\}|u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\s\S])/g, (m, e) => {
    if (e.length > 1 && e[0] === 'u') return String.fromCodePoint(parseInt(e.replace(/[u{}]/g, ''), 16));
    if (e.length === 3 && e[0] === 'x') return String.fromCharCode(parseInt(e.slice(1), 16));
    return ESCAPES[e] ?? e;
  });
}

// The last test of a file whose final tests are indented: expectedNames reads column-0 tests only, so an exit 0 after the file's last column-0 test would pass unseen.
const INDENTED_LAST = { 'scripts/secret-scan.test.mjs': ["two spelled keys glued across a search window's first owned byte are both found"] };

// The names a file declares: its column-0 tests, and the indented one INDENTED_LAST names for it.
export function expectedFor(file, source) {
  return [...expectedNames(source), ...(INDENTED_LAST[file] || [])];
}

// The first file of a part file: a file whose whole code is one import of `./<name>.test.mjs?part=<n>`, which declares no test of its own. Null for any other file.
export function firstFileOf(source) {
  const code = source.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('//'));
  const m = code.length === 1 ? /^await import\('\.\/([^'?]+\.test\.mjs)\?part=\d+'\);$/.exec(code[0]) : null;
  return m ? m[1] : null;
}

// The file a reported event ran in, as a path relative to the root with forward slashes. Both sides are resolved through the real path, so a short name matches.
const realOf = p => { try { return realpathSync.native(p); } catch { return resolve(p); } };
const relOf = (root, file) => relative(realOf(root), realOf(file)).split(sep).join('/');

// Pure: the reported names, per file, from the reporter's JSON lines. A line that is not JSON (a report cut short) is read past; unreadableCount counts it.
export function reportedByFile(lines, root = ROOT) {
  const out = {};
  const cache = new Map();
  for (const line of lines) {
    const e = parseReportLine(line);
    if (!e) continue;
    if (!cache.has(e.file)) cache.set(e.file, relOf(root, e.file));
    (out[cache.get(e.file)] ||= []).push(e.name);
  }
  return out;
}

// Pure: how many non-empty report lines cannot be parsed. The count is reported; the text of a line never is.
export function unreadableCount(lines) {
  return lines.filter(line => line.trim() && !parseReportLine(line)).length;
}

function parseReportLine(line) {
  if (!line.trim()) return null;
  try { return JSON.parse(line); } catch { return null; }
}

// Pure: the problems the reports show. expected maps each listed file to the names it declares; reported maps it to the names it reported.
// A file whose reports hold only its own file name, as the path it was given or the base name, or none, exited before its tests ran, whatever its exit code.
export function missingNames(expected, reported) {
  const problems = [];
  for (const file of Object.keys(expected)) {
    const got = reported[file] || [];
    // Windows reports a file as scripts\x.test.mjs: its slash form is compared for the file name only, never for a test name
    if (got.every(n => [file, basename(file)].includes(n.split(String.fromCharCode(92)).join('/')))) { problems.push(`${file}: reported no test of its own`); continue; }
    for (const name of expected[file]) if (!got.includes(name)) problems.push(`${file}: missing test: ${name}`);
  }
  return problems;
}

// Pure: the environment a wave runs in, a copy of source without two kinds of name. NODE_TEST_CONTEXT: a run inside a test would otherwise report to its parent.
// Every name that starts with GIT_, in any letter case (Windows reads names without case): git hands GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE to a hook that
// runs in a linked worktree, and a test that starts git in a folder of its own would then work on the repository they name instead.
export function waveEnv(source = process.env) {
  return Object.fromEntries(Object.entries(source).filter(([name]) => name !== 'NODE_TEST_CONTEXT' && !name.toUpperCase().startsWith('GIT_')));
}

// Runs each wave, then judges it by its exit code and by the tests each file reported. Returns the problems as plain lines.
// output is the child's stdio for stdout and stderr: 'inherit' (the default, the log shows every wave) or 'ignore' (a fixture wave prints nothing into the log).
export function runWaves(listed, root = ROOT, { output = 'inherit' } = {}) {
  const rest = listed.filter(p => p !== SOLO);
  const waves = [listed.includes(SOLO) ? [SOLO] : [], rest].filter(w => w.length > 0);
  const env = waveEnv(process.env);
  const problems = [];
  let failed = 0;
  for (const wave of waves) {
    const dir = mkdtempSync(join(tmpdir(), 'wave-report-'));
    try {
      const report = join(dir, 'report.jsonl');
      const r = spawnSync(process.execPath, ['--test', `--test-timeout=${TEST_TIMEOUT_MS}`,
        '--test-reporter=spec', '--test-reporter-destination=stdout',
        `--test-reporter=${REPORTER}`, `--test-reporter-destination=${report}`, ...wave],
      { cwd: root, env, stdio: ['ignore', output, output], timeout: WAVE_TIMEOUT_MS });
      const waveProblems = [];
      if (r.error || r.status !== 0) waveProblems.push(`wave failed: ${wave.join(' ')}${r.error ? ' (' + r.error.message + ')' : ''}`);
      const expected = {};
      for (const f of wave) {
        const source = readFileSync(join(root, f), 'utf8');
        const first = firstFileOf(source);
        if (!first) { expected[f] = expectedFor(f, source); continue; }
        // a part is judged with its first file, which must run in the same wave: its names are the first file's
        const sibling = f.slice(0, f.lastIndexOf('/') + 1) + first; // the file beside the part, by its whole path
        if (!wave.includes(sibling)) waveProblems.push(`${f}: its first file ${first} is not in the same wave`);
      }
      const lines = existsSync(report) ? readFileSync(report, 'utf8').split(/\r?\n/) : [];
      waveProblems.push(...missingNames(expected, reportedByFile(lines, root)));
      const unread = unreadableCount(lines);
      if (unread) waveProblems.push(`report of ${wave.join(' ')}: ${unread} line(s) could not be read`);
      if (waveProblems.length) failed++;
      problems.push(...waveProblems);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  return { ran: listed.length, waves: waves.length, failed, problems };
}

function main(argv) {
  const known = new Set(['--list', '-h', '--help']);
  const bad = argv.filter(a => !known.has(a));
  if (bad.length) { process.stderr.write(`unknown flag: ${bad.join(' ')}\n${USAGE}\n`); return 2; }
  if (argv.includes('-h') || argv.includes('--help')) { process.stdout.write(USAGE + '\n'); return 0; }
  // No workflows folder means nothing names a test: say so in one line, rather than let readdirSync throw a stack.
  if (!existsSync(join(ROOT, '.github', 'workflows'))) { process.stderr.write('no .github/workflows folder here, so no workflow names a test and none was run\n'); return 1; }
  const listed = [...namedTests()].sort();
  const problems = checkSet(listed);
  if (problems.length) { for (const p of problems) process.stderr.write(p + '\n'); process.stderr.write('no test was run: fix the list first\n'); return 1; }
  if (argv.includes('--list')) {
    for (const p of listed) process.stdout.write(p + '\n');
    process.stdout.write(`files listed ${listed.length}, files run 0, waves 0\n`);
    return 0;
  }
  const { ran, waves, failed, problems: waveProblems } = runWaves(listed);
  for (const p of waveProblems) process.stderr.write(p + '\n');
  process.stdout.write(`files listed ${listed.length}, files run ${ran}, waves ${waves}\n`);
  return failed ? 1 : 0;
}

// Importing this file runs nothing; only the command line does.
if (isMainModule(import.meta.url)) process.exitCode = main(process.argv.slice(2));
