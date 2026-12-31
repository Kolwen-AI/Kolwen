// Tests for the shell steps of the two publish workflows (publish-npm.yml and publish-pypi.yml). Each step's own text is cut out of the
// workflow file and run by bash, with only the environment keys the step declares, the ones the runner always sets and a heap cap for
// node. `curl` is a shell function that answers from made-up files, so nothing here reaches the network.
// Needs bash and jq, as the workflow's runner has; on a Windows machine without Git Bash and jq the step tests are skipped by name.
// Run: node --test scripts/publish-gate.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { registryAnswer, standsThere, report } from './registry-answer.mjs';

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
  assert.equal(r.output, `commit=${COMMIT}\nobject=${OTHER}\n`, why);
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
    const lines = workflow(name).split('\n  announce:\n')[0].split('\n'); // the announcing job has its own tests below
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
  assert.equal(manual.output, 'url=https://test.pypi.org/legacy/\nchosen=testpypi\n');
  assert.match(manual.out, /workflow_dispatch of py-v9\.8\.7 -> TestPyPI: only a pushed py-vX\.Y\.Z tag goes to real PyPI/);
  const pushed = target('push');
  assert.equal(pushed.output, 'url=\nchosen=pypi\n');
  assert.match(pushed.out, /py-v9\.8\.7 -> real PyPI/);
});

