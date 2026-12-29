import { statfs } from 'node:fs/promises';
import type { Filter } from 'mongodb';
import { hydrate } from './content';
import { col } from './db';
import { env } from './env';
import { getKeys } from './keys';
import type { Post, SlackChannel, SlackEvent } from './types';
import { UserError, fmtBytes } from './util';

/** Messages to the owner's Slack. Nothing here may ever slow down or break what a visitor does. */

export interface Page { title: string; url: string }
interface EventInfo { id: SlackEvent; title: string; when: string; room: string; sample: Message }
interface Message { text: string; quote?: string; note?: string }

const site = (p: string) => (/^https?:/.test(p) ? p : env.siteUrl + p), admin = (p: string) => env.adminUrl + p;
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** A bar would end the address early, and stars or underscores would style half the line. */
const a = (url: string, text: string) => `<${url.replace(/\|/g, '%7C').replace(/>/g, '%3E')}|${esc(text).replace(/\s+/g, ' ').replace(/\|/g, '/')}>`;
const on = (p: Page) => a(site(p.url), p.title);
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const example: Page = { title: 'An example post', url: '/blog' };

export const SLACK_EVENTS: EventInfo[] = [
  { id: 'post_live', title: 'A post goes live', when: 'Also for scheduled posts, at the moment they appear.', room: 'blog-posts', sample: { text: `:rocket: New post is live: ${on(example)}`, note: 'Technology, 9 min read' } },
  { id: 'newsletter_sent', title: 'A newsletter goes out', when: 'The mail for a new post and the weekly mail.', room: 'blog-posts', sample: { text: `:incoming_envelope: Newsletter on its way to 24 people: *An example post*. ${a(admin('/newsletter?tab=mails'), 'See the mails')}` } },
  { id: 'like', title: 'Somebody likes a post or video', when: 'Likes within a minute come as one message, with a link to the page.', room: 'blog-likes', sample: { text: `:heart: 3 new likes on ${on(example)}. 15 in total.` } },
  { id: 'share', title: 'Somebody shares a post or video', when: 'When a visitor uses a share button.', room: 'blog-likes', sample: { text: `:mega: 1 new share of ${on(example)}. 4 in total.` } },
  { id: 'comment_live', title: 'A new comment is published', when: 'With the name, the text and a link to the page.', room: 'blog-comments', sample: { text: `:speech_balloon: *Asha* commented on ${on(example)}`, quote: 'The toll gate example made it click for me.', note: a(admin('/comments?status=published'), 'Answer or remove it') } },
  { id: 'comment_waiting', title: 'A comment waits for you', when: 'The check was not sure, or it is switched off. Links to the place where you decide.', room: 'blog-comments', sample: { text: `:hourglass_flowing_sand: A comment by *Asha* on ${on(example)} waits for you`, quote: 'See my own article about this.', note: a(admin('/comments'), 'Publish or reject') } },
  { id: 'report_new', title: 'Somebody reports content', when: 'Also requests to take content down. Links to the place where you decide.', room: 'blog-reports', sample: { text: `:triangular_flag_on_post: Report about ${on(example)}: It is wrong or misleading`, quote: 'The second number in the table is from 2019.', note: `It is still live. ${a(admin('/reports'), 'Decide what happens')}` } },
  { id: 'subscriber_new', title: 'Somebody joins the newsletter', when: 'After they confirmed. The address is partly hidden.', room: 'blog-subscribers', sample: { text: `:wave: New subscriber: as***@example.com. 25 in total. ${a(admin('/newsletter'), 'See the list')}` } },
  { id: 'subscriber_left', title: 'Somebody leaves the newsletter', when: 'With the reason, if they gave one.', room: 'blog-subscribers', sample: { text: ':door: as***@example.com left the newsletter. 24 in total.', note: 'Reason: Too many mails' } },
  { id: 'deploy', title: 'The site is deployed', when: 'When a deployment starts, finishes or fails, with links to GitHub.', room: 'blog-deployments', sample: { text: ':white_check_mark: Deployment finished in 1 min 40 s.', note: 'An example change' } },
  { id: 'problem', title: 'Something needs your attention', when: 'Mails are stuck, the AI check fails, or the server is almost full. The same problem at most every six hours.', room: 'blog-alerts', sample: { text: `:warning: *An example problem.* ${a(admin('/'), 'Open the admin panel')}` } },
];
const info = (id: SlackEvent) => SLACK_EVENTS.find((e) => e.id === id)!;

