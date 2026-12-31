// Puts the label `touches checks` on a pull request that changes a file the checks are or run: anything
// under .github/, .githooks/, scripts/, tools/ or worker/, brand/*.mjs, package.json, package-lock.json, .npmrc, npm/package.json, npm/.npmrc, py/requirements-build.txt, py/pyproject.toml, py/**/*.py, and at the root any .py, .htmlvalidate.* or .markdownlint* file. The label tells a reviewer; it stops no merge.
// .github/workflows/gate-files-label.yml runs it on pull_request. It reads file names, and the number of changed files, through GitHub's REST API. For a pull request from a fork the token is
// read-only, so where there is a label to set, the write is refused and the run ends 1.
// Reads GITHUB_TOKEN, GITHUB_REPOSITORY and PR_NUMBER. Exit 0: labelled and read back, or nothing to label. Exit 1: anything it could not do or confirm.
// It never takes a label away.
import { isMainModule } from './lib/entry-guard.mjs';

export const LABEL = 'touches checks';
const FOLDERS = ['.github/', '.githooks/', 'scripts/', 'tools/', 'worker/'];
// Files the checks run outside those folders; a file that is only read is left out.
const FILES = /^(brand\/[^/]*\.mjs|package\.json|package-lock\.json|\.npmrc|npm\/package\.json|npm\/\.npmrc|py\/requirements-build\.txt|py\/pyproject\.toml|py\/.*\.py|[^/]*\.py|\.htmlvalidate\.[^/]*|\.markdownlint[^/]*)$/;
const PER_PAGE = 100;
const FILE_LIMIT = 3000; // the API lists no more files than this for one pull request
const DEADLINE_MS = 30_000;

export async function run({ env = process.env, fetch = globalThis.fetch, log = console.log } = {}) {
  try {
    const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repo, PR_NUMBER: number = '' } = env;
    if (!token || !repo) throw new Error('GITHUB_TOKEN and GITHUB_REPOSITORY are both needed');
    if (!/^[1-9]\d*$/.test(number)) throw new Error('PR_NUMBER must be the pull request number: digits, with no leading zero');

    const call = async (path, body, fits = Array.isArray, what = 'a list') => {
      const method = body ? 'POST' : 'GET';
      const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, {
        method,
        headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'gate-files-label', 'x-github-api-version': '2022-11-28' },
        body: body && JSON.stringify(body),
        signal: AbortSignal.timeout(DEADLINE_MS),
      });
      if (!res.ok) throw new Error(`${method} ${path} answered ${res.status}`);
      const answer = await res.json();
      if (!fits(answer)) throw new Error(`${method} ${path} did not answer with ${what}`);
      return answer;
    };

    const files = [];
    for (let page = 1; files.length < FILE_LIMIT; page++) {
      const batch = await call(`pulls/${number}/files?per_page=${PER_PAGE}&page=${page}`);
      files.push(...batch);
      if (batch.length < PER_PAGE) break;
    }
    // A rename counts by its old and its new name. A list that stops at the limit may hide such a file, so it counts.
    const hit = files.flatMap(f => [f.filename, f.previous_filename]).find(p => typeof p === 'string' && (FOLDERS.some(d => p.startsWith(d)) || FILES.test(p)));
    if (hit === undefined && files.length < FILE_LIMIT) {
      // An answer 200 can hold an empty or a cut list, so the list is held against the number the pull request itself gives.
      const { changed_files: changed } = await call(`pulls/${number}`, undefined, a => Number.isInteger(a?.changed_files), 'the number of changed files');
      if (files.length >= changed) {
        log('no file of the checks: no label');
        return 0;
      }
      log(`the file list names ${files.length} of ${changed} changed files and the rest was not looked at, so it counts as touching`);
    } else log(hit === undefined ? `the file list stops at ${FILE_LIMIT} files, so it counts as touching` : `a file of the checks: ${JSON.stringify(hit)}`);
    await call(`issues/${number}/labels`, { labels: [LABEL] });
    const labels = await call(`issues/${number}/labels?per_page=${PER_PAGE}`);
    if (!labels.some(l => l.name === LABEL)) throw new Error(`the label ${JSON.stringify(LABEL)} is not on the pull request after the write`);
    log(`label ${JSON.stringify(LABEL)} is on pull request ${number}`);
    return 0;
  } catch (e) {
    log(`gate-files-label failed: ${JSON.stringify(String(e?.message))}`);
    return 1;
  }
}

if (isMainModule(import.meta.url)) process.exitCode = await run();
