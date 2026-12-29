import type { Filter } from 'mongodb';
import { REPORT_REASONS, REPORT_ROLES, firstError, reportInput, takedownInput } from './address';
import { threadPage } from './community';
import { getLivePost, getLiveVideo, getSettings } from './content';
import { col } from './db';
import { env } from './env';
import { limit, passCaptcha } from './guard';
import { reportMail } from './mail/templates';
import { mailOwner } from './newsletter';
import { sayReport } from './slack';
import type { Post, Report, TakenDown } from './types';
import { UserError, escapeRegex, newId } from './util';

/** Reports from visitors and requests to take something down. Nothing goes offline by itself: the owner decides. */

const NOT_HERE = 'We cannot find that page on this site. Copy the address from your browser and paste it again.';
/** Which post, video, comment or page an address belongs to. */
export async function findTarget(address: string, comment?: string): Promise<Report['target']> {
  if (comment) {
    const c = /^[a-f0-9]{24}$/.test(comment) ? await (await col.comments()).findOne({ _id: comment, status: 'published' }) : null, page = c && (await threadPage(c.thread));
    if (!c || !page) throw new UserError('That comment is not on the site any more.', 404);
    return { kind: 'comment', id: c._id, title: `Comment by ${c.name} on ${page.title}`, url: page.url, quote: c.body };
  }
  let u: URL;
  try { u = new URL(/^(\/|https?:\/\/)/i.test(address) ? address : `https://${address}`, env.siteUrl); } catch { throw new UserError(NOT_HERE, 422); }
  if (u.host.replace(/^www\./, '') !== new URL(env.siteUrl).host.replace(/^www\./, '')) throw new UserError('That address is on another site. We can only help with content on this one.', 422);
  let path = u.pathname.replace(/(.)\/+$/, '$1');
  const moved = await (await col.redirects()).findOne({ from: path });
  if (moved?.to.startsWith('/')) path = moved.to;
  const [, part, slug] = path.split('/'), reel = part === 'reels' ? u.searchParams.get('v') : null;
  if (part === 'blog' && slug) {
    const p = await getLivePost(slug);
    if (!p) throw new UserError(NOT_HERE, 404);
    return { kind: 'post', id: p._id, title: p.title, url: p.url };
  }
  if ((part === 'videos' && slug) || reel) {
    const v = await getLiveVideo(reel ?? slug!);
    if (!v) throw new UserError(NOT_HERE, 404);
    return { kind: 'video', id: v.video._id, title: v.video.title, url: v.video.url };
  }
  const known = part && slug ? await ({ category: col.categories, tag: col.tags, author: col.authors } as Record<string, () => Promise<any>>)[part]?.().then((c) => c.findOne({ slug })) : null;
  if (known) return { kind: 'page', title: known.name, url: path };
  const pages: Record<string, string> = { '/': 'Home page', '/blog': 'All posts', '/reels': 'Reels', '/videos': 'Videos', '/topics': 'Topics', '/authors': 'Authors', '/about': 'About', '/privacy': 'Privacy' };
  if (!pages[path]) throw new UserError(NOT_HERE, 404);
  return { kind: 'page', title: pages[path], url: path };
}

export async function addReport(kind: Report['kind'], raw: Record<string, unknown>, ip: string) {
  const p = kind === 'takedown' ? takedownInput.safeParse(raw) : reportInput.safeParse(raw);
  if (!p.success) throw new UserError(firstError(p.error), 422);
  const i = p.data, message = kind === 'takedown' ? 'Thank you. We read your request and answer you by mail.' : 'Thank you. We look at every report.';
  if (i.website) return { message }; // a field people never see: only bots fill it in
  limit(`report:${ip}`, 5, 10);
  await passCaptcha(i.captcha);
  const target = await findTarget(i.url, i.comment);
  const r: Report = {
    _id: newId(), kind, reason: 'role' in i ? (i.role === 'person' ? 'privacy' : 'copyright') : i.reason, details: i.details, target,
    ...(i.name ? { name: i.name } : {}), ...(i.email ? { email: i.email } : {}), ...('role' in i ? { role: i.role, work: i.work } : {}), status: 'open', createdAt: new Date(),
  };
  await (await col.reports()).insertOne(r);
  const takedown = kind === 'takedown', reason = r.role ? REPORT_ROLES[r.role] : REPORT_REASONS[r.reason];
  sayReport({ id: r._id, takedown, reason, details: r.details }, target);
  void (async () => mailOwner(await reportMail(await getSettings(), { takedown, what: target.title, reason, details: r.details, link: `${env.adminUrl}/reports?id=${r._id}` })))().catch((e) => console.error('report mail', e));
  return { message };
}

