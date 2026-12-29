import type { Filter } from 'mongodb';
import { isBot, parseAgent, sourceOf } from './agent';
import { live } from './content';
import { col } from './db';
import { env } from './env';
import { placeOf } from './geo';
import { limit } from './guard';
import type { Click, Post, ShortLink } from './types';
import { UserError, newId, sha256 } from './util';

/** Short links to articles, such as /post/gps-works, and what every click on them tells. */

export const shortPath = (code: string) => `/post/${code}`;
export const shortUrl = (code: string) => env.siteUrl + shortPath(code);
export const CODE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const FILLER = new Set('a an and are as at be but by can do does for from has have how if in into is it its my of on or our so than that the their this to was we what when where which who why will with you your'.split(' '));
/** A few telling words of the slug: "how-does-gps-work-on-your-phone" gives "gps-work-phone". */
export function codeFromSlug(slug: string): string {
  const all = slug.split('-').filter(Boolean), telling = all.filter((w) => !FILLER.has(w));
  let code = '';
  for (const w of (telling.length ? telling : all).slice(0, 3)) {
    const next = code ? `${code}-${w}` : w;
    if (next.length > 32) break;
    code = next;
  }
  return code || slug.slice(0, 32).replace(/-+$/, '') || newId().slice(-6);
}

const duplicate = (e: unknown) => (e as { code?: number }).code === 11000;
const freeCode = async (code: string, self = '') => !(await (await col.links()).findOne({ codes: code, _id: { $ne: self } }));

/** The one link of a post that its share buttons use. Made the first time somebody needs it. */
export async function mainLink(post: Pick<Post, '_id' | 'slug'>): Promise<ShortLink> {
  const c = await col.links(), base = codeFromSlug(post.slug);
  for (let i = 1; ; i++) {
    const hit = await c.findOne({ postId: post._id, main: true });
    if (hit) return hit;
    const code = i === 1 ? base : `${base}-${i}`;
    if (!(await freeCode(code))) continue;
    const link: ShortLink = { _id: newId(), postId: post._id, codes: [code], label: 'Share buttons', main: true, createdAt: new Date() };
    try { await c.insertOne(link); return link; } catch (e) { if (!duplicate(e)) throw e; }
  }
}

/** Every live article gets its link, so the list is complete even for posts nobody has opened since. */
export async function linkAll() {
  const have = await (await col.links()).find({ main: true }).project<{ postId: string }>({ postId: 1 }).toArray();
  const missing = await (await col.posts()).find({ $and: [live(), { _id: { $nin: have.map((l) => l.postId) } }] } as Filter<Post>).sort({ publishedAt: 1 }).project<Pick<Post, '_id' | 'slug'>>({ slug: 1 }).toArray();
  for (const p of missing) await mainLink(p);
}

export async function findLink(ref: string): Promise<ShortLink> {
  const l = await (await col.links()).findOne({ $or: [{ _id: ref }, { codes: ref.toLowerCase() }] });
  if (!l) throw new UserError(`No short link "${ref}".`, 404);
  return l;
}

async function wantCode(code: string, self = '') {
  if (!CODE.test(code) || code.length < 2 || code.length > 60) throw new UserError('Use 2 to 60 small letters, numbers and single hyphens for the link.', 422);
  if (!(await freeCode(code, self))) throw new UserError(`The link "${code}" is already used.`, 409);
}

export async function createLink(post: Post, code: string | undefined, label: string): Promise<ShortLink> {
  await mainLink(post);
  if (code) await wantCode(code);
  else for (let i = 2; !code || !(await freeCode(code)); i++) code = `${codeFromSlug(post.slug)}-${i}`;
  const link: ShortLink = { _id: newId(), postId: post._id, codes: [code], label, main: false, createdAt: new Date() };
  await (await col.links()).insertOne(link);
  return link;
}

/** A new code goes to the front. The old ones keep working: they may already be in somebody's chat. */
export async function updateLink(ref: string, code: string | undefined, label: string | undefined): Promise<ShortLink> {
  const l = await findLink(ref);
  if (code && code !== l.codes[0]) { await wantCode(code, l._id); l.codes = [code, ...l.codes.filter((x) => x !== code)]; }
  if (label !== undefined) l.label = label;
  await (await col.links()).updateOne({ _id: l._id }, { $set: { codes: l.codes, label: l.label } });
  return l;
}

