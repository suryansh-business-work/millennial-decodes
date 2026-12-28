import type { AstroGlobal } from 'astro';
import { env } from './env';
import { byToken } from './newsletter';
import type { Subscriber } from './types';
import { UserError } from './util';

/** Pages opened from a link in a mail. Opening one changes nothing: mail programs open links on their own. Only the button does. */
export async function letterPage(a: AstroGlobal, act: (s: Subscriber, f: FormData) => Promise<unknown>): Promise<{ who: Subscriber | null; done: boolean; error: string }> {
  a.response.headers.set('cache-control', 'no-store');
  a.response.headers.set('referrer-policy', 'no-referrer');
  const t = a.url.searchParams.get('t');
  let who = await byToken(t), done = false, error = '';
  if (!who) a.response.status = 404;
  else if (a.request.method === 'POST') {
    try {
      const from = a.request.headers.get('origin');
      // With no-referrer, browsers send "null" for a form on the same site. The secret link itself is the proof.
      if (from && from !== 'null' && from !== env.siteUrl) throw new UserError('Cross-site request refused.', 403);
      await act(who, await a.request.formData()); done = true; who = await byToken(t);
    } catch (e) { if (!(e instanceof UserError)) throw e; error = e.message; a.response.status = e.status; }
  }
  return { who, done, error };
}
