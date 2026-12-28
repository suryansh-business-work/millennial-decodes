import type { APIRoute } from 'astro';
import { example } from '@/lib/newsletter';
import { UserError } from '@/lib/util';

/** A newsletter as subscribers see it. The links in it do nothing. */
export const GET: APIRoute = async ({ url }) => {
  const kind = url.pathname.split('/').pop() as 'confirm'; // an endpoint gets no params after the rewrite to /admin
  if (!['confirm', 'welcome', 'new_post', 'weekly'].includes(kind)) return new Response('Not found', { status: 404 });
  try { return new Response((await example(kind)).html, { headers: { 'content-type': 'text/html; charset=utf-8' } }); } catch (e) {
    if (e instanceof UserError) return new Response(e.message, { status: 409, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    throw e;
  }
};
