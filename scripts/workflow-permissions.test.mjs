// Tests for surface-check rule 11 (a job-level `permissions:` block that checks the repository out must state `contents`), and for the line reader behind it.
//
// The rule reads workflow YAML by lines, so every row here plants ONE workflow in a throwaway repository of the tracked files and runs the real scripts/surface-check.mjs
// on it. Each row asserts the finding by file and line. A form the reader cannot read is a FINDING, never a pass: the reader fails closed on what it does not read, and
// each row below is a spelling a valid workflow may use that the old reader passed or misnamed. Each child runs under a heap cap and a kill timer, and no time is asserted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { overClock, testSteps } from '../.github/scripts/step-clocks.mjs';
import { builtFolder } from './lib/temp-copy.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const childEnv = dir => { const home = join(dir, '.sandbox-home'); mkdirSync(home, { recursive: true }); return { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, XDG_CONFIG_HOME: home }; };

// The tracked files of this tree in a throwaway repository (surface-check reads the tracked files with git).
function surfaceCopy() {
  return builtFolder(tmpdir(), 'rule11-', dir => {
    const env = childEnv(dir);
    const files = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 }).stdout.split('\0').filter(Boolean);
    for (const f of files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), readFileSync(join(ROOT, f))); }
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
  });
}
// One probe workflow, staged so that git lists it, then the real gate on the copy. Returns the exit status and the output.
function gateWith(dir, yaml) {
  mkdirSync(join(dir, '.github/workflows'), { recursive: true });
  writeFileSync(join(dir, '.github/workflows/probe.yml'), yaml);
  assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env: childEnv(dir), timeout: 60000 }).status, 0);
  const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/surface-check.mjs')], { encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL', cwd: dir, env: childEnv(dir), maxBuffer: 64 << 20 });
  assert.equal(r.error, undefined, 'surface-check was killed: ' + (r.error && r.error.code));
  return { status: r.status, out: r.stdout + r.stderr };
}
// The findings of the probe workflow only (the rest of the tree passes the gate, which the baseline test holds).
const probeLines = out => out.split('\n').filter(l => l.includes('.github/workflows/probe.yml:'));

