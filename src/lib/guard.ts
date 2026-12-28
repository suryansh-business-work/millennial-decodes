import { captchaKeys } from './keys';
import { UserError } from './util';

/** What stands between the public forms and bots. */

const hits = new Map<string, { n: number; until: number }>();
export function limit(key: string, max: number, minutes: number) {
  const now = Date.now();
  if (hits.size > 10_000) for (const [k, v] of hits) if (v.until < now) hits.delete(k);
  const h = hits.get(key);
  if (!h || h.until < now) { hits.set(key, { n: 1, until: now + minutes * 60_000 }); return; }
  if (++h.n > max) throw new UserError('That was a lot in a short time. Try again in a few minutes.', 429);
}

export async function passCaptcha(token: unknown) {
  const keys = await captchaKeys();
  if (!keys) return;
  if (typeof token !== 'string' || !token || token.length > 8000) throw new UserError('Tick the "I\'m not a robot" box first.', 422);
  let ok: boolean;
  try {
    const r = await fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body: new URLSearchParams({ secret: keys.secret, response: token }), signal: AbortSignal.timeout(8000) });
    ok = ((await r.json()) as { success?: boolean }).success === true;
  } catch { throw new UserError('The robot check could not be reached. Try again in a moment.', 503); }
  if (!ok) throw new UserError('The robot check expired. Tick the box again.', 422);
}
