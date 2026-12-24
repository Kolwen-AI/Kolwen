// The expiry rule of /.well-known/security.txt: the record in docs/DEPLOY.md must be a real UTC time, and it must be at least RENEW_WITHIN_DAYS
// away from `now`. The arithmetic takes "now" as an argument, so a test can fix the day. Node builtins only, no network.

export const RENEW_WITHIN_DAYS = 30;
const DAY_MS = 86400000;
const UTC_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

// { ok, days, message }: days is whole days from now to the expiry (negative once past). A value that is not a UTC time is not ok.
export function expiryVerdict(expires, now) {
  if (!UTC_TIME.test(expires) || Number.isNaN(Date.parse(expires))) {
    return { ok: false, days: null, message: `security.txt Expires is "${expires}", which is not a UTC time (YYYY-MM-DDTHH:MM:SSZ)` };
  }
  // a day that is in no calendar (30 February) parses to another day; the written-back text must equal the record.
  if (new Date(expires).toISOString().replace('.000Z', 'Z') !== expires) {
    return { ok: false, days: null, message: `security.txt Expires is "${expires}", which is not a day in the calendar` };
  }
  const days = Math.floor((Date.parse(expires) - now) / DAY_MS);
  if (days >= RENEW_WITHIN_DAYS) return { ok: true, days, message: `security.txt expires in ${days} days` };
  const when = days < 0 ? `expired ${-days} day(s) ago` : `expires in ${days} day(s)`;
  return { ok: false, days, message: `security.txt ${when}, on ${expires}. Renew it in the zone (Cloudflare, security.txt setting), then write the new date in docs/DEPLOY.md ("What is served")` };
}
