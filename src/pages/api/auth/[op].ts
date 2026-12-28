import type { APIRoute } from 'astro';
import { COOKIE, changePassword, cookieOptions, issueToken, saveProfile, signIn, signOut, signOutOthers } from '@/lib/auth';
import { col } from '@/lib/db';
import { clientIp, errorResponse, json } from '@/lib/http';
import { decide } from '@/lib/oauth';
import { UserError } from '@/lib/util';

export const POST: APIRoute = async ({ params, request, cookies, locals }) => {
  try {
    const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const s = (k: string) => String(b[k] ?? '');
    if (params.op === 'login') {
      cookies.set(COOKIE, await signIn(s('login'), s('password'), clientIp(request)), cookieOptions);
      return json({ ok: true });
    }
    const user = locals.user;
    if (!user) throw new UserError('Sign in again.', 401);
    switch (params.op) {
      case 'logout': await signOut(cookies); return json({ ok: true });
      case 'profile': await saveProfile(user.id, s('current'), { name: s('name'), username: s('username'), email: s('email') }); return json({ ok: true });
      case 'others': return json({ ok: true, result: { signedOut: await signOutOthers(user.id, cookies) } });
      case 'password': await changePassword(user.id, s('current'), s('next')); cookies.delete(COOKIE, { path: '/', secure: cookieOptions.secure }); return json({ ok: true });
      case 'token': {
        const name = s('name').trim().slice(0, 60);
        if (!name) throw new UserError('Give the token a name.');
        return json({ ok: true, result: { token: await issueToken({ name, kind: 'personal', userId: user.id }) } });
      }
      case 'revoke': {
        const c = await col.tokens();
        if (b.grantId) await c.deleteMany({ grantId: s('grantId') }); else await c.deleteOne({ _id: s('id') });
        return json({ ok: true });
      }
      case 'consent': return json({ ok: true, result: { redirect: await decide(new URLSearchParams(s('query')), user.id, b.allow === true) } });
      default: throw new UserError('Not found.', 404);
    }
  } catch (e) { return errorResponse(e); }
};
