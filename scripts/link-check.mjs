#!/usr/bin/env node
// link-check: every inline relative link of every tracked markdown file names a tracked file (reference definitions, raw HTML links and autolinks are not read), and every #anchor into a markdown file matches a heading
// slug of that file (the rules: scripts/lib/link-check.mjs). Run from the repository root by .github/workflows/link-check.yml, and by hand.
//
// Usage:   node scripts/link-check.mjs
// Output:  one `FAIL <file>:<line>: <link>: <reason>` line per broken link, then one summary line. Exit 0 when every link resolves, 1 otherwise.
// Reads the tracked files with git (git ls-files), so an untracked file is neither a link target nor checked.
// Node builtins only at the top level (a static import would fail before the try exists); the checker is imported inside the try, so a missing module is a FAIL line.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { isMainModule } from './lib/entry-guard.mjs';

const GIT_TIMEOUT_MS = 30_000;

export function trackedPaths() {
  return execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8', timeout: GIT_TIMEOUT_MS, maxBuffer: 64 << 20 })
    .split('\0').filter(Boolean);
}

async function loadChecker() {
  try {
    return { ...await import('./lib/link-check.mjs'), ...(await import('./lib/read-text.cjs')).default };
  } catch (err) {
    console.log(`FAIL link-check: the checker module did not load (${String(err && err.code || 'error').slice(0, 60)})`);
    return null;
  }
}

export async function main() {
  const checker = await loadChecker();
  if (!checker) return 1;
  // Each failed inventory or read is its own FAIL line and counts in the summary; one bad file never stops the others (testing: a per-item gate).
  const failures = [];
  let tracked = [];
  try { tracked = trackedPaths(); }
  catch (err) { failures.push(`FAIL git ls-files: the tracked-file inventory did not finish (${String(err && (err.code || err.signal) || 'error').slice(0, 60)}), so no link was checked`); }
  const files = [];
  for (const path of tracked.filter(p => /\.md$/i.test(p))) {
    try { const { text, why } = checker.decodeText(readFileSync(path)); if (text === null) throw { code: why }; files.push({ path, text }); }
    catch (err) { failures.push(`FAIL ${path}: the file did not read (${String(err && err.code || 'error').slice(0, 60)}), so its links were not checked`); }
  }
  if (!files.length && !failures.length) failures.push('FAIL link-check: git lists no markdown file here, so no link was checked');
  const result = checker.checkLinks(files, tracked);
  for (const line of failures) console.log(line);
  for (const f of result.findings) console.log(`FAIL ${f.file}:${f.line}: ${f.link}: ${f.reason}`);
  const broken = result.findings.length + failures.length;
  console.log(`link-check: ${result.links} relative link(s) in ${result.files} markdown file(s), ${broken} broken`);
  return broken === 0 ? 0 : 1;
}

if (isMainModule(import.meta.url)) {
  process.exitCode = await main();
}
