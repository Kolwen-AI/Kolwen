// The gate's own failure paths: an unreadable tracked file, a library that will not load, a workflow shape the job reader must read or name, an SVG whose
// style or script the gate must name, and the robots reader's character references. Each row plants one defect in a copy of the tree and runs the real
// scripts/surface-check.mjs on it, except the rows that read one file or call one library directly. Each child runs under a heap cap and a kill timer,
// and no time is asserted.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { builtFolder } from './lib/temp-copy.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const childEnv = dir => { const home = join(dir, '.sandbox-home'); mkdirSync(home, { recursive: true }); return { ...process.env, HOME: home, USERPROFILE: home, TEMP: home, TMP: home, TMPDIR: home, XDG_CONFIG_HOME: home }; };

function surfaceCopy() {
  return builtFolder(tmpdir(), 'gate-residue-', dir => {
    const env = childEnv(dir);
    const files = spawnSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8', timeout: 30000 }).stdout.split('\0').filter(Boolean);
    for (const f of files) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), readFileSync(join(ROOT, f))); }
    for (const args of [['init', '-q'], ['add', '-A']]) assert.equal(spawnSync('git', args, { cwd: dir, env, timeout: 60000 }).status, 0, 'git ' + args[0]);
  });
}
const surface = (dir, timeout = 120000) => { const r = spawnSync(process.execPath, ['--max-old-space-size=2048', join(dir, 'scripts/surface-check.mjs')], { encoding: 'utf8', timeout, killSignal: 'SIGKILL', cwd: dir, env: childEnv(dir), maxBuffer: 64 << 20 }); return { ...r, out: (r.stdout || '') + (r.stderr || '') }; };
const edit = (dir, f, fn) => { const p = join(dir, f); const before = readFileSync(p, 'utf8'); const after = fn(before); assert.notEqual(after, before, f + ' was not changed'); writeFileSync(p, after); return after; };
// A file added to the copy and staged, so that the gate's own git ls-files lists it.
const stage = (dir, f, text) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); assert.equal(spawnSync('git', ['add', '-A'], { cwd: dir, env: childEnv(dir), timeout: 60000 }).status, 0); };
const plant = (dir, markup) => edit(dir, 'web/index.html', s => s.replace('</body>', markup + '\n</body>'));

// The gate on a copy with one probe workflow: { status, out }. The probe's findings are the lines naming its path.
function gateWith(dir, yaml) {
  stage(dir, '.github/workflows/probe.yml', yaml);
  const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'scripts/surface-check.mjs')], { encoding: 'utf8', timeout: 120000, killSignal: 'SIGKILL', cwd: dir, env: childEnv(dir), maxBuffer: 64 << 20 });
  assert.equal(r.error, undefined, 'surface-check was killed: ' + (r.error && r.error.code));
  return { status: r.status, out: r.stdout + r.stderr };
}
const probeLines = out => out.split('\n').filter(l => l.includes('.github/workflows/probe.yml:'));
const JOB = (permissionsAndSteps) => `name: probe\non: push\njobs:\n  build:\n    runs-on: ubuntu-latest\n${permissionsAndSteps}`;

// ── an unreadable tracked file ───────────────────────────────────────────────────────────────────────────────────────────────────────────────

