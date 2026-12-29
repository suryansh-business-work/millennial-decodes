import dns from 'node:dns/promises';
import type { Filter } from 'mongodb';
import { REASONS, choicesInput, firstError, leaveInput, subscribeInput } from './address';
import { getSettings, hydrate, live } from './content';
import { col } from './db';
import { limit, passCaptcha } from './guard';
import { smtpKeys } from './keys';
import { blame, sendMail, whyMail } from './mail/smtp';
import type { MailTexts, TemplateKind } from './mail/texts';
import { confirmMail, fill, newPostMail, postSubject, testMail, weeklyMail, weeklySubject, welcomeMail, type Mail } from './mail/templates';
import { sayLeft, sayNewsletter, sayProblem, saySubscriber } from './slack';
import type { Delivery, MailKind, MailRun, Post, PostView, Subscriber } from './types';
import { UserError, newId, randomToken } from './util';

/* ------------------------------------------------------------------ people */

const HOUR = 3600_000;
/** False only when the domain certainly takes no mail. A slow answer counts as fine. */
async function takesMail(domain: string): Promise<boolean> {
  const gone = (e: unknown) => ['ENOTFOUND', 'ENODATA'].includes((e as { code?: string }).code ?? '');
  const slow = new Promise<true>((ok) => setTimeout(() => ok(true), 4000).unref());
  const ask = (async () => {
    try { const mx = await dns.resolveMx(domain); return mx.some((m) => m.exchange && m.exchange !== '.'); } catch (e) { if (!gone(e)) return true; }
    try { return (await dns.resolve4(domain)).length > 0; } catch (e) { return !gone(e); }
  })();
  return Promise.race([ask, slow]);
}

const queue = async (d: Pick<Delivery, 'kind' | 'email' | 'subject' | 'rank'> & Partial<Delivery>) => {
  const doc: Delivery = { _id: newId(), status: 'queued', tries: 0, queuedAt: new Date(), nextAt: new Date(), ...d };
  await (await col.deliveries()).insertOne(doc);
  void work();
  return doc;
};
const SUBJECTS = { confirm: 'Confirm your address', welcome: 'Welcome' };
const personal = (s: Subscriber, kind: 'confirm' | 'welcome') => queue({ kind, subscriber: s._id, email: s.email, subject: SUBJECTS[kind], rank: 0 });

async function activate(s: Subscriber) {
  const r = await (await col.subscribers()).updateOne({ _id: s._id, status: { $ne: 'active' } }, { $set: { status: 'active', confirmedAt: new Date() }, $unset: { leftAt: '', reason: '', note: '' } });
  if (r.modifiedCount) { await personal(s, 'welcome'); saySubscriber(s.email); }
}
/** Adds an address, or wakes up one that left. Says nothing about whether it was there before. */
async function add(email: string, source: Subscriber['source']) {
  const c = await col.subscribers(), { newsletter: n } = await getSettings();
  await c.updateOne({ email }, { $setOnInsert: { _id: newId(), status: 'pending', token: randomToken(), prefs: { newPosts: true, weekly: true }, source, createdAt: new Date() } }, { upsert: true });
  const s = (await c.findOne({ email }))!;
  if (s.status === 'active') return;
  if (s.status !== 'pending') await c.updateOne({ _id: s._id }, { $set: { status: 'pending', prefs: { newPosts: true, weekly: true }, source } });
  if (!n.confirm) return activate(s);
  // Nobody can fill a stranger's inbox by typing the same address again and again.
  const sent = await (await col.deliveries()).countDocuments({ subscriber: s._id, kind: 'confirm', queuedAt: { $gt: new Date(Date.now() - 24 * HOUR) } });
  const fresh = await (await col.deliveries()).findOne({ subscriber: s._id, kind: 'confirm', status: { $ne: 'failed' }, queuedAt: { $gt: new Date(Date.now() - HOUR / 6) } });
  if (sent < 3 && !fresh) await personal(s, 'confirm');
}

