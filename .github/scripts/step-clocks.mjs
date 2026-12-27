#!/usr/bin/env node
// step-clocks.mjs -- turns red before a step's clock does. Each test step of coverage.yml writes "<id> <seconds>"; the clocks are read from the workflow itself,
// so they stand once. Usage: node .github/scripts/step-clocks.mjs <workflow.yml> <seconds-file>
import fs from 'node:fs';
import { isMainModule } from '../../scripts/lib/entry-guard.mjs';

export const SHARE = 0.8;

// A test step is a step whose script runs `node --test`.
export function testSteps(workflow) {
  return workflow.split(/^ {6}- /m).slice(1).filter(s => /^\s*node --test\b/m.test(s)).map(s => ({
    name: /^name: (.*)$/m.exec(s)?.[1],
    id: /^ {8}id: (\S+)/m.exec(s)?.[1],
    clock: Number(/^ {8}timeout-minutes: (\d+)/m.exec(s)?.[1]) * 60,
  }));
}

export function overClock(workflow, seconds) {
  // A line is an id, one space and digits; anything else leaves its step with no time, or is named as it stands.
  const lines = seconds.split(/\r?\n/).filter(Boolean), good = lines.map(l => /^([\w-]+) (\d+)$/.exec(l));
  const taken = new Map(good.filter(Boolean).map(m => [m[1], m[2]]));
  const bad = lines.filter((_, i) => !good[i]).map(l => `a line of the seconds file is not an id, one space and digits: "${l}"`);
  const steps = testSteps(workflow);
  if (!steps.length) return ['no test step was read from the workflow'];
  return bad.concat(steps.flatMap(({ name, id, clock }) => {
    if (!id || !(clock > 0)) return [`step "${name}" has no id or no timeout-minutes`];
    if (!taken.has(id)) return [`step "${name}" wrote no time (it did not run, or was stopped before it could)`];
    const t = Number(taken.get(id));
    if (t <= clock * SHARE) return [];
    return [`step "${name}" took ${t} s of its ${clock} s clock, more than ${SHARE * 100} percent: move its slowest file into a step of its own`];
  }));
}

if (isMainModule(import.meta.url)) {
  const [workflow, file] = process.argv.slice(2);
  const problems = overClock(fs.readFileSync(workflow, 'utf8'), fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
  for (const p of problems) console.log('FAIL ' + p);
  if (problems.length) process.exitCode = 1;
}
