// Tests for the shell steps of the two publish workflows (publish-npm.yml and publish-pypi.yml). Each step's own text is cut out of the
// workflow file and run by bash, with only the environment keys the step declares, the ones the runner always sets and a heap cap for
// node. `curl` is a shell function that answers from made-up files, so nothing here reaches the network.
// Needs bash and jq, as the workflow's runner has; on a Windows machine without Git Bash and jq the step tests are skipped by name.
// Run: node --test scripts/publish-gate.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const fwd = p => p.replaceAll('\\', '/');
const COMMIT = '0123456789abcdef0123456789abcdef01234567';
const OTHER = 'fedcba9876543210fedcba9876543210fedcba98';
const MAIN = '89abcdef0123456789abcdef0123456789abcdef';
const TAGS = { npm: 'npm-v9.8.7', pypi: 'py-v9.8.7' };
const GATE = 'Require a signed annotated tag';
const VERSION = 'Require the tag to match the built version';
const VERSION_STEPS = { npm: 'Require the tag to match npm/package.json', pypi: VERSION };

// On Windows a bare `bash` can be another system's shell, so Git's own is taken, from where git keeps it.
function findBash() {
  if (process.platform !== 'win32') return 'bash';
  const git = spawnSync('git', ['--exec-path'], { encoding: 'utf8', timeout: 30000 });
  const bash = join((git.stdout ?? '').trim(), '../../..', 'usr/bin/bash.exe');
  return existsSync(bash) ? bash : null;
}
const BASH = findBash();
const PATH_VALUE = [dirname(process.execPath), BASH && process.platform === 'win32' ? dirname(BASH) : null, process.env.PATH].filter(Boolean).join(delimiter);
const hasJq = BASH && spawnSync(BASH, ['--noprofile', '--norc', '-c', 'command -v jq'], { env: { PATH: PATH_VALUE }, timeout: 30000 }).status === 0;
const skip = process.platform === 'win32' && !hasJq && 'needs Git Bash and jq';

const workflow = name => readFileSync(join(ROOT, `.github/workflows/publish-${name}.yml`), 'utf8').replaceAll('\r\n', '\n');

// One step of a workflow: the keys of its `env:` block and the text of its `run: |` block. A step that is not found is an error.
function step(name, title) {
  const lines = workflow(name).split('\n');
  const at = lines.indexOf(`      - name: ${title}`);
  assert.notEqual(at, -1, `publish-${name}.yml has no step "${title}"`);
  const next = lines.findIndex((l, i) => i > at && /^ {6}- /.test(l));
  const own = lines.slice(at + 1, next === -1 ? lines.length : next);
  const run = own.indexOf('        run: |');
  assert.notEqual(run, -1, `the step "${title}" has no run block`);
  const keys = own.slice(0, run).map(l => /^ {10}([A-Z_]+):/.exec(l)?.[1]).filter(Boolean);
  const body = [];
  for (const l of own.slice(run + 1)) { if (l.trim() && !l.startsWith(' '.repeat(10))) break; body.push(l.slice(10)); }
  return { keys, script: body.join('\n') };
}

// The made-up API. It answers the calls the steps make and nothing else; a missing answer is a failed request.
const STUBS = `curl() {
  local url= out= p f
  while [ $# -gt 0 ]; do
    case "$1" in -o) out=$2; shift ;; -H|--max-time) shift ;; https://*) url=$1 ;; esac
    shift
  done
  p=\${url#https://api.github.com/repos/example/example/}
  case "$p" in
    contents/*\\?ref=${COMMIT}) p=\${p#contents/}; cat "$KW_ROOT/\${p%%\\?*}" > "$out"; return ;;
    git/ref/tags/*) f=ref ;;
    git/tags/*) f=tag ;;
    git/ref/heads/main) f=main ;;
    compare/${MAIN}...${COMMIT}) f=compare ;;
    *) f=none ;;
  esac
  [ -f "$KW_ANSWERS/$f.json" ] || { echo "curl: (22) 404" >&2; return 22; }
  cat "$KW_ANSWERS/$f.json"
}
jq() { command jq "$@" | tr -d '\\r'; }
`;