export async function subscribe(raw: unknown, ip: string) {
  const { newsletter: n } = await getSettings();
  if (!n.enabled) throw new UserError('Sign-ups are closed right now.', 403);
  const p = subscribeInput.safeParse(raw);
  if (!p.success) throw new UserError(firstError(p.error), 422);
  const connected = !!(await smtpKeys());
  const message = !connected ? 'Saved. A mail to confirm your address follows soon.' : n.confirm ? `Almost done. Open the mail we sent to ${p.data.email} and tap the button. Nothing there? Look in spam.` : 'You are in. A welcome mail is on its way.';
  if (p.data.website) return { message }; // a field people never see: only bots fill it in
  limit(`subscribe:${ip}`, 6, 10);
  await passCaptcha(p.data.captcha);
  if (!(await takesMail(p.data.email.split('@')[1]!))) throw new UserError('That domain does not take mail. Check the part after the @.', 422);
  await add(p.data.email, p.data.source ?? 'home');
  return { message };
}

export async function byToken(t: unknown): Promise<Subscriber | null> {
  return typeof t === 'string' && /^[\w-]{43}$/.test(t) ? (await col.subscribers()).findOne({ token: t }) : null;
}
export const confirm = (s: Subscriber) => activate(s);
export async function setChoices(s: Subscriber, raw: unknown) {
  const p = choicesInput.safeParse(raw);
  if (!p.success) throw new UserError(firstError(p.error), 422);
  await (await col.subscribers()).updateOne({ _id: s._id }, { $set: { prefs: p.data } });
}
export async function leave(s: Subscriber, raw: unknown = {}) {
  const p = leaveInput.safeParse(raw);
  if (!p.success) throw new UserError(firstError(p.error), 422);
  await (await col.subscribers()).updateOne({ _id: s._id }, { $set: { status: 'unsubscribed', leftAt: new Date(), ...(p.data.reason ? { reason: p.data.reason } : {}), ...(p.data.note ? { note: p.data.note } : {}) } });
  await (await col.deliveries()).updateMany({ subscriber: s._id, status: 'queued' }, { $set: { status: 'skipped', error: 'Unsubscribed before it went out.' } });
  if (s.status === 'active') sayLeft(s.email, p.data.reason && REASONS[p.data.reason], p.data.note);
}

/* ------------------------------------------------------------------ for the admin panel */

