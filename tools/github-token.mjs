// Reads a GitHub token by name: the process environment first, then, on Windows, the User environment. Throws, naming the variable,
// when neither has it. Only these names are accepted: GITHUB_READ_TOKEN_KOLWEN_AI for reads (the org refuses the older read token by its lifetime rule),
// and GITHUB_TOKEN for the writes, and for reads of check runs (GET only: no fine-grained token reads them).
import { execFileSync } from 'node:child_process';

const NAMES = new Set(['GITHUB_READ_TOKEN_KOLWEN_AI', 'GITHUB_TOKEN']);

export function githubToken(name) {
  if (!NAMES.has(name)) throw new Error(`unknown token name: ${name}`);
  let tok = process.env[name] || '';
  if (!tok && process.platform === 'win32') {
    tok = execFileSync('powershell', ['-NoProfile', '-Command', `[Environment]::GetEnvironmentVariable('${name}','User')`], { timeout: 10_000 /* the Windows registry read: the figure address-check.mjs uses for its reg query */ }).toString().trim();
  }
  if (!tok) throw new Error(`${name} is not set (process or Windows User environment)`);
  // a value with a character no token has would be echoed by the header's own error, so it is refused here without being printed; white space at the ends is cut off
  tok = tok.trim();
  if (!/^[!-~]+$/.test(tok)) throw new Error(`${name} holds a character that no token has; it is not printed`);
  return tok;
}
