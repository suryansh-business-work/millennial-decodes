import type { APIRoute } from 'astro';
import { authorsWithCounts, categoriesWithCounts, hydrateVideos, live, tagsWithCounts, hydrate } from '@/lib/content';
import { col } from '@/lib/db';
import { abs } from '@/lib/seo';
import type { Post, Video } from '@/lib/types';
import { escapeXml as x, youtubeId } from '@/lib/util';

export const GET: APIRoute = async () => {
  const [rows, vids, cats, tags, authors] = await Promise.all([
    (await col.posts()).find({ ...live(), 'seo.noindex': { $ne: true } } as never).sort({ publishedAt: -1 }).limit(20000).toArray() as Promise<Post[]>,
    (await col.videos()).find({ status: 'published', publishedAt: { $lte: new Date() } }).sort({ publishedAt: -1 }).limit(20000).toArray() as Promise<Video[]>,
    categoriesWithCounts(), tagsWithCounts(), authorsWithCounts(),
  ]);
  const [posts, videos] = await Promise.all([hydrate(rows), hydrateVideos(vids)]);
  const newest = posts.reduce<Date | null>((d, p) => (!d || p.updatedAt > d ? p.updatedAt : d), null);
  const u = (path: string, mod?: Date | null, extra = '') => `<url><loc>${x(abs(path))}</loc>${mod ? `<lastmod>${mod.toISOString()}</lastmod>` : ''}${extra}</url>`;
  const out = [
    u('/', newest), u('/blog', newest), u('/reels', videos[0]?.updatedAt), u('/videos', videos[0]?.updatedAt), u('/topics'), u('/authors'), u('/about'), u('/privacy'), u('/report'), u('/takedown'),
    ...posts.filter((p) => !p.seo.canonical).map((p) => u(p.url, p.updatedAt, p.cover ? `<image:image><image:loc>${x(abs(p.cover.url))}</image:loc></image:image>` : '')),
    ...videos.map((v) => {
      const yt = youtubeId(v.social.youtube), thumb = v.poster ? abs(v.poster) : yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : null;
      const where = v.media ? `<video:content_loc>${x(abs(v.media.url))}</video:content_loc>` : yt ? `<video:player_loc>https://www.youtube-nocookie.com/embed/${yt}</video:player_loc>` : '';
      return u(v.url, v.updatedAt, thumb && where ? `<video:video><video:thumbnail_loc>${x(thumb)}</video:thumbnail_loc><video:title>${x(v.title)}</video:title><video:description>${x(v.description || v.title)}</video:description>${where}${v.media?.duration ? `<video:duration>${Math.max(1, Math.round(v.media.duration))}</video:duration>` : ''}<video:publication_date>${v.publishedAt!.toISOString()}</video:publication_date></video:video>` : '');
    }),
    ...cats.filter((c) => c.count).map((c) => u(`/category/${c.slug}`)), ...tags.filter((t) => t.count).map((t) => u(`/tag/${t.slug}`)), ...authors.filter((a) => a.count).map((a) => u(`/author/${a.slug}`)),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1" xmlns:video="http://www.google.com/schemas/sitemap-video/1.1">\n${out.join('\n')}\n</urlset>`, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
};
