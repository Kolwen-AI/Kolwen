// Tests for the translator's sheet (web-src/translators.json): what each product term means, which words must not stand for it, and one line of context for each short label.
// The sheet lives beside web-src/i18n and not in it, because every file in that folder is read as a language. Node builtins only. Run: node --test scripts/translator-sheet.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadCatalogue } from './lib/i18n-catalogue.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EN = loadCatalogue(ROOT).messages.en;
const plain = v => v.replace(/\{[^}]*\}/g, '');
const sheet = () => JSON.parse(readFileSync(join(ROOT, 'web-src/translators.json'), 'utf8'));
const has = (text, words) => new RegExp('(?:^|[^\\w-])' + words.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + 's?(?:[^\\w-]|$)', 'i').test(text);
// Sentences whose wording is a price or waits for legal review: the word stays until its owner decides, and each is named here, so a new one is not let through.
const WAITING = { 'pricing.setting.formula': 'tier', 'pricing.faq.limit-a': 'usage allowance' };
const usesOf = (messages, word) => Object.keys(messages).filter(k => has(plain(messages[k]), word));
const shortLabels = messages => Object.keys(messages).filter(k => { const t = plain(messages[k]).trim(); return /[A-Za-z]{2}/.test(t) && !/[@\[]/.test(t) && t.split(/\s+/).length <= 2; });

test('every term of the sheet is used in the English catalogue, and says what it means, what it is not and what language it takes', () => {
  for (const [term, row] of Object.entries(sheet().terms)) {
    assert.ok(usesOf(EN, term).length > 0, term + ' is in no English string: take it off the sheet');
    for (const f of ['means', 'not', 'language']) assert.ok(typeof row[f] === 'string' && row[f].trim().length > 3, term + ': ' + f);
    assert.ok(Array.isArray(row.avoid), term + ': avoid');
  }
});

test('one thing has one name: no English string uses a word the sheet says to avoid', () => {
  const found = [];
  for (const [term, row] of Object.entries(sheet().terms)) for (const word of row.avoid) for (const k of usesOf(EN, word)) if (WAITING[k] !== word) found.push(`${k}: "${word}", say "${term}"`);
  assert.deepEqual(found, []);
  for (const [k, word] of Object.entries(WAITING)) assert.ok(k in EN && has(plain(EN[k]), word), k + ' no longer says "' + word + '": take it off WAITING');
});

test('every label of one or two words has a line of context or is a name that stays, and no line is left for a string that is gone', () => {
  const { context, keep } = sheet();
  assert.deepEqual(shortLabels(EN).filter(k => !(k in context) && !keep.includes(plain(EN[k]).trim())), []);
  assert.deepEqual(Object.keys(context).filter(k => !(k in EN)), []);
  for (const [k, line] of Object.entries(context)) assert.ok(line.trim().length > 10, k + ': the line says something');
});

test('the helpers see a planted case: a hyphen, a plural and a longer word are told apart', () => {
  assert.equal(has('two tiers', 'tier'), true);
  assert.equal(has('a tiered price', 'tier'), false);
  assert.equal(has('tier_ratio', 'tier'), false);
  assert.equal(has('its sub-processors there', 'processor'), false);
  assert.deepEqual(shortLabels({ a: 'Buy credit', b: 'Choose a country', c: '$[amount]', d: '{#small}5x{/small}' }), ['a']);
});

test('every reading quotes words that still stand in the file it names', () => {
  const flat = f => readFileSync(join(ROOT, f), 'utf8').replace(/\{[^{}"]*\}/g, '').replace(/\*\*/g, '').replace(/\s+/g, ' ');
  const gone = sheet().readings.filter(r => !flat(r.where).includes(r.quote) || !(r.reading.length > 10));
  assert.deepEqual(gone, []);
});
