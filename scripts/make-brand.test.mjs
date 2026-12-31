// Test for brand/make-brand.mjs: run from a copy in an empty folder, it writes every tracked brand asset and the three files web/ takes from it, byte for byte, and nothing else.
// And for the pictures of web/, the ones no generator writes included: each file is whole.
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

test('each picture of web/ is whole: an SVG closes its root, a JPEG and a PNG end with their end marker', () => {
  const web = join(ROOT, 'web'), ends = { svg: b => /<\/svg>\s*$/.test(b.toString('utf8')), jpg: b => b.subarray(-2).toString('hex') === 'ffd9', png: b => b.subarray(-8, -4).toString('latin1') === 'IEND' };
  const pictures = readdirSync(web, { recursive: true }).filter(f => /\.(svg|jpg|png)$/.test(f));
  assert.ok(pictures.length >= 7, 'the pictures were listed: ' + pictures.length);
  assert.deepEqual(pictures.filter(f => !ends[f.split('.').at(-1)](readFileSync(join(web, f)))), []);
});
