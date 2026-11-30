#!/usr/bin/env node
// link-check: every inline relative link of every tracked markdown file names a tracked file (reference definitions, raw HTML links and autolinks are not read), and every #anchor into a markdown file matches a heading
// slug of that file (the rules: scripts/lib/link-check.mjs). Run from the repository root by .github/workflows/link-check.yml, and by hand.
//
// Usage:   node scripts/link-check.mjs
// Output:  one `FAIL <file>:<line>: <link>: <reason>` line per broken link, then one summary line. Exit 0 when every link resolves, 1 otherwise.
// Reads the tracked files with git (git ls-files), so an untracked file is neither a link target nor checked.
// Node builtins only at the top level (node/runtime.md section 1); the checker is imported inside the try, so a missing module is a FAIL line.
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
    return await import('./lib/link-check.mjs');
  } catch (err) {
    console.log(`FAIL link-check: the checker module did not load (${String(err && err.code || 'error').slice(0, 60)})`);
    return null;
  }
}

export async function main() {
  const checker = await loadChecker();
  if (!checker) return 1;
  const tracked = trackedPaths();
  const files = tracked.filter(p => /\.md$/i.test(p)).map(path => ({ path, text: readFileSync(path, 'utf8') }));
  const result = checker.checkLinks(files, tracked);
  for (const f of result.findings) console.log(`FAIL ${f.file}:${f.line}: ${f.link}: ${f.reason}`);
  console.log(`link-check: ${result.links} relative link(s) in ${result.files} markdown file(s), ${result.findings.length} broken`);
  return result.findings.length === 0 ? 0 : 1;
}

if (isMainModule(import.meta.url)) {
  process.exitCode = await main();
}
