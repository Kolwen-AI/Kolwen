// Tests the dependabot-auto-merge workflow by reading its gates out of the workflow FILE, step by step
// (never by position, never a copy), and evaluating them against planted contexts. WORKFLOW and DEPLOY_CHECK may point elsewhere.
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOW = process.env.WORKFLOW || join(ROOT, '.github/workflows/dependabot-auto-merge.yml');
const DEPLOY_CHECK = process.env.DEPLOY_CHECK || join(ROOT, '.github/workflows/deploy-check.yml');

const text = readFileSync(WORKFLOW, 'utf8');
const lines = text.split(/\r?\n/);

// The text of one step, from its `- name:` line to the next step or the next job-level key.
function stepBlock(name) {
  const start = lines.findIndex(l => l === `      - name: ${name}`);
  if (start < 0) return '';
  const out = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^      - /.test(lines[i]) || /^\S/.test(lines[i]) || /^    \S/.test(lines[i])) break;
    out.push(lines[i]);
  }
  return out.join('\n');
}
// The step-level `if:` (8 spaces) of a step block, with the GitHub expression unwrapped.
function ifOf(block) {
  const m = block.match(/^ {8}if: \$\{\{ (.*) \}\}\s*$/m);
  return m ? m[1] : null;
}
const jobLine = lines.find(l => /^    if: \$\{\{ .* \}\}\s*$/.test(l));
const jobExpr = jobLine ? jobLine.replace(/^    if: \$\{\{ /, '').replace(/ \}\}\s*$/, '') : null;

const ARM_NAME = 'Enable auto-merge (lone wrangler patch or minor)';
const DISARM_NAME = 'Disarm auto-merge when the condition no longer holds';
const ARM = stepBlock(ARM_NAME);
const DISARM = stepBlock(DISARM_NAME);
const armExpr = ifOf(ARM);
const disarmExpr = ifOf(DISARM);

// Translate a GitHub expression to JS over a planted context `c`. `!cancelled()` is true in a run that is not cancelled.
function evaluate(expr, c) {
  const js = expr
    .replaceAll('!cancelled()', 'true')
    .replaceAll('github.event.pull_request.auto_merge.enabled_by.login', 'c.armedBy')
    .replaceAll('github.event.pull_request.user.login', 'c.author')
    .replaceAll('github.actor', 'c.actor')
    .replaceAll('steps.meta.outputs.package-ecosystem', 'c.eco')
    .replaceAll('steps.meta.outputs.dependency-names', 'c.names')
    .replaceAll('steps.meta.outputs.update-type', 'c.upd');
  return Boolean(new Function('c', `return (${js});`)(c));
}
// The arming step runs when the job gate and its own gate both hold.
const arms = (job, arm, c) => evaluate(job, c) && evaluate(arm, c);

const BOT = 'dependabot[bot]';
const NPM = 'npm_and_yarn';
const GA = 'github-actions[bot]';
const base = { author: BOT, actor: BOT, eco: NPM, names: 'wrangler', upd: 'version-update:semver-patch', armedBy: null };

const ACCEPT = [
  ['a lone wrangler patch', base],
  ['a lone wrangler minor', { ...base, upd: 'version-update:semver-minor' }],
];
const REFUSE = [
  ['a wrangler major', { ...base, upd: 'version-update:semver-major' }],
  ['an empty update-type', { ...base, upd: '' }],
  ['a second package (wrangler, ws)', { ...base, names: 'wrangler, ws' }],
  ['another package', { ...base, names: 'ws' }],
  ['an empty dependency-names', { ...base, names: '' }],
  ['another ecosystem (github-actions)', { ...base, eco: 'github-actions' }],
  ['an empty package-ecosystem', { ...base, eco: '' }],
  ['another pull request author', { ...base, author: 'HetCreep' }],
  ['another actor', { ...base, actor: 'HetCreep' }],
];
const CASE = Object.fromEntries(REFUSE.map(([label, c]) => [label, c]));