test('pypi: the job that publishes decides where to, from its own event and ref, and publishes to nothing it did not choose', { skip }, () => {
  const { build, publish } = jobs('pypi');
  assert.doesNotMatch(build, /^ {6}url:/m, 'the build job hands over no destination');
  assert.doesNotMatch(build, /Decide publish target/, 'the build job decides no destination');
  assert.match(publish, /^ {10}repository-url: \$\{\{ steps\.target\.outputs\.url \}\}$/m);
  assert.match(publish, /^ {8}id: target$/m);
  const at = publish.indexOf('Require a known destination');
  assert.ok(at > publish.indexOf('Decide publish target') && publish.slice(at).match(/^ {6}- /gm).length === 1, 'the check is the step right before the publish');
  assert.doesNotMatch(publish.slice(at).split(/^ {6}- /m)[0], /^ {8}(if|continue-on-error):/m, 'the check always runs, and its refusal stops the job');
  const run = (chosen, url) => inFolder(dir => runStep(dir, 'pypi', 'Require a known destination', { CHOSEN: chosen, URL: url }));
  const TEST_URL = 'https://test.pypi.org/legacy/';
  for (const [chosen, url] of [['pypi', ''], ['testpypi', TEST_URL]]) assert.equal(run(chosen, url).status, 0, chosen);
  for (const [chosen, url] of [['', ''], ['', TEST_URL], ['PyPI', ''], ['pypi ', ''], ['pypi', TEST_URL], ['testpypi', ''], ['testpypi', 'https://upload.pypi.org/legacy/'], ['pypi|', '']]) {
    const r = run(chosen, url);
    assert.equal(r.status, 1, JSON.stringify([chosen, url]));
    assert.match(r.out, /refusing to publish/);
  }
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

// Every command of every publish workflow: continued lines joined, comments cut, split where the shell starts another command,
// so each call is judged by its own flags.
const commandsOf = text => text.replaceAll('\r\n', '\n').replace(/\\\n\s*/g, ' ').split('\n')
  .map(l => l.replace(/("(?:\\.|[^"\\])*"|'[^']*')|(^|\s)#.*$/g, (m, quoted, space) => quoted ?? space)).flatMap(l => l.split(/&&|\|\||;|\|/)).map(c => c.trim()).filter(Boolean);
const publishCommands = () => readdirSync(join(ROOT, '.github/workflows')).filter(f => /^publish-.*\.ya?ml$/.test(f))
  .flatMap(f => commandsOf(readFileSync(join(ROOT, '.github/workflows', f), 'utf8')).map(c => f + ': ' + c));
const npmPublishes = list => list.filter(c => /\bnpm\s+publish\b/.test(c));
const npmBad = list => npmPublishes(list).filter(c => !/ --ignore-scripts(\s|$)/.test(c));
const pythonCalls = list => list.filter(c => /\bpip[0-9]*\s+install\b|\s-m\s*(pip|build)\b/.test(c));
const pythonBad = list => pythonCalls(list).filter(c => !/\bpython[0-9.]* -P -m ?/.test(c));

test('every npm publish command runs no package script', () => {
  const list = publishCommands();
  assert.ok(npmPublishes(list).length >= 1, 'a publish command is there');
  assert.deepEqual(npmBad(list), []);
});

test('every python module command keeps the working folder off the import path', () => {
  const list = publishCommands();
  assert.ok(pythonCalls(list).length >= 2, 'the install and the build commands are there');
  assert.deepEqual(pythonBad(list), []);
});

test('the flag checks judge each command on its own, not each line', () => {
  for (const line of ['npm publish a --ignore-scripts && npm publish b', 'npm publish # --ignore-scripts', 'echo " # " && npm publish', 'npm publish \\\n  --registry=x']) assert.equal(npmBad(commandsOf(line)).length, 1, line);
  for (const line of ['python -P -m build; python -m build', 'python -mbuild', 'python -m build # python -P -m build', 'python \\\n  -m pip install x']) assert.equal(pythonBad(commandsOf(line)).length, 1, line);
  for (const line of ['npm publish \\\n  --ignore-scripts', 'python -P -mbuild']) assert.deepEqual([...npmBad(commandsOf(line)), ...pythonBad(commandsOf(line))], [], line);
});

// The two jobs of a publish workflow, comments left out.
function jobs(name) {
  const text = workflow(name).split('\n').filter(l => !/^\s*#/.test(l)).join('\n');
  const build = text.indexOf('\n  build:\n'), publish = text.indexOf('\n  publish:\n');
  assert.ok(build !== -1 && publish > build, name + ': a build job, then a publish job');
  const announce = text.indexOf('\n  announce:\n');
  return { build: text.slice(build, publish), publish: text.slice(publish, announce > publish ? announce : undefined) };
}
const CHECK = 'Require exactly the files the build job named';
const OUT = { npm: ['one.tgz'], pypi: ['one.whl', 'two.tar.gz'] };
const AGAIN = 'Require the tag still names what was built';
const AGAIN_AFTER = 'Require the tag still names what was published';

for (const name of ['npm', 'pypi']) {
  for (const title of [AGAIN, AGAIN_AFTER]) test(`${name}: ${title === AGAIN ? 'right before the publish' : 'right before the Release is started'} the tag is read again, and a tag that is gone, moved, signed anew or unreadable stops the run`, { skip }, () => {
    const { publish } = jobs(name);
    assert.ok(publish.indexOf(AGAIN) > publish.indexOf(CHECK) && publish.indexOf(AGAIN) < publish.search(/npm publish|gh-action-pypi-publish@/), 'the read stands between the file check and the publish');
    const after = announceOf(name), again = after.indexOf(AGAIN_AFTER);
    assert.ok(again > after.indexOf('node scripts/registry-answer.mjs') && again < after.indexOf('create-release.yml/dispatches'), 'after the registry wait, before the dispatch');
    const run = (over = {}) => inFolder(dir => {
      const a = { ref: { object: { type: 'tag', sha: OTHER } }, tag: { object: { type: 'commit', sha: COMMIT } }, object: OTHER, built: COMMIT, ...over };
      mkdirSync(join(dir, 'answers'));
      for (const f of ['ref', 'tag']) if (a[f] !== null) writeFileSync(join(dir, 'answers', f + '.json'), typeof a[f] === 'string' ? a[f] : JSON.stringify(a[f]));
      return runStep(dir, name, title, { TAG: TAGS[name], REPO: 'example/example', TOKEN: 'made-up', OBJECT: a.object, BUILT: a.built, KW_ANSWERS: fwd(join(dir, 'answers')) });
    });
    const good = run();
    assert.equal(good.status, 0, good.out);
    const bad = {
      'the tag is gone': [{ ref: null }, /cannot read the tag/],
      'the tag names another object': [{ ref: { object: { type: 'tag', sha: MAIN } } }, /names another object/],
      'the object names another commit': [{ tag: { object: { type: 'commit', sha: MAIN } } }, /names another commit/],
      'the tag answer is not JSON': [{ ref: 'not json' }, /cannot read the answer for the tag/],
      'the object is not answered': [{ tag: null }, /cannot read the tag object/],
      'the object answer is not JSON': [{ tag: 'not json' }, /cannot read the answer for the tag object/],
      'an answer without the fields': [{ ref: {} }, /names another object/],
      'no tag object handed over': [{ object: '' }, /named no tag object/],
      'no commit handed over': [{ built: '' }, /named no tag object/],
    };
    for (const [why, [over, words]] of Object.entries(bad)) {
      const r = run(over);
      assert.equal(r.status, 1, `${why}: ${r.out}`);
      assert.match(r.out, words, why);
    }
  });
}

for (const name of ['npm', 'pypi']) {
  test(`${name}: only the job that builds reads the repository, and only the job that publishes holds the id-token`, () => {
    const { build, publish } = jobs(name);
    assert.doesNotMatch(build, /id-token|^ {4}environment:/m);
    assert.match(publish, /^ {6}id-token: write/m);
    assert.match(publish, /^ {4}environment: /m);
    assert.match(publish, /^ {4}needs: build$/m);
    assert.doesNotMatch(publish, /actions\/checkout@|npm pack|-m\s*build\b|\bpip[0-9]*\b|scripts\/|py\/|npm\/|working-directory/);
    const at = publish.indexOf(CHECK), sends = publish.search(/npm publish|gh-action-pypi-publish@/);
    assert.ok(at !== -1 && at < sends, 'the files are checked before the publish step');
  });

  test(`${name}: the publish job takes exactly the files the build job named, from the commit it built`, { skip }, () => {
    const run = (change = () => {}, built = COMMIT) => inFolder(dir => {
      const made = join(dir, name === 'npm' ? 'dist' : 'py/dist');
      mkdirSync(made, { recursive: true });
      for (const f of [...OUT[name], 'notes.txt', '.hidden']) writeFileSync(join(made, f), f);
      writeFileSync(join(dir, 'output'), '');
      const sums = runStep(dir, name, 'Name the built files', { GITHUB_OUTPUT: fwd(join(dir, 'output')) });
      assert.equal(sums.status, 0, sums.out);
      for (const f of ['notes.txt', '.hidden']) assert.match(sums.out, new RegExp('not a build output, not uploaded: \\./' + f.replace('.', '\\.')), f);
      const list = readFileSync(join(dir, 'output'), 'utf8').replace(/^list<<KW_SUMS\n|\nKW_SUMS\n$/g, '');
      // The download holds the uploaded files alone.
      if (name === 'pypi') { mkdirSync(join(dir, 'dist')); for (const f of OUT[name]) writeFileSync(join(dir, 'dist', f), readFileSync(join(made, f))); }
      else for (const f of ['notes.txt', '.hidden']) rmSync(join(made, f));
      change(join(dir, 'dist'));
      return runStep(dir, name, CHECK, { SUMS: list, BUILT: built, GITHUB_SHA: COMMIT });
    });
    const good = run();
    assert.equal(good.status, 0, good.out);
    const bad = {
      'a file is missing': d => rmSync(join(d, OUT[name][0])),
      'one file too many': d => writeFileSync(join(d, 'three.tgz'), 'x'),
      'another content': d => writeFileSync(join(d, OUT[name][0]), 'other'),
      'a folder': d => mkdirSync(join(d, 'sub')),
    };
    for (const [why, change] of Object.entries(bad)) assert.equal(run(change).status, 1, why);
    assert.equal(run(undefined, OTHER).status, 1, 'another commit');
  });
}

// The stop step: every run ends red before the checkout and the build, and the job that holds the id-token waits for the job that stops.
const STOP = 'Publishing is switched off';
const KEYS = {
  step: ['name', 'run'],
  build: ['runs-on', 'timeout-minutes', 'permissions', 'outputs', 'steps'],
  publish: ['needs', 'runs-on', 'timeout-minutes', 'environment', 'permissions', 'outputs', 'steps'],
  announce: ['needs', 'if', 'runs-on', 'timeout-minutes', 'permissions', 'steps'],
};
// The keys that may stand at the margin of a publish workflow.
const MARGIN = /^(name|on|concurrency|permissions|jobs):( |$)/;
// Each line at the given depth must be a key the list names; blank and comment lines are passed.
function unknownKeys(what, lines, depth) {
  const problems = [];
  for (const line of lines) {
    if (/^\s*(#.*)?$/.test(line) || line.search(/\S/) > depth) continue;
    const key = new RegExp(`^ {${depth}}([\\w-]+):( |$)`).exec(line)?.[1];
    if (!KEYS[what].includes(key)) problems.push(`${what}: a key or line the test does not know: ${line.trim()}`);
  }
  return problems;
}
function stopProblems(text) {
  const at = text.indexOf('\n  publish:\n'), after = text.indexOf('\n  announce:\n'), build = text.slice(text.indexOf('\n  build:\n'), at);
  const publish = text.slice(at, after > at ? after : undefined), announce = after > at ? text.slice(after) : '';
  const steps = build.slice(build.indexOf('\n    steps:\n')).split(/^ {6}- /m).slice(1);
  const own = steps[1] ?? '';
  const [first = '', ...rest] = own.split('\n');
  const problems = [
    ...unknownKeys('step', [`        ${first}`, ...rest.filter(l => /^ {7}/.test(l))], 8),
    ...unknownKeys('build', build.split('\n').slice(2), 4),
    ...unknownKeys('publish', publish.split('\n').slice(2), 4),
    ...unknownKeys('announce', announce.split('\n').slice(2), 4),
  ];
  if (!own.startsWith(`name: ${STOP}\n`)) problems.push('the stop step is not the step right after the tag gate');
  if (!/^ {8}run: echo "::error::publishing is switched off until [^"\n]*"; exit 1$/m.test(own)) problems.push('the stop step does not end the job red with its message');
  for (const line of text.split('\n')) if (/^[^\s#]/.test(line) && !MARGIN.test(line)) problems.push(`a key or line at the margin the test does not know: ${line.trim()}`);
  if (!/^ {4}needs: build$/m.test(publish)) problems.push('the publish job does not wait for the build job');
  return problems;
}

test('publishing is switched off: a run stops red after the tag gate, before anything is built, and the publishing job waits for it', () => {
  for (const name of ['npm', 'pypi']) {
    const text = workflow(name);
    assert.deepEqual(stopProblems(text), [], name);
    const step = new RegExp(` {6}- name: ${STOP}\n {8}run: .*\n`).exec(text)[0];
    const planted = {
      'the line taken out': text.replace(step, ''),
      'moved behind the build': text.replace(step, '').replace('\n  publish:\n', `\n${step}  publish:\n`),
      'the publish job no longer waits': text.replace('\n    needs: build\n', '\n'),
      'the publish job runs after a failure': text.replace('\n    needs: build\n', '\n    needs: build\n    if: always()\n'),
      'the failure is ignored': text.replace(step, step + '        continue-on-error: true\n'),
      'ignored by a quoted key': text.replace(step, step + '        "continue-on-error": true\n'),
      'skipped by a quoted key': text.replace(step, step + "        'if': false\n"),
      'the publish job runs after a failure, by a quoted key': text.replace('\n    needs: build\n', '\n    needs: build\n    "if": always()\n'),
      'a shell for the whole file that runs nothing': text.replace('\njobs:\n', "\ndefaults:\n  run:\n    shell: 'true {0}'\n\njobs:\n"),
      'a shell for the whole file, with a space before the colon': text.replace('\njobs:\n', "\ndefaults :\n  run:\n    shell: 'true {0}'\n\njobs:\n"),
      'the failed build job is ignored, by a quoted key': text.replace('\n  build:\n', '\n  build:\n    "continue-on-error": true\n'),
    };
    for (const [why, changed] of Object.entries(planted)) {
      assert.notEqual(changed, text, `${name}: ${why} was not planted`);
      assert.notDeepEqual(stopProblems(changed), [], `${name}: ${why}`);
    }
  }
});

// What each job holds, read line by line to the end of its permissions block, and every mention of a stored secret. A line the reader cannot read is a problem.
function rightsProblems(text) {
  const lines = text.split('\n'), start = lines.indexOf('jobs:'), held = {}, problems = [];
  let job = null, inBlock = false;
  for (const line of lines.slice(start + 1)) {
    if (/^\s*(#.*)?$/.test(line)) continue;
    const head = /^ {2}(\S.*?):\s*(#.*)?$/.exec(line);
    if (head) { job = head[1]; held[job] = []; inBlock = false; continue; }
    if (/^ {2}\S/.test(line)) { problems.push(`cannot read the job line "${line.trim()}"`); job = null; inBlock = false; continue; }
    if (inBlock && /^ {5}/.test(line)) {
      const m = /^ {6}(["']?)([\w-]+)\1: +(["']?)(read|write|none)\3\s*(#.*)?$/.exec(line);
      if (m) held[job].push(`${m[2]}: ${m[4]}`); else problems.push(`${job}: cannot read the permission line "${line.trim()}"`);
      continue;
    }
    inBlock = /^ {4}["']?permissions["']?:\s*(#.*)?$/.test(line);
    if (!inBlock && /^ {4}["']?permissions["']?:/.test(line)) problems.push(`${job}: cannot read "${line.trim()}"`);
  }
  const want = { build: ['contents: read'], publish: ['id-token: write'], announce: ['actions: write', 'contents: read'] };
  if (JSON.stringify(held) !== JSON.stringify(want)) problems.push('the jobs hold ' + JSON.stringify(held));
  for (const m of text.matchAll(/\bsecrets\b(\s*\.\s*(?:\w+|\*)|(?=\s*[[):},]))/gi)) if (!/^\s*\.\s*GITHUB_TOKEN$/.test(m[1])) problems.push('a stored secret: ' + m[0] + m.input.slice(m.index + m[0].length, m.index + m[0].length + 12));
  return problems;
}

test('each job of the two publish workflows holds these permissions and no other, and no stored secret', () => {
  for (const name of ['npm', 'pypi']) {
    const text = workflow(name);
    assert.deepEqual(rightsProblems(text), [], name);
    const inPublish = line => text.replace(/(\n      id-token: write[^\n]*\n)/, `$1${line}\n`);
    const planted = {
      'a permission in quotes': inPublish('      contents: "write"'),
      'a permission after a blank line': inPublish('\n      contents: write'),
      'a permission line it cannot read': inPublish('      contents: ${{ env.X }}'),
      'write-all': text.replace('\n    permissions:\n      contents: read\n', '\n    permissions: write-all\n'),
      'a job with a capital name': text + '  Extra:\n    runs-on: ubuntu-latest\n    permissions:\n      contents: write\n',
      'a secret by dot': text + '# ${{ secrets.OTHER }}\n',
      'a secret by index': text + "# ${{ secrets['OTHER'] }}\n",
      'a secret by a computed name': text + '# ${{ secrets[env.NAME] }}\n',
      'every secret at once': text + '# ${{ toJSON(secrets) }}\n',
      'secrets handed on': text + '    secrets: inherit\n',
      'a job written on one line': text + '  third: {permissions: {id-token: write}}\n',
      'every secret by a star': text + '# ${{ join(secrets.*) }}\n',
      'the token secret in small letters': text + '# ${{ secrets.github_token }}\n',
    };
    for (const [why, changed] of Object.entries(planted)) {
      assert.notEqual(changed, text, `${name}: ${why} was not planted`);
      assert.notDeepEqual(rightsProblems(changed), [], `${name}: ${why}`);
    }
    assert.deepEqual(rightsProblems(text.replaceAll('${{ secrets.GITHUB_TOKEN }}', '${{ github.token }}')), [], name + ': github.token alone');
  }
});

test('the trust page and the risk register name the gate of both publish workflows, not of one', () => {
  for (const [file, row] of [['docs/TRUST.md', /^\|[^|]*signed, annotated tag.*$/m], ['governance/risk-register.md', /^\| An unauthorised package release .*$/m]]) {
    const line = readFileSync(join(ROOT, file), 'utf8').match(row)[0];
    for (const name of ['npm', 'pypi']) assert.ok(line.includes('.github/workflows/publish-' + name + '.yml'), file + ' does not name publish-' + name + '.yml');
  }
});

// The registry's answer before a Release is announced: scripts/registry-answer.mjs, with the registry handed in.
const sha = text => createHash('sha256').update(text).digest('hex');
const ONE = 'https://registry.npmjs.org/kolwen/-/kolwen-9.8.7.tgz';
const npmSite = (over = {}) => ({ 'https://registry.npmjs.org/kolwen/9.8.7': JSON.stringify({ dist: { tarball: ONE } }), [ONE]: 'tar', ...over });
const pypiSite = files => ({ 'https://pypi.org/pypi/kolwen/9.8.7/json': JSON.stringify({ urls: Object.entries(files).map(([filename, body]) => ({ filename, digests: { sha256: sha(body) } })) }) });
const SUMS = { npm: `${sha('tar')}  ./kolwen-9.8.7.tgz`, pypi: `${sha('w')}  ./a.whl\n${sha('s')}  ./a.tar.gz` };
// `sites` is one map for every ask, or a list of them: the next one after each wait.
async function ask(registry, sites, over = {}) {
  const list = [sites].flat(), asked = [], waits = [];
  let now = 0;
  const answer = await registryAnswer({ registry, version: '9.8.7', sums: SUMS[registry], ...over }, {
    fetchImpl: async (url, init) => {
      assert.equal(init.redirect, 'error');
      assert.ok(init.signal, 'every request has a deadline');
      asked.push(url);
      const body = list[Math.min(waits.length, list.length - 1)][url];
      return body === undefined ? new Response('', { status: 404 }) : new Response(body);
    },
    sleep: async ms => { waits.push(ms); now += ms; }, clock: () => now,
  });
  return { ...answer, asked, waits };
}

test('the registry answers yes only where the built files stand there with the built digests', async () => {
  assert.equal((await ask('npm', npmSite())).ok, true);
  assert.equal((await ask('pypi', pypiSite({ 'a.whl': 'w', 'a.tar.gz': 's' }))).ok, true);
});

test('a version that is not there yet is asked again, within a stated bound, and never counts as there', async () => {
  const late = await ask('npm', [{}, {}, npmSite()]);
  assert.equal(late.ok, true);
  assert.equal(late.waits.length, 2);
  for (const registry of ['npm', 'pypi']) {
    const never = await ask(registry, {});
    assert.match(never.reason, /is not on/);
    assert.ok(never.waits.length < 15 && never.waits.reduce((a, b) => a + b, 0) < 600_000, `${registry}: ${never.waits.length} waits`);
  }
});

test('a wrong digest, a missing file, one file more, an unreadable answer, another host or an oversized body is a refusal that names it', async () => {
  const cases = {
    'npm digest': ['npm', npmSite({ [ONE]: 'other' }), /another digest/],
    'pypi digest': ['pypi', pypiSite({ 'a.whl': 'w', 'a.tar.gz': 'other' }), /another digest/],
    'a file missing': ['pypi', pypiSite({ 'a.whl': 'w' }), /a\.tar\.gz is missing/],
    'one file more': ['pypi', pypiSite({ 'a.whl': 'w', 'a.tar.gz': 's', 'b.whl': 'b' }), /was not built: b\.whl/],
    'not JSON': ['npm', { 'https://registry.npmjs.org/kolwen/9.8.7': '<html>' }, /cannot be read/],
    'no files list': ['pypi', { 'https://pypi.org/pypi/kolwen/9.8.7/json': '{}' }, /cannot be read/],
    'no tarball address': ['npm', { 'https://registry.npmjs.org/kolwen/9.8.7': '{}' }, /not on the registry/],
    'another host': ['npm', { 'https://registry.npmjs.org/kolwen/9.8.7': JSON.stringify({ dist: { tarball: 'https://registry.npmjs.org.example/kolwen-9.8.7.tgz' } }) }, /not on the registry/],
    'plain http': ['npm', { 'https://registry.npmjs.org/kolwen/9.8.7': JSON.stringify({ dist: { tarball: ONE.replace('https', 'http') } }) }, /not on the registry/],
    'a body over the bound': ['npm', { 'https://registry.npmjs.org/kolwen/9.8.7': ' '.repeat(1_000_001) }, /over 1000000 bytes/],
  };
  for (const [why, [registry, site, words]] of Object.entries(cases)) {
    const r = await ask(registry, site);
    assert.equal(r.ok, false, why);
    assert.match(r.reason, words, why);
    assert.equal(r.waits.length, 0, why + ': not asked again');
    assert.ok(r.asked.every(u => /^https:\/\/(registry\.npmjs\.org|pypi\.org)\//.test(u)), why);
  }
  const down = await registryAnswer({ registry: 'npm', version: '9.8.7', sums: SUMS.npm }, { fetchImpl: async () => { throw new Error('no network'); } });
  assert.match(down.reason, /cannot be read: no network/);
  assert.match((await ask('npm', npmSite(), { sums: '' })).reason, /built files cannot be read/);
  assert.match((await ask('npm', npmSite(), { version: '9.8.7-rc1' })).reason, /not an X\.Y\.Z/);
  // the registry's words go into a log line the runner reads: a line end in them must not start a line of their own
  const odd = await ask('pypi', pypiSite({ 'a.whl': 'w', 'a.tar.gz': 's', 'b\r\n::stop-commands::x': 'b' }));
  assert.match(odd.reason, /was not built: b ::stop-commands::x/);
  assert.doesNotMatch(odd.reason, /[\r\n]/);
});

// The last job of each publish workflow: after the publish, the registry's answer, then the dispatch that posts the Release.
const announceOf = name => workflow(name).split('\n  announce:\n')[1] ?? '';

test('the announcing job waits for the publish, asks the registry first, and only then starts create-release', () => {
  for (const name of ['npm', 'pypi']) {
    const job = announceOf(name);
    assert.match(job, /^ {4}needs: \[build, publish\]$/m, name);
    assert.doesNotMatch(job, /id-token|^ {4}environment:|\bgh |always\(\)|continue-on-error/m, name);
    assert.match(job, /^ {6}- uses: actions\/setup-node@[0-9a-f]{40} # v\S+\r?\n {8}with:\r?\n {10}node-version: "24\.22\.2"/m, name + ': the module runs on a pinned Node');
    const asks = job.indexOf('node scripts/registry-answer.mjs ' + name), starts = job.indexOf('actions/workflows/create-release.yml/dispatches');
    assert.ok(asks !== -1 && starts > asks, name + ': the answer, then the dispatch');
    assert.match(job, /^ {10}TAG: \$\{\{ github\.event_name == 'workflow_dispatch' && inputs\.tag \|\| github\.ref_name \}\}$/m);
    assert.doesNotMatch(job.split('\n').filter(l => !/^ {10}[A-Z_]+:/.test(l)).join('\n'), /inputs\.tag|github\.ref_name/, name + ': the tag reaches a script through the environment only');
  }
  assert.match(announceOf('pypi'), /^ {4}if: needs\.publish\.outputs\.chosen == 'pypi'$/m, 'what goes to TestPyPI announces nothing');
  assert.match(workflow('pypi'), /^ {6}chosen: \$\{\{ steps\.target\.outputs\.chosen \}\}$/m);
});

test('every built file is compared: each one missing, differing or not built gets its own FAIL line, and the last line says how many failed', async () => {
  const two = await ask('pypi', pypiSite({ 'a.whl': 'other', 'b\n.zip': 'b' }));
  assert.equal(two.ok, false);
  assert.deepEqual(report(two, 'py-v9.8.7'), [
    'FAIL a.whl: a.whl on pypi has another digest than the built one',
    'FAIL a.tar.gz: the built file a.tar.gz is missing on pypi',
    'FAIL b .zip: pypi holds a file that was not built: b .zip',
    '3 failed: the files of py-v9.8.7.',
  ]);
  assert.deepEqual(report(await ask('npm', npmSite()), 'npm-v9.8.7'), ['0 failed: the files of npm-v9.8.7.']);
  const late = await ask('pypi', {});
  assert.deepEqual(report(late, 'py-v9.8.7').map(l => l.split(':')[0]), ['FAIL a.whl', 'FAIL a.tar.gz', '2 failed'], 'a version still not there when the time is over fails every built file, once');
  assert.deepEqual(report(await ask('npm', npmSite(), { sums: '' }), 'npm-v9.8.7'), ['FAIL npm-v9.8.7: the list of built files cannot be read', '1 failed: the files of npm-v9.8.7.']);
  assert.deepEqual(report(await standsThere('npm-v9.8.7', { fetchImpl: async () => new Response('', { status: 404 }) }), 'npm-v9.8.7'), ['FAIL npm-v9.8.7: kolwen 9.8.7 is not on npm', '1 failed: the files of npm-v9.8.7.']);
});

test('slow answers end at the total, before the asks run out', async () => {
  let now = 0, asks = 0;
  const r = await registryAnswer({ registry: 'npm', version: '9.8.7', sums: SUMS.npm }, {
    fetchImpl: async () => { asks += 1; now += 100_000; return new Response('', { status: 404 }); }, sleep: async ms => { now += ms; }, clock: () => now,
  });
  assert.equal(r.ok, false);
  assert.ok(asks < 6, `${asks} asks`);
  assert.ok(now <= 600_000 + 100_000, `${now} ms: no ask starts after the total`);
});

test('each request is given what is left of the total, and none starts when nothing is left', async () => {
  const run = async took => {
    let now = 0;
    const given = [];
    const sites = npmSite();
    const r = await registryAnswer({ registry: 'npm', version: '9.8.7', sums: SUMS.npm }, {
      fetchImpl: async url => { now += took; return new Response(sites[url]); }, clock: () => now, signal: ms => { given.push(ms); return undefined; },
    });
    return { r, given };
  };
  assert.deepEqual((await run(1000)).given, [30_000, 30_000]);
  assert.deepEqual((await run(590_000)).given, [30_000, 10_000]);
  const spent = await run(600_000);
  assert.deepEqual(spent.given, [30_000]);
  assert.match(spent.r.reason, /the total time for asking is spent/);
});

test('a tarball over its bound is refused by its size, and any answer but 200 and 404 is refused at once', async () => {
  const big = await ask('npm', npmSite({ [ONE]: 'x'.repeat(20_000_001) }));
  assert.match(big.reason, /the body is over 20000000 bytes/);
  for (const status of [204, 206, 403, 410, 429, 500]) {
    let asks = 0;
    const r = await registryAnswer({ registry: 'npm', version: '9.8.7', sums: SUMS.npm }, { fetchImpl: async () => { asks += 1; return new Response(null, { status }); }, sleep: async () => {} });
    assert.match(r.reason, new RegExp(`answered ${status}$`), String(status));
    assert.equal(asks, 1, String(status));
  }
});

test('a package tag starts no Release by its push; the other release tags still do', () => {
  const patterns = [...readFileSync(join(ROOT, '.github/workflows/create-release.yml'), 'utf8').split(/^ {4}tags:\r?$/m)[1].split(/^ {2}workflow_dispatch:/m)[0].matchAll(/^ {6}- '([^']+)'/gm)].map(m => m[1]);
  // GitHub's rule for a list with "!": the last pattern that matches decides.
  const starts = tag => patterns.reduce((hit, p) => (new RegExp('^' + p.replace(/^!/, '').replaceAll('.', '\\.').replaceAll('*', '[^/]*') + '$').test(tag) ? !p.startsWith('!') : hit), false);
  for (const tag of ['npm-v1.2.3', 'py-v1.2.3', 'py-v1.2.3rc1']) assert.equal(starts(tag), false, tag);
  for (const tag of ['v1.2.3', 'tool-v1.2.3']) assert.equal(starts(tag), true, tag);
});

test('a release started by hand for a package tag stops where the registry does not hold the version, or cannot be read', async () => {
  const site = map => async url => (url in map ? new Response(map[url]) : new Response('', { status: 404 }));
  const npm = { 'https://registry.npmjs.org/kolwen/9.8.7': '{"version":"9.8.7"}' }, pypi = { 'https://pypi.org/pypi/kolwen/9.8.7/json': '{"info":{"version":"9.8.7"}}' };
  assert.equal((await standsThere('npm-v9.8.7', { fetchImpl: site(npm) })).ok, true);
  assert.equal((await standsThere('py-v9.8.7', { fetchImpl: site(pypi) })).ok, true);
  assert.match((await standsThere('npm-v9.8.8', { fetchImpl: site(npm) })).reason, /is not on npm/);
  assert.match((await standsThere('py-v9.8.7', { fetchImpl: site({}) })).reason, /is not on pypi/);
  assert.match((await standsThere('npm-v9.8.7', { fetchImpl: site({ 'https://registry.npmjs.org/kolwen/9.8.7': '<html>' }) })).reason, /cannot be read/);
  assert.match((await standsThere('npm-v9.8.7', { fetchImpl: site({ 'https://registry.npmjs.org/kolwen/9.8.7': '{}' }) })).reason, /does not name/);
  assert.match((await standsThere('py-v9.8.7', { fetchImpl: async () => new Response('', { status: 503 }) })).reason, /cannot be read/);
  assert.match((await standsThere('npm-v../x', {})).reason, /not an npm-v or py-v tag/);
});

test('the by-hand path asks the registry before anything is written, for package tags only', () => {
  const text = readFileSync(join(ROOT, '.github/workflows/create-release.yml'), 'utf8').replaceAll('\r\n', '\n');
  const at = text.indexOf('run: node canon/scripts/registry-answer.mjs standing'), writes = text.indexOf('- name: Re-point the launch-form Release');
  assert.ok(at !== -1 && at < writes && at < text.indexOf('- name: Ensure the GitHub Release exists'), 'the ask stands before the writes');
  const step = text.slice(text.lastIndexOf('      - name:', at), at);
  assert.match(step, /if: steps\.gate\.outputs\.post == 'true' && \(startsWith\(steps\.gate\.outputs\.tag, 'npm-v'\) \|\| startsWith\(steps\.gate\.outputs\.tag, 'py-v'\)\)/);
  assert.match(step, /TAG: \$\{\{ steps\.gate\.outputs\.tag \}\}/);
});

// The command line is what the workflows read: its exit code, not the object the functions return. The registry is a stand-in in the child.
test('the command line of the registry question ends 1 on a refusal and 0 on a yes, in both of its uses', () => {
  const site = { [ONE]: 'tar', 'https://registry.npmjs.org/kolwen/9.8.7': JSON.stringify({ version: '9.8.7', dist: { tarball: ONE } }) };
  const standIn = `const site = ${JSON.stringify(site)}; globalThis.fetch = async url => (url in site ? new Response(site[url]) : new Response('', { status: 503 }));`;
  const cli = (use, env) => spawnSync(process.execPath, ['--max-old-space-size=256', '--import', 'data:text/javascript,' + encodeURIComponent(standIn), join(ROOT, 'scripts/registry-answer.mjs'), use],
    { encoding: 'utf8', timeout: 20000, killSignal: 'SIGKILL', env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot ?? '', ...env } });
  for (const [use, env, code, words] of [
    ['npm', { TAG: 'npm-v9.8.7', SUMS: SUMS.npm }, 0, /holds exactly the built files/],
    ['npm', { TAG: 'npm-v9.8.7', SUMS: SUMS.npm.replace(/^./, c => (c === '0' ? '1' : '0')) }, 1, /has another digest than the built one/],
    ['standing', { TAG: 'npm-v9.8.7' }, 0, /stands on its registry/],
    ['standing', { TAG: 'npm-v9.8.8' }, 1, /cannot be read/],
  ]) {
    const r = cli(use, env);
    assert.match(r.stdout + r.stderr, words, use);
    assert.equal(r.status, code, `${use} ${env.TAG}: ${r.stdout}${r.stderr}`);
  }
});