test('gateWith returns the exit status: a probe with a finding exits 1, and a probe with none exits 0', () => {
  const dir = surfaceCopy();
  try {
    const bad = gateWith(dir, 'name: probe\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n    permissions:\n      pull-requests: write\n    steps:\n    - uses: actions/checkout@v4\n');
    assert.equal(bad.status, 1, bad.out);
    assert.ok(probeLines(bad.out).length > 0, bad.out);
    const good = gateWith(dir, 'name: probe\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n    permissions:\n      contents: read\n    steps:\n    - uses: actions/checkout@v4\n');
    assert.equal(good.status, 0, good.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('baseline: the tracked tree passes surface-check, so each row below is the probe alone', () => {
  const dir = surfaceCopy();
  try {
    const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/surface-check.mjs')], { encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL', cwd: dir, env: childEnv(dir) });
    assert.equal(r.status, 0, r.stdout + r.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a clean workflow is not a finding: a block that states contents, and an empty block, read and pass', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  reads:', '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '    steps:', '      - uses: actions/checkout@v4',
      '  empty:', '    runs-on: ubuntu-latest', '    permissions: {}', '    steps:', '      - run: true', '',
    ].join('\n'));
    assert.deepEqual(probeLines(out), [], out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 reads a flow permissions value: "permissions: { pull-requests: write }" on a job that checks out is a finding, not a pass', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions: { pull-requests: write }', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 6: permissions: value "\{ pull-requests: write \}" is not one this reader reads/m, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 reads a permissions key with a trailing comment as a block: the members are read, and a job without contents is a finding', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions: # least privilege', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: job "probe" declares its own permissions: block and checks the repository out, but does not state contents:/m, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 reads a quoted uses: by stripping its quotes: "actions/checkout@v4" in quotes is a checkout, and its job without contents is a finding', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions:', '      pull-requests: write', '    steps:', '      - uses: "actions/checkout@v4"', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: job "probe" declares its own permissions: block and checks the repository out, but does not state contents:/m, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 does not pass an anchor or an alias for permissions: neither job is read, so both are findings', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  first:', '    runs-on: ubuntu-latest', '    permissions: &p', '      pull-requests: write', '    steps:', '      - run: true',
      '  second:', '    runs-on: ubuntu-latest', '    permissions: *p', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 6: permissions: value "&p" is not one this reader reads/m, out);
    assert.match(out, /\.github\/workflows\/probe\.yml: line 12: permissions: value "\*p" is not one this reader reads/m, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 names a job key with text after its colon, names that one job, and does not hand its members to the job above', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  first:', '    runs-on: ubuntu-latest', '    steps:', '      - run: true',
      '  probe: {runs-on: ubuntu-latest}', '    permissions:', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 8: job "probe" has text after its colon, so this reader cannot read this job/, out);
    assert.doesNotMatch(out, /job "first" declares/, 'the members of "probe" are not read as members of "first": ' + out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 reads a job key with a trailing comment as the key it is: "probe:   # the probe job" is job "probe", and its missing contents is named for that job', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:   # the probe job', '    runs-on: ubuntu-latest', '    permissions:', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.doesNotMatch(out, /probe\.yml: line \d+: job "probe" has text after its colon/, out);
    assert.match(out, /\.github\/workflows\/probe\.yml: job "probe" declares its own permissions: block and checks the repository out, but does not state contents:/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 fails closed on a quoted member key at job-member indent: "permissions": is not read, so the job cannot be passed', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    "permissions":', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 6: a line at job-member indent in job "probe" is not a plain key: value line/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 fails closed on a spaced member key: "permissions :" (a space before the colon) is not read', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions :', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 6: a line at job-member indent in job "probe" is not a plain key: value line/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 fails closed on a job whose value is a flow mapping on the next line', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    {runs-on: ubuntu-latest, permissions: {pull-requests: write}, steps: [{uses: actions/checkout@v4}]}', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 5: a line at job-member indent in job "probe" is not a plain key: value line/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 names a line inside a permissions: block that is not a key: value line, and does not pass the job', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions:', '      "contents": read', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 7: a line inside permissions: is not a key: value line this reader reads/, out);
    assert.doesNotMatch(out, /job "probe" declares its own permissions: block/, 'one finding for the line, not a second for the job: ' + out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 names an unread permissions value and not the job it sits in: one finding per fault', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '    runs-on: ubuntu-latest', '    permissions: { pull-requests: write }', '    steps:', '      - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: line 6: permissions: value "\{ pull-requests: write \}" is not one this reader reads/, out);
    assert.doesNotMatch(out, /job "probe" declares its own permissions: block/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// A job's members sit at the indent its first member line sets (valid YAML at any indent), so a job at 6 or 3 spaces is read as a job at 4 is.
test('rule 11 reads job members at 6 spaces: a job that checks out and states no contents is a finding', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '      runs-on: ubuntu-latest', '      permissions:', '        pull-requests: write', '      steps:', '        - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: job "probe" declares its own permissions: block and checks the repository out, but does not state contents:/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('rule 11 reads job members at 3 spaces: a job that checks out and states no contents is a finding', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '   runs-on: ubuntu-latest', '   permissions:', '     pull-requests: write', '   steps:', '     - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.match(out, /\.github\/workflows\/probe\.yml: job "probe" declares its own permissions: block and checks the repository out, but does not state contents:/, out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('rule 11 reads a clean job at 6 spaces: a permissions block that states contents passes', () => {
  const dir = surfaceCopy();
  try {
    const { out } = gateWith(dir, [
      'name: probe', 'on: push', 'jobs:',
      '  probe:', '      runs-on: ubuntu-latest', '      permissions:', '        contents: read', '      steps:', '        - uses: actions/checkout@v4', '',
    ].join('\n'));
    assert.deepEqual(probeLines(out), [], out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
// CRLF line endings (a Windows checkout with core.autocrlf, where git writes a working copy with CR LF; the committed workflows are LF): a line ends in a carriage return, which the reader's line patterns cannot cross.
// The job must still be found, and a job that does not state contents must still be a finding.
test('rule 11 reads a CRLF workflow: a clean job passes, and a job that does not state contents is still a finding', () => {
  const dir = surfaceCopy();
  try {
    const clean = gateWith(dir, ['name: probe', 'on: push', 'jobs:', '  probe:', '    runs-on: ubuntu-latest', '    permissions:', '      contents: read', '    steps:', '      - uses: actions/checkout@v4', ''].join('\r\n'));
    assert.deepEqual(probeLines(clean.out), [], clean.out);
    const bad = gateWith(dir, ['name: probe', 'on: push', 'jobs:', '  build:', '    runs-on: ubuntu-latest', '    permissions:', '      pull-requests: write', '    steps:', '      - uses: actions/checkout@v4', ''].join('\r\n'));
    assert.equal(bad.status, 1, bad.out);
    assert.ok(probeLines(bad.out).some(l => /job "build" declares its own permissions/.test(l)), bad.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The test entry (scripts/test.mjs): its list is built from the workflows, and its checks run before any test. Each leg runs the exported
// pure parts on a fixture tree under the OS temp folder, which the leg removes itself; the entry is imported, so nothing runs.
function entryFixture(files) {
  return builtFolder(tmpdir(), 'test-entry-', root => {
    for (const [p, body] of Object.entries(files)) { mkdirSync(dirname(join(root, p)), { recursive: true }); writeFileSync(join(root, p), body); }
  });
}

test('the test entry reports a test file a workflow names that is missing on disk', async () => {
  const { namedTests, checkSet } = await import('./test.mjs');
  const root = entryFixture({ '.github/workflows/ci.yml': 'run: node --test scripts/gone.test.mjs\n' });
  try {
    const problems = checkSet([...namedTests(root)], [], root);
    assert.ok(problems.some(p => /missing on disk.*scripts\/gone\.test\.mjs/.test(p)), problems.join('\n'));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the test entry reports a tracked test file that no workflow names', async () => {
  const { namedTests, checkSet } = await import('./test.mjs');
  const root = entryFixture({ '.github/workflows/ci.yml': 'run: node --test scripts/a.test.mjs\n', 'scripts/a.test.mjs': '', 'scripts/b.test.mjs': '' });
  try {
    assert.deepEqual(checkSet([...namedTests(root)], ['scripts/a.test.mjs', 'scripts/b.test.mjs'], root), ['a test file no workflow names: scripts/b.test.mjs']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('the test entry on this tree lists the real roster and reports no problem', async () => {
  const { namedTests, checkSet, trackedTests } = await import('./test.mjs');
  const listed = [...namedTests(ROOT)].sort();
  assert.ok(listed.length > 0, 'the workflows name at least one test');
  assert.deepEqual(checkSet(listed, trackedTests(ROOT), ROOT), []);
});

test('the test entry reads a .yaml workflow as well as a .yml one', async () => {
  const { namedTests } = await import('./test.mjs');
  const root = entryFixture({ '.github/workflows/ci.yaml': 'run: node --test scripts/yaml-only.test.mjs\n' });
  try {
    assert.ok(namedTests(root).has('scripts/yaml-only.test.mjs'), 'a test named only in a .yaml workflow is in the list');
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// The test entry's reader of the workflow files. A comment line names no test; a bare file name names none, only a path with a slash does.
// The fixture is a throwaway folder made here, and the reader runs on it, so the rows never read this repository's own workflows.
test('namedTests skips a comment line that names a test file', async () => {
  const { namedTests } = await import('./test.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'n3-comment-'));
  try {
    mkdirSync(join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(join(dir, '.github/workflows/w.yml'), '# node scripts/quiet.test.mjs\n      - run: node scripts/loud.test.mjs\n');
    const named = namedTests(dir);
    assert.equal(named.has('scripts/quiet.test.mjs'), false, 'a comment line names no test');
    assert.equal(named.has('scripts/loud.test.mjs'), true, 'a command line names its test');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('namedTests names only a test path with a slash, never a bare test file name', async () => {
  const { namedTests } = await import('./test.mjs');
  const dir = mkdtempSync(join(tmpdir(), 'n3-slash-'));
  try {
    mkdirSync(join(dir, '.github/workflows'), { recursive: true });
    writeFileSync(join(dir, '.github/workflows/w.yml'), '      - run: node probe.test.mjs\n      - run: node scripts/slashed.test.mjs\n');
    const named = namedTests(dir);
    assert.equal(named.has('probe.test.mjs'), false, 'a bare file name is not named');
    assert.equal(named.has('scripts/slashed.test.mjs'), true, 'a path with a slash is named');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the test entry with no workflows folder prints one plain sentence and exits non-zero, with no stack', () => {
  const dir = mkdtempSync(join(tmpdir(), 'n3-bare-'));
  try {
    mkdirSync(join(dir, 'scripts/lib'), { recursive: true });
    writeFileSync(join(dir, 'scripts/test.mjs'), readFileSync(join(ROOT, 'scripts/test.mjs')));
    writeFileSync(join(dir, 'scripts/lib/entry-guard.mjs'), readFileSync(join(ROOT, 'scripts/lib/entry-guard.mjs')));
    const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/test.mjs')], { encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL', cwd: dir, env: childEnv(dir) });
    assert.notEqual(r.status, 0, 'exits non-zero');
    assert.match(r.stderr, /workflows/, 'names the missing folder');
    assert.doesNotMatch(r.stderr, /ENOENT|\n\s+at /, 'prints no stack');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The test entry judges a wave by the tests each file reports, not by its exit code alone: a file that exits early still exits 0.
const entryModule = () => import('./test.mjs');
const EXITS_AT_IMPORT = "import test from 'node:test';\nprocess.exit(0);\ntest('the first test', () => {});\n";
const EXITS_IN_SECOND = "import test from 'node:test';\ntest('first', () => {});\ntest('second', () => { process.exit(0); });\n";
const HEALTHY = "import test from 'node:test';\ntest('runs', () => {});\ntest('skipped one', { skip: 'why' }, () => {});\n";
// A fixture folder of the given files, removed by the caller.
function fixtureRoot(files) {
  return builtFolder(tmpdir(), 'wave-fixture-', dir => {
    for (const [name, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, name)), { recursive: true }); writeFileSync(join(dir, name), text); }
  });
}

test('expectedNames reads each plain-string top-level test, decodes its escapes, and leaves out a template name and an indented call', async () => {
  const { expectedNames } = await entryModule();
  const source = [
    "import test from 'node:test';",
    "test('plain name', () => {});",
    "test(\"double 'quoted' name\", () => {});",
    "test('an escaped \\'quote\\' and a tab\\t', () => {});",
    'test(`template ${1}`, () => {});',
    "  test('indented is not top-level', () => {});",
  ].join('\n');
  assert.deepEqual(expectedNames(source), ['plain name', "double 'quoted' name", "an escaped 'quote' and a tab\t"]);
});

test('expectedNames reads a name only when a comma follows its closing quote, so a joined name is not read', async () => {
  const { expectedNames } = await entryModule();
  assert.deepEqual(expectedNames("test('a ' + 'b', () => {});"), []);
  assert.deepEqual(expectedNames("test('a', () => {});"), ['a']);
});

test('a part file is not expected to report under its own name, and the first file is expected to report every name', async () => {
  const { isPart, expectedNames } = await entryModule();
  const part = "await import('./a.test.mjs?part=2');\n";
  const listed = ['scripts/a.test.mjs', 'scripts/a-2.test.mjs'];
  assert.equal(isPart('scripts/a-2.test.mjs', part, listed), true);
  assert.equal(isPart('scripts/a-2.test.mjs', part, ['scripts/a-2.test.mjs']), false, 'its first file is not listed');
  assert.equal(isPart('scripts/a-2.test.mjs', part + "test('own', () => {});\n", listed), false, 'a file with a test of its own is judged by itself');
  for (const [file, n] of [['secret-scan', 3], ['secret-gate', 5]]) {
    const names = ['scripts/' + file + '.test.mjs', ...Array.from({ length: n - 1 }, (_, i) => `scripts/${file}-${i + 2}.test.mjs`)];
    for (const p of names.slice(1)) assert.equal(isPart(p, readFileSync(join(ROOT, p), 'utf8'), names), true, p);
    assert.ok(expectedNames(readFileSync(join(ROOT, names[0]), 'utf8')).length > 0, names[0]);
  }
});

test('missingNames names each test a file declared and did not report', async () => {
  const { missingNames } = await entryModule();
  assert.deepEqual(missingNames({ 'scripts/a.test.mjs': ['one', 'two'] }, { 'scripts/a.test.mjs': ['one'] }), ['scripts/a.test.mjs: missing test: two']);
  assert.deepEqual(missingNames({ 'scripts/a.test.mjs': ['one'] }, { 'scripts/a.test.mjs': ['scripts/a.test.mjs'] }), ['scripts/a.test.mjs: reported no test of its own'], 'a file reported by its path, with no test of its own, is named');
});

test('missingNames calls a file that reported only its own file name, or nothing, one that reported no test of its own', async () => {
  const { missingNames } = await entryModule();
  assert.deepEqual(missingNames({ 'scripts/b.test.mjs': ['x'] }, { 'scripts/b.test.mjs': ['b.test.mjs'] }), ['scripts/b.test.mjs: reported no test of its own']);
  assert.deepEqual(missingNames({ 'scripts/e.test.mjs': ['x'] }, { 'scripts/e.test.mjs': ['scripts\\e.test.mjs'] }), ['scripts/e.test.mjs: reported no test of its own'], 'a Windows path names the same file');
  assert.deepEqual(missingNames({ 'scripts/c.test.mjs': [] }, {}), ['scripts/c.test.mjs: reported no test of its own']);
});

test('a report whose last line is cut is read past, and the cut line is one problem of its wave', async () => {
  const { reportedByFile, unreadableCount } = await entryModule();
  const lines = ['{"file":"' + join(ROOT, 'scripts/a.test.mjs').split('\\').join('/') + '","name":"one"}', '{"file":"/x/scr'];
  assert.deepEqual(reportedByFile(lines, ROOT)['scripts/a.test.mjs'], ['one']);
  assert.equal(unreadableCount(lines), 1);
});

test('missingNames passes a file whose every declared test was reported, a skipped one included', async () => {
  const { missingNames } = await entryModule();
  assert.deepEqual(missingNames({ 'scripts/d.test.mjs': ['runs', 'skipped one'] }, { 'scripts/d.test.mjs': ['runs', 'skipped one'] }), []);
  const withBackslash = 'a' + String.fromCharCode(92) + 'b';
  assert.deepEqual(missingNames({ 'scripts/f.test.mjs': [withBackslash] }, { 'scripts/f.test.mjs': [withBackslash] }), [], 'a test whose own name holds a backslash is reported under that name');
});

test('a wave whose file exits at import fails, though node exits 0, and names the file', async () => {
  const { runWaves } = await entryModule();
  const root = fixtureRoot({ 'sub/exits-at-import.test.mjs': EXITS_AT_IMPORT });
  try {
    const r = runWaves(['sub/exits-at-import.test.mjs'], root, { output: 'ignore' });
    assert.equal(r.failed, 1, JSON.stringify(r));
    assert.deepEqual(r.problems, ['sub/exits-at-import.test.mjs: reported no test of its own']);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a wave whose file exits in its second test fails, and names the file', async () => {
  const { runWaves } = await entryModule();
  const root = fixtureRoot({ 'exits-in-second.test.mjs': EXITS_IN_SECOND });
  try {
    const r = runWaves(['exits-in-second.test.mjs'], root, { output: 'ignore' });
    // Whether the first test's report arrives before the exit is platform-dependent, so only the file and the failure are asserted.
    assert.equal(r.failed, 1, JSON.stringify(r));
    assert.ok(r.problems.some(p => p.startsWith('exits-in-second.test.mjs: ')), JSON.stringify(r.problems));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test('a wave of a healthy file with a skipped test passes, with no problem', async () => {
  const { runWaves } = await entryModule();
  const root = fixtureRoot({ 'healthy.test.mjs': HEALTHY });
  try {
    const r = runWaves(['healthy.test.mjs'], root, { output: 'ignore' });
    assert.equal(r.failed, 0, JSON.stringify(r));
    assert.deepEqual(r.problems, []);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// A wave with a test that really fails: the entry fails the wave, though every name is reported.
test('a wave holding a really failing test fails, with a problem that says the wave failed', async () => {
  const { runWaves } = await entryModule();
  const root = fixtureRoot({ 'fails.test.mjs': "import test from 'node:test';\ntest('red on purpose', () => { throw new Error('red on purpose'); });\n" });
  try {
    const r = runWaves(['fails.test.mjs'], root, { output: 'ignore' });
    assert.equal(r.failed, 1, JSON.stringify(r));
    assert.ok(r.problems.some(p => p.startsWith('wave failed: fails.test.mjs')), JSON.stringify(r.problems));
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// Git hands its own variables (GIT_DIR, GIT_WORK_TREE, GIT_INDEX_FILE) to a hook that runs in a linked worktree. A wave that inherits them sends every
// git call of a fixture test to the repository they name, not to the fixture's own folder. These rows plant the variables at a throwaway repository made
// here, never at this repository's own .git, and run a fixture through the entry that runs git init, config, commit and tag in a folder of its own.
const withoutGit = env => Object.fromEntries(Object.entries(env).filter(([k]) => !/^git_/i.test(k)));
// Every file under dir, by its path relative to dir, with its bytes.
function snapshotTree(dir, rel = '') {
  const out = {};
  for (const e of readdirSync(join(dir, rel), { withFileTypes: true })) {
    const p = rel ? rel + '/' + e.name : e.name;
    if (e.isDirectory()) Object.assign(out, snapshotTree(dir, p));
    else out[p] = readFileSync(join(dir, p));
  }
  return out;
}
const GIT_FIXTURE = [
  "import test from 'node:test';",
  "import assert from 'node:assert/strict';",
  "import { spawnSync } from 'node:child_process';",
  "import { mkdirSync, mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs';",
  "import { tmpdir } from 'node:os';",
  "import { join } from 'node:path';",
  "test('git works in a folder of its own', () => {",
  "  const own = mkdtempSync(join(tmpdir(), 'git-fixture-own-'));",
  "  try {",
  "    // a home of its own, so the person's git settings do not reach it; the GIT_ names stay, since a wave that let them through must show here",
  "    const home = join(own, '.home');",
  "    mkdirSync(home);",
  "    const env = { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, XDG_CONFIG_HOME: home };",
  "    const git = (...args) => { const r = spawnSync('git', ['-c', 'commit.gpgsign=false', '-c', 'tag.gpgsign=false', '-c', 'maintenance.auto=false', ...args], { cwd: own, env, encoding: 'utf8', timeout: 60000 }); assert.equal(r.status, 0, 'git ' + args.join(' ') + ': ' + r.stderr); };",
  "    git('init', '-q');",
  "    git('config', 'user.name', 'Fixture');",
  "    git('config', 'user.email', 'fixture@example.invalid');",
  "    writeFileSync(join(own, 'a.txt'), 'a\\n');",
  "    git('add', 'a.txt');",
  "    git('commit', '-q', '-m', 'fixture commit');",
  "    git('tag', 'fixture-tag');",
  "    assert.ok(existsSync(join(own, '.git', 'refs', 'tags', 'fixture-tag')), 'the tag is in the fixture folder');",
  "  } finally { rmSync(own, { recursive: true, force: true }); }",
  "});",
  '',
].join('\n');

test("a wave run with git's own variables planted leaves the repository they name byte for byte as it was", async () => {
  const { runWaves } = await entryModule();
  const planted = mkdtempSync(join(tmpdir(), 'planted-repo-'));
  const root = fixtureRoot({ 'git-fixture.test.mjs': GIT_FIXTURE });
  const names = ['GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'HOME', 'USERPROFILE', 'XDG_CONFIG_HOME'];
  // The person's own git settings must not reach either fixture: a home whose global pre-commit hook fails is planted for the whole run.
  const hostile = mkdtempSync(join(tmpdir(), 'hostile-home-'));
  const saved = Object.fromEntries(names.map(n => [n, process.env[n]]));
  try {
    mkdirSync(join(hostile, 'hooks'));
    writeFileSync(join(hostile, 'hooks', 'pre-commit'), '#!/bin/sh\nexit 1\n', { mode: 0o755 });
    writeFileSync(join(hostile, '.gitconfig'), '[core]\n\thooksPath = ' + join(hostile, 'hooks').split('\\').join('/') + '\n');
    process.env.HOME = process.env.USERPROFILE = process.env.XDG_CONFIG_HOME = hostile;
    const env = withoutGit(childEnv(planted));
    writeFileSync(join(planted, 'seed.txt'), 'seed\n');
    for (const args of [['init', '-q'], ['add', 'seed.txt'], ['-c', 'user.name=Seed', '-c', 'user.email=seed@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'maintenance.auto=false', 'commit', '-q', '-m', 'seed']]) {
      assert.equal(spawnSync('git', args, { cwd: planted, env, timeout: 60000 }).status, 0, 'git ' + args.join(' '));
    }
    // the seed commit runs no background maintenance, so the folder is still when it is listed
    const gitDir = join(planted, '.git');
    const before = snapshotTree(gitDir);
    process.env.GIT_DIR = gitDir;
    process.env.GIT_WORK_TREE = planted;
    process.env.GIT_INDEX_FILE = join(gitDir, 'index');
    let r;
    try { r = runWaves(['git-fixture.test.mjs'], root, { output: 'ignore' }); } finally {
      for (const n of names) { if (saved[n] === undefined) delete process.env[n]; else process.env[n] = saved[n]; }
    }
    const after = snapshotTree(gitDir);
    assert.deepEqual(Object.keys(after).sort(), Object.keys(before).sort(), 'the planted git folder gained or lost no file');
    for (const p of Object.keys(before)) assert.ok(before[p].equals(after[p]), 'the planted git folder changed: ' + p);
    assert.equal(r.failed, 0, JSON.stringify(r));
    assert.deepEqual(r.problems, []);
  } finally {
    rmSync(root, { recursive: true, force: true });
    rmSync(planted, { recursive: true, force: true });
    rmSync(hostile, { recursive: true, force: true });
    for (const n of names) { if (saved[n] === undefined) delete process.env[n]; else process.env[n] = saved[n]; }
  }
});

test("the wave environment drops every name that starts with GIT_ in any letter case, and NODE_TEST_CONTEXT, and keeps the rest", async () => {
  const { waveEnv } = await entryModule();
  const source = { GIT_DIR: 'd', Git_Work_Tree: 'w', git_index_file: 'i', GIT_CONFIG_PARAMETERS: 'c', NODE_TEST_CONTEXT: 'child', PATH: 'p', MY_GIT_DIR: 'kept', GITHUB_ACTIONS: 'true' };
  assert.deepEqual(waveEnv(source), { PATH: 'p', MY_GIT_DIR: 'kept', GITHUB_ACTIONS: 'true' });
  assert.equal(source.GIT_DIR, 'd', 'the source is not changed');
});

// What a pull request waits for. Plain line reading of the two real workflows: a key's block is its line and every line indented further.
const workflowText = name => readFileSync(join(ROOT, '.github', 'workflows', name), 'utf8').split('\r\n').join('\n');
function blockOf(text, key, indent) {
  const lines = text.split('\n').filter(l => !/^ *(#|$)/.test(l));
  const head = ' '.repeat(indent) + key + ':';
  const start = lines.findIndex(l => l === head || l.startsWith(head + ' '));
  if (start < 0) return '';
  let end = start + 1;
  while (end < lines.length && lines[end].search(/[^ ]/) > indent) end++;
  return lines.slice(start, end).join('\n');
}
function shapeProblems(ci, coverage) {
  const problems = [], holds = (ok, what) => { if (!ok) problems.push(what); };
  const starts = blockOf(coverage, 'on', 0);
  // Whole blocks, not parts: a filter, a type list or an include written beside an expected line changes the block.
  const is = (block, ...lines) => block === lines.join('\n');
  holds(is(blockOf(starts, 'push', 2), '  push:', '    branches: [main]'), 'coverage starts on a push to main');
  holds(blockOf(starts, 'workflow_dispatch', 2) !== '', 'coverage can be started by hand');
  holds(!starts.includes('pull_request'), 'coverage has no pull_request trigger');
  const matrix = job => blockOf(blockOf(ci, job, 2), 'matrix', 6);
  holds(is(matrix('rendered'), '      matrix:', '        node: [24]'), 'rendered is Node 24 alone');
  holds(is(matrix('surface'), '      matrix:', "        node: ${{ fromJSON(github.event_name == 'pull_request' && github.event.pull_request.user.login != 'dependabot[bot]' && '[24]' || '[22, 24, 26]') }}"), 'surface is Node 24 on a pull request and three lines otherwise');
  holds(is(blockOf(blockOf(ci, 'on', 0), 'pull_request', 2), '  pull_request:', '    branches: [main]'), 'ci.yml runs on a pull request with no paths filter');
  const gate = blockOf(ci, 'all-green', 2);
  holds(gate.split('\n').includes('    if: always()'), 'all-green runs whatever its needs did');
  holds(gate.split('\n').includes('    name: all-green'), 'the gate keeps the name all-green');
  const others = blockOf(ci, 'jobs', 0).split('\n').map(l => /^ {2}([\w-]+):/.exec(l)?.[1]).filter(j => j && j !== 'all-green');
  const needs = /^ {4}needs: \[(.*)\]/m.exec(gate)?.[1].split(',').map(j => j.trim()) || [];
  holds(others.length > 0 && others.sort().join() === needs.sort().join(), 'all-green needs every other job');
  return problems;
}

test('a pull request waits for less, and all-green still needs every job', () => {
  assert.deepEqual(shapeProblems(workflowText('ci.yml'), workflowText('coverage.yml')), []);
});

test('each part of that pull request shape is seen when it breaks', () => {
  for (const [what, file, from, to] of [
    ['coverage starts on a push to main', 'coverage', 'branches: [main]', 'branches: [next]'],
    ['coverage can be started by hand', 'coverage', '  workflow_dispatch:', '  schedule:'],
    ['coverage has no pull_request trigger', 'coverage', '  workflow_dispatch:', '  workflow_dispatch:\n  pull_request:'],
    ['rendered is Node 24 alone', 'ci', 'node: [24]', 'node: [22, 24]'],
    ['surface is Node 24 on a pull request and three lines otherwise', 'ci', "'[24]' || '[22, 24, 26]'", "'[24]' || '[24]'"],
    ['ci.yml runs on a pull request with no paths filter', 'ci', '  pull_request:\n    branches: [main]', '  pull_request:\n    branches: [main]\n    paths-ignore: [docs/**]'],
    ['all-green runs whatever its needs did', 'ci', '    if: always()', '    if: success()'],
    ['all-green needs every other job', 'ci', ', html-valid]', ']'],
    ['surface is Node 24 on a pull request and three lines otherwise', 'ci', " && github.event.pull_request.user.login != 'dependabot[bot]'", ''],
    ['ci.yml runs on a pull request with no paths filter', 'ci', '  pull_request:\n    branches: [main]', '  pull_request:\n    branches: [next]'],
    ['ci.yml runs on a pull request with no paths filter', 'ci', '  pull_request:\n    branches: [main]', '  pull_request:\n    branches: [main]\n    types: [labeled]'],
    ['rendered is Node 24 alone', 'ci', 'node: [24]', 'node: [24]\n        include:\n          - node: 22'],
    ['coverage starts on a push to main', 'coverage', 'branches: [main]', 'branches: [next] # branches: [main]'],
    ['the gate keeps the name all-green', 'ci', '    name: all-green', '    name: gate'],
  ]) {
    const texts = { ci: workflowText('ci.yml'), coverage: workflowText('coverage.yml') };
    assert.ok(texts[file].includes(from), 'the line this mutant changes is there: ' + what);
    texts[file] = texts[file].replace(from, () => to);
    assert.ok(shapeProblems(texts.ci, texts.coverage).includes(what), 'not seen: ' + what);
  }
});

// The coverage job's clocks: each heavy file in a step of its own, the job's clock the sum, and a step that nears its clock turns the job red.
const HEAVY = ['scripts/rendered-check.test.mjs', 'scripts/page-claims.test.mjs', 'scripts/pattern-bounds.test.mjs'];
function coverageProblems(text) {
  const problems = [], holds = (ok, what) => { if (!ok) problems.push(what); };
  const steps = testSteps(text), bodies = text.split(/^ {6}- /m).slice(1);
  const left = [...(/grep -v (.*)\)$/m.exec(text)?.[1] ?? '').matchAll(/'\^([^$']+)\$'/g)].map(m => m[1]);
  holds(left.sort().join() === [...HEAVY].sort().join(), 'the main step leaves out exactly the heavy files');
  for (const f of HEAVY) holds(bodies.filter(b => b.split(/\r?\n/).includes(' '.repeat(12) + f)).length === 1, `${f} has a step of its own`);
  holds(steps.length === HEAVY.length + 1, 'four test steps');
  for (const b of bodies.filter(b => /^\s*node --test\b/m.test(b))) {
    const id = /^ {8}id: (\S+)/m.exec(b)?.[1];
    holds(b.includes(`trap 'echo "${id} $SECONDS" >> coverage/step-seconds' EXIT`), `step ${id} writes its seconds under its own id`);
  }
  const clocks = [...text.matchAll(/^ {8}timeout-minutes: (\d+)/gm)].reduce((sum, m) => sum + Number(m[1]), 0);
  holds(Number(/^ {4}timeout-minutes: (\d+)/m.exec(text)?.[1]) === clocks + 3, 'the job clock is the step clocks plus 3 minutes');
  const last = bodies.at(-1);
  holds(last.includes('node .github/scripts/step-clocks.mjs .github/workflows/coverage.yml coverage/step-seconds') && last.includes('!cancelled()'), 'the clock check is the last step and runs after a failed one');
  return problems;
}

test('the coverage job gives each heavy file its own clock, and each part of that is seen when it breaks', () => {
  const real = workflowText('coverage.yml');
  assert.deepEqual(coverageProblems(real), []);
  for (const [what, from, to] of [
    ['the main step leaves out exactly the heavy files', ` -e '^scripts/rendered-check.test.mjs$'`, ''],
    ['the job clock is the step clocks plus 3 minutes', 'timeout-minutes: 35 # divergence 4', 'timeout-minutes: 36 # divergence 4'],
    ['step main writes its seconds under its own id', 'echo "main $SECONDS"', 'echo "mian $SECONDS"'],
    ['the clock check is the last step and runs after a failed one', '!cancelled() && ', ''],
  ]) {
    assert.ok(real.includes(from), 'the line this mutant changes is there: ' + what);
    assert.ok(coverageProblems(real.replace(from, () => to)).includes(what), 'not seen: ' + what);
  }
});

test('a step over 80 percent of its clock fails the clock check with one plain line, and a step with no time does too', () => {
  const real = workflowText('coverage.yml'), steps = testSteps(real);
  const seconds = share => steps.map(s => `${s.id} ${Math.floor(s.clock * share)}`).join('\n');
  assert.deepEqual(overClock(real, seconds(0.8)), []);
  const over = overClock(real, seconds(0.8).replace(/^main \d+$/m, 'main 729'));
  assert.equal(over.length, 1);
  assert.match(over[0], /^step "Run tests with coverage .*" took 729 s of its 900 s clock, more than 80 percent: move its slowest file into a step of its own$/);
  assert.deepEqual(overClock(real, seconds(0.5).replace(/^page-claims .*$/m, '')).map(p => /wrote no time/.test(p)), [true]);
  for (const bad of ['main ', 'main  100', 'main x', 'main 100 ']) {
    const seen = overClock(real, seconds(0.5).replace(/^main .*$/m, bad));
    assert.equal(seen.length, 2, bad);
    assert.match(seen[0], /not an id, one space and digits/);
    assert.match(seen[1], /wrote no time/);
  }
});

// scripts/test.mjs counts a test as listed when any workflow names it, and coverage.yml names the heavy files too: alone, that runs them only after a merge, where a red blocks nothing.
test('each heavy test file is run by the gate of a pull request too, and rendered-check has the same step clock in both', () => {
  const steps = workflowText('ci.yml').split(/^ {6}- /m).slice(1).map(text => ({ text, run: /^(?: {8})?run: (node .*--test .*)$/m.exec(text)?.[1].split(' ') ?? [] }));
  const step = f => steps.find(s => s.run.includes(f)) ?? assert.fail(f + ' is run by no test step of ci.yml');
  for (const f of HEAVY) step(f);
  const clock = Number(/^ {8}timeout-minutes: (\d+)/m.exec(step('scripts/rendered-check.test.mjs').text)?.[1]);
  assert.equal(clock * 60, testSteps(workflowText('coverage.yml')).find(s => s.id === 'rendered-check').clock);
});

test('the command line of the step clocks ends 1 when a step wrote no time, and 0 when each is inside its clock', () => {
  const dir = mkdtempSync(join(tmpdir(), 'step-clocks-'));
  try {
    const workflow = join(ROOT, '.github/workflows/coverage.yml'), seconds = join(dir, 'seconds'), steps = testSteps(workflowText('coverage.yml'));
    const ends = () => spawnSync(process.execPath, ['--max-old-space-size=256', join(ROOT, '.github/scripts/step-clocks.mjs'), workflow, seconds], { encoding: 'utf8', timeout: 30000, killSignal: 'SIGKILL', env: childEnv(dir) });
    const none = ends();
    assert.deepEqual([none.status, none.stdout.match(/^FAIL /gm)?.length], [1, steps.length], none.stderr);
    writeFileSync(seconds, steps.map(s => s.id + ' 1\n').join(''));
    const all = ends();
    assert.deepEqual([all.status, all.stdout], [0, ''], all.stderr);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
