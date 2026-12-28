// Runs, before a push, the short checks CI runs: every `run: node scripts/<name>.mjs` line of .github/workflows/ci.yml, read from that file, so that the list
// is not kept twice. None of the lines run here needs the network. A test suite (`node --test`) is not run here, and two scripts are left out on purpose and named.
// Any other line that runs a script with node is refused by name, never passed over. The first red ends the run.
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const fail = why => { console.error('FAIL pre-push checks: ' + why); process.exit(1); };
let lines;
try { lines = readFileSync('.github/workflows/ci.yml', 'utf8').split(/\r?\n/); } catch { fail('.github/workflows/ci.yml cannot be read'); }
// The two left out, and why.
const LEFT_OUT = { 'brand/make-brand.mjs': 'it writes files into the tree', 'scripts/rendered-check.mjs': 'it needs a browser' };
const checks = [];
for (const [i, line] of lines.entries()) {
  if (line.trimStart().startsWith('#') || !/\bnode\s[^#]*\.mjs/.test(line) || /\bnode\s[^#]*--test\b/.test(line)) continue;
  const out = /^\s*(?:- )?run: node (?:--max-old-space-size=\d+ )?([\w./-]+\.mjs)\s*$/.exec(line)?.[1];
  if (Object.hasOwn(LEFT_OUT, out ?? '')) { console.log(`not run: node ${out} (${LEFT_OUT[out]})`); continue; }
  const m = /^\s*(?:- )?run: node (scripts\/[\w.-]+\.mjs)((?: --[\w-]+)*)\s*$/.exec(line);
  if (!m) fail(`ci.yml line ${i + 1} cannot be read: ${line.trim()}`);
  checks.push([m[1], ...m[2].split(' ').filter(Boolean)]);
}
if (!checks.length) fail('ci.yml names no short check');
for (const check of checks) {
  const name = check.join(' ');
  const r = spawnSync(process.execPath, check, { encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', maxBuffer: 1 << 24 });
  if (r.status !== 0) fail(`node ${name} is red\n` + (r.stdout + r.stderr).split('\n').slice(-20).join('\n'));
  console.log('ok node ' + name);
}
