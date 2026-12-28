import type { APIRoute } from 'astro';
import { col } from '@/lib/db';
import { json } from '@/lib/http';
import { OAuthError, exchange, registerClient } from '@/lib/oauth';
import { UserError, sha256 } from '@/lib/util';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type, mcp-protocol-version', 'access-control-allow-methods': 'POST, OPTIONS' };

export const ALL: APIRoute = async ({ params, request }) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (request.method !== 'POST') return json({ error: 'invalid_request' }, 405, cors);
  try {
    if (params.op === 'register') {
      const c = await registerClient((await request.json().catch(() => ({}))) as object);
      return json({ client_id: c._id, client_id_issued_at: Math.floor(c.createdAt.getTime() / 1000), client_name: c.name, redirect_uris: c.redirectUris,
        grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: 'blog' }, 201, cors);
    }
    const form = new URLSearchParams(await request.text());
    if (params.op === 'token') return json(await exchange(form), 200, cors);
    if (params.op === 'revoke') {
      const c = await col.tokens(), t = await c.findOne({ _id: sha256(form.get('token') ?? '') });
      if (t?.grantId) await c.deleteMany({ grantId: t.grantId });
      return json({}, 200, cors);
    }
    return json({ error: 'not_found' }, 404, cors);
  } catch (e) {
    if (e instanceof OAuthError) return json({ error: e.code, error_description: e.message }, 400, cors);
    if (e instanceof UserError) return json({ error: 'invalid_client_metadata', error_description: e.message }, 400, cors);
    console.error(e);
    return json({ error: 'server_error' }, 500, cors);
  }
};