export async function deleteLink(ref: string) {
  const l = await findLink(ref);
  if (l.main) throw new UserError('This is the link the share buttons of the article use. It can be renamed, not deleted.');
  await (await col.links()).deleteOne({ _id: l._id });
  await (await col.clicks()).deleteMany({ linkId: l._id });
  return { deleted: l._id };
}

export async function dropLinks(postId: string) {
  await (await col.links()).deleteMany({ postId });
  await (await col.clicks()).deleteMany({ postId });
}

/* ------------------------------------------------------------------ a click */

const cut = (s: string | null | undefined, n = 300) => (s ? s.slice(0, n) : undefined);
const hostOf = (url: string | undefined) => { try { return url ? new URL(url).hostname.replace(/^www\./, '') : undefined; } catch { return undefined; } };

/** Keeps what the request says about the visitor. The redirect does not wait for this. */
export async function recordClick(id: string, link: ShortLink, code: string, request: Request, url: URL, ip: string) {
  limit(`click:${ip}`, 300, 5); // one address cannot fill the database
  const h = request.headers, ua = h.get('user-agent') ?? '', agent = parseAgent(ua), referrer = cut(h.get('referer'), 600), referrerHost = hostOf(referrer);
  const utm = Object.fromEntries(['source', 'medium', 'campaign'].flatMap((k) => { const v = url.searchParams.get(`utm_${k}`); return v ? [[k, v.slice(0, 80)]] : []; }));
  const click: Click = {
    _id: id, linkId: link._id, postId: link.postId, code, at: new Date(),
    ip, visitor: sha256(`${ip}|${ua}`).slice(0, 32), ua: ua.slice(0, 400), bot: isBot(ua), ...agent,
    source: sourceOf((url.searchParams.get('s') ?? '').toLowerCase(), utm.source ?? '', referrerHost, agent.browser),
    referrer, referrerHost, language: cut(h.get('accept-language')?.split(/[,;]/)[0]?.trim(), 20), ...(Object.keys(utm).length ? { utm } : {}),
  };
  const c = await col.clicks();
  await c.insertOne(click);
  // Saved first: the page reports its screen right away, and the very first look-up of a place takes a moment.
  const place = Object.fromEntries(Object.entries(await placeOf(ip)).filter(([, v]) => v !== undefined));
  if (Object.keys(place).length) await c.updateOne({ _id: id }, { $set: place });
}

/** What only the page can tell, sent by src/scripts/arrival.ts after the redirect. */
export async function saveArrival(i: Record<string, unknown>, ip: string) {
  limit(`arrival:${ip}`, 600, 5);
  if (typeof i.id !== 'string' || !/^[a-f0-9]{24}$/.test(i.id)) throw new UserError('Unknown click.', 404);
  const word = (v: unknown, n = 60) => (typeof v === 'string' && v ? v.slice(0, n) : undefined), num = (v: unknown, max: number) => (typeof v === 'number' && v >= 0 ? Math.min(Math.round(v), max) : undefined);
  const set: Partial<Click> = {
    screen: word(i.screen, 20), viewport: word(i.viewport, 20), pixelRatio: typeof i.pixelRatio === 'number' && i.pixelRatio > 0 && i.pixelRatio < 10 ? i.pixelRatio : undefined,
    timezone: word(i.timezone), languages: word(i.languages, 100), connection: word(i.connection, 10), touch: typeof i.touch === 'boolean' ? i.touch : undefined,
    seconds: num(i.seconds, 7200), scrolled: num(i.scrolled, 100),
  };
  const known = Object.fromEntries(Object.entries(set).filter(([, v]) => v !== undefined));
  // Only for a click of the last day, from the address that made it.
  if (Object.keys(known).length) await (await col.clicks()).updateOne({ _id: i.id, ip, at: { $gte: new Date(Date.now() - 864e5) } }, { $set: known });
  return { ok: true };
}

/* ------------------------------------------------------------------ numbers */

const DAY = 864e5, ZONE = 'Asia/Kolkata';
/* India is 5 h 30 min ahead all year. The period starts at midnight there, so the total and the days agree. */
const AHEAD = 330 * 60_000;
const since = (days: number) => (days ? { at: { $gte: new Date((Math.floor((Date.now() + AHEAD) / DAY) - days + 1) * DAY - AHEAD) } } : {});
const BY = { source: 'source', country: 'country', region: 'region', city: 'city', device: 'device', os: 'os', browser: 'browser', network: 'network', language: 'language', referrer: 'referrerHost', link: 'code' } as const;
export type Breakdown = keyof typeof BY;

