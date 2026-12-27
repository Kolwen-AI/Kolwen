import { githubToken } from './github-token.mjs';
const tok = githubToken('GITHUB_READ_TOKEN_KOLWEN_AI');
const H = { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json' };
// The room's API-read figure (address-check.mjs TIMEOUT_MS).
const TIMEOUT_MS = 20_000;
const g = async p => (await fetch(`https://api.github.com/repos/Kolwen-AI/Kolwen/${p}`, { headers: H, signal: AbortSignal.timeout(TIMEOUT_MS) })).json();
// One page of each list is read, so a full page is never printed as if it were the whole count.
const PAGE = 50;
const count = list => (list.length >= PAGE ? `${PAGE} or more (one page is read)` : list.length);
// A list GitHub refuses comes back as an object with a message: it is said in words and the run ends red.
const refused = (kind, v) => { if (Array.isArray(v)) return false; console.log(`${kind} open NOT READ: GitHub answered ${JSON.stringify(String(v?.message).slice(0, 80))}`); process.exitCode = 1; return true; };
const cq = await g('code-scanning/alerts?state=open&per_page=' + PAGE); if (!refused('CodeQL', cq)) console.log('CodeQL open', count(cq), cq.map(a => `#${a.number} ${a.rule?.id} ${a.created_at?.slice(0,10)}`).join('; '));
const ss = await g('secret-scanning/alerts?state=open&per_page=' + PAGE); console.log('secret open', Array.isArray(ss) ? count(ss) : JSON.stringify(ss).slice(0,80));
const dp = await g('dependabot/alerts?state=open&per_page=' + PAGE); if (!refused('Dependabot', dp)) console.log('Dependabot open', count(dp), dp.map(a => `#${a.number} ${a.security_advisory.ghsa_id}`).join('; '));
