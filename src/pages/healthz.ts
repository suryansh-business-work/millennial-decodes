import type { APIRoute } from 'astro';
import { getDb } from '@/lib/db';
export const GET: APIRoute = async () => {
  try { await (await getDb()).command({ ping: 1 }); return new Response(`ok ${process.env.APP_COMMIT ?? ''}`.trim(), { headers: { 'cache-control': 'no-store' } }); }
  catch { return new Response('database unavailable', { status: 503 }); }
};
