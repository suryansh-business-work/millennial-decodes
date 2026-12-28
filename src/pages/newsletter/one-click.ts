import type { APIRoute } from 'astro';
import { byToken, leave } from '@/lib/newsletter';

/** The unsubscribe button that Gmail and others show next to the sender (RFC 8058). They send a POST; a person who opens the link gets the page. */
export const POST: APIRoute = async ({ url }) => {
  const s = await byToken(url.searchParams.get('t'));
  if (s && s.status !== 'unsubscribed') await leave(s);
  return new Response('Done', { status: 200, headers: { 'cache-control': 'no-store', 'content-type': 'text/plain' } });
};
export const GET: APIRoute = ({ url, redirect }) => redirect(`/newsletter/unsubscribe?t=${encodeURIComponent(url.searchParams.get('t') ?? '')}`, 302);
