import type { APIRoute } from 'astro';
import { getSettings, listLive } from '@/lib/content';
import { abs } from '@/lib/seo';
export const GET: APIRoute = async () => {
  const [s, { posts }] = await Promise.all([getSettings(), listLive({ size: 200 })]);
  return new Response(`# ${s.siteName}\n\n> ${s.description}\n\n## Articles\n\n${posts.map((p) => `- [${p.title}](${abs(p.url)}): ${p.excerpt}`).join('\n')}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
