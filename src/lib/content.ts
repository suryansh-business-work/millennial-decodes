import type { Filter } from 'mongodb';
import { COMMENT_DEFAULTS, NEWSLETTER_DEFAULTS, SITE_TEXT, col } from './db';
import type { AuthorView, Category, Media, Post, PostView, Settings, Tag, Track, Version, Video, VideoView } from './types';
import { langOf } from './lang';
import { escapeRegex } from './util';

/** A post with a future publish date is scheduled: it goes live by itself when the time comes. */
export const live = (): Filter<Post> => ({ status: 'published', publishedAt: { $lte: new Date() } });
const liveVideo = (): Filter<Video> => ({ status: 'published', publishedAt: { $lte: new Date() } });

const by = <T, K extends keyof T>(list: T[], key: K) => new Map(list.map((x) => [x[key], x]));

export async function getSettings(): Promise<Settings> {
  const s = (await (await col.settings()).findOne({ _id: 'site' }))!;
  return { ...s, tagline: s.tagline ?? SITE_TEXT.tagline, comments: { ...COMMENT_DEFAULTS, ...s.comments }, newsletter: { ...NEWSLETTER_DEFAULTS, ...s.newsletter } };
}

async function mediaMap(ids: (string | undefined)[]): Promise<Map<string, Media>> {
  const list = [...new Set(ids.filter((x): x is string => !!x))];
  return by(list.length ? await (await col.media()).find({ _id: { $in: list } }).toArray() : [], '_id');
}

export async function hydrateVideos(videos: Video[]): Promise<VideoView[]> {
  const media = await mediaMap(videos.flatMap((v) => [v.mediaId, ...(v.versions ?? []).map((x) => x.mediaId)]));
  return videos.map((v) => {
    const m = (v.mediaId && media.get(v.mediaId)) || null;
    const track = (x: Omit<Version, 'mediaId'>, f: Media | null | undefined): Track[] => (f ? [{ language: x.language, media: f, poster: f.posterUrl ?? null, transcript: x.transcript, chapters: x.chapters ?? [], social: x.social ?? {} }] : []);
    const tracks = [...track({ ...v, language: langOf(v) }, m), ...(m ? v.versions ?? [] : []).flatMap((x) => track(x, media.get(x.mediaId)))];
    return { ...v, media: m, poster: m?.posterUrl ?? null, url: `/videos/${v.slug}`, tracks };
  });
}

export const threadOf = (p: Pick<Post, '_id' | 'videoIds'>) => p.videoIds[0] ?? p._id;

export async function hydrate(posts: Post[]): Promise<PostView[]> {
  if (!posts.length) return [];
  const uniq = (l: (string | null)[]) => [...new Set(l.filter((x): x is string => !!x))];
  const [cats, tags, authors, videos] = await Promise.all([
    (await col.categories()).find({ slug: { $in: uniq(posts.map((p) => p.category)) } }).toArray(),
    (await col.tags()).find({ slug: { $in: uniq(posts.flatMap((p) => p.tags)) } }).toArray(),
    (await col.authors()).find({ slug: { $in: uniq(posts.map((p) => p.author)) } }).toArray(),
    (await col.videos()).find({ _id: { $in: uniq(posts.flatMap((p) => p.videoIds)) } }).toArray().then(hydrateVideos),
  ]);
  const media = await mediaMap([...posts.map((p) => p.coverId), ...authors.map((a) => a.avatarId)]);
  const c = by(cats, 'slug'), t = by(tags, 'slug'), a = by(authors, 'slug'), v = by(videos, '_id');
  return posts.map((p) => {
    const au = p.author ? a.get(p.author) : undefined;
    return {
      ...p, url: `/blog/${p.slug}`, thread: threadOf(p),
      categoryDoc: (p.category && c.get(p.category)) || null,
      tagDocs: p.tags.map((s) => t.get(s)).filter((x): x is Tag => !!x),
      authorDoc: au ? { ...au, avatar: (au.avatarId && media.get(au.avatarId)) || null } : null,
      cover: (p.coverId && media.get(p.coverId)) || null,
      videos: p.videoIds.map((id) => v.get(id)).filter((x): x is VideoView => !!x),
    };
  });
}

export async function listLive(o: { filter?: Filter<Post>; page?: number; size?: number } = {}) {
  const size = o.size ?? 12, page = Math.max(1, o.page ?? 1);
  const filter = { $and: [live(), o.filter ?? {}] } as Filter<Post>;
  const posts = await col.posts();
  const [total, rows] = await Promise.all([
    posts.countDocuments(filter),
    posts.find(filter).sort({ publishedAt: -1, _id: -1 }).skip((page - 1) * size).limit(size).toArray(),
  ]);
  return { posts: await hydrate(rows), total, page, pages: Math.max(1, Math.ceil(total / size)) };
}

export const getLivePost = async (slug: string) => (await hydrate(await (await col.posts()).find({ $and: [live(), { slug }] } as Filter<Post>).toArray()))[0] ?? null;

