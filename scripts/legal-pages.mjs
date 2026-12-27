#!/usr/bin/env node
// Each page is written twice, once per language: web/<page>.html (English) and web/th/<page>.html (Thai), one language per file. The site pages are listed in SITE_PAGES and the legal pages in PAGES (scripts/lib/legal-render.mjs).
// Renders web/terms.html, web/privacy.html and web/refund.html from TERMS.md, PRIVACY.md and legal/thai-7day-clause.md, and
// web/changelog.html from the repository's own CHANGELOG.md (every passage shown as written, no hold), and web/index.html, web/pricing.html, web/404.html and web/status.html (unannounced) and web/subprocessors.html from their templates
// (web-src/pages/<home|pricing|notfound|status>.html) and the language catalogue (web-src/i18n/<bcp47>.json), and checks they are the committed pages: all 22 pages (11 per language) are generated and none has a part
// kept by hand (the house rule against hand-kept pages). It also owns the SHARED BLOCKS: the header and its CSS, the footer of each language and its CSS, the rules for a reader without script and
// the page script (the marker pairs of SYNC_BLOCKS, the link to the font manifest first and the layout tokens second) are written once in scripts/lib/legal-render.mjs (SYNC_BLOCKS) and come into every page between fixed markers, so one
// edit reaches all 22 pages in one run. It keeps the style-src and script-src hashes of web/_headers in step with the pages' inline <style> and <script> blocks, and the <style> of every SVG under web/ (an SVG is a document the policy governs), with the one hash routine
// surface-check uses (scripts/lib/csp-hashes.mjs), so a footer CSS edit needs no hand-typed hash. And it judges the catalogue and the templates (scripts/lib/i18n-catalogue.mjs,
// scripts/lib/page-template.mjs): a visible string that is not a catalogue slot, a key present in one language and absent in another, a bad BCP 47 tag, a split sara am, a plain space before the
// Thai repetition mark, joined keys.
//
//   node scripts/legal-pages.mjs --write    render the 22 pages into web/ and web/th/ (the default) and update the style-src and script-src hashes in web/_headers (never a -elem directive). A catalogue,
//                                           template or marker problem makes it refuse: exit 1, loud, nothing written anywhere.
//   node scripts/legal-pages.mjs --check    render in memory; exit 1 with a named difference if a committed page differs, or if the catalogue or a template has a problem, or
//                                           web/pricing.html does not carry the same style block, a shared block of a site page differs from the shared one or has a marker missing,
//                                           doubled or out of order, or pairs that overlap or nest, a style-src or script-src hash of web/_headers no longer
//                                           matches the pages (or a style-src-elem or script-src-elem, when the policy has one, lacks one), or the hold list is unsound
//
// A source passage is shown as written, stands as a pending line, or (a draft pair of LANGUAGE_PAIRS) is shown in full as a marked draft; a language pair shows each member on its own page.
//
// WHAT IT RENDERS and what it does not: see the header of scripts/lib/legal-render.mjs (the rules for a held passage, the three
// Markdown shapes it reads, the stated limits). The pages are a pure function of their sources (TERMS.md, PRIVACY.md, the clause file, CHANGELOG.md), the legal-state record
// (legal/legal-state.json), the hold list (scripts/lib/legal-holds.json) and the text in scripts/lib/legal-page-text.mjs, so nobody
// edits a page by hand: a hand edit is a difference this check names.
// Report problems at https://github.com/Kolwen-AI/Kolwen/issues
import { readFileSync, writeFileSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { servedFiles, governedDocuments } from './lib/web-files.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HEADERS = 'web/_headers';
const USAGE ='usage: node scripts/legal-pages.mjs [--write | --check]   (--help prints this; no other flag is accepted)';
const lf = s => s.replace(/\r\n/g, '\n');
const read = rel => lf(readFileSync(resolve(ROOT, rel), 'utf8'));

// The first difference between two page texts, named by line, so a failing check says where.
export function firstDifference(want, have) {
  const a = want.split('\n'), b = have.split('\n');
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    if (a[i] !== b[i]) {
      const cut = s => (s === undefined ? '(no line)' : s.length > 140 ? s.slice(0, 140) + '...' : s);
      return `line ${i + 1}: rendered \`${cut(a[i])}\` but the file has \`${cut(b[i])}\``;
    }
  }
  return null;
}