export async function linkStats(match: Filter<Click>, days: number) {
  const top = (field: string) => [{ $group: { _id: `$${field}`, n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 15 }];
  const [r] = await (await col.clicks()).aggregate<any>([
    { $match: { ...match, ...since(days) } },
    { $facet: {
      total: [{ $match: { bot: false } }, { $group: { _id: null, n: { $sum: 1 }, last: { $max: '$at' }, seconds: { $avg: '$seconds' }, scrolled: { $avg: '$scrolled' } } }],
      visitors: [{ $match: { bot: false } }, { $group: { _id: '$visitor' } }, { $count: 'n' }],
      bots: [{ $match: { bot: true } }, { $count: 'n' }],
      daily: [{ $match: { bot: false } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$at', timezone: ZONE } }, n: { $sum: 1 } } }],
      ...Object.fromEntries(Object.entries(BY).map(([name, field]) => [name, [{ $match: { bot: false } }, ...top(field)]])),
    } },
  ]).toArray();
  const byDay = new Map<string, number>(r.daily.map((d: any) => [d._id, d.n])), key = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE });
  const length = days || 30;
  return {
    days, clicks: (r.total[0]?.n ?? 0) as number, visitors: (r.visitors[0]?.n ?? 0) as number, previews: (r.bots[0]?.n ?? 0) as number, lastClickAt: (r.total[0]?.last ?? null) as Date | null,
    averageSecondsOnPage: r.total[0]?.seconds == null ? null : Math.round(r.total[0].seconds), averageScrolledPercent: r.total[0]?.scrolled == null ? null : Math.round(r.total[0].scrolled),
    // The last `length` days, oldest first, the empty ones too.
    daily: Array.from({ length }, (_, i) => { const date = key.format(Date.now() - (length - 1 - i) * DAY); return { date, clicks: byDay.get(date) ?? 0 }; }),
    breakdowns: Object.fromEntries(Object.keys(BY).map((name) => [name, r[name].map((x: any) => ({ name: (x._id ?? 'Unknown') as string, clicks: x.n as number }))])) as Record<Breakdown, { name: string; clicks: number }[]>,
  };
}

export async function listLinks(days: number) {
  await linkAll();
  const [links, posts, counts] = await Promise.all([
    (await col.links()).find().toArray(),
    (await col.posts()).find().project<Pick<Post, '_id' | 'title' | 'slug' | 'status' | 'publishedAt'>>({ title: 1, slug: 1, status: 1, publishedAt: 1 }).toArray(),
    (await col.clicks()).aggregate<{ _id: string; clicks: number; visitors: string[]; last: Date }>([{ $match: { bot: false, ...since(days) } }, { $group: { _id: '$linkId', clicks: { $sum: 1 }, visitors: { $addToSet: '$visitor' }, last: { $max: '$at' } } }]).toArray(),
  ]);
  const post = new Map(posts.map((p) => [p._id, p])), n = new Map(counts.map((c) => [c._id, c]));
  return links.flatMap((l) => {
    const p = post.get(l.postId), c = n.get(l._id);
    return p ? [{ ...linkOut(l), post: { id: p._id, title: p.title, live: p.status === 'published' && !!p.publishedAt && p.publishedAt <= new Date(), publishedAt: p.publishedAt }, clicks: c?.clicks ?? 0, visitors: c?.visitors.length ?? 0, lastClickAt: c?.last ?? null }] : [];
  }).sort((a, b) => b.clicks - a.clicks || (b.post.publishedAt?.getTime() ?? 0) - (a.post.publishedAt?.getTime() ?? 0));
}

export const linkOut = (l: ShortLink) => ({ id: l._id, code: l.codes[0]!, url: shortUrl(l.codes[0]!), oldCodes: l.codes.slice(1), label: l.label, main: l.main, postId: l.postId, createdAt: l.createdAt });

/** Single clicks with addresses: only for the owner in the admin panel. */
export async function listClicks(linkId: string | undefined, days: number, page: number, pageSize: number) {
  const c = await col.clicks(), f = { ...(linkId ? { linkId } : {}), ...since(days) };
  const [total, rows] = await Promise.all([c.countDocuments(f), c.find(f).sort({ at: -1 }).skip((page - 1) * pageSize).limit(pageSize).toArray()]);
  return { total, page, pages: Math.max(1, Math.ceil(total / pageSize)), clicks: rows.map(({ _id, ...x }) => ({ id: _id, ...x })) };
}