/** Hand-picked posts first, then the best match on shared tags, category and freshness. */
export async function relatedPosts(p: Post, limit = 3): Promise<PostView[]> {
  const posts = await col.posts();
  const rows = await posts.aggregate<Post>([
    { $match: { ...live(), _id: { $ne: p._id } } as Filter<Post> },
    { $addFields: { _score: { $add: [
      { $cond: [{ $in: ['$slug', p.related] }, 100, 0] },
      { $multiply: [{ $size: { $setIntersection: ['$tags', p.tags] } }, 3] },
      { $cond: [{ $and: [{ $ne: ['$category', null] }, { $eq: ['$category', p.category] }] }, 2, 0] },
    ] } } },
    { $sort: { _score: -1, publishedAt: -1 } }, { $limit: limit },
  ]).toArray();
  return hydrate(rows);
}

export async function searchLive(q: string, page = 1, size = 12) {
  const term = q.trim().slice(0, 100);
  if (!term) return { posts: [], total: 0, page: 1, pages: 1 };
  const posts = await col.posts();
  const textFilter = { $and: [live(), { $text: { $search: term } }] } as Filter<Post>;
  const total = await posts.countDocuments(textFilter);
  if (!total) {
    const rx = { $regex: escapeRegex(term), $options: 'i' };
    return listLive({ filter: { $or: [{ title: rx }, { excerpt: rx }, { tags: rx }] } as Filter<Post>, page, size });
  }
  const rows = await posts.find(textFilter).sort({ score: { $meta: 'textScore' } }).skip((page - 1) * size).limit(size).toArray();
  return { posts: await hydrate(rows), total, page, pages: Math.max(1, Math.ceil(total / size)) };
}

async function liveCounts(field: '$category' | '$author' | '$tags'): Promise<Map<string, number>> {
  const rows = await (await col.posts()).aggregate<{ _id: string; n: number }>([
    { $match: live() }, ...(field === '$tags' ? [{ $unwind: '$tags' }] : []), { $group: { _id: field, n: { $sum: 1 } } },
  ]).toArray();
  return new Map(rows.map((r) => [r._id, r.n]));
}

export async function categoriesWithCounts(): Promise<(Category & { count: number })[]> {
  const [list, n] = await Promise.all([(await col.categories()).find().sort({ order: 1, name: 1 }).toArray(), liveCounts('$category')]);
  return list.map((c) => ({ ...c, count: n.get(c.slug) ?? 0 }));
}
export async function tagsWithCounts(): Promise<(Tag & { count: number })[]> {
  const [list, n] = await Promise.all([(await col.tags()).find().sort({ name: 1 }).toArray(), liveCounts('$tags')]);
  return list.map((t) => ({ ...t, count: n.get(t.slug) ?? 0 }));
}
export async function authorsWithCounts(): Promise<(AuthorView & { count: number })[]> {
  const [list, n] = await Promise.all([(await col.authors()).find().sort({ name: 1 }).toArray(), liveCounts('$author')]);
  const media = await mediaMap(list.map((a) => a.avatarId));
  return list.map((a) => ({ ...a, avatar: (a.avatarId && media.get(a.avatarId)) || null, count: n.get(a.slug) ?? 0 }));
}

export async function listLiveVideos(page = 1, size = 24) {
  const c = await col.videos();
  const f = liveVideo();
  const [total, rows] = await Promise.all([c.countDocuments(f), c.find(f).sort({ publishedAt: -1, _id: -1 }).skip((page - 1) * size).limit(size).toArray()]);
  return { videos: await hydrateVideos(rows), total, page, pages: Math.max(1, Math.ceil(total / size)) };
}

export async function getLiveVideo(slug: string) {
  const v = await (await col.videos()).findOne({ $and: [liveVideo(), { slug }] } as Filter<Video>);
  if (!v) return null;
  const [view] = await hydrateVideos([v]);
  const { posts } = await listLive({ filter: { videoIds: v._id }, size: 6 });
  // A video shows its own links, and falls back to the links of the post it belongs to.
  const social = Object.assign({}, ...posts.map((p) => p.social).reverse(), v.social);
  return { video: { ...view!, social }, posts };
}

/** Live videos with the article that belongs to each one, for the reels feed and the home page. */
export async function listReels(page = 1, size = 12) {
  const r = await listLiveVideos(page, size);
  const posts = r.videos.length ? await hydrate(await (await col.posts()).find({ $and: [live(), { videoIds: { $in: r.videos.map((v) => v._id) } }] } as Filter<Post>).sort({ publishedAt: -1 }).toArray()) : [];
  return { ...r, reels: r.videos.map((video) => {
    const post = posts.find((p) => p.videoIds[0] === video._id) ?? posts.find((p) => p.videoIds.includes(video._id)) ?? null;
    return { video: { ...video, social: { ...post?.social, ...video.social } }, post };
  }) };
}
export type ReelView = Awaited<ReturnType<typeof listReels>>['reels'][number];
