// Tests the dependabot-auto-merge workflow's two `if:` gates by reading them out of the workflow FILE
// (never a copy) and evaluating them against planted contexts. WORKFLOW and DEPLOY_CHECK may point elsewhere.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOW = process.env.WORKFLOW || join(ROOT, '.github/workflows/dependabot-auto-merge.yml');
const DEPLOY_CHECK = process.env.DEPLOY_CHECK || join(ROOT, '.github/workflows/deploy-check.yml');

const lines = readFileSync(WORKFLOW, 'utf8').split(/\r?\n/);

// The job gate is the job-level `if:` (4 spaces); the merge gate is the step-level `if:` (8 spaces).
function gateOf(indent) {
  const hit = lines.find(l => l.startsWith(' '.repeat(indent) + 'if: ${{') && !l.startsWith(' '.repeat(indent + 1)));
  if (!hit) return null;
  return hit.trim().replace(/^if:\s*\$\{\{\s*/, '').replace(/\s*\}\}\s*$/, '');
}
const jobExpr = gateOf(4);
const mergeExpr = gateOf(8);

// Translate the GitHub expression to JS over a planted context `c`.
function evaluate(expr, c) {
  const js = expr
    .replaceAll('github.event.pull_request.user.login', 'c.author')
    .replaceAll('github.actor', 'c.actor')
    .replaceAll('steps.meta.outputs.package-ecosystem', 'c.eco')
    .replaceAll('steps.meta.outputs.dependency-names', 'c.names')
    .replaceAll('steps.meta.outputs.update-type', 'c.upd');
  return Boolean(new Function('c', `return (${js});`)(c));
}
const accepted = (job, merge, c) => evaluate(job, c) && evaluate(merge, c);

const BOT = 'dependabot[bot]';
const NPM = 'npm_and_yarn';
const base = { author: BOT, actor: BOT, eco: NPM, names: 'wrangler', upd: 'version-update:semver-patch' };

const ACCEPT = [
  ['a lone wrangler patch', base],
  ['a lone wrangler minor', { ...base, upd: 'version-update:semver-minor' }],
];
const REFUSE = [
  ['a wrangler major', { ...base, upd: 'version-update:semver-major' }],
  ['an empty update-type', { ...base, upd: '' }],
  ['a second package (wrangler, ws)', { ...base, names: 'wrangler, ws' }],
  ['another package', { ...base, names: 'ws' }],
  ['another ecosystem (github-actions)', { ...base, eco: 'github-actions' }],
  ['another pull request author', { ...base, author: 'HetCreep' }],
  ['another actor', { ...base, actor: 'HetCreep' }],
];
const CASE = Object.fromEntries(REFUSE.map(([label, c]) => [label, c]));

test('the job gate and the merge gate are present in the file', () => {
  assert.ok(jobExpr, 'job-level if: not found');
  assert.ok(mergeExpr, 'merge-step if: not found (no arming gate in the file)');
});

for (const [label, c] of ACCEPT) {
  test(`ACCEPT ${label}`, () => {
    assert.ok(jobExpr && mergeExpr, 'gates missing');
    assert.equal(accepted(jobExpr, mergeExpr, c), true);
  });
}
for (const [label, c] of REFUSE) {
  test(`REFUSE ${label}`, () => {
    assert.ok(jobExpr && mergeExpr, 'gates missing');
    assert.equal(accepted(jobExpr, mergeExpr, c), false);
  });
}

test('the auto-merge file has no checkout step', () => {
  assert.equal(/actions\/checkout/.test(readFileSync(WORKFLOW, 'utf8')), false);
});

const deploy = readFileSync(DEPLOY_CHECK, 'utf8');
for (const p of ['package.json', 'package-lock.json']) {
  test(`deploy-check push paths include ${p}`, () => {
    const escaped = p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`^\\s*-\\s*'${escaped}'\\s*$`, 'm').test(deploy), `${p} not in paths`);
  });
}

test('deploy-check runs daily on one fixed minute and hour', () => {
  const m = deploy.match(/^\s*schedule:\s*\n(?:\s*#.*\n)*\s*-\s*cron:\s*'([^']+)'/m);
  assert.ok(m, 'no schedule cron in deploy-check.yml');
  const f = m[1].trim().split(/\s+/);
  assert.equal(f.length, 5, 'cron must have five fields');
  assert.match(f[0], /^\d+$/, 'minute must be fixed');
  assert.match(f[1], /^\d+$/, 'hour must be fixed');
  assert.deepEqual(f.slice(2), ['*', '*', '*'], 'day-of-month, month and day-of-week must be *');
});

// Mutants, in memory only: drop one clause of a gate; the refused case must then be accepted.
// A mutant test FAILS if the gate's clause count changes, so the mutants can never silently disappear.
const clauses = expr => expr.split(' && ');
const mergeClauses = mergeExpr ? clauses(mergeExpr) : [];
const jobClauses = jobExpr ? clauses(jobExpr) : [];
const shapeOk = mergeClauses.length === 3 && jobClauses.length === 2;

test('the gates have the clause shape the mutants assume', () => {
  assert.ok(jobExpr && mergeExpr, 'gates missing');
  assert.equal(mergeClauses.length, 3, `merge gate has ${mergeClauses.length} clauses, expected 3`);
  assert.equal(jobClauses.length, 2, `job gate has ${jobClauses.length} clauses, expected 2`);
});

const without = (list, drop) => list.filter(x => !drop(x)).join(' && ');

test('mutant: drop the ecosystem clause lets another ecosystem through', () => {
  assert.ok(shapeOk, 'gate shape changed');
  const [eco] = mergeClauses;
  const m = without(mergeClauses, x => x === eco);
  assert.equal(accepted(jobExpr, m, CASE['another ecosystem (github-actions)']), true);
});
test('mutant: drop the dependency-names clause lets a second package through', () => {
  assert.ok(shapeOk, 'gate shape changed');
  const names = mergeClauses[1];
  const m = without(mergeClauses, x => x === names);
  assert.equal(accepted(jobExpr, m, CASE['a second package (wrangler, ws)']), true);
});
test('mutant: drop the update-type clause lets a major through', () => {
  assert.ok(shapeOk, 'gate shape changed');
  const upd = mergeClauses[2];
  const m = without(mergeClauses, x => x === upd);
  assert.equal(accepted(jobExpr, m, CASE['a wrangler major']), true);
});
test('mutant: drop the actor clause lets another actor through', () => {
  assert.ok(shapeOk, 'gate shape changed');
  const m = without(jobClauses, x => x.includes('github.actor'));
  assert.equal(accepted(m, mergeExpr, CASE['another actor']), true);
});
test('mutant: drop the author clause lets another author through', () => {
  assert.ok(shapeOk, 'gate shape changed');
  const m = without(jobClauses, x => x.includes('user.login'));
  assert.equal(accepted(m, mergeExpr, CASE['another pull request author']), true);
});
