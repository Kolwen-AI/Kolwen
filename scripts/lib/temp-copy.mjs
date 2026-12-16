// A folder this module makes, and the only folder it removes. The folder is made by a create that fails on an existing folder (mkdir with no recursive),
// and remembered with the real root it was made under; a remove checks the folder is one it made and that its real path sits inside that root, and refuses
// otherwise. Kept out of rendered-check.mjs, whose browser code carries no delete (the guard in rendered-check.test.mjs).
import { mkdirSync, realpathSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { isAbsolute, join, relative } from 'node:path';

const made = new Map(); // folder path -> the real root it was made under

export function makeOwnFolder(root, prefix) {
  const base = realpathSync.native(root);
  for (;;) {
    const path = join(base, prefix + randomBytes(6).toString('hex'));
    try { mkdirSync(path); } catch (e) { if (e.code === 'EEXIST') continue; throw e; }
    made.set(path, base);
    return path;
  }
}

// Makes a folder, runs build(folder), and returns the folder for its caller to remove. When build throws, the folder is removed and the same error is rethrown.
export function builtFolder(root, prefix, build) {
  const dir = makeOwnFolder(root, prefix);
  try { build(dir); } catch (e) {
    // A failing removal never hides the build's error, but it is named on stderr, so the folder it leaves is not silent.
    try { removeOwnFolder(dir); } catch (removal) { process.stderr.write(`could not remove ${dir}: ${removal.code || removal.message}\n`); }
    throw e;
  }
  return dir;
}

export function removeOwnFolder(path) {
  if (!made.has(path)) throw new Error('refused: this module did not make ' + path);
  const base = made.get(path);
  const real = realpathSync.native(path);
  const rel = relative(base, real);
  if (!rel || rel.startsWith('..') || isAbsolute(rel)) throw new Error('refused: ' + path + ' is outside the root it was made under');
  rmSync(real, { recursive: true, force: true });
  made.delete(path);
}
