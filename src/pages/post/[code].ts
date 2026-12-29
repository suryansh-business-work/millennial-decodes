import type { APIRoute } from 'astro';
import { col } from '@/lib/db';
import { clientIp } from '@/lib/http';
import { recordClick } from '@/lib/links';
import { newId } from '@/lib/util';

/** A short link: notes who came, then sends them on to the article. */
export const GET: APIRoute = async ({ params, request, url, rewrite }) => {
  const code = params.code!.toLowerCase(), link = await (await col.links()).findOne({ codes: code });
  const post = link && (await (await col.posts()).findOne({ _id: link.postId }));
  if (!link || !post) return rewrite('/404');
  // A check whether the link exists is not a click.
  const id = newId(), count = request.method === 'GET';
  if (count) void recordClick(id, link, code, request, url, clientIp(request)).catch((e) => console.error('click', e));
  // The part after # never reaches a server or a search engine. The page reads it once and takes it away.
  return new Response(null, { status: 302, headers: { location: `/blog/${post.slug}${count ? `#c=${id}` : ''}`, 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
};
