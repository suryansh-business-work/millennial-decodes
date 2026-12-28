import type { APIRoute } from 'astro';
import { json } from '@/lib/http';
import { resourceMetadata, serverMetadata } from '@/lib/oauth';

const open = { 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=300' };
export const GET: APIRoute = ({ params }) => {
  const d = params.doc ?? '';
  if (/^oauth-protected-resource(\/mcp)?$/.test(d)) return json(resourceMetadata, 200, open);
  if (/^oauth-authorization-server(\/mcp)?$/.test(d)) return json(serverMetadata, 200, open);
  return json({ error: 'Not found' }, 404);
};
