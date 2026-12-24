// Tests for the security.txt expiry watch: the record in docs/DEPLOY.md holds exactly one Expires, a real UTC time, and it is
// RENEW_WITHIN_DAYS (30) days away or more. The arithmetic (scripts/lib/security-txt-expiry.mjs) takes "now", so the fixed-day
// tests prove both sides; the last test reads today's date and the record.
// It reads the record and never the live file: the zone serves security.txt, not this repository (docs/DEPLOY.md, "What is served").
// It runs as the last step of .github/workflows/deploy-check.yml, and NOT in ci.yml, on purpose: a near date must reach a person
// and must not stop a pull request. Node builtins only; no network.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expiryVerdict, RENEW_WITHIN_DAYS } from './lib/security-txt-expiry.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DAY_MS = 86400000;
const EXPIRES = '2027-08-29T17:07:00Z';
const at = days => Date.parse(EXPIRES) - days * DAY_MS;

test('31 days before the expiry is green', () => {
  const v = expiryVerdict(EXPIRES, at(31));
  assert.equal(v.ok, true, v.message);
  assert.equal(v.days, 31);
});

test('exactly 30 days before the expiry is still green (the bound is inclusive)', () => {
  assert.equal(expiryVerdict(EXPIRES, at(RENEW_WITHIN_DAYS)).ok, true);
});

test('29 days before the expiry is red, and says how many days are left and how to renew it', () => {
  const v = expiryVerdict(EXPIRES, at(29));
  assert.equal(v.ok, false);
  assert.match(v.message, /expires in 29 day\(s\)/);
  assert.match(v.message, /Renew it in the zone/);
  assert.match(v.message, /docs\/DEPLOY\.md/);
});

test('past the expiry is red and says how long ago it expired', () => {
  const v = expiryVerdict(EXPIRES, Date.parse(EXPIRES) + 3 * DAY_MS);
  assert.equal(v.ok, false);
  assert.match(v.message, /expired 3 day\(s\) ago/);
});

test('a value that is not a UTC time is red, whatever the day', () => {
  assert.equal(expiryVerdict('2027-08-29', at(100)).ok, false);
  assert.equal(expiryVerdict('2027-08-29T17:07:00+07:00', at(100)).ok, false);
  assert.equal(expiryVerdict('not a date', at(100)).ok, false);
});

test('the record in docs/DEPLOY.md holds exactly one Expires, a real UTC time, and today it is 30 days away or more', () => {
  const deploy = readFileSync(join(ROOT, 'docs', 'DEPLOY.md'), 'utf8');
  const found = [...deploy.matchAll(/`Expires: ([^`]*)`/g)].map(m => m[1]);
  assert.equal(found.length, 1, `exactly one Expires record in docs/DEPLOY.md, found ${found.length}`);
  const v = expiryVerdict(found[0], Date.now());
  assert.equal(v.ok, true, v.message);
});

// a day that is in no calendar is red, whatever the day is.
test('30 February and 31 September are red, not read as another day', () => {
  assert.equal(expiryVerdict('2027-02-30T00:00:00Z', at(100)).ok, false);
  assert.equal(expiryVerdict('2027-09-31T00:00:00Z', at(100)).ok, false);
});
