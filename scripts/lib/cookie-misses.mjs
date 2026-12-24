// The cookie finding of scripts/post-deploy-check.mjs: a response that sets a cookie is a miss, and the miss names the cookie
// and never its value. Node builtins only, no network. The privacy page says the site sets none today, so every cookie found here is a
// finding; a cookie the site will set on purpose is named in the page first, and then this rule is changed in the same unit.
//
// The name comes from a response header a server controls, so it is made safe before it reaches a line: only ASCII letters,
// digits, dot, underscore and dash are kept, every other character (a line break, a space, a non-ASCII letter) becomes "?",
// and the name is cut to 64 characters. Then no name can write a line of its own, and no name can hide a second cookie.

const MAX_NAME = 64;

// The cookie's name: the text before the first "=" of one Set-Cookie value, made safe. A value with no "=" is named as "?".
export function cookieName(setCookieValue) {
  const head = String(setCookieValue).split(';')[0];
  // A header with no "=" is a cookie with no name: browsers read its text as the value, so it is never printed.
  if (!head.includes('=')) return '?';
  const raw = head.split('=')[0];
  return raw.replace(/[^A-Za-z0-9_.-]/g, '?').slice(0, MAX_NAME) || '?';
}

// One miss per Set-Cookie value of one response. `what` names the response the way the checker names its other misses.
// The value itself is never read into the miss.
export function cookieMisses(what, setCookies) {
  return setCookies.map(v => `${what}: sets the cookie "${cookieName(v)}", and the privacy page says this site sets none`);
}
