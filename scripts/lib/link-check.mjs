// The relative-link checker's rules, as pure functions over file texts (no disk, no network; scripts/link-check.mjs reads the tracked files).
// A relative link in a markdown file must name a tracked file; a #fragment into a markdown file must match a heading slug of that file.
// Read here: inline links and images ([text](target), ![alt](target)). Not read: reference-style definitions, bare autolinks, raw HTML links, and
// every external link (scheme, or //host), which front-door-links.mjs checks at the page it names.
// False reds, all loud and none silent: a target holding a ")" (`[x](a(1).md)`), an anchor to a setext heading (`Top\n===`, `#top`) and a directory link (`[d](docs/)`) are reported as findings.
import { posix } from 'node:path';

// GitHub's heading slug: lower-case, every character that is not a letter, number, mark, space, hyphen or underscore removed, each space a hyphen.
export function slugify(heading) {
  return heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '').replace(/\s/g, '-');
}

const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const HEADING = /^ {0,3}#{1,6}(?:[ \t]+|$)(.*?)(?:[ \t]+#+)?[ \t]*$/;
const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
// The inline link or image: an optional !, the text (one level of nested brackets allowed), then ( target optional title ).
const LINK = /!?\[(?:[^[\]]|\[[^\]]*\])*\]\(\s*(<[^>]*>|[^\s)]+)(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;

// Walks the lines of a markdown text and tells, for each line, whether it is inside a fenced code block.
function outsideFences(text, visit) {
  let fence = null;
  text.split(/\r?\n/).forEach((line, i) => {
    const f = FENCE.exec(line);
    if (fence === null) {
      if (f) { fence = f[1]; return; }
    } else if (f && f[1][0] === fence[0] && f[1].length >= fence.length && line.trim() === f[1]) {
      fence = null;
      return;
    }
    if (fence === null) visit(line, i + 1);
  });
}

// The heading slugs of one markdown text, duplicates numbered -1, -2 as GitHub numbers them. Headings inside code fences are not headings.
export function headingSlugs(text) {
  const seen = new Map();
  const slugs = new Set();
  outsideFences(text, line => {
    const h = HEADING.exec(line);
    if (!h) return;
    const base = slugify(h[1].replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1'));
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    slugs.add(count === 0 ? base : `${base}-${count}`);
  });
  return slugs;
}

// Replaces every inline code span with spaces of the same length, so a link inside a span is not read and the columns stay put.
const blankCodeSpans = line => line.replace(/`[^`]*`/g, span => ' '.repeat(span.length));

// Checks every relative link of the files. files: [{ path, text }] (the markdown files); tracked: the repository's tracked paths (default: the
// paths of files). Returns { findings: [{ file, line, link, reason }], files, links } where a finding names the defect site.
export function checkLinks(files, tracked = files.map(f => f.path)) {
  const trackedSet = new Set(tracked);
  const textOf = new Map(files.map(f => [f.path, f.text]));
  const slugCache = new Map();
  const slugsOf = path => {
    if (!slugCache.has(path)) slugCache.set(path, headingSlugs(textOf.get(path) ?? ''));
    return slugCache.get(path);
  };
  const findings = [];
  let links = 0;
  for (const { path, text } of files) {
    outsideFences(text, (raw, line) => {
      const scan = blankCodeSpans(raw);
      for (const m of scan.matchAll(LINK)) {
        const target = m[1].replace(/^<(.*)>$/, '$1');
        if (target === '' || SCHEME.test(target) || target.startsWith('//')) continue;
        links += 1;
        const fail = reason => findings.push({ file: path, line, link: target, reason });
        const hash = target.indexOf('#');
        const pathPart = hash < 0 ? target : target.slice(0, hash);
        const frag = hash < 0 ? null : target.slice(hash + 1);
        let decoded;
        try { decoded = decodeURIComponent(pathPart); } catch { fail('the path is not valid percent-encoding'); continue; }
        let file = path;
        if (decoded !== '') {
          // A leading slash names the repository root, as GitHub resolves it; anything else is relative to this file.
          file = posix.normalize(decoded.startsWith('/') ? decoded.slice(1) : posix.join(posix.dirname(path), decoded));
          if (file === '..' || file.startsWith('../')) { fail('the link leaves the repository'); continue; }
          if (!trackedSet.has(file)) { fail(`no tracked file ${file}`); continue; }
        }
        if (frag === null || frag === '') continue;
        if (!/\.md$/i.test(file)) continue;
        let anchor;
        try { anchor = decodeURIComponent(frag); } catch { fail('the fragment is not valid percent-encoding'); continue; }
        if (!slugsOf(file).has(anchor)) fail(`no heading slug #${anchor} in ${file}`);
      }
    });
  }
  return { findings, files: files.length, links };
}
