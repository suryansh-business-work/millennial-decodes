import type { APIRoute } from 'astro';
import { getSettings, listLive } from '@/lib/content';
import { abs } from '@/lib/seo';
import { escapeXml as x } from '@/lib/util';
export const GET: APIRoute = async () => {
  const [s, { posts }] = await Promise.all([getSettings(), listLive({ size: 30 })]);
  const cdata = (h: string) => `<![CDATA[${h.replace(/ srcset="[^"]*"| sizes="[^"]*"/g, '').replace(/(src|href)="\//g, `$1="${abs('/')}`).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
  const items = posts.map((p) => `<item><title>${x(p.title)}</title><link>${x(abs(p.url))}</link><guid isPermaLink="true">${x(abs(p.url))}</guid><pubDate>${p.publishedAt!.toUTCString()}</pubDate><dc:creator>${x(p.authorDoc?.name ?? s.siteName)}</dc:creator>${p.tagDocs.map((t) => `<category>${x(t.name)}</category>`).join('')}<description>${x(p.excerpt)}</description><content:encoded>${cdata(p.html)}</content:encoded>${p.cover?.ogUrl ? `<media:content url="${x(abs(p.cover.ogUrl))}" medium="image" type="image/jpeg"/>` : ''}</item>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>${x(s.siteName)}</title><link>${abs('/')}</link><description>${x(s.description)}</description><language>en</language><atom:link href="${abs('/rss.xml')}" rel="self" type="application/rss+xml"/>${items.join('')}</channel></rss>`, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
};