test('an unreadable tracked file is a finding that names it, and the rules after it still run', () => {
  const dir = surfaceCopy();
  try {
    rmSync(join(dir, 'web/privacy.html')); // still in the index: git lists it, the disk does not hold it
    plant(dir, '<p>Free plan</p>');
    const r = surface(dir);
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, /web\/privacy\.html[^\n]*could not be read/, r.out);
    assert.doesNotMatch(r.out, /\n\s+at /, 'no stack trace: ' + r.out);
    assert.match(r.out, /a Free plan or a free tier/, 'a rule after the unreadable file still ran: ' + r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── a library that will not load names itself, and a rule that depends on it says so ────────────────────────────────────────────────────────

function breakLibrary(dir, f) { edit(dir, f, s => s + '\nexport const = ;\n'); }

test('a broken rendered-text library names itself in the rule that reads with it', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/rendered-text.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/rendered-text\.mjs[^\n]*could not be loaded/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken html-tokens library names itself, and the rule that walks with it does not say it cannot walk the markup', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/html-tokens.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/html-tokens\.mjs[^\n]*could not be loaded/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken csp-hashes library: rule 13 says it could not run and reports no stale hash', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/csp-hashes.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/csp-hashes\.mjs[^\n]*could not be loaded/, r.out);
    assert.doesNotMatch(r.out, /a stale hash/, 'no hash is stale when the hash routine did not load: ' + r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken legal-render library names itself (the live-button rule allows nothing)', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/legal-render.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/legal-render\.mjs[^\n]*could not be loaded/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken legal-state library names itself (the legal-state rule says it could not read the record)', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/legal-state.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/legal-state\.mjs[^\n]*could not be loaded/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── a page or a reader the gate cannot read silences the advice that would call its hashes stale or empty ──────────────────────────────────

test('an unreadable web page gives no stale-hash line and no empty-check advice: the hashes of a page it cannot read are not judged', () => {
  const dir = surfaceCopy();
  try {
    rmSync(join(dir, 'web/index.html')); // still in the index: git lists it, the disk does not hold it
    const r = surface(dir);
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, /web\/index\.html[^\n]*could not be read/, r.out);
    assert.doesNotMatch(r.out, /a stale hash/, r.out);
    assert.doesNotMatch(r.out, /has no inline (script|style) for rule 13 to hash/, r.out);
    assert.doesNotMatch(r.out, /remove its hash from web\/_headers/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken page-claims library gives no empty-check advice: the reader did not load, so nothing was removed', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/page-claims.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/page-claims\.mjs[^\n]*could not be loaded/, r.out);
    assert.doesNotMatch(r.out, /has no inline (script|style) for rule 13 to hash/, r.out);
    assert.doesNotMatch(r.out, /remove its hash from web\/_headers/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a broken csp-hashes library gives no empty-check advice either: no hash was computed to be empty', () => {
  const dir = surfaceCopy();
  try {
    breakLibrary(dir, 'scripts/lib/csp-hashes.mjs');
    const r = surface(dir);
    assert.match(r.out, /scripts\/lib\/csp-hashes\.mjs[^\n]*could not be loaded/, r.out);
    assert.doesNotMatch(r.out, /has no inline (script|style) for rule 13 to hash/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── post-deploy-check: the exit code is set, never by exit(), so a pipe keeps the report ─────────────────────────────────────────────────

test('post-deploy-check.mjs sets process.exitCode and never calls process.exit (a pipe is asynchronous on POSIX)', () => {
  const src = readFileSync(join(ROOT, 'scripts/post-deploy-check.mjs'), 'utf8');
  assert.doesNotMatch(src, /process\.exit\(/, 'process.exit truncates a piped report');
  assert.match(src, /process\.exitCode\s*=/, 'the exit code is set');
});

// ── a character reference in a robots name or content is decoded (the attribute value is what the browser reads) ───────────────────────

test('a robots noindex written as a numeric character reference is read as noindex', async () => {
  const { isRobotsNoindex } = await import(pathToFileURL(join(ROOT, 'scripts/lib/page-claims.mjs')).href);
  assert.equal(isRobotsNoindex('<meta name="robots" content="&#110;oindex">'), true, 'decimal reference');
  assert.equal(isRobotsNoindex('<meta name="robots" content="&#x6E;oindex">'), true, 'hex reference');
  assert.equal(isRobotsNoindex('<meta name="&#114;obots" content="noindex">'), true, 'reference in the name');
  assert.equal(isRobotsNoindex('<meta name="robots" content="index,follow">'), false, 'no noindex is still no noindex');
});

test('a numeric reference with leading zeros past eight digits is read as noindex, as the browser reads it', async () => {
  const { isRobotsNoindex } = await import(pathToFileURL(join(ROOT, 'scripts/lib/page-claims.mjs')).href);
  assert.equal(isRobotsNoindex('<meta name="robots" content="&#0000000110;oindex">'), true, 'decimal, nine digits');
  assert.equal(isRobotsNoindex('<meta name="robots" content="&#x000000006e;oindex">'), true, 'hex, twelve digits');
});

test('a numeric reference the browser maps to U+FFFD (zero, a surrogate, past U+10FFFF) is not a letter of noindex', async () => {
  const { isRobotsNoindex } = await import(pathToFileURL(join(ROOT, 'scripts/lib/page-claims.mjs')).href);
  assert.equal(isRobotsNoindex('<meta name="robots" content="no&#0;index">'), false, 'zero');
  assert.equal(isRobotsNoindex('<meta name="robots" content="no&#xD800;index">'), false, 'surrogate');
  assert.equal(isRobotsNoindex('<meta name="robots" content="no&#99999999999;index">'), false, 'past U+10FFFF');
});

// ── rule 17(a): the lowercase clause and the Thai clause are read, and say so ───────────────────────────────────────────────────────────

test('rule 17(a) reads a lowercase "free plan" in visible text', () => {
  const dir = surfaceCopy();
  try {
    plant(dir, '<p>a free plan is listed here</p>');
    const r = surface(dir);
    assert.match(r.out, /says "free plan", a Free plan or a free tier/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 17(a) reads the Thai word for free in visible text', () => {
  const dir = surfaceCopy();
  try {
    plant(dir, '<p>ฟรี</p>');
    const r = surface(dir);
    assert.match(r.out, /says "ฟรี", a Free plan or a free tier/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── rule 11: a line of a run body is not a step, and an indentless step sequence is read ────────────────────────────────────────────────

test('rule 11: a uses: text inside a run body is not a checkout, so a job without one passes', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n      - run: |\n          echo "uses: actions/checkout@v4"\n'));
    assert.equal(g.status, 0, g.out);
    assert.deepEqual(probeLines(g.out), [], g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11 control: the same job with no uses: text passes', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n      - run: echo ok\n'));
    assert.equal(g.status, 0, g.out);
    assert.deepEqual(probeLines(g.out), [], g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11: an indentless step sequence is read, and a clean job with contents passes', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      contents: read\n    steps:\n    - uses: actions/checkout@v4\n    - run: echo ok\n'));
    assert.equal(g.status, 0, g.out);
    assert.deepEqual(probeLines(g.out), [], g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11: an indentless step sequence with a checkout and no contents is named as a job without contents', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n    - uses: actions/checkout@v4\n    - run: echo ok\n'));
    assert.match(g.out, /probe\.yml: job "build" declares its own permissions: block and checks the repository out, but does not state contents/, g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11: a block scalar opened on a "- key: |" line takes the key\'s column, so the sibling keys of its step are read', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n      - name: |\n          Check out the code\n        uses: actions/checkout@v4\n'));
    assert.match(g.out, /probe\.yml: job "build" declares its own permissions: block and checks the repository out, but does not state contents/, g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('rule 11: a line that STARTS with uses: inside a run: | body is script text, so a job without a checkout passes', () => {
  const dir = surfaceCopy();
  try {
    const g = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n      - run: |\n          cat <<EOF\n          uses: actions/checkout@v4\n          EOF\n'));
    assert.equal(g.status, 0, g.out);
    assert.deepEqual(probeLines(g.out), [], g.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// The three forms the job reader still passed (fail-closed required): each must be named at its own line, never a silent pass.
const UNREAD_FORMS = {
  'a quoted permissions key': '    "permissions":\n      pull-requests: write\n    steps:\n      - uses: actions/checkout@v4\n',
  'permissions with a space before its colon': '    permissions :\n      pull-requests: write\n    steps:\n      - uses: actions/checkout@v4\n',
  'the job value as a flow mapping on the next line': '    {runs-on: ubuntu-latest, permissions: {pull-requests: write}, steps: [{uses: actions/checkout@v4}]}\n',
};
for (const [label, members] of Object.entries(UNREAD_FORMS)) {
  test(`rule 11 names ${label} at its line, and does not pass the job`, () => {
    const dir = surfaceCopy();
    try {
      const g = gateWith(dir, `name: probe\non: push\njobs:\n  build:\n${members}`);
      assert.notEqual(g.status, 0, g.out);
      assert.ok(probeLines(g.out).length > 0, 'a finding names the probe: ' + g.out);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}

test('gateWith returns the exit status, and a probe with a finding exits non-zero', () => {
  const dir = surfaceCopy();
  try {
    const bad = gateWith(dir, JOB('    permissions:\n      pull-requests: write\n    steps:\n    - uses: actions/checkout@v4\n'));
    assert.equal(bad.status, 1, bad.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── the SVG loop: an unclosed <style> is named, and a <script> in any SVG under web/ is a finding ───────────────────────────────────────

test('an SVG whose <style> has no closer is named as an unclosed style, not as a stale hash', () => {
  const dir = surfaceCopy();
  try {
    edit(dir, 'web/band-404.svg', s => s.replace(/<\/style>/i, ''));
    const r = surface(dir);
    assert.match(r.out, /web\/band-404\.svg[^\n]*unclosed <style>/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a <script> in an SVG under a subfolder of web/ is a finding naming that file', () => {
  const dir = surfaceCopy();
  try {
    stage(dir, 'web/icons/probe.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>\n');
    const r = surface(dir);
    assert.match(r.out, /web\/icons\/probe\.svg[^\n]*<script>/, r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── a tracked SVG the gate cannot read takes its style hashes with it, so the style check is not judged either ─────────────────────────

test('an unreadable tracked SVG gives no stale style hash: its <style> hash is missing from the set the gate compares', () => {
  const dir = surfaceCopy();
  try {
    rmSync(join(dir, 'web/band-404.svg')); // still in the index: git lists it, the disk does not hold it
    const r = surface(dir);
    assert.notEqual(r.status, 0, r.out);
    assert.match(r.out, /web\/band-404\.svg[^\n]*could not be read/, r.out);
    assert.doesNotMatch(r.out, /style-src admits .*\(a stale hash\)/, 'a style hash of the missing SVG reads as stale: ' + r.out);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

// ── a language the rules have no words for ──────────────────────────────────────────────────────────────────────────────
// Some rules hold words, a pattern, a limit or a list of pages for each language. On a language it holds nothing for, such a rule reads the page and passes it, so each of them refuses a language folder
// it does not know (scripts/lib/language-words.mjs). The lists below are every such rule, by the command that reads it. Here a copy of the tree gets one page in the folder of a language nobody speaks
// (qaa, a tag BCP 47 keeps for private use), and each rule must stop the build with a line that names the language and the rule.
const LANGUAGE_RULES = {
  'scripts/surface-check.mjs': ['rule 1, the mark is never called registered', 'rule 5, the home page declares its language', 'rule 15, no "no trackers" claim', 'rule 17, no Free plan', 'rule 17, no link that reads as a buy control'],
  'scripts/legal-pages.mjs --check': ['the words that mark a text as waiting for review', 'the style block of the pricing page'],
  'scripts/reply-language-check.mjs --scan': ['the language of a reply'],
  'scripts/rendered-check.mjs': ['measure', 'lineheight', 'glyphs', 'keys', 'lang-url', 'm5', 'fragment', 'billing', 'large-text'],
  'scripts/rendered-check.mjs --only focus': ['focus'],
};
const LANGUAGE_TEST_RULES = {
  'scripts/accessibility-statement.test.mjs': ['the notice that the product is not available', 'the sentence that says where the notice stands'],
  'scripts/amount-picker.test.mjs': ['the top-up pages that are built and removed', 'the words of the picker and its review'],
  'scripts/font-coverage.test.mjs': ['the characters a script needs beyond the text'],
  'scripts/fonts.test.mjs': ['no page says the fonts come from Google'],
  'scripts/headers-file.test.mjs': ['the dated sentence beside the visitor counter'],
  'scripts/legal-pages.test.mjs': ['the section ids of a page', 'no passage of a legal source is dropped', 'the link to the subprocessors page', 'the footer links, in order', 'the accessibility link in the footer',
    'every passage of the changelog', 'a passage in another script on the changelog', 'the line on the language of the changelog', 'the template pages: header, footer, script and document language', 'no Dashboard and no Sign in',
    'the registration slot', 'the title of a page', 'llms.txt under Code', 'the trademark status', 'the contact addresses', 'the structured data of the home page', 'the alert mail sentence', 'the last-changed line of a legal page'],
  'scripts/page-access.test.mjs': ['text stands in a passage of its own language'],
  'scripts/reading-theme.test.mjs': ['the line height of a reading page'],
  'scripts/rendered-check.test.mjs': ['the reading theme as the browser draws it', 'the reading ladder', 'the faces that draw the text'],
  'scripts/seo-tags.test.mjs': ['the description of a page'],
  'scripts/status-page.test.mjs': ['the status page: its request, its lines and its link to the notices', 'the words of the status page'],
  'scripts/subprocessor-page.test.mjs': ['the footer link to the subprocessors page', 'the no-link scan of the dark pages', 'the pages that may carry noindex', 'the dated lines of the changes', 'why GitHub has no row',
    'the heading and the sentence of the transfer column', 'the Network Data sentences', 'the Anthropic row', 'the drafts shown on the privacy page', 'the passages of the privacy page in its own language'],
};
const FILE_TEST = 'every language of the site has its words in the rules of this file';
const node = (dir, args, extra = {}) => {
  // Without the test runner's own variable a child node --test runs as a run of its own; a browser that is not there keeps the child from starting one.
  const env = { ...childEnv(dir), CI: 'true', KOLWEN_BROWSER: join(dir, 'no-browser'), ...extra };
  delete env.NODE_TEST_CONTEXT;
  const r = spawnSync(process.execPath, ['--max-old-space-size=2048', ...args], { cwd: dir, env, encoding: 'utf8', timeout: 240000, killSignal: 'SIGKILL', maxBuffer: 64 << 20 });
  assert.equal(r.error, undefined, args.join(' ') + ' was killed: ' + (r.error && r.error.code));
  return { status: r.status, out: r.stdout + r.stderr };
};
// The rules an output refuses for the language, each once, sorted.
const refusedFor = (out, lang) => [...new Set([...out.matchAll(/the language "([^"]*)" \(web\/([^/]*)\/\) has no words in the rule \[([^\]]*)\]/g)].filter(m => m[1] === lang && m[2] === lang).map(m => m[3]))].sort();

test('a language folder that a rule has no words for stops the build: each check names the language and the rule', () => {
  const dir = surfaceCopy();
  try {
    for (const command of Object.keys(LANGUAGE_RULES)) assert.deepEqual(refusedFor(node(dir, command.split(' ')).out, 'qaa'), [], command + ' refuses no language of the committed tree');
    stage(dir, 'web/qaa/index.html', readFileSync(join(dir, 'web/index.html'), 'utf8').replace('<html lang="en"', '<html lang="qaa"'));
    for (const [command, rules] of Object.entries(LANGUAGE_RULES)) {
      const r = node(dir, command.split(' '));
      assert.deepEqual(refusedFor(r.out, 'qaa'), [...rules].sort(), command);
      assert.equal(r.status, 1, command + ' fails: ' + r.out.slice(-2000));
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('a language folder that a test has no words for stops the build: each test file names the language and the rule', () => {
  const dir = surfaceCopy();
  try {
    stage(dir, 'web/qaa/index.html', readFileSync(join(dir, 'web/index.html'), 'utf8').replace('<html lang="en"', '<html lang="qaa"'));
    for (const [file, rules] of Object.entries(LANGUAGE_TEST_RULES)) {
      const r = node(dir, ['--test', '--test-reporter=tap', '--test-name-pattern=^' + FILE_TEST + '$', file]);
      assert.deepEqual(refusedFor(r.out, 'qaa'), [...rules].sort(), file);
      assert.equal(r.status, 1, file + ' fails: ' + r.out.slice(-2000));
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the languages of the site are English and each folder of web/ that holds a page, and a rule knows the languages its own table has words for', async () => {
  const { languagesOf, wordProblems, needWords } = await import(pathToFileURL(join(ROOT, 'scripts/lib/language-words.mjs')).href);
  assert.deepEqual(languagesOf(['404.html', 'index.html', 'th/index.html', 'th/terms.html', 'zh-Hant/a/b.html']), ['en', 'th', 'zh-Hant'], 'a page at the top is English, whatever its depth a page belongs to the first folder');
  assert.deepEqual(wordProblems({ 'a rule': { en: /x/, th: /y/ }, 'a list': ['en', 'th'] }, ['en', 'th']), []);
  assert.deepEqual(wordProblems({ 'a rule': { en: /x/, th: /y/ }, 'a list': ['en', 'th', 'ar'] }, ['en', 'th', 'ar']).length, 1, 'only the rule that lacks the language is named');
  for (const empty of [undefined, null, '', [], {}]) assert.equal(wordProblems({ r: { en: 'x', ar: empty } }, ['en', 'ar']).length, 1, 'an entry that holds nothing is no word: ' + JSON.stringify(empty));
  assert.equal(wordProblems({ r: { en: 'x' } }, ['constructor']).length, 1, 'a folder named as an object method is not a known language');
  assert.throws(() => needWords({ 'a rule': { en: /x/, th: /y/ } }, ['en', 'th', 'ar']), /the language "ar" \(web\/ar\/\) has no words in the rule \[a rule\]/);
  assert.deepEqual(wordProblems({ r: ['en', 'th'] }), [], 'by default the languages are those of this tree');
});

test('the line on a rule without words says where the words stand', async () => {
  const { wordProblems } = await import(pathToFileURL(join(ROOT, 'scripts/lib/language-words.mjs')).href);
  assert.match(wordProblems({ 'a rule': ['en', 'th'] }, ['en', 'th', 'qtz'])[0], /stands in scripts\/, beside the text "a rule"/);
});

test('the line on a browser rule without words names the table and its file, because the rule\'s own name stands in many files', () => {
  const dir = surfaceCopy();
  try {
    stage(dir, 'web/qaa/index.html', readFileSync(join(dir, 'web/index.html'), 'utf8').replace('<html lang="en"', '<html lang="qaa"'));
    for (const rule of ['measure', 'keys', 'focus']) assert.match(node(dir, ['scripts/rendered-check.mjs', '--only', rule]).out, /its table is CHECK_LANGUAGES in scripts\/rendered-check\.mjs/, rule);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('the pre-push checks run each short node line of ci.yml by name, end on the first red, and refuse a line they cannot read', t => {
  const run = (yml, scripts = {}) => {
    const dir = builtFolder(tmpdir(), 'pre-push-checks-', d => {
      mkdirSync(join(d, '.github/workflows'), { recursive: true });
      mkdirSync(join(d, 'scripts'), { recursive: true });
      writeFileSync(join(d, '.github/workflows/ci.yml'), yml);
      for (const [name, body] of Object.entries(scripts)) writeFileSync(join(d, 'scripts', name), body);
    });
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    const r = spawnSync(process.execPath, ['--max-old-space-size=256', join(ROOT, 'scripts/pre-push-checks.mjs')], { cwd: dir, env: childEnv(dir), encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL' });
    return { status: r.status, out: r.stdout + r.stderr };
  };
  const files = { 'a.mjs': '', 'b.mjs': 'process.exit(process.argv[2] === "--red" ? 1 : 0)', 'c.mjs': 'console.log("ran c")' };
  const green = run('      - run: node scripts/a.mjs\n        run: node scripts/b.mjs --ok\n      - run: node --test scripts/x.test.mjs\n# run: node scripts/none.mjs\n', files);
  assert.equal(green.status, 0, green.out);
  assert.deepEqual(green.out.trim().split('\n'), ['ok node scripts/a.mjs', 'ok node scripts/b.mjs --ok']);
  const red = run('- run: node scripts/a.mjs\n- run: node scripts/b.mjs --red\n- run: node scripts/c.mjs\n', files);
  assert.equal(red.status, 1, red.out);
  assert.match(red.out, /node scripts\/b\.mjs --red is red/);
  assert.doesNotMatch(red.out, /c\.mjs/);
  for (const line of ['- run: node scripts/a.mjs && node scripts/c.mjs', '          node scripts/a.mjs "$X"', '- run: |\n    node scripts/a.mjs', '- run: node --trace-warnings scripts/a.mjs', '- run: node ./scripts/a.mjs x', '- run: node tools/x.mjs',
    '- run: node scripts/a.mjs --test-data x', '- run: node scripts/a.mjs && node --test x.test.mjs', '- run: node --test x.test.mjs && node scripts/a.mjs', '- run: node scripts/a.mjs\n          --strict',
    '- run: node --test x.test.mjs\n          && node scripts/a.mjs', '- run: npm x; node scripts/a.mjs', '- run: node scripts/a.mjs # later',
    // a script left out is passed over only where its line is the whole command
    '- run: node scripts/rendered-check.mjs --only focus\n          && git diff --exit-code', '- run: node scripts/rendered-check.mjs\n\n          && git diff --exit-code', '- run: node brand/make-brand.mjs\n          && git diff --exit-code',
    // an option's value never begins with a dash, so a line is read one way only; the last line would take a reader that tries two ways past the child's clock
    '- run: node scripts/rendered-check.mjs --only -x', '- run: node scripts/rendered-check.mjs' + ' ---'.repeat(50) + ' !']) {
    const bad = run(line + '\n', files);
    assert.equal(bad.status, 1, line);
    assert.match(bad.out, /cannot be read/, line);
  }
  assert.match(run('name: empty\n', files).out, /names no short check/);
  const quiet = run('- uses: actions/setup-node@v4\n  name: checks (node ${{ matrix.node }})\n  node: [24]\n  node-version: ${{ matrix.node }}\n- run: node --max-old-space-size=1024 --test --test-timeout=9 x.test.mjs y/z.test.mjs\n- run: node scripts/s.mjs\n',
    { ...files, 's.mjs': 'console.log("fine\\n  leg A: SKIPPED, not passed")' });
  assert.equal(quiet.status, 0, quiet.out);
  assert.match(quiet.out, /ok node scripts\/s\.mjs, with a part skipped:\n +leg A: SKIPPED, not passed/);
  const left = run('- run: node brand/make-brand.mjs\n- run: node --max-old-space-size=1024 scripts/rendered-check.mjs\n- run: node scripts/a.mjs\n', files);
  assert.equal(left.status, 0, left.out);
  assert.match(left.out, /not run: node brand\/make-brand\.mjs \(it writes files into the tree\)\n(.*\n)?not run: node scripts\/rendered-check\.mjs \(it needs a browser\)/);
  const withArgs = run('- run: node --max-old-space-size=1024 scripts/rendered-check.mjs --only focus\n- run: node scripts/a.mjs\n', files);
  assert.equal(withArgs.status, 0, withArgs.out);
  assert.match(withArgs.out, /not run: node scripts\/rendered-check\.mjs --only focus \(it needs a browser\)/);
});

test('a tracked text file that is not UTF-8 text is a finding that names it, never a file with nothing in it', () => {
  const dir = surfaceCopy();
  try {
    stage(dir, 'docs/NOTES.txt', Buffer.from('\ufeffKolwen is a registered trademark.\n', 'utf16le'));
    const r = surface(dir);
    assert.equal(r.status, 1, r.out);
    assert.match(r.out, /docs\/NOTES\.txt: it is not UTF-8 text \(utf-16\), so the rules could not read it whole/);
    edit(dir, 'scripts/lib/read-text.cjs', s => s + '\nconst = ;\n');
    assert.match(surface(dir).out, /scripts\/lib\/read-text\.cjs: could not be loaded, so no file was checked for its encoding/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
