import type { APIRoute } from 'astro';
import { runAction } from '@/lib/actions';
import { errorResponse, json } from '@/lib/http';

/** The admin panel calls the same actions as MCP. */
export const POST: APIRoute = async ({ params, request, locals }) => {
  if (!locals.user) return json({ error: 'Sign in again.' }, 401);
  try {
    return json({ ok: true, result: await runAction(params.action!, await request.json().catch(() => ({})), { actor: locals.user.name, via: 'admin', user: locals.user.id }) });
  } catch (e) { return errorResponse(e); }
};
