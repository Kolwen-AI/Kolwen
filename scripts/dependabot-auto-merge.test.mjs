// Tests the dependabot-auto-merge workflow's two `if:` gates by reading them out of the workflow FILE
// (never a copy) and evaluating them against planted contexts. WORKFLOW may point at another file.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const WORKFLOW = process.env.WORKFLOW || join(ROOT, '.github/workflows/dependabot-auto-merge.yml');
const DEPLOY = join(ROOT, '.github/workflows/deploy-check.yml');

const text = readFileSync(WORKFLOW, 'utf8');
const lines = text.split(/\r?\n/);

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

const BOT = 'dependabot[bot]';
const NPM = 'npm_and_yarn'; // UNVERIFIED value at the pinned fetch-metadata SHA; see the return.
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

let failures = 0;
function check(label, fn) {
  try { fn(); console.log(`PASS ${label}`); }
  catch (e) { failures++; console.log(`FAIL ${label}: ${e.message.split('\n')[0]}`); }
}

check('the job gate and the merge gate are present in the file', () => {
  assert.ok(jobExpr, 'job-level if: not found');
  assert.ok(mergeExpr, 'merge-step if: not found (no arming gate in the file)');
});

// Evaluate per case, but only when the gates exist (a missing gate is reported as a failure above).
const gatesOk = Boolean(jobExpr && mergeExpr);
for (const [label, c] of ACCEPT) {
  check(`ACCEPT ${label}`, () => {
    assert.ok(gatesOk, 'gates missing');
    assert.equal(evaluate(jobExpr, c) && evaluate(mergeExpr, c), true);
  });
}
for (const [label, c] of REFUSE) {
  check(`REFUSE ${label}`, () => {
    assert.ok(gatesOk, 'gates missing');
    assert.equal(evaluate(jobExpr, c) && evaluate(mergeExpr, c), false);
  });
}

// Structure: no checkout in the auto-merge job (it holds a write token).
check('the auto-merge file has no checkout step', () => {
  assert.equal(/actions\/checkout/.test(text), false);
});

// deploy-check's push paths carry package.json and package-lock.json.
const deploy = readFileSync(DEPLOY, 'utf8');
for (const p of ['package.json', 'package-lock.json']) {
  check(`deploy-check push paths include ${p}`, () => {
    assert.ok(new RegExp(`^\\s*-\\s*'${p.replace('.', '\\.')}'\\s*$`, 'm').test(deploy), `${p} not in paths`);
  });
}

// Mutants, in memory only: remove one clause of a gate; the case that must be refused must then be accepted.
function clauses(expr) { return expr.split(' && '); }
const mergeClauses = mergeExpr ? clauses(mergeExpr) : [];
const jobClauses = jobExpr ? clauses(jobExpr) : [];
const mutantTable = [];
function mutant(name, expr, caseLabel, c) {
  const refused = REFUSE.find(([l]) => l === caseLabel)[1];
  const acceptedAfter = evaluate(expr, c) && evaluate(mergeExpr, c);
  mutantTable.push([name, caseLabel, acceptedAfter ? 'ACCEPTED (red)' : 'refused (survived)']);
  return acceptedAfter;
}
if (gatesOk && mergeClauses.length === 3 && jobClauses.length === 2) {
  const [eco, names, upd] = mergeClauses;
  // Remove each merge clause in turn; each mutant must let its refused case through.
  check('mutant: drop the ecosystem clause lets another ecosystem through', () => {
    const m = mergeClauses.filter(x => x !== eco).join(' && ');
    assert.equal(evaluate(jobExpr, REFUSE[4][1]) && evaluate(m, REFUSE[4][1]), true);
  });
  check('mutant: drop the dependency-names clause lets a second package through', () => {
    const m = mergeClauses.filter(x => x !== names).join(' && ');
    assert.equal(evaluate(jobExpr, REFUSE[2][1]) && evaluate(m, REFUSE[2][1]), true);
  });
  check('mutant: drop the update-type clause lets a major through', () => {
    const m = mergeClauses.filter(x => x !== upd).join(' && ');
    assert.equal(evaluate(jobExpr, REFUSE[0][1]) && evaluate(m, REFUSE[0][1]), true);
  });
  check('mutant: drop the actor clause lets another actor through', () => {
    const m = jobClauses.filter(x => !x.includes('github.actor')).join(' && ');
    assert.equal(evaluate(m, REFUSE[6][1]) && evaluate(mergeExpr, REFUSE[6][1]), true);
  });
  check('mutant: drop the author clause lets another author through', () => {
    const m = jobClauses.filter(x => !x.includes('user.login')).join(' && ');
    assert.equal(evaluate(m, REFUSE[5][1]) && evaluate(mergeExpr, REFUSE[5][1]), true);
  });
}

console.log(failures === 0 ? 'ALL PASS' : `${failures} FAILURE(S)`);
process.exit(failures === 0 ? 0 : 1);