/* ------------------------------------------------------------------ talking to Slack */

const API = process.env.SLACK_API_URL ?? 'https://slack.com/api';
class SlackError extends Error { constructor(public code: string, public wait = 0) { super(code); } }
async function api(method: string, body: Record<string, unknown>, token: string): Promise<any> {
  // Reading methods take a form, writing methods take both: a form works everywhere.
  const form = new URLSearchParams(Object.entries(body).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v) : String(v)]));
  const r = await fetch(`${API}/${method}`, { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: form, signal: AbortSignal.timeout(10_000) });
  if (r.status === 429) throw new SlackError('ratelimited', Number(r.headers.get('retry-after')) || 30);
  const j = (await r.json().catch(() => ({ ok: false, error: `http_${r.status}` }))) as any;
  if (!j.ok) throw new SlackError(String(j.error ?? 'unknown'));
  return j;
}
export function whySlack(e: unknown): string {
  if (!(e instanceof SlackError)) return 'Slack could not be reached from your server.';
  const known: Record<string, string> = {
    invalid_auth: 'Slack does not accept this token.', not_authed: 'Slack does not accept this token.', token_revoked: 'The token was revoked. Install the app again and paste the new token.', token_expired: 'The token has expired. Install the app again and paste the new token.', account_inactive: 'The app was removed from the workspace. Install it again.',
    channel_not_found: 'The channel is gone, or it is private and the app was not invited. Type /invite @Millennial Decodes in it.', not_in_channel: 'The app is not in this channel. Type /invite @Millennial Decodes in it.', is_archived: 'The channel is archived. Choose another one.',
    missing_scope: 'The app is missing a permission. Create it with the button on the Integrations page, which sets them all.', restricted_action: 'A rule of your workspace does not let the app do this.', ratelimited: 'Too many messages at once. Slack asked us to wait.',
  };
  return known[e.code] ?? `Slack answered "${e.code}".`;
}
const badToken = (e: unknown) => e instanceof SlackError && ['invalid_auth', 'not_authed', 'token_revoked', 'token_expired', 'account_inactive'].includes(e.code);
export async function checkSlack(token: string): Promise<{ ok: boolean; message: string; bad?: boolean }> {
  try { const r = await api('auth.test', {}, token); return { ok: true, message: `Connected to ${r.team}. Now choose the channels on the Slack alerts page.` }; } catch (e) { return { ok: false, message: whySlack(e), bad: badToken(e) }; }
}
async function tokenOrStop() { const t = (await getKeys()).slackToken; if (!t) throw new UserError('Connect Slack on the Integrations page first.'); return t; }

export interface Room extends SlackChannel { private: boolean }
let rooms: { at: number; token: string; list: Room[] } | null = null;
export async function listChannels(fresh = false): Promise<Room[]> {
  const token = await tokenOrStop();
  if (!fresh && rooms && rooms.token === token && Date.now() - rooms.at < 60_000) return rooms.list;
  const read = async (types: string) => {
    const list: Room[] = [];
    for (let cursor: string | undefined, n = 0; n < 20; n++) {
      const r = await api('conversations.list', { types, exclude_archived: true, limit: 200, cursor }, token);
      list.push(...r.channels.map((c: any) => ({ id: c.id, name: c.name, private: !!c.is_private })));
      if (!(cursor = r.response_metadata?.next_cursor)) break;
    }
    return list.sort((x, y) => x.name.localeCompare(y.name));
  };
  try {
    // An app without the permission for private channels can still show the public ones.
    const list = await read('public_channel,private_channel').catch((e) => { if (e instanceof SlackError && ['missing_scope', 'invalid_types'].includes(e.code)) return read('public_channel'); throw e; });
    rooms = { at: Date.now(), token, list };
    return list;
  } catch (e) { throw new UserError(whySlack(e), 502); }
}

