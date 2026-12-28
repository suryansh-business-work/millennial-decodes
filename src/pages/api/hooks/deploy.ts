import { createHash, timingSafeEqual } from 'node:crypto';
import type { APIRoute } from 'astro';
import { z } from 'zod';
import { errorResponse, json } from '@/lib/http';
import { sayDeploy } from '@/lib/slack';
import { UserError } from '@/lib/util';

/** GitHub Actions tells here how a deployment went. It ends up in the Slack channel chosen for deployments. */
const github = z.url({ protocol: /^https$/, hostname: /^github\.com$/ }).max(400);
const News = z.object({ state: z.enum(['started', 'finished', 'failed']), run: github, commitUrl: github, commit: z.string().regex(/^[a-f0-9]{7,64}$/), title: z.string().max(2000).transform((s) => s.split('\n')[0]!.slice(0, 200)), seconds: z.number().int().min(0).max(86_400).optional() });
const same = (a: string, b: string) => { const h = (s: string) => createHash('sha256').update(s).digest(); return timingSafeEqual(h(a), h(b)); };

export const POST: APIRoute = async ({ request }) => {
  try {
    const secret = process.env.DEPLOY_HOOK_SECRET ?? '', given = /^Bearer (\S+)$/.exec(request.headers.get('authorization') ?? '')?.[1] ?? '';
    if (secret.length < 24 || !same(given, secret)) throw new UserError('Not allowed.', 401);
    const raw = await request.text(), p = raw.length > 10_000 ? null : News.safeParse(await Promise.resolve(raw).then(JSON.parse).catch(() => null));
    if (!p?.success) throw new UserError('That could not be read.', 422);
    sayDeploy(p.data);
    return json({ ok: true });
  } catch (e) { return errorResponse(e); }
};
