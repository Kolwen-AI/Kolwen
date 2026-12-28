// Runs, before a push, the short checks CI runs: every `run: node scripts/<name>.mjs` line of .github/workflows/ci.yml, read from that file, so that the list
// is not kept twice. None of the lines run here needs the network. A test suite (`node --test`) is not run here, and two scripts are left out on purpose and named.
// Any other line that runs node is refused by name, never passed over. The first red ends the run. A check's own words about a part it skipped are shown.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const fail = why => { console.error('FAIL pre-push checks: ' + why); process.exit(1); };
let lines;
try { lines = readFileSync('.github/workflows/ci.yml', 'utf8').split(/\r?\n/); } catch { fail('.github/workflows/ci.yml cannot be read'); }
// The two left out, and why.
const LEFT_OUT = { 'brand/make-brand.mjs': 'it writes files into the tree', 'scripts/rendered-check.mjs': 'it needs a browser' };
const checks = [];
for (const [i, line] of lines.entries()) {
  // a comment, a job's or step's name, or no node as a word of its own (node: and node-version: are keys, matrix.node a value)
  if (/^\s*(?:#|(?:- )?name:)/.test(line) || !/(?<![\w.-])node(?![\w.:-])/.test(line)) continue;
  // a line that the next one continues is not the whole command
  const next = lines.slice(i + 1).find(l => l.trim()) ?? '';
  const whole = line.includes('run:') && next.search(/\S/) <= line.indexOf('run:');
  // passed over only where it is wholly a test-runner line
  if (whole && /^\s*(?:- )?run: node(?: --max-old-space-size=\d+)? --test(?: --test-[\w-]+=[\w.-]+)*(?: [\w./-]+\.test\.mjs)+\s*$/.test(line)) continue;
  // a left-out script may carry options: it is not run whatever they are, and it is passed over only where the line is the whole command
  const named = /^\s*(?:- )?run: node (?:--max-old-space-size=\d+ )?([\w./-]+\.mjs)((?: --[\w-]+(?: [\w,][\w,-]*)?)*)\s*$/.exec(line);
  const out = named?.[1];
  if (whole && Object.hasOwn(LEFT_OUT, out ?? '')) { console.log(`not run: node ${out}${named[2]} (${LEFT_OUT[out]})`); continue; }
  const m = /^\s*(?:- )?run: node (scripts\/[\w.-]+\.mjs)((?: --[\w-]+)*)\s*$/.exec(line);
  if (!m || (line.includes('run:') && !whole)) fail(`ci.yml line ${i + 1} cannot be read: ${line.trim()}`);
  checks.push([m[1], ...m[2].split(' ').filter(Boolean)]);
}
if (!checks.length) fail('ci.yml names no short check');
for (const check of checks) {
  const name = check.join(' ');
  const r = spawnSync(process.execPath, check, { encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', maxBuffer: 1 << 24 });
  if (r.status !== 0) fail(`node ${name} is red\n` + (r.stdout + r.stderr).split('\n').slice(-20).join('\n'));
  const skipped = [...new Set((r.stdout + r.stderr).split(/\r?\n/).filter(l => /\bskipped\b/i.test(l) && !l.startsWith('::')))];
  console.log('ok node ' + name + (skipped.length ? ', with a part skipped:\n  ' + skipped.map(l => l.trim()).join('\n  ') : ''));
}
