import type { APIRoute } from 'astro';
import { addComment, countShare, readComments, readState, removeOwn, setLike } from '@/lib/community';
import { env } from '@/lib/env';
import { clientIp, errorResponse, json } from '@/lib/http';
import { pageParam } from '@/lib/seo';
import { subscribe } from '@/lib/newsletter';
import { addReport } from '@/lib/reports';
import { saveArrival } from '@/lib/links';
import { UserError } from '@/lib/util';

/** The public side of likes, comments and shares. */
export const GET: APIRoute = async ({ params, url, cookies }) => {
  try {
    if (params.op === 'state') return json(await readState((url.searchParams.get('threads') ?? '').split(','), cookies));
    if (params.op === 'comments') {
      const thread = url.searchParams.get('thread') ?? '';
      if (!/^[a-f0-9]{24}$/.test(thread)) throw new UserError('Unknown thread.', 404);
      return json(await readComments(thread, pageParam(url), cookies));
    }
    return json({ error: 'Not found' }, 404);
  } catch (e) { return errorResponse(e); }
};

export const POST: APIRoute = async ({ params, request, cookies }) => {
  try {
    if (request.headers.get('origin') !== env.siteUrl) throw new UserError('Cross-site request refused.', 403);
    const raw = await request.text();
    if (raw.length > 20_000) throw new UserError('That is too long.', 413);
    let body: Record<string, unknown>;
    try { body = JSON.parse(raw); } catch { throw new UserError('That could not be read.'); }
    if (!body || typeof body !== 'object') throw new UserError('That could not be read.');
    const ip = clientIp(request);
    switch (params.op) {
      case 'like': return json(await setLike(body, ip, cookies));
      case 'share': return json(await countShare(body, ip));
      case 'comment': return json(await addComment(body, ip, cookies));
      case 'subscribe': return json(await subscribe(body, ip));
      case 'report': case 'takedown': return json(await addReport(params.op, body, ip));
      case 'click': return json(await saveArrival(body, ip));
      case 'delete': return json(await removeOwn(body, cookies));
      default: return json({ error: 'Not found' }, 404);
    }
  } catch (e) { return errorResponse(e); }
};