// The text between <style> and </style> of a page, or null.
export const styleOf = html => { const m = /<style>([\s\S]*?)<\/style>/.exec(html); return m ? m[1] : null; };

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('-h') || args.includes('--help')) { console.log(USAGE); return; }
  const mode = args.length === 0 ? '--write' : args[0];
  if (args.length > 1 || !['--write', '--check'].includes(mode)) { console.error('unknown argument: ' + args.join(' ')); console.error(USAGE); process.exitCode = 2; return; }

  // The picker lib loads first, through the same guard as the others, so a broken one is one FAIL line before anything else reads it.
  let picker;
  try { picker = await import(pathToFileURL(resolve(ROOT, 'scripts/lib/amount-picker.mjs')).href); }
  catch (e) { console.error('FAIL scripts/lib/amount-picker.mjs could not be loaded (' + (e.code || 'import failed') + '); restore it from the repository'); process.exitCode = 1; return; }
  let lib;
  try { lib = await import(pathToFileURL(resolve(ROOT, 'scripts/lib/legal-render.mjs')).href); }
  catch (e) { console.error('FAIL scripts/lib/legal-render.mjs could not be loaded (' + (e.code || 'import failed') + '); restore it from the repository'); process.exitCode = 1; return; }

  let sync, cat, tpl, slot, words;
  for (const [name, set] of [['page-sync', m => { sync = m; }], ['i18n-catalogue', m => { cat = m; }], ['page-template', m => { tpl = m; }], ['controller-slot', m => { slot = m; }], ['language-words', m => { words = m; }]]) {
    try { set(await import(pathToFileURL(resolve(ROOT, `scripts/lib/${name}.mjs`)).href)); }
    catch (e) { console.error(`FAIL scripts/lib/${name}.mjs could not be loaded (` + (e.code || 'import failed') + '); restore it from the repository'); process.exitCode = 1; return; }
  }

  let inputs;
  try {
    let stateText = read('legal/legal-state.json');
    if (stateText.charCodeAt(0) === 0xfeff) stateText = stateText.slice(1);
    inputs = {
      terms: read('TERMS.md'), privacy: read('PRIVACY.md'), clause: read('legal/thai-7day-clause.md'), changelog: read('CHANGELOG.md'),
      state: JSON.parse(stateText), holds: JSON.parse(read('scripts/lib/legal-holds.json')), controller: JSON.parse(read('legal/controller.json')), sitemap: JSON.parse(read('scripts/lib/sitemap-content.json')),
    };
  } catch (e) { console.error('FAIL a source could not be read: ' + (e.code || e.message)); process.exitCode = 1; return; }

  // A page that cannot be rendered is a problem `renderPages` reports itself; what breaks before any page is built (a source, the state or the hold list) throws here. Both are problems to report, with the catalogue check below beside it, never a stack trace.
  let legal;
  try { legal = lib.renderPages(inputs); }
  catch (e) { legal = { pages: {}, report: [], problems: [`the legal pages could not be rendered: ${e.message}`] }; }
  const report = legal.report;
  const fails = legal.problems.map(p => 'FAIL ' + p);

  // The language catalogue and the three templates are judged before anything is rendered from them: a visible string that is not a slot, a key missing in a language, a bad tag, a split sara am.
  const SITE_FILES = lib.SITE_PAGES.map(p => p.file);
  const catalogue = cat.loadCatalogue(ROOT);
  const templates = Object.fromEntries(lib.SITE_PAGES.map(p => [p.group, existsSync(resolve(ROOT, p.template)) ? read(p.template) : null]));
  const siteFails = catalogue.problems.map(p => 'FAIL catalogue ' + p);
  for (const p of lib.SITE_PAGES) {
    if (templates[p.group] === null) siteFails.push(`FAIL ${p.template} is missing`);
    else siteFails.push(...tpl.templateProblems(templates[p.group], p.group).map(x => 'FAIL ' + x));
  }
  // The controller name slot belongs to PRIVACY.md only: a template or a catalogue string that carries it is a failure, with a value in the record or without one.
  for (const p of lib.SITE_PAGES) if (templates[p.group]) siteFails.push(...slot.slotProblems(p.template, templates[p.group]).map(x => 'FAIL ' + x));
  for (const [lang, messages] of Object.entries(catalogue.messages)) for (const [key, value] of Object.entries(messages)) siteFails.push(...slot.slotProblems(`web-src/i18n/${lang}.json ${key}`, value).map(x => 'FAIL ' + x));
  if (!siteFails.length) {
    let codeKeys = new Set();
    // Only the languages the site renders (LANGS): a third catalogue file is checked above, and renders no page, so it has no switch labels to read here.
    try { codeKeys = cat.usedKeys(() => { for (const l of lib.LANGS) { for (const p of lib.SITE_PAGES) for (const b of lib.syncBlocksAt({ lang: l, path: p.path })) b.render(); lib.pageNoteHtml(l); lib.topupCopy(l); } }); }
    catch (e) { siteFails.push('FAIL the shared blocks could not be rendered: ' + e.message); }
    if (!siteFails.length) siteFails.push(...tpl.usageProblems({ templates, messages: catalogue.messages, codeKeys, renderedLangs: lib.LANGS }).map(x => 'FAIL ' + x));
  }
  const pages = { ...legal.pages };
  // Each output file's page context ({ lang, path }): the shared blocks of a page (the head links, the header, the footer) are that page's own.
  const contexts = { ...legal.contexts };
  if (!siteFails.length) {
    const site = lib.renderSitePages({ templates, messages: catalogue.messages });
    siteFails.push(...site.problems.map(p => 'FAIL ' + p));
    Object.assign(pages, site.pages);
    Object.assign(contexts, site.contexts);
    const langs = Object.keys(catalogue.messages);
    for (const p of lib.SITE_PAGES) report.push(`${p.file}: template ${p.template} + the catalogue (${Object.keys(catalogue.messages[langs[0]]).length} keys in each of ${langs.map(l => l + '.json').join(', ')})`);
  }
  fails.push(...siteFails);
  for (const l of report) console.log(l);

  // Every document on disk under web/ that the policy governs, as text (LF), in name order: the HTML pages, and the SVG images, whose <style> the policy must admit by hash.
  // Recursive: the Thai pages live under web/th/, and the policy governs every document of the tree, in any folder.
  // With the page switch off, the two top-up pages are not built: they are removed by --write and named by --check, and their hashes leave the CSP plan with them.
  const SWITCH_OFF_GONE = picker.pageSwitchOn(process.env) ? [] : [lib.TOPUP_PAGE.file, lib.fileOf(lib.TOPUP_PAGE.file, 'th')];
  const webDocuments = () => governedDocuments(servedFiles(resolve(ROOT, 'web')), SWITCH_OFF_GONE, read);
  const headersText = () => (existsSync(resolve(ROOT, HEADERS)) ? readFileSync(resolve(ROOT, HEADERS), 'utf8') : null);

  if (mode === '--write') {
    // Plan everything before any byte is written: a refusal anywhere leaves the whole tree as it was.
    let headersNew = null;
    if (!fails.length) {
      // The hashes the pages carry now (on disk) and the ones they will carry once the render is written.
      const disk = webDocuments(), after = { ...disk, ...Object.fromEntries(Object.entries(pages).map(([f, h]) => [f, lf(h)])) };
      const hashesOf = (set, of) => Object.fromEntries(Object.entries(set).map(([f, h]) => [f, of(h)]));
      const old = headersText();
      if (old === null) fails.push(`FAIL ${HEADERS} is missing, so its style-src hashes could not be updated`);
      else {
        // The style-src hashes, then the script-src hashes, each planned on the text the one before left.
        let text = old; const note = [];
        for (const [dir, plan, of] of [['style-src', sync.planStyleSrc, sync.styleHashes], ['script-src', sync.planScriptSrc, sync.scriptHashes]]) {
          const r = plan(text, hashesOf(disk, of), hashesOf(after, of));
          if (r.problem) { fails.push('FAIL ' + r.problem); break; }
          text = r.text; note.push(`${dir}: ${r.replaced} replaced, ${r.removed} removed, ${r.added} added`);
        }
        if (!fails.length && text !== old) headersNew = { text, note: note.join('; ') };
      }
    }
    if (fails.length) { fails.forEach(f => console.error(f)); console.error('nothing was written'); process.exitCode = 1; return; }
    // A switch-off build removes exactly the two named top-up pages, and nothing else.
    // Each removal is tried on its own: a failure is one FAIL line, the rest still run, and no page is written after a failure.
    let removalFailed = 0;
    for (const f of SWITCH_OFF_GONE) {
      if (!existsSync(resolve(ROOT, f))) continue;
      try { rmSync(resolve(ROOT, f)); console.log('removed ' + f + ' (the page switch is off)'); }
      catch (e) { removalFailed++; console.error('FAIL ' + f + ': ' + (e.code || e.message)); }
    }
    if (removalFailed) { console.error(removalFailed + (removalFailed === 1 ? ' removal failed' : ' removals failed') + '; nothing was written'); process.exitCode = 1; return; }
    // The Thai pages live in web/th/: the folders are made before the first page is written, so a missing folder cannot leave the tree half written.
    for (const file of Object.keys(pages)) mkdirSync(dirname(resolve(ROOT, file)), { recursive: true });
    for (const [file, html] of Object.entries(pages)) { writeFileSync(resolve(ROOT, file), html); console.log('wrote ' + file); }
    if (headersNew) { writeFileSync(resolve(ROOT, HEADERS), headersNew.text); console.log(`wrote ${HEADERS} (${headersNew.note})`); }
    return;
  }

  for (const f of SWITCH_OFF_GONE) if (existsSync(resolve(ROOT, f))) fails.push(`FAIL ${f} exists while the page switch is off, so it must not be served (run node scripts/legal-pages.mjs --write)`);
  for (const [file, html] of Object.entries(pages)) {
    if (!existsSync(resolve(ROOT, file))) { fails.push(`FAIL ${file} is missing (run node scripts/legal-pages.mjs --write)`); continue; }
    const have = read(file);
    const d = firstDifference(html, have);
    if (d) fails.push(`FAIL ${file} differs from the render of its sources, ${d} (run node scripts/legal-pages.mjs --write)`);
  }
  // The pricing page (both languages) shares the legal pages' style block, so the pages carry one CSP hash.
  const PRICING = { en: 'web/pricing.html', th: 'web/th/pricing.html' };
  // A language folder that these rules have nothing for would pass them unread, so it is refused. A --write is not held back: the pages of a new language are made before the rules learn it.
  fails.push(...words.wordProblems({ 'the words that mark a text as waiting for review': cat.MARKS, 'the style block of the pricing page': PRICING }).map(p => 'FAIL ' + p));
  for (const f of Object.values(PRICING)) {
    if (!existsSync(resolve(ROOT, f))) { fails.push(`FAIL ${f} is missing, so its style block could not be compared`); continue; }
    if (styleOf(read(f)) !== lib.STYLE) fails.push(`FAIL ${f} does not carry the same <style> block as the legal pages (the block lives in scripts/lib/legal-render.mjs as STYLE)`);
  }

  // The shared blocks have one source (SYNC_BLOCKS). Each site page holds each block between its markers, compared byte for byte, so a drift is named by block as well as by line (the whole page is
  // compared above); a marker that is missing, doubled or out of order is named, never worked around.
  for (const f of Object.keys(pages)) {
    if (!existsSync(resolve(ROOT, f))) { fails.push(`FAIL ${f} is missing, so its shared blocks could not be compared`); continue; }
    if (!contexts[f]) { fails.push(`FAIL ${f} has no page context (language and address), so its shared blocks could not be rendered for comparison`); continue; }
    let inspected;
    try { inspected = sync.inspect(read(f), lib.syncBlocksAt(contexts[f])); }
    catch (e) { fails.push(`FAIL ${f}: its shared blocks could not be compared (${e.message})`); continue; }
    for (const r of inspected) {
      if (r.problem) { fails.push(`FAIL ${f} ${r.block.label}: ${r.problem} (restore the marker, then run node scripts/legal-pages.mjs --write)`); continue; }
      const d = r.same ? null : firstDifference(r.want, r.have);
      if (d) fails.push(`FAIL ${f} ${r.block.label} differs from the shared ${r.block.shared}, ${d} (the block is written in scripts/lib/legal-render.mjs; run node scripts/legal-pages.mjs --write)`);
    }
  }
  // The style-src hashes of _headers are the hashes of the pages' inline <style> blocks, no more and no fewer.
  const headers = headersText();
  if (headers === null) fails.push(`FAIL ${HEADERS} is missing, so its style-src hashes could not be compared`);
  else for (const p of sync.hashProblems(webDocuments(), headers).map(p => 'FAIL ' + p)) fails.push(p + ' (run node scripts/legal-pages.mjs --write)');

  if (fails.length) { fails.forEach(f => console.log(f)); console.log(`${fails.length} problem(s)`); process.exitCode = 1; return; }
  console.log(`legal pages: ${Object.keys(pages).length} pages (each in English and Thai, one language per file) match the render of their sources (${SITE_FILES.length * 2} of them from templates and the language catalogue); the shared footer is identical on every page of each language; the pricing pages share their style block`);
}
main().catch(e => { console.error('FAIL legal-pages: ' + (e && e.message)); process.exitCode = 1; });
