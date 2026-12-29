import type { Filter } from 'mongodb';
import type { APIContext } from 'astro';
import { getLiveVideo, getSettings, hydrate, live } from './content';
import { col } from './db';
import { env } from './env';
import { limit, passCaptcha } from './guard';
import { moderate } from './moderate';
import { count, sayComment } from './slack';
import type { Comment, Engagement, Post } from './types';
import { UserError, newId, randomToken, sha256 } from './util';

/** Likes, comments and shares. A thread is the id of a video, or of a post that has no video. */

export async function engagement(threads: string[]): Promise<Record<string, Engagement>> {
  const ids = [...new Set(threads)], match = { thread: { $in: ids } };
  const count = (rows: { _id: string; n: number }[]) => new Map(rows.map((r) => [r._id, r.n]));
  const group = { $group: { _id: '$thread', n: { $sum: 1 } } };
  const [likes, comments, shares] = await Promise.all([
    (await col.likes()).aggregate<{ _id: string; n: number }>([{ $match: match }, group]).toArray().then(count),
    (await col.comments()).aggregate<{ _id: string; n: number }>([{ $match: { ...match, status: 'published' } }, group]).toArray().then(count),
    (await col.shares()).find({ _id: { $in: ids } }).toArray().then(count),
  ]);
  return Object.fromEntries(ids.map((id) => [id, { likes: likes.get(id) ?? 0, comments: comments.get(id) ?? 0, shares: shares.get(id) ?? 0 }]));
}

/** The public page a thread belongs to, or null when it is not live. */
export async function threadPage(id: string): Promise<{ title: string; url: string } | null> {
  const v = await (await col.videos()).findOne({ _id: id });
  if (v) { const r = await getLiveVideo(v.slug); return r && { title: r.posts[0]?.title ?? r.video.title, url: r.posts[0]?.url ?? r.video.url }; }
  const [p] = await hydrate(await (await col.posts()).find({ $and: [live(), { _id: id }] } as Filter<Post>).toArray());
  return p ? { title: p.title, url: p.url } : null;
}
async function livePage(id: unknown) {
  const page = typeof id === 'string' && /^[a-f0-9]{24}$/.test(id) ? await threadPage(id) : null;
  if (!page) throw new UserError('That page is not available.', 404);
  return page;
}

/* One random id per browser. It is what makes a like yours, and lets you delete your own comment. */
const COOKIE = 'md_visitor', secure = env.siteUrl.startsWith('https:');
const visitorOf = (c: APIContext['cookies']) => { const v = c.get(COOKIE)?.value; return v ? sha256(v).slice(0, 32) : null; };
function ensureVisitor(c: APIContext['cookies']): string {
  const have = visitorOf(c);
  if (have) return have;
  const raw = randomToken();
  c.set(COOKIE, raw, { httpOnly: true, secure, sameSite: 'lax', path: '/', maxAge: 365 * 86400 });
  return sha256(raw).slice(0, 32);
}

/** Everything on the site with its likes, comments and shares. An article and its reel count as one. */
export async function listEngagement(i: { sort: 'likes' | 'comments' | 'shares' | 'newest'; page: number; pageSize: number }) {
  const [posts, videos] = await Promise.all([(await col.posts()).find({ status: { $ne: 'trash' } }).toArray().then(hydrate), (await col.videos()).find().toArray()]);
  const seen = new Set<string>(), all: { thread: string; kind: 'post' | 'video'; id: string; title: string; url: string; at: Date }[] = [];
  for (const p of posts) if (!seen.has(p.thread)) { seen.add(p.thread); all.push({ thread: p.thread, kind: 'post', id: p._id, title: p.title, url: env.siteUrl + p.url, at: p.publishedAt ?? p.createdAt }); }
  for (const v of videos) if (!seen.has(v._id)) all.push({ thread: v._id, kind: 'video', id: v._id, title: v.title, url: `${env.siteUrl}/videos/${v.slug}`, at: v.publishedAt ?? v.createdAt });
  const n = await engagement(all.map((x) => x.thread)), rows = all.map((x) => ({ ...x, ...n[x.thread]! }));
  rows.sort((a, b) => (i.sort === 'newest' ? 0 : b[i.sort] - a[i.sort]) || b.at.getTime() - a.at.getTime());
  const sum = (k: 'likes' | 'comments' | 'shares') => rows.reduce((t, r) => t + r[k], 0);
  return { total: rows.length, page: i.page, pages: Math.max(1, Math.ceil(rows.length / i.pageSize)), totals: { likes: sum('likes'), comments: sum('comments'), shares: sum('shares') }, content: rows.slice((i.page - 1) * i.pageSize, i.page * i.pageSize) };
}

const PAGE = 20;
const view = (c: Comment, me: string | null) => ({ id: c._id, name: c.name, body: c.body, at: c.createdAt, team: c.by === 'team', mine: !!me && c.visitor === me });

export async function readComments(thread: string, page: number, cookies: APIContext['cookies']) {
  const c = await col.comments(), me = visitorOf(cookies);
  const top = await c.find({ thread, status: 'published', parent: null }).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * PAGE).limit(PAGE + 1).toArray();
  const more = top.length > PAGE, shown = top.slice(0, PAGE);
  const replies = await c.find({ parent: { $in: shown.map((x) => x._id) }, status: 'published' }).sort({ createdAt: 1 }).limit(400).toArray();
  return { comments: shown.map((x) => ({ ...view(x, me), replies: replies.filter((r) => r.parent === x._id).map((r) => view(r, me)) })), more, total: (await engagement([thread]))[thread]!.comments };
}