/* ------------------------------------------------------------------ for the owner */

async function isLive(t: Report['target']) {
  if (t.kind === 'page') return true;
  if (t.kind === 'comment') return !!(await (await col.comments()).findOne({ _id: t.id!, status: 'published' }));
  return !!(await (await col[t.kind === 'post' ? 'posts' : 'videos']() as any).findOne({ _id: t.id, status: 'published' }));
}
async function out(r: Report, people: boolean) {
  const { _id, name, email, took, ...rest } = r;
  return { id: _id, ...rest, target: { ...r.target, url: env.siteUrl + r.target.url, live: await isLive(r.target) }, canComeBack: !!took?.length, ...(people ? { name, email } : { name: name ? '(only in the admin panel)' : undefined }) };
}
export async function listReports(i: { status: Report['status'] | 'any'; kind: Report['kind'] | 'any'; search?: string; page: number; pageSize: number }, people: boolean) {
  const f: Filter<Report> = { ...(i.status === 'any' ? {} : { status: i.status }), ...(i.kind === 'any' ? {} : { kind: i.kind }) };
  if (i.search) { const rx = { $regex: escapeRegex(i.search), $options: 'i' }; f.$or = [{ 'target.title': rx }, { details: rx }, ...(people ? [{ email: rx }, { name: rx }] : [])]; }
  const c = await col.reports(), [total, rows] = await Promise.all([c.countDocuments(f), c.find(f).sort({ createdAt: -1 }).skip((i.page - 1) * i.pageSize).limit(i.pageSize).toArray()]);
  return { total, page: i.page, pages: Math.max(1, Math.ceil(total / i.pageSize)), reports: await Promise.all(rows.map((r) => out(r, people))) };
}
const find = async (id: string) => { const r = await (await col.reports()).findOne({ _id: id }); if (!r) throw new UserError('No report found.', 404); return r; };
export const getReport = async (id: string, people: boolean) => out(await find(id), people);

/** Switches the reported thing off. A post takes its videos along, because they show the same content. */
async function takeDown(t: Report['target']): Promise<TakenDown[]> {
  const took: TakenDown[] = [], now = new Date(), off = async (kind: 'post' | 'video', id: string) => {
    const c = (await col[kind === 'post' ? 'posts' : 'videos']()) as unknown as import('mongodb').Collection<{ _id: string; status: string; updatedAt: Date }>;
    if ((await c.updateOne({ _id: id, status: 'published' }, { $set: { status: 'draft', updatedAt: now } })).modifiedCount) took.push({ kind, id });
  };
  if (t.kind === 'comment' && (await (await col.comments()).updateOne({ _id: t.id!, status: 'published' }, { $set: { status: 'rejected', check: { by: 'person', label: 'taken down', reason: 'Taken down after a report.' } } })).modifiedCount) took.push({ kind: 'comment', id: t.id! });
  if (t.kind === 'video') await off('video', t.id!);
  if (t.kind === 'post') {
    const p = await (await col.posts()).findOne({ _id: t.id! });
    await off('post', t.id!);
    // A video that another live article shows as well stays.
    for (const v of p?.videoIds ?? []) if (!(await (await col.posts()).findOne({ _id: { $ne: t.id! }, videoIds: v, status: 'published' } as Filter<Post>))) await off('video', v);
  }
  return took;
}
async function bringBack(took: TakenDown[]) {
  const now = new Date();
  for (const { kind, id } of took) {
    if (kind === 'comment') await (await col.comments()).updateOne({ _id: id, status: 'rejected' }, { $set: { status: 'published', check: { by: 'person', label: 'approved', reason: 'Back after a report was decided again.' } } });
    if (kind === 'post') await (await col.posts()).updateOne({ _id: id, status: 'draft', publishedAt: { $ne: null } }, { $set: { status: 'published', updatedAt: now } });
    if (kind === 'video') await (await col.videos()).updateOne({ _id: id, status: 'draft' }, { $set: { status: 'published', updatedAt: now } });
  }
}
export async function decideReport(id: string, decision: 'take_down' | 'keep', note: string | undefined, by: string) {
  const r = await find(id), done = { ...(note !== undefined ? { note } : {}), decidedAt: new Date(), decidedBy: by };
  if (decision === 'take_down') await (await col.reports()).updateOne({ _id: id }, { $set: { ...done, status: 'taken_down', took: [...(r.took ?? []), ...(await takeDown(r.target))] } });
  else { await bringBack(r.took ?? []); await (await col.reports()).updateOne({ _id: id }, { $set: { ...done, status: 'kept' }, $unset: { took: '' } }); }
}
export const deleteReport = async (id: string) => { await find(id); await (await col.reports()).deleteOne({ _id: id }); };