test('the job gate, the arming gate and the disarm step are present in the file', () => {
  assert.ok(jobExpr, 'job-level if: not found');
  assert.ok(armExpr, `step "${ARM_NAME}" has no if: (no arming gate in the file)`);
  assert.ok(disarmExpr, `step "${DISARM_NAME}" not found (no disarm)`);
});

for (const [label, c] of ACCEPT) {
  test(`ACCEPT ${label}`, () => {
    assert.ok(jobExpr && armExpr, 'gates missing');
    assert.equal(arms(jobExpr, armExpr, c), true);
  });
}
for (const [label, c] of REFUSE) {
  test(`REFUSE ${label}`, () => {
    assert.ok(jobExpr && armExpr, 'gates missing');
    assert.equal(arms(jobExpr, armExpr, c), false);
  });
}

// An armed pull request is disarmed when the condition stops holding; only what this workflow armed.
test('armed by the workflow, then a person pushes: disarmed, not armed', () => {
  assert.ok(disarmExpr, 'disarm step not found');
  const c = { ...base, actor: 'HetCreep', eco: '', names: '', upd: '', armedBy: GA };
  assert.equal(arms(jobExpr, armExpr, c), false);
  assert.equal(evaluate(disarmExpr, c), true);
});
test('armed, then Dependabot re-pushes a major: disarmed', () => {
  assert.ok(disarmExpr, 'disarm step not found');
  const c = { ...base, upd: 'version-update:semver-major', armedBy: GA };
  assert.equal(arms(jobExpr, armExpr, c), false);
  assert.equal(evaluate(disarmExpr, c), true);
});
test('armed, still a valid bump: armed, never disarmed', () => {
  assert.ok(disarmExpr, 'disarm step not found');
  const c = { ...base, armedBy: GA };
  assert.equal(arms(jobExpr, armExpr, c), true);
  assert.equal(evaluate(disarmExpr, c), false);
});
test('armed by the maintainer by hand: left alone', () => {
  assert.ok(disarmExpr, 'disarm step not found');
  const c = { ...base, upd: 'version-update:semver-major', armedBy: 'HetCreep' };
  assert.equal(evaluate(disarmExpr, c), false);
});
test('nothing armed: the disarm step is skipped', () => {
  assert.ok(disarmExpr, 'disarm step not found');
  const c = { ...base, upd: 'version-update:semver-major', armedBy: null };
  assert.equal(evaluate(disarmExpr, c), false);
});
// The disarm condition is the exact negation of the arming condition, and runs after a failed step too.
test('the disarm condition starts with !cancelled() and negates the arming condition', () => {
  assert.ok(disarmExpr && armExpr, 'disarm or arming condition missing');
  assert.ok(disarmExpr.startsWith('!cancelled() && '), 'disarm condition does not start with !cancelled() && ');
  assert.ok(disarmExpr.endsWith('!(' + armExpr + ')'), 'disarm condition does not end with !( arming condition )');
});

// The arming step pins the head it judged.
test('the arming step passes the event head through env and matches it', () => {
  assert.ok(ARM, 'arming step not found');
  assert.ok(ARM.includes('HEAD_SHA: ${{ github.event.pull_request.head.sha }}'), 'HEAD_SHA not set from the event head');
  assert.ok(ARM.includes('--match-head-commit "$HEAD_SHA"'), '--match-head-commit "$HEAD_SHA" not in the arming command');
});

// Exactly one line arms; it sits in the merge step; the trigger and the job permissions are pinned.
test('exactly one line arms, and it is in the arming step', () => {
  const arming = lines.filter(l => !l.trim().startsWith('#') && l.includes('gh pr merge') && !l.includes('--disable-auto'));
  assert.equal(arming.length, 1, `${arming.length} lines arm; expected 1`);
  assert.ok(ARM.includes(arming[0]), 'the arming line is not in the arming step');
});
test('the trigger is pull_request', () => {
  assert.ok(lines.some(l => l === 'on: pull_request'), 'trigger is not exactly on: pull_request');
  assert.equal(lines.some(l => /pull_request_target/.test(l)), false, 'pull_request_target found');
});
test('the job permissions are exactly contents: write and pull-requests: write', () => {
  const at = lines.findIndex(l => l === '    permissions:');
  assert.ok(at >= 0, 'job permissions block not found');
  const scopes = [];
  for (let i = at + 1; i < lines.length && /^      \S/.test(lines[i]); i++) scopes.push(lines[i].trim());
  assert.deepEqual(scopes.sort(), ['contents: write', 'pull-requests: write']);
});

