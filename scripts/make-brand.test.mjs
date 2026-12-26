// Test for brand/make-brand.mjs: run from a copy in an empty folder, it writes every tracked brand asset and the three files web/ takes from it, byte for byte, and nothing else.
// Run: node --test scripts/make-brand.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('make-brand writes each tracked asset and its web copy from nothing, byte for byte', t => {
  const dir = mkdtempSync(join(tmpdir(), 'make-brand-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, 'brand'));
  copyFileSync(join(ROOT, 'brand', 'make-brand.mjs'), join(dir, 'brand', 'make-brand.mjs'));
  const r = spawnSync(process.execPath, ['--max-old-space-size=512', join(dir, 'brand', 'make-brand.mjs')], { cwd: dir, encoding: 'utf8', timeout: 60000, killSignal: 'SIGKILL' });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(readdirSync(join(dir, 'web')).sort(), ['apple-touch-icon.png', 'favicon-32.png', 'favicon.svg']);
  const made = [...readdirSync(join(dir, 'brand')).map(f => 'brand/' + f), ...readdirSync(join(dir, 'web')).map(f => 'web/' + f)];
  assert.ok(made.length >= 17, made.join(' '));
  for (const f of made) assert.ok(readFileSync(join(dir, f)).equals(readFileSync(join(ROOT, f))), f + ' is not the tracked file');
});
