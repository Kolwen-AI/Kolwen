// The promises of the room's own front-door check that the canon's test file does not hold: a github.com blob link is answered by the contents
// API at its ref, never by its page, and a 5xx on that page is not a finding while the API answers. Fetches are a stub; nothing leaves the machine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { checkFiles } from './lib/front-door-links.mjs';

const BLOB = 'https://github.com/TheColliery/CoalMine/blob/main/README.md';
const APIURL = 'https://api.github.com/repos/TheColliery/CoalMine/contents/README.md?ref=main';

// A stub that answers the page with 504 and the API with `apiStatus`, and keeps every address it was asked.
function stub(apiStatus) {
  const asked = [];
  const fetchFn = async (u, opts = {}) => {
    asked.push(u);
    const status = u.startsWith('https://api.github.com/') ? apiStatus : 504;
    return { status, headers: new Headers(), url: u };
  };
  return { fetchFn, asked };
}

test('a github.com blob link whose page answers 504 is answered by the contents API at its ref, and the page is never asked', async () => {
  const { fetchFn, asked } = stub(200);
  const r = await checkFiles([{ name: 'README.md', text: `[blob](${BLOB})\n` }], { fetchFn, retryMs: 0, token: 't' });
  assert.deepEqual(r.findings, []);
  assert.deepEqual(r.warnings, []);
  assert.ok(asked.includes(APIURL), 'the contents API is asked at the ref: ' + asked.join(' '));
  assert.ok(!asked.includes(BLOB), 'the page is not fetched');
});

test('a blob link whose contents API answers 404 is a finding that names the file, and the page is never asked', async () => {
  const { fetchFn, asked } = stub(404);
  const r = await checkFiles([{ name: 'README.md', text: `[blob](${BLOB})\n` }], { fetchFn, retryMs: 0, token: 't' });
  assert.equal(r.findings.length, 1, 'one finding');
  assert.equal(r.findings[0].file, 'README.md');
  assert.ok(!asked.includes(BLOB), 'the page is not fetched');
});
