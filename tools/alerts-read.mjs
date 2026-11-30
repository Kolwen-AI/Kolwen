import { githubToken } from './github-token.mjs';
const tok = githubToken('GITHUB_READ_TOKEN_KOLWEN_AI');
const H = { Authorization: `Bearer ${tok}`, Accept: 'application/vnd.github+json' };
// The room's API-read figure (address-check.mjs TIMEOUT_MS).
const TIMEOUT_MS = 20_000;
const g = async p => (await fetch(`https://api.github.com/repos/Kolwen-AI/Kolwen/${p}`, { headers: H, signal: AbortSignal.timeout(TIMEOUT_MS) })).json();
const cq = await g('code-scanning/alerts?state=open&per_page=50'); console.log('CodeQL open', cq.length, cq.map(a => `#${a.number} ${a.rule?.id} ${a.created_at?.slice(0,10)}`).join('; '));
const ss = await g('secret-scanning/alerts?state=open&per_page=50'); console.log('secret open', Array.isArray(ss) ? ss.length : JSON.stringify(ss).slice(0,80));
const dp = await g('dependabot/alerts?state=open&per_page=50'); console.log('Dependabot open', dp.length, dp.map(a => `#${a.number} ${a.security_advisory.ghsa_id}`).join('; '));