export async function readState(threads: string[], cookies: APIContext['cookies']) {
  const ids = threads.filter((t) => /^[a-f0-9]{24}$/.test(t)).slice(0, 60), me = visitorOf(cookies);
  const [n, mine] = await Promise.all([engagement(ids), me ? (await col.likes()).find({ _id: { $in: ids.map((t) => `${t}:${me}`) } }).toArray() : []]);
  return Object.fromEntries(ids.map((t) => [t, { ...n[t]!, liked: mine.some((l) => l.thread === t) }]));
}

export async function setLike(i: { thread?: unknown; on?: unknown }, ip: string, cookies: APIContext['cookies']) {
  limit(`like:${ip}`, 60, 5);
  const page = await livePage(i.thread), thread = i.thread as string, me = ensureVisitor(cookies), _id = `${thread}:${me}`, c = await col.likes();
  const changed = i.on === true ? (await c.updateOne({ _id }, { $setOnInsert: { thread, at: new Date() } }, { upsert: true })).upsertedCount : (await c.deleteOne({ _id })).deletedCount;
  const now = (await engagement([thread]))[thread]!;
  if (changed) count('like', thread, page, i.on === true ? 1 : -1, now.likes);
  return { ...now, liked: i.on === true };
}

export async function countShare(i: { thread?: unknown }, ip: string) {
  limit(`share:${ip}`, 20, 5);
  const page = await livePage(i.thread), thread = i.thread as string;
  await (await col.shares()).updateOne({ _id: thread }, { $inc: { n: 1 } }, { upsert: true });
  const now = (await engagement([thread]))[thread]!;
  count('share', thread, page, 1, now.shares);
  return now;
}

const tidy = (v: unknown) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u0008\u000b-\u001f\u007f\u200b\u202a-\u202e\u2066-\u2069]/g, '').replace(/\n{3,}/g, '\n\n').trim() : '');

export async function addComment(i: Record<string, unknown>, ip: string, cookies: APIContext['cookies']) {
  if (!(await getSettings()).comments.enabled) throw new UserError('Comments are closed.', 403);
  const page = await livePage(i.thread), thread = i.thread as string;
  const name = tidy(i.name).replace(/\s+/g, ' '), body = tidy(i.body);
  if (name.length < 2 || name.length > 40) throw new UserError('Write a name of 2 to 40 characters.', 422);
  if (body.length < 2 || body.length > 1000) throw new UserError('Write a comment of 2 to 1000 characters.', 422);
  if (i.website) return { status: 'held' as const, comment: null }; // a field people never see: only bots fill it in
  limit(`comment:${ip}`, 6, 10);
  await passCaptcha(i.captcha);
  const c = await col.comments();
  let parent: Comment | null = null;
  if (typeof i.parent === 'string' && i.parent) {
    parent = await c.findOne({ _id: i.parent, thread, status: 'published' });
    if (!parent) throw new UserError('The comment you answer is gone.', 404);
  }
  const doc: Comment = { _id: newId(), thread, parent: parent ? parent.parent ?? parent._id : null, name, body, by: 'visitor', visitor: ensureVisitor(cookies), status: 'held', check: { by: 'none', label: 'waiting', reason: 'The check did not finish.' }, createdAt: new Date() };
  await c.insertOne(doc); // saved as held first, so a crash during the check can never publish it
  const v = await moderate(doc, page.title, parent?.body);
  // Only a comment still waiting may change: the owner may have decided in the meantime.
  await c.updateOne({ _id: doc._id, 'check.by': 'none' }, { $set: v });
  sayComment({ name, body, status: v.status, reason: v.check.reason }, page);
  return { status: v.status, parent: doc.parent, comment: v.status === 'published' ? view(doc, doc.visitor) : null };
}

export async function removeOwn(i: { id?: unknown }, cookies: APIContext['cookies']) {
  const me = visitorOf(cookies), c = await col.comments();
  const hit = me && typeof i.id === 'string' ? await c.findOne({ _id: i.id, visitor: me, by: 'visitor' }) : null;
  if (!hit) throw new UserError('You can delete only your own comments.', 403);
  await c.deleteMany({ $or: [{ _id: hit._id }, { parent: hit._id }] });
  return { deleted: hit._id };
}

/** A post that gets its first video starts sharing that video's thread: bring the old one along. */
export async function moveThread(from: string, to: string) {
  if (from === to) return;
  await (await col.comments()).updateMany({ thread: from }, { $set: { thread: to } });
  const likes = await col.likes();
  for (const l of await likes.find({ thread: from }).toArray()) await likes.updateOne({ _id: l._id.replace(from, to) }, { $setOnInsert: { thread: to, at: l.at } }, { upsert: true });
  const old = await (await col.shares()).findOneAndDelete({ _id: from });
  if (old) await (await col.shares()).updateOne({ _id: to }, { $inc: { n: old.n } }, { upsert: true });
  await likes.deleteMany({ thread: from });
}
export async function dropThread(id: string) {
  await Promise.all([(await col.comments()).deleteMany({ thread: id }), (await col.likes()).deleteMany({ thread: id }), (await col.shares()).deleteOne({ _id: id })]);
}
