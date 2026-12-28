import { env } from './env';
import { langOf } from './lang';
import type { AuthorView, PostView, Settings, VideoView } from './types';
import { isoDuration, youtubeId } from './util';

export const abs = (u: string) => (/^https?:/.test(u) ? u : env.siteUrl + u);
export const jsonLd = (nodes: unknown[]) => JSON.stringify({ '@context': 'https://schema.org', '@graph': nodes }).replace(/</g, '\\u003c');

const orgId = `${env.siteUrl}/#organization`;
export const orgNode = (s: Settings) => ({
  '@type': 'Organization', '@id': orgId, name: s.siteName, url: env.siteUrl, logo: { '@type': 'ImageObject', url: abs('/logo.png'), width: 512, height: 512 },
  sameAs: Object.values(s.links).filter(Boolean),
});
export const siteNode = (s: Settings) => ({
  '@type': 'WebSite', '@id': `${env.siteUrl}/#website`, name: s.siteName, url: env.siteUrl, description: s.description, publisher: { '@id': orgId },
  potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: `${env.siteUrl}/search?q={search_term_string}` }, 'query-input': 'required name=search_term_string' },
});
export const crumbsNode = (items: { name: string; url: string }[]) => ({
  '@type': 'BreadcrumbList', itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.url) })),
});
export const personNode = (a: AuthorView) => ({
  '@type': 'Person', '@id': `${env.siteUrl}/author/${a.slug}#person`, name: a.name, url: abs(`/author/${a.slug}`), description: a.bio || undefined, jobTitle: a.role || undefined,
  image: a.avatar ? abs(a.avatar.url) : undefined, sameAs: Object.values(a.links).filter(Boolean),
});
export function videoNode(v: VideoView) {
  const yt = youtubeId(v.social.youtube);
  const thumb = v.poster ? abs(v.poster) : yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : undefined;
  if (!thumb || !v.publishedAt) return null; // search engines reject a VideoObject without these
  return {
    '@type': 'VideoObject', '@id': `${abs(v.url)}#video`, name: v.title, description: v.description || v.title, thumbnailUrl: [thumb], uploadDate: new Date(v.publishedAt).toISOString(), url: abs(v.url),
    ...(v.media ? { contentUrl: abs(v.media.url), duration: isoDuration(v.media.duration ?? 0), width: v.media.width, height: v.media.height } : {}),
    ...(yt ? { embedUrl: `https://www.youtube-nocookie.com/embed/${yt}` } : {}), transcript: v.transcript || undefined, inLanguage: langOf(v),
    hasPart: v.media && v.chapters?.length ? v.chapters.map((c, i) => ({ '@type': 'Clip', name: c.title, startOffset: Math.floor(c.at), endOffset: Math.floor(v.chapters![i + 1]?.at ?? v.media!.duration ?? c.at + 1), url: `${abs(v.url)}?t=${Math.floor(c.at)}` })) : undefined, publisher: { '@id': orgId },
  };
}
export const postNode = (p: PostView) => ({
  '@type': 'BlogPosting', '@id': `${abs(p.url)}#article`, mainEntityOfPage: abs(p.url), headline: p.title, description: p.seo.description || p.excerpt,
  image: p.cover ? [p.cover.ogUrl, p.cover.url].filter((x): x is string => !!x).map(abs) : undefined, datePublished: p.publishedAt, dateModified: p.updatedAt > (p.publishedAt ?? p.updatedAt) ? p.updatedAt : p.publishedAt,
  author: p.authorDoc ? personNode(p.authorDoc) : { '@id': orgId }, publisher: { '@id': orgId }, articleSection: p.categoryDoc?.name, keywords: [...(p.seo.keywords ?? []), ...p.tagDocs.map((t) => t.name)].join(', ') || undefined,
  wordCount: p.words, inLanguage: langOf(p), video: p.videos.map(videoNode).filter(Boolean),
});
export const faqNode = (p: PostView) => ({ '@type': 'FAQPage', mainEntity: p.faq.map((f) => ({ '@type': 'Question', name: f.question, acceptedAnswer: { '@type': 'Answer', text: f.answer } })) });

export const pageParam = (u: URL) => Math.max(1, Math.min(9999, Math.floor(Number(u.searchParams.get('page')) || 1)));