function runStep(dir, name, title, values) {
  const { keys, script } = step(name, title);
  const file = join(dir, 'step.sh');
  writeFileSync(file, STUBS + script + '\n');
  const env = { PATH: PATH_VALUE, SystemRoot: process.env.SystemRoot ?? '', HOME: dir, TMPDIR: dir, TEMP: dir, TMP: dir, NODE_OPTIONS: '--max-old-space-size=2048' };
  for (const k of ['GITHUB_REF', 'GITHUB_SHA', 'GITHUB_EVENT_NAME', 'RUNNER_TEMP', 'GITHUB_OUTPUT', 'KW_ROOT', 'KW_ANSWERS']) env[k] = values[k] ?? '';
  for (const k of keys) env[k] = values[k] ?? '';
  const r = spawnSync(BASH, ['--noprofile', '--norc', '-e', fwd(file)], { cwd: dir, env, encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL' });
  assert.equal(r.error, undefined, `bash did not finish: ${r.error?.code}`);
  return { status: r.status, out: r.stdout + r.stderr };
}

function inFolder(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'publish-gate-'));
  try { return fn(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}

// The tag gate of one workflow against made-up answers. `over` replaces an answer (null: the request fails; a string: sent as it is) or a value of the run.
function gate(name, over = {}) {
  return inFolder(dir => {
    const tag = over.tagName ?? TAGS[name];
    const a = {
      ref: { object: { type: 'tag', sha: OTHER } },
      tag: { tag, object: { type: 'commit', sha: COMMIT }, verification: { verified: true, reason: 'valid' } },
      main: { object: { type: 'commit', sha: MAIN } },
      compare: { status: 'behind' },
      event: 'push', runRef: `refs/tags/${tag}`, sha: COMMIT, ...over,
    };
    for (const d of ['answers', 'temp']) mkdirSync(join(dir, d));
    for (const f of ['ref', 'tag', 'main', 'compare']) {
      if (a[f] !== null) writeFileSync(join(dir, 'answers', f + '.json'), typeof a[f] === 'string' ? a[f] : JSON.stringify(a[f]));
    }
    writeFileSync(join(dir, 'output'), '');
    const r = runStep(dir, name, GATE, {
      TAG: tag, REPO: 'example/example', TOKEN: 'made-up', EVENT_NAME: a.event, GITHUB_EVENT_NAME: a.event, GITHUB_REF: a.runRef, GITHUB_SHA: a.sha,
      KW_ROOT: fwd(ROOT), KW_ANSWERS: fwd(join(dir, 'answers')), RUNNER_TEMP: fwd(join(dir, 'temp')), GITHUB_OUTPUT: fwd(join(dir, 'output')),
    });
    return { ...r, output: readFileSync(join(dir, 'output'), 'utf8') };
  });
}

function passes(r, why) {
  assert.equal(r.status, 0, `${why}: ${r.out}`);
  assert.equal(r.output, `commit=${COMMIT}\n`, why);
}
function refused(r, words, why) {
  assert.notEqual(r.status, 0, `${why}: the gate did not refuse. It printed:\n${r.out}`);
  assert.match(r.out, words, why);
  assert.equal(r.output, '', `${why}: a refused gate hands no commit on`);
}

for (const name of ['npm', 'pypi']) {
  test(`${name}: a signed annotated tag of this name, at this run's commit, on main, passes and hands its commit on`, { skip }, () => {
    passes(gate(name), 'behind main');
    passes(gate(name, { compare: { status: 'identical' } }), 'the head of main');
  });

  test(`${name}: a release requires its commit on main, and an answer the gate can read`, { skip }, () => {
    for (const status of ['ahead', 'diverged']) refused(gate(name, { compare: { status } }), /is not on main/, status);
    refused(gate(name, { compare: {} }), /is not on main/, 'no status in the answer');
    refused(gate(name, { compare: 'not json' }), /is not on main/, 'an answer that is not JSON');
    refused(gate(name, { compare: null }), /cannot compare/, 'the compare request fails');
    refused(gate(name, { main: null }), /cannot read main/, 'the request for main fails');
    refused(gate(name, { main: {} }), /cannot read main/, 'no commit in the answer for main');
    refused(gate(name, { main: { object: { sha: MAIN.slice(0, 39) } } }), /cannot read main/, 'the answer for main is not 40 hex characters');
    refused(gate(name, { main: 'not json' }), /cannot read main/, 'the answer for main is not JSON');
  });

  test(`${name}: an unsigned tag and a lightweight tag are refused`, { skip }, () => {
    const tag = { tag: TAGS[name], object: { sha: COMMIT }, verification: { verified: false, reason: 'unsigned' } };
    refused(gate(name, { tag }), /does not verify \(reason: unsigned\)/, 'unsigned');
    refused(gate(name, { ref: { object: { type: 'commit', sha: COMMIT } } }), /LIGHTWEIGHT tag/, 'lightweight');
  });

  test(`${name}: the gate is the job's first step, neither it nor the version step can be skipped or ignored, and the checkout takes its commit`, () => {
    const lines = workflow(name).split('\n');
    const steps = lines.slice(lines.indexOf('    steps:') + 1);
    assert.equal(steps.find(l => /^ {6}- /.test(l)), `      - name: ${GATE}`);
    for (const title of [GATE, VERSION_STEPS[name]]) {
      const at = lines.indexOf(`      - name: ${title}`);
      assert.notEqual(at, -1, title);
      const next = lines.findIndex((l, i) => i > at && /^ {6}- /.test(l));
      assert.doesNotMatch(lines.slice(at + 1, next === -1 ? lines.length : next).join('\n'), /^ {8}(if|continue-on-error):/m, title);
    }
    const checkouts = steps.flatMap((l, i) => /actions\/checkout@/.test(l) ? [i] : []);
    assert.equal(checkouts.length, 1, 'one checkout step');
    const next = steps.findIndex((l, i) => i > checkouts[0] && /^ {6}- /.test(l));
    const own = steps.slice(checkouts[0], next === -1 ? steps.length : next).join('\n');
    assert.match(own, /^ {10}ref: \$\{\{ steps\.gate\.outputs\.commit \}\}$/m);
  });
}

test('pypi: the gate requires the tag object to carry the name of the tag being published, for every py-v tag', { skip }, () => {
  for (const tagName of ['py-v9.8.7', 'py-v9.8.7rc1']) {
    const tag = { tag: 'py-v9.8.6', object: { sha: COMMIT }, verification: { verified: true, reason: 'valid' } };
    refused(gate('pypi', { tagName, tag }), /reads py-v9\.8\.6, not py-v/, tagName);
    refused(gate('pypi', { tagName, tag: { ...tag, tag: undefined } }), /carries no readable name/, `${tagName}, no name`);
  }
});

test('pypi: a run is a tag push or a manual run, started on the tag, at the tag\'s commit', { skip }, () => {
  passes(gate('pypi', { event: 'workflow_dispatch' }), 'a manual run started from the tag');
  refused(gate('pypi', { event: 'workflow_dispatch', runRef: 'refs/heads/main' }), /not on the tag py-v9\.8\.7/, 'a manual run from a branch');
  refused(gate('pypi', { sha: OTHER }), /is not the verified commit/, 'another commit');
  refused(gate('pypi', { event: 'schedule' }), /only a workflow_dispatch or a tag push/, 'another event');
});

test('pypi: a tag that goes to TestPyPI is not held to main, and the log says so', { skip }, () => {
  const r = gate('pypi', { tagName: 'py-v9.8.7rc1', main: null, compare: null });
  passes(r, 'a pre-release off main');
  assert.match(r.out, /py-v9\.8\.7rc1 .*TestPyPI.*main/);
});

test('pypi: a manual run goes to TestPyPI and the log gives that reason; a pushed release tag goes to real PyPI', { skip }, () => {
  const target = event => inFolder(dir => {
    writeFileSync(join(dir, 'output'), '');
    const r = runStep(dir, 'pypi', 'Decide publish target', { EVENT: event, REF_TYPE: 'tag', REF_NAME: 'py-v9.8.7', GITHUB_OUTPUT: fwd(join(dir, 'output')) });
    return { ...r, output: readFileSync(join(dir, 'output'), 'utf8') };
  });
  const manual = target('workflow_dispatch');
  assert.equal(manual.status, 0, manual.out);
  assert.equal(manual.output, 'url=https://test.pypi.org/legacy/\n');
  assert.match(manual.out, /workflow_dispatch of py-v9\.8\.7 -> TestPyPI: only a pushed py-vX\.Y\.Z tag goes to real PyPI/);
  const pushed = target('push');
  assert.equal(pushed.output, 'url=\n');
  assert.match(pushed.out, /py-v9\.8\.7 -> real PyPI/);
});

test('pypi: a release tag requires the package source to report the version pyproject.toml declares', { skip }, () => {
  const run = (source, tag = 'py-v9.8.7') => inFolder(dir => {
    mkdirSync(join(dir, 'py/src/kolwen'), { recursive: true });
    writeFileSync(join(dir, 'py/pyproject.toml'), '[project]\nname = "kolwen"\nversion = "9.8.7"\n');
    writeFileSync(join(dir, 'py/src/kolwen/__init__.py'), source);
    return runStep(dir, 'pypi', VERSION, { TAG: tag });
  });
  const good = run('"""Doc."""\n\n__version__ = "9.8.7"\n__all__ = ["__version__"]\n');
  assert.equal(good.status, 0, good.out);
  const bad = {
    'another version': '__version__ = "9.8.6"\n',
    'no version': '__all__ = []\n',
    'single quotes': "__version__ = '9.8.7'\n",
    'two assignments': '__version__ = "9.8.7"\n__version__ = "9.8.6"\n',
  };
  for (const [why, source] of Object.entries(bad)) {
    const r = run(source);
    assert.equal(r.status, 1, `${why}: ${r.out}`);
    assert.match(r.out, /__version__/, why);
  }
  const pre = run('__version__ = "9.8.6"\n', 'py-v9.8.7rc1');
  assert.equal(pre.status, 0, `a tag that goes to TestPyPI: ${pre.out}`);
});

test('the package source in this tree states its version in the one shape the release gate reads', () => {
  const source = readFileSync(join(ROOT, 'py/src/kolwen/__init__.py'), 'utf8').split(/\r?\n/);
  const lines = source.filter(l => l.startsWith('__version__'));
  assert.equal(lines.length, 1, lines.join(' | '));
  assert.match(lines[0], /^__version__ = "[^"]+"$/);
});

test('each publish group that never cancels also queues every waiting run (queue: max)', () => {
  for (const name of ['npm', 'pypi']) {
    const block = /^concurrency:\n((?: {2}.*\n)+)/m.exec(workflow(name));
    assert.ok(block, `publish-${name}.yml has a concurrency block`);
    assert.match(block[1], /^ {2}cancel-in-progress: false$/m, name);
    assert.match(block[1], /^ {2}queue: max$/m, name);
  }
});

// Every command line of every publish workflow, comments left out, so a line added later is held too.
const publishLines = () => readdirSync(join(ROOT, '.github/workflows')).filter(f => /^publish-.*\.ya?ml$/.test(f))
  .flatMap(f => readFileSync(join(ROOT, '.github/workflows', f), 'utf8').split(/\r?\n/).filter(l => !/^\s*#/.test(l)).map(l => f + ': ' + l.trim()));

test('every npm publish line runs no package script', () => {
  const lines = publishLines().filter(l => /\bnpm\s+publish\b/.test(l));
  assert.ok(lines.length >= 1, 'a publish line is there');
  assert.deepEqual(lines.filter(l => !/ --ignore-scripts(\s|$)/.test(l)), []);
});

test('every python module line keeps the working folder off the import path', () => {
  const lines = publishLines().filter(l => /\bpip[0-9]*\s+install\b|\s-m\s+(pip|build)\b/.test(l));
  assert.ok(lines.length >= 2, 'the install and the build lines are there');
  assert.deepEqual(lines.filter(l => !/\bpython[0-9.]* -P -m /.test(l)), []);
});