test('the auto-merge file has no checkout step', () => {
  assert.equal(/actions\/checkout/.test(text), false);
});

const deploy = readFileSync(DEPLOY_CHECK, 'utf8');
test('deploy-check runs on a push to main, and no path of it is taken back', () => {
  const push = deploy.slice(deploy.indexOf('\n  push:'), deploy.indexOf('\nconcurrency:'));
  assert.match(push, /^ {4}branches: \[main\]$/m);
  assert.doesNotMatch(push, /^\s*-\s*['"]?!/m, 'a path that begins with "!" takes a trigger away');
});
for (const p of ['web/**', 'wrangler.jsonc', 'package.json', 'package-lock.json', 'worker/**']) {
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
// Clauses are found by content, never by position, and a shape test fails if the gate changes shape.
const clauses = expr => expr.split(' && ');
const armClauses = armExpr ? clauses(armExpr) : [];

test('the arming gate has the clause shape the mutants assume', () => {
  assert.ok(armExpr, 'arming gate missing');
  assert.equal(armClauses.length, 4, `arming gate has ${armClauses.length} clauses, expected 4`);
});

const without = (list, drop) => list.filter(x => !drop(x)).join(' && ');

test('mutant: drop the ecosystem clause lets another ecosystem through', () => {
  const m = without(armClauses, x => x.includes('package-ecosystem'));
  assert.equal(arms(jobExpr, m, CASE['another ecosystem (github-actions)']), true);
});
test('mutant: drop the dependency-names clause lets a second package through', () => {
  const m = without(armClauses, x => x.includes('dependency-names'));
  assert.equal(arms(jobExpr, m, CASE['a second package (wrangler, ws)']), true);
});
test('mutant: drop the update-type clause lets a major through', () => {
  const m = without(armClauses, x => x.includes('update-type'));
  assert.equal(arms(jobExpr, m, CASE['a wrangler major']), true);
});
test('mutant: drop the actor clause lets another actor through', () => {
  const m = without(armClauses, x => x.includes('github.actor'));
  assert.equal(arms(jobExpr, m, CASE['another actor']), true);
});
test('mutant: drop the author clause lets another author through', () => {
  assert.ok(jobExpr, 'job gate missing');
  assert.equal(arms('true', armExpr, CASE['another pull request author']), true);
});

// The front-door link check asks only the hosts its list reads as open or own. developers.cloudflare.com is closed on that list, so its link is a NOTE line, and
// the step passes no flag that would open a host.
test('the front-door link check keeps developers.cloudflare.com closed on its list, and its step passes no host flag', async () => {
  const { LINK_HOSTS } = await import(pathToFileURL(join(ROOT, 'scripts/lib/link-hosts.mjs')).href);
  const row = LINK_HOSTS.get('developers.cloudflare.com');
  assert.ok(row, 'the host has a line on the list');
  assert.equal(row.verdict, 'closed', 'the host is read as ' + row.verdict);
  const step = readFileSync(join(ROOT, '.github/workflows/front-door-links.yml'), 'utf8');
  assert.match(step, /^\s*node scripts\/front-door-links\.mjs "\$\{files\[@\]\}"/m);
  assert.doesNotMatch(step, /--skip-host|--open|--allow/);
  // a pull request is checked with the list of its base, which the checkout must reach, and the swap stands before the check
  assert.match(step, /^ {10}fetch-depth: 2\b/m);
  const swap = step.indexOf('git show HEAD^1:scripts/lib/link-hosts.mjs'), run = step.indexOf('node scripts/front-door-links.mjs "$');
  assert.ok(swap > 0 && swap < run && step.includes("if: github.event_name == 'pull_request'"), 'the base list is taken on a pull request, before the check');
});
