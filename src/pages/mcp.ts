import type { APIRoute } from 'astro';
import { bearer } from '@/lib/auth';
import { env } from '@/lib/env';
import { json } from '@/lib/http';
import { handleMcp } from '@/lib/mcp';

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, content-type, accept, mcp-protocol-version, mcp-session-id', 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-expose-headers': 'www-authenticate, mcp-session-id' };

export const ALL: APIRoute = async ({ request }) => {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  const who = await bearer(request);
  if (!who) {
    return json({ jsonrpc: '2.0', id: null, error: { code: -32001, message: 'Sign in to use this server.' } }, 401,
      { ...cors, 'www-authenticate': `Bearer resource_metadata="${env.adminUrl}/.well-known/oauth-protected-resource/mcp", scope="blog"` });
  }
  // No server-to-client stream and no sessions, so only POST has a meaning here.
  if (request.method !== 'POST') return json({ jsonrpc: '2.0', id: null, error: { code: -32000, message: 'Method not allowed.' } }, 405, { ...cors, allow: 'POST, OPTIONS' });
  const res = await handleMcp(request, who.actor);
  for (const [k, v] of Object.entries(cors)) res.headers.set(k, v);
  return res;
};