const findSubscriber = async (id: string) => { const s = await (await col.subscribers()).findOne({ _id: id }); if (!s) throw new UserError('No subscriber found.', 404); return s; };
export async function addByHand(email: string) {
  await add(email, 'admin');
  return { message: (await getSettings()).newsletter.confirm ? 'Added. They get a mail to confirm first.' : 'Added.' };
}
export async function resendConfirm(id: string) {
  const s = await findSubscriber(id);
  if (s.status !== 'pending') throw new UserError('This person is not waiting for a confirmation.');
  await personal(s, 'confirm');
}
/** Deletes the person. What was sent stays in the log without the address. */
export async function removeSubscriber(id: string) {
  const s = await findSubscriber(id);
  await (await col.deliveries()).updateMany({ subscriber: s._id, status: 'queued' }, { $set: { status: 'skipped', error: 'The subscriber was removed.' } });
  await (await col.deliveries()).updateMany({ subscriber: s._id }, { $set: { email: '(removed)' } });
  await (await col.subscribers()).deleteOne({ _id: s._id });
}
export async function sendAgain(id: string) {
  const c = await col.deliveries(), d = await c.findOne({ _id: id });
  if (d?.status !== 'failed') throw new UserError('Only a mail that failed can be sent again.');
  await c.updateOne({ _id: id }, { $set: { status: 'queued', tries: 0, nextAt: new Date() }, $unset: { error: '' } });
  void work();
}
/** A mail outside the queue, right now. */
async function sendNow(kind: 'test' | 'report', to: string, mail: Mail) {
  const d: Delivery = { _id: newId(), kind, email: to, subject: mail.subject, status: 'sending', rank: 0, tries: 1, queuedAt: new Date(), nextAt: new Date() }, c = await col.deliveries();
  await c.insertOne(d);
  try {
    await sendMail(to, mail, { id: d._id });
    await c.updateOne({ _id: d._id }, { $set: { status: 'sent', sentAt: new Date() } });
  } catch (e) { await c.updateOne({ _id: d._id }, { $set: { status: 'failed', error: whyMail(e) } }); throw new UserError(whyMail(e), 502); }
}
/** With a kind: that mail as subscribers get it, with example content. Without one: a short mail that shows the connection works. */
export async function sendTest(to: string, kind?: TemplateKind) {
  if (!(await smtpKeys())) throw new UserError('Connect a mailbox on the Integrations page first.');
  const mail = kind ? await example(kind) : await testMail(await getSettings());
  await sendNow('test', to, kind ? { ...mail, subject: `[Test] ${mail.subject}` } : mail);
  return { ok: true, message: `Sent to ${to}. Look in spam too.` };
}
/** To whoever runs the site. Does nothing without a mailbox. */
export async function mailOwner(mail: Mail) {
  const owner = await (await col.users()).findOne({}, { sort: { createdAt: 1 } });
  if (owner && (await smtpKeys())) await sendNow('report', owner.email, mail);
}
export async function stats() {
  const [people, d, reasons, wants] = await Promise.all([
    (await col.subscribers()).aggregate<{ _id: string; n: number }>([{ $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    (await col.deliveries()).aggregate<{ _id: string; n: number }>([{ $match: { queuedAt: { $gt: new Date(Date.now() - 30 * 24 * HOUR) } } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
    (await col.subscribers()).aggregate<{ _id: string; n: number }>([{ $match: { reason: { $exists: true } } }, { $group: { _id: '$reason', n: { $sum: 1 } } }, { $sort: { n: -1 } }]).toArray(),
    Promise.all((['newPosts', 'weekly'] as const).map(async (k) => (await col.subscribers()).countDocuments({ status: 'active', [`prefs.${k}`]: true } as Filter<Subscriber>))),
  ]);
  const n = (l: { _id: string; n: number }[], k: string) => l.find((r) => r._id === k)?.n ?? 0;
  return {
    connected: !!(await smtpKeys()), problem: trouble?.why ?? null, active: n(people, 'active'), waiting: n(people, 'pending'), unsubscribed: n(people, 'unsubscribed'), bounced: n(people, 'bounced'),
    wantNewPosts: wants[0]!, wantWeekly: wants[1]!, last30Days: { sent: n(d, 'sent'), failed: n(d, 'failed'), queued: n(d, 'queued') }, reasons: reasons.map((r) => ({ reason: r._id, people: r.n })),
  };
}
export async function listRuns(limitTo = 20) {
  const runs = await (await col.runs()).find().sort({ at: -1 }).limit(limitTo).toArray();
  const rows = await (await col.deliveries()).aggregate<{ _id: { run: string; status: string }; n: number }>([{ $match: { run: { $in: runs.map((r) => r._id) } } }, { $group: { _id: { run: '$run', status: '$status' }, n: { $sum: 1 } } }]).toArray();
  return runs.map((r) => { const of = (s: string) => rows.find((x) => x._id.run === r._id && x._id.status === s)?.n ?? 0, left = of('queued') + of('sending'); return { id: r._id, kind: r.kind, subject: r.subject, at: r.at, by: r.by, postIds: r.postIds, sent: of('sent'), failed: of('failed'), skipped: of('skipped'), left, total: rows.filter((x) => x._id.run === r._id).reduce((a, x) => a + x.n, 0) }; });
}

/* ------------------------------------------------------------------ newsletters */

const fullPosts = async (ids: string[]): Promise<PostView[]> => { const l = await hydrate(await (await col.posts()).find({ _id: { $in: ids } }).toArray()); return ids.map((id) => l.find((p) => p._id === id)).filter((p): p is PostView => !!p); };
const readers = (kind: MailRun['kind'], before = new Date()): Filter<Subscriber> => ({ status: 'active', confirmedAt: { $lte: before }, [kind === 'weekly' ? 'prefs.weekly' : 'prefs.newPosts']: true }) as Filter<Subscriber>;

/** Puts one mail per reader into the queue. The ids make it safe to run twice after a restart. */
async function spread(run: MailRun) {
  const c = await col.deliveries(), now = new Date();
  let batch: Delivery[] = [];
  const flush = async () => { if (!batch.length) return; await c.bulkWrite(batch.map((d) => ({ updateOne: { filter: { _id: d._id }, update: { $setOnInsert: (({ _id: _, ...r }) => r)(d) }, upsert: true } })), { ordered: false }); batch = []; };
  for await (const s of (await col.subscribers()).find(readers(run.kind, run.at))) {
    batch.push({ _id: `${run._id}:${s._id}`, run: run._id, kind: run.kind, subscriber: s._id, email: s.email, subject: run.subject, status: 'queued', rank: 1, tries: 0, queuedAt: now, nextAt: now });
    if (batch.length >= 500) await flush();
  }
  await flush();
  await (await col.runs()).updateOne({ _id: run._id }, { $set: { state: 'ready' } });
  void work();
}
async function start(run: MailRun): Promise<boolean> {
  const r = await (await col.runs()).updateOne({ _id: run._id }, { $setOnInsert: (({ _id: _, ...x }) => x)(run) }, { upsert: true });
  if (!r.upsertedCount) return false; // this one exists already
  await spread(run);
  sayNewsletter(run.kind, run.subject, await (await col.deliveries()).countDocuments({ run: run._id }), run._id);
  return true;
}

export async function sendPost(p: Post, by: string): Promise<{ people: number; again: boolean }> {
  if (!(await smtpKeys())) throw new UserError('Connect a mailbox on the Integrations page first.');
  if (p.status !== 'published' || !p.publishedAt || p.publishedAt > new Date()) throw new UserError('Publish the post first.');
  const again = p.mail?.state === 'sent', id = `post-${p._id}-${Date.now()}`;
  if (again && (await (await col.runs()).findOne({ _id: p.mail!.run, at: { $gt: new Date(Date.now() - HOUR) } }))) throw new UserError('This post went out less than an hour ago.');
  const people = await (await col.subscribers()).countDocuments(readers('new_post'));
  if (!people) throw new UserError('Nobody is subscribed to new posts yet.');
  await (await col.posts()).updateOne({ _id: p._id }, { $set: { mail: { state: 'sent', run: id } } });
  await start({ _id: id, kind: 'new_post', subject: postSubject(await getSettings(), p), postIds: [p._id], at: new Date(), state: 'preparing', by });
  return { people, again };
}

/** Random live posts, first those that were not in a recent weekly mail. */
async function picks(n: number): Promise<Post[]> {
  const recent = new Set((await (await col.runs()).find({ kind: 'weekly' }).sort({ at: -1 }).limit(8).toArray()).flatMap((r) => r.postIds));
  const all = await (await col.posts()).find({ $and: [live(), { 'seo.noindex': { $ne: true } }] } as Filter<Post>).project<Post>({ _id: 1, title: 1 }).toArray();
  const mix = all.map((p) => ({ p, at: Math.random() + (recent.has(p._id) ? 1 : 0) })).sort((a, b) => a.at - b.at);
  return mix.slice(0, n).map((m) => m.p);
}
export async function sendWeekly(by: string, id = `weekly-now-${Date.now()}`, at = new Date()): Promise<{ people: number; posts: string[] }> {
  const s = await getSettings(), people = await (await col.subscribers()).countDocuments(readers('weekly', at)), posts = await picks(s.newsletter.weeklyCount);
  if (!people) throw new UserError('Nobody is subscribed to the weekly mail yet.');
  if (!posts.length) throw new UserError('There is no live post to send yet.');
  await start({ _id: id, kind: 'weekly', subject: weeklySubject(s, posts), postIds: posts.map((p) => p._id), at, state: 'preparing', by });
  return { people, posts: posts.map((p) => p.title) };
}

/** The last moment the weekly mail was due, by the clock in India. */
export function lastSlot(now: Date, weekday: number, hour: number): Date {
  const IST = 5.5 * HOUR, t = new Date(now.getTime() + IST);
  const slot = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - ((t.getUTCDay() - weekday + 7) % 7), hour);
  return new Date((slot > t.getTime() ? slot - 7 * 24 * HOUR : slot) - IST);
}

/** Once a minute: is there something new to send? */
export async function tick(now = new Date()) {
  for (const r of await (await col.runs()).find({ state: 'preparing' }).toArray()) await spread(r);
  if (await smtpKeys()) {
    const s = await getSettings(), n = s.newsletter, posts = await col.posts();
    // Mail that was off for days must not suddenly send old news.
    await posts.updateMany({ 'mail.state': 'wait', status: 'published', publishedAt: { $lt: new Date(now.getTime() - 72 * HOUR) } }, { $set: { mail: { state: 'late' } } });
    if (n.newPosts) for (const p of await posts.find({ 'mail.state': 'wait', status: 'published', publishedAt: { $lte: new Date(now.getTime() - n.delayMinutes * 60_000) } }).toArray()) {
      const run = `post-${p._id}`;
      await start({ _id: run, kind: 'new_post', subject: postSubject(s, p), postIds: [p._id], at: now, state: 'preparing', by: 'automatic' });
      await posts.updateOne({ _id: p._id }, { $set: { mail: { state: 'sent', run } } });
    }
    if (n.weekly) {
      const slot = lastSlot(now, n.weekday, n.hour), id = `weekly-${slot.toISOString().slice(0, 10)}`;
      if (now.getTime() - slot.getTime() < 6 * HOUR && !(await (await col.runs()).findOne({ _id: id }))) await sendWeekly('automatic', id, slot).catch((e) => { if (!(e instanceof UserError)) throw e; });
    }
  }
  await work();
}

/** A post just went live: look again when its mail is due, instead of up to a minute later. */
export async function tickAfterPublish() {
  const { newsletter: n } = await getSettings();
  setTimeout(() => void tick().catch((e) => console.error('newsletter', e)), n.delayMinutes * 60_000 + 500).unref();
}

/* ------------------------------------------------------------------ the queue: one mail at a time */

const ready = new Map<string, { at: number; mail: Mail }>();
async function compose(kind: MailKind, runId?: string): Promise<Mail> {
  const key = runId ?? kind, have = ready.get(key);
  if (have && Date.now() - have.at < HOUR / 6) return have.mail;
  const s = await getSettings();
  let mail: Mail;
  if (kind === 'confirm') mail = await confirmMail(s);
  else if (kind === 'welcome') mail = await welcomeMail(s, await hydrate(await (await col.posts()).find(live()).sort({ featured: -1, publishedAt: -1 }).limit(1).toArray()));
  else if (kind === 'test') mail = await testMail(s);
  else {
    const run = await (await col.runs()).findOne({ _id: runId }), posts = await fullPosts(run?.postIds ?? []);
    if (!posts.length) throw new UserError('The post of this mail is gone.');
    mail = kind === 'weekly' ? await weeklyMail(s, posts) : await newPostMail(s, posts[0]!);
  }
  if (ready.size > 20) ready.clear();
  ready.set(key, { at: Date.now(), mail });
  return mail;
}

let trouble: { why: string; until: number } | null = null;
/** After the words of a mail or the look of the site changed. */
export const forgetMails = () => ready.clear();
/** After new mail settings are saved, try again at once. */
export const retryNow = () => { trouble = null; ready.clear(); void work(); };
let busy = false;
export async function work() {
  if (busy || (trouble && trouble.until > Date.now())) return;
  busy = true;
  try {
    const c = await col.deliveries();
    while (await smtpKeys()) {
      const { newsletter: n } = await getSettings(), now = new Date();
      const today = await c.countDocuments({ status: 'sent', sentAt: { $gt: new Date(now.getTime() - 24 * HOUR) } });
      // Above the daily limit only mails that somebody is waiting for still go out.
      const d = await c.findOneAndUpdate({ status: 'queued', nextAt: { $lte: now }, ...(today >= n.perDay ? { rank: 0 } : {}) }, { $set: { status: 'sending', nextAt: now } }, { sort: { rank: 1, nextAt: 1 }, returnDocument: 'after' });
      if (!d) break;
      if (!(await deliver(d))) break;
      if (d.rank) await new Promise((ok) => setTimeout(ok, 60_000 / n.perMinute));
    }
  } catch (e) { console.error('mail queue', e); } finally { busy = false; }
}
/** False when the mail server itself is the problem, so the queue should rest. */
async function deliver(d: Delivery): Promise<boolean> {
  const c = await col.deliveries(), set = (x: Partial<Delivery>) => c.updateOne({ _id: d._id }, { $set: x });
  const s = d.subscriber ? await (await col.subscribers()).findOne({ _id: d.subscriber }) : null;
  const wanted = d.kind === 'confirm' ? s?.status === 'pending' : d.kind === 'welcome' ? s?.status === 'active' : s?.status === 'active' && (d.kind === 'weekly' ? s.prefs.weekly : s.prefs.newPosts);
  if (!s || !wanted) { await set({ status: 'skipped', error: d.kind === 'confirm' ? 'Already confirmed.' : 'They no longer want this mail.' }); return true; }
  try {
    const m = fill(await compose(d.kind, d.run), s.token);
    await sendMail(d.email, m, { token: d.kind === 'confirm' ? undefined : s.token, id: `${d._id}-${d.tries}` });
    await set({ status: 'sent', sentAt: new Date(), subject: m.subject, tries: d.tries + 1 });
    trouble = null;
    return true;
  } catch (e) {
    if (e instanceof UserError) { await set({ status: 'skipped', error: e.message }); return true; }
    const who = blame(e), why = whyMail(e);
    if (who === 'server') { trouble = { why, until: Date.now() + 5 * 60_000 }; sayProblem('mail', 'Newsletter mails are stuck.', why, '/integrations#smtp'); await set({ status: 'queued', error: why }); return false; }
    if (who === 'person') { await set({ status: 'failed', error: why }); await (await col.subscribers()).updateOne({ _id: s._id }, { $set: { status: 'bounced', leftAt: new Date() } }); return true; }
    const tries = d.tries + 1;
    await set(tries >= 4 ? { status: 'failed', error: why, tries } : { status: 'queued', error: why, tries, nextAt: new Date(Date.now() + [5, 30, 180][tries - 1]! * 60_000) });
    return true;
  }
}

/** Called once when the server starts. */
export async function startMail() {
  // A mail that was on its way when the server stopped may have arrived: sending it again could mean two copies.
  await (await col.deliveries()).updateMany({ status: 'sending' }, { $set: { status: 'failed', error: 'The server restarted while this mail was going out. It may have arrived.' } });
  const beat = () => tick().catch((e) => console.error('newsletter', e));
  setInterval(beat, 60_000).unref();
  await beat();
}

/** For the preview in the admin panel. With "own", as it would look with those words. */
export async function example(kind: TemplateKind, own?: MailTexts): Promise<Mail> {
  const now = await getSettings(), s = own ? { ...now, mail: { ...now.mail, ...own } } : now, posts = await hydrate(await (await col.posts()).find(live()).sort({ publishedAt: -1 }).limit(kind === 'weekly' ? s.newsletter.weeklyCount : 1).toArray());
  if (!posts.length && (kind === 'new_post' || kind === 'weekly')) throw new UserError('Publish a post first, then you can see this mail.');
  const m = kind === 'confirm' ? await confirmMail(s) : kind === 'welcome' ? await welcomeMail(s, posts) : kind === 'weekly' ? await weeklyMail(s, posts) : await newPostMail(s, posts[0]!);
  return fill(m, 'preview');
}
