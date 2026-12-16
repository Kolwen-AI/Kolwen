// The room's test entry. It runs every *.test.mjs that a workflow under .github/workflows/ names, in waves.
// Node built-ins only. Before any test runs it fails loud, printing each problem, if a listed file is not on disk
// or a tracked (or untracked, not ignored) *.test.mjs is named by no workflow.
// Usage: node scripts/test.mjs [--list] [-h|--help]   (--list checks and prints the list, runs nothing)
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { execFileSync, spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMainModule } from './lib/entry-guard.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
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

function runWaves(listed) {
  const rest = listed.filter(p => p !== SOLO);
  const waves = [listed.includes(SOLO) ? [SOLO] : [], rest].filter(w => w.length > 0);
  let failed = 0;
  for (const wave of waves) {
    const r = spawnSync(process.execPath, ['--test', `--test-timeout=${TEST_TIMEOUT_MS}`, ...wave],
      { cwd: ROOT, stdio: 'inherit', timeout: WAVE_TIMEOUT_MS });
    if (r.error || r.status !== 0) { failed++; process.stderr.write(`wave failed: ${wave.join(' ')}${r.error ? ' (' + r.error.message + ')' : ''}\n`); }
  }
  return { ran: listed.length, waves: waves.length, failed };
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
  const { ran, waves, failed } = runWaves(listed);
  process.stdout.write(`files listed ${listed.length}, files run ${ran}, waves ${waves}\n`);
  return failed ? 1 : 0;
}

// Importing this file runs nothing; only the command line does.
if (isMainModule(import.meta.url)) process.exitCode = main(process.argv.slice(2));
