// Which languages of the site a rule has words for. Some checks and tests hold words, a pattern, a limit or a list of pages for each language of the site. On a language it holds nothing for, such a
// rule would read the page and pass it, and nobody would learn that the page was not judged. So each of these rules hands its own table to this file, and a language of the site that the table lacks
// stops the build with a line that names the language and the rule. The way out is to give the rule its words for that language, not to leave the language out.
//
// A language of the site is English (the pages at the top of web/) and every folder of web/ that holds a page. The folder's name is not judged here: a misspelt tag is a language no rule knows.
// scripts/gate-residue.test.mjs lists every rule that asks this file, and holds each to its line.
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reportField } from './report-field.mjs';
import { htmlPages } from './web-files.mjs';

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..', 'web');

// The languages of a list of pages, each a path relative to web/ with "/" separators.
export const languagesOf = pages => [...new Set(['en', ...pages.filter(p => p.includes('/')).map(p => p.slice(0, p.indexOf('/')))])];

// The languages a rule has words for: a list of tags, or the tags of its table whose entry holds something.
const holds = v => v !== undefined && v !== null && v !== '' && !(Object.getPrototypeOf(v) === Object.prototype && Object.keys(v).length === 0) && !(Array.isArray(v) && v.length === 0);
const known = words => (Array.isArray(words) ? words : Object.keys(words).filter(lang => holds(words[lang])));

// One line for each language that a rule has no words for. `rules` is { the rule's name: its table keyed by language, or the list of the languages it knows }.
export function wordProblems(rules, languages = languagesOf(htmlPages(WEB)), place = rule => `its table stands in scripts/, beside the text "${rule}"`) {
  return Object.entries(rules).flatMap(([rule, words]) => languages.filter(lang => !known(words).includes(lang)).map(reportField).map(lang =>
    `the language "${lang}" (web/${lang}/) has no words in the rule [${rule}], which knows ${known(words).join(' and ')}, so its pages would pass unread; give the rule its words for "${lang}" (${place(rule)})`));
}

// The same for a test: every problem in one error.
export function needWords(rules, languages) {
  const problems = wordProblems(rules, languages);
  if (problems.length) throw new Error(problems.join('\n'));
}