/* ------------------------------------------------------------------ which event goes where */

const saved = async (): Promise<Partial<Record<SlackEvent, SlackChannel>>> => (await (await col.settings()).findOne({ _id: 'site' }))?.slack ?? {};
export async function slackAlerts() {
  const connected = !!(await getKeys()).slackToken, to = await saved();
  return { connected, problem: trouble, alerts: SLACK_EVENTS.map(({ id, title, when }) => ({ event: id, title, when, channel: to[id] ?? null })) };
}
export async function setAlerts(want: Partial<Record<SlackEvent, string>>) {
  const list = await listChannels(), next = { ...(await saved()) };
  for (const [event, ref] of Object.entries(want) as [SlackEvent, string][]) {
    if (!ref) { delete next[event]; continue; }
    const name = ref.replace(/^#/, ''), hit = list.find((c) => c.id === ref || c.name === name) ?? (next[event]?.id === ref ? next[event] : undefined);
    if (!hit) throw new UserError(`No channel "${ref}". A private channel shows up after you invite the app to it.`, 404);
    next[event] = { id: hit.id, name: hit.name };
  }
  await (await col.settings()).updateOne({ _id: 'site' }, { $set: { slack: next } });
  trouble = null;
  return slackAlerts();
}
/** Makes one public channel per subject, or takes the one that has the name already, and fills every alert that has none. */
export async function createRooms() {
  const token = await tokenOrStop(), list = await listChannels(true), next = { ...(await saved()) }, made: string[] = [];
  for (const e of SLACK_EVENTS) {
    if (next[e.id]) continue;
    let room: SlackChannel | undefined = list.find((c) => c.name === e.room);
    if (!room) {
      try { const r = await api('conversations.create', { name: e.room }, token); room = { id: r.channel.id, name: r.channel.name }; list.push({ ...room, private: false }); made.push(room.name); }
      catch (x) { throw new UserError(x instanceof SlackError && x.code === 'name_taken' ? `A channel named ${e.room} exists, but the app cannot see it. Invite the app to it, or choose another channel.` : whySlack(x), 502); }
    }
    next[e.id] = { id: room.id, name: room.name };
    await (await col.settings()).updateOne({ _id: 'site' }, { $set: { slack: next } });
  }
  rooms = null;
  return { created: made, message: made.length ? `Created ${made.map((n) => `#${n}`).join(', ')}. In Slack, join them under Channels, Browse channels.` : 'Every alert has a channel now.', ...(await slackAlerts()) };
}

/* ------------------------------------------------------------------ sending */

let trouble: string | null = null;
const line: { event: SlackEvent; message: Message; tries: number }[] = [];
let busy = false;

async function post(event: SlackEvent, m: Message) {
  const token = (await getKeys()).slackToken, to = (await saved())[event];
  if (!token || !to) return false;
  const blocks = [
    { type: 'section', text: { type: 'mrkdwn', text: m.text.slice(0, 3000) } },
    // Words of strangers go in as plain text, so they cannot make links or call anybody.
    ...(m.quote ? [{ type: 'section', text: { type: 'plain_text', text: m.quote.slice(0, 2900), emoji: false } }] : []),
    ...(m.note ? [{ type: 'context', elements: [{ type: 'mrkdwn', text: m.note.slice(0, 1900) }] }] : []),
  ];
  await api('chat.postMessage', { channel: to.id, text: m.text.slice(0, 3000), blocks, unfurl_links: false, unfurl_media: false }, token);
  return true;
}
async function work() {
  if (busy) return;
  busy = true;
  try {
    while (line.length) {
      const job = line[0]!;
      let pause = 1100; // Slack takes about one message a second for a channel
      try { if (await post(job.event, job.message)) trouble = null; else pause = 0; line.shift(); } catch (e) {
        const known = e instanceof SlackError && e.code !== 'ratelimited';
        trouble = `${info(job.event).title}: ${whySlack(e)}`;
        if (known || ++job.tries >= 5) { line.shift(); console.error('slack', job.event, (e as Error).message); } else pause = e instanceof SlackError ? e.wait * 1000 : 15_000 * job.tries;
      }
      if (pause && line.length) await new Promise((ok) => setTimeout(ok, pause).unref());
    }
  } finally { busy = false; }
}
/** Puts a message in the line and returns at once. */
function tell(event: SlackEvent, message: Message) {
  if (line.length >= 300) return;
  line.push({ event, message, tries: 0 });
  void work().catch((e) => console.error('slack', e));
}
export async function sendExample(event: SlackEvent) {
  await tokenOrStop();
  const e = info(event);
  try { if (!(await post(event, { ...e.sample, note: [e.sample.note, 'This is an example, sent from the admin panel.'].filter(Boolean).join('\n') }))) throw new UserError('Choose a channel for this alert and save first.'); }
  catch (x) { throw x instanceof UserError ? x : new UserError(whySlack(x), 502); }
  return { ok: true, message: `Sent to #${(await saved())[event]!.name}.` };
}

/* ------------------------------------------------------------------ what happened */

const masked = (email: string) => { const [n = '', d = ''] = email.split('@'); return esc(`${n.slice(0, n.length > 3 ? 2 : 1)}***@${d}`); };
const people = async () => (await col.subscribers()).countDocuments({ status: 'active' });
const quiet = (p: Promise<unknown>) => void p.catch((e) => console.error('slack', e));

export const saySubscriber = (email: string) => quiet((async () => tell('subscriber_new', { text: `:wave: New subscriber: ${masked(email)}. ${await people()} in total. ${a(admin('/newsletter'), 'See the list')}` }))());
export const sayLeft = (email: string, reason?: string, note?: string) => quiet((async () => tell('subscriber_left', { text: `:door: ${masked(email)} left the newsletter. ${await people()} in total.`, quote: note, note: reason && `Reason: ${esc(reason)}` }))());
export const sayNewsletter = (kind: 'new_post' | 'weekly', subject: string, to: number, run: string) => tell('newsletter_sent', { text: `:incoming_envelope: ${kind === 'weekly' ? 'Weekly mail' : 'Mail about a new post'} on its way to ${to === 1 ? '1 person' : `${to} people`}: ${a(admin(`/newsletter?tab=mails&run=${encodeURIComponent(run)}`), subject)}` });
export function sayComment(c: { name: string; body: string; status: string; reason: string }, p: Page) {
  if (c.status === 'published') tell('comment_live', { text: `:speech_balloon: *${esc(c.name).replace(/\*/g, '')}* commented on ${on(p)}`, quote: c.body, note: a(admin('/comments?status=published'), 'Answer or remove it') });
  else if (c.status === 'held') tell('comment_waiting', { text: `:hourglass_flowing_sand: A comment by *${esc(c.name).replace(/\*/g, '')}* on ${on(p)} waits for you`, quote: c.body, note: `${esc(c.reason)} ${a(admin('/comments'), 'Publish or reject')}` });
}
export const sayReport = (r: { id: string; takedown: boolean; reason: string; details: string }, p: Page) => tell('report_new', { text: `:triangular_flag_on_post: ${r.takedown ? 'Request to take down' : 'Report about'} ${on(p)}: ${esc(r.reason)}`, quote: r.details, note: `It is still live. ${a(admin(`/reports?id=${r.id}`), 'Decide what happens')}` });
export function sayDeploy(d: { state: 'started' | 'finished' | 'failed'; run: string; commitUrl: string; commit: string; title: string; seconds?: number }) {
  const took = d.seconds ? ` in ${d.seconds >= 60 ? `${Math.floor(d.seconds / 60)} min ${d.seconds % 60} s` : `${d.seconds} s`}` : '';
  const head = { started: ':construction: Deployment started.', finished: `:white_check_mark: Deployment finished${took}. ${a(env.siteUrl, 'Open the site')}`, failed: ':x: *Deployment failed.* The site still runs the last version that worked, unless the log says otherwise.' }[d.state];
  tell('deploy', { text: `${head} ${a(d.run, 'See the log')}`, note: `${a(d.commitUrl, d.commit.slice(0, 7))} ${esc(d.title)}` });
}

/** One message per problem in six hours. */
const told = new Map<string, number>();
export function sayProblem(key: string, title: string, detail: string, where: string) {
  if ((told.get(key) ?? 0) > Date.now() - 6 * 3600_000) return;
  told.set(key, Date.now());
  tell('problem', { text: `:warning: *${esc(title)}* ${esc(detail)} ${a(admin(where), 'Open the admin panel')}` });
}

/* Likes and shares come in bursts: collect them for a minute. */
type Tally = { page: Page; n: number; total: number };
const tallies: Record<'like' | 'share', Map<string, Tally>> = { like: new Map(), share: new Map() };
const GATHER = Number(process.env.SLACK_GATHER_MS ?? 60_000);
let timer: NodeJS.Timeout | null = null;
export function count(kind: 'like' | 'share', thread: string, page: Page, by: 1 | -1, total: number) {
  const m = tallies[kind], t = m.get(thread) ?? { page, n: 0, total };
  m.set(thread, { page, n: t.n + by, total });
  timer ??= setTimeout(() => {
    timer = null;
    for (const [k, map] of Object.entries(tallies) as ['like' | 'share', Map<string, Tally>][]) {
      for (const x of map.values()) if (x.n > 0) tell(k, { text: k === 'like' ? `:heart: ${many(x.n, 'new like')} on ${on(x.page)}. ${x.total} in total.` : `:mega: ${many(x.n, 'new share')} of ${on(x.page)}. ${x.total} in total.` });
      map.clear();
    }
  }, GATHER).unref();
}

/** Posts that are live now and were not announced yet. Also finds scheduled ones when their time comes. */
export async function announce() {
  const c = await col.posts();
  for (const p of await c.find({ announced: false, status: 'published', publishedAt: { $lte: new Date() } } as Filter<Post>).limit(20).toArray()) {
    if (!(await c.updateOne({ _id: p._id, announced: false }, { $set: { announced: true } })).modifiedCount) continue;
    const [v] = await hydrate([p]);
    tell('post_live', { text: `:rocket: New post is live: ${on({ title: p.title, url: v!.url })}`, note: [v!.categoryDoc && esc(v!.categoryDoc.name), `${p.readingMinutes} min read`, p.videoIds.length > 0 && 'with video', a(admin(`/posts/${p._id}`), 'Edit')].filter(Boolean).join(', ') });
  }
}
async function space() {
  const d = await statfs(env.mediaDir), free = d.bavail * d.bsize;
  if (free < env.minFreeBytes * 1.5) sayProblem('space', 'The server is almost full.', `${fmtBytes(free)} left. Uploads stop at ${fmtBytes(env.minFreeBytes)}.`, '/files?sort=largest');
}
/** Called once when the server starts. */
export function startSlack() {
  const beat = () => quiet(announce()), hourly = () => quiet(space());
  setInterval(beat, 60_000).unref(); setInterval(hourly, 3600_000).unref();
  beat(); hourly();
}
