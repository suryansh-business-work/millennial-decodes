import { compact } from '@/lib/format';
import { h } from './player';

/** Likes, shares and comments. */

type Counts = { likes: number; comments: number; shares: number };
type Note = { id: string; name: string; body: string; at: string; team: boolean; mine: boolean; replies?: Note[] };

export function toast(msg: string) {
  const d = h('div'); d.textContent = msg;
  document.getElementById('toast')!.append(d);
  setTimeout(() => d.remove(), 3200);
}
export async function call<T>(op: string, body?: unknown): Promise<T> {
  const r = await fetch(`/community/${op}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).catch(() => { throw new Error('You seem to be offline. Try again.'); });
  const j = await r.json().catch(() => ({ error: 'Something went wrong. Try again.' }));
  if (!r.ok) throw new Error(j.error);
  return j as T;
}

/* ---- likes and counts ---- */
const bars = (thread: string) => document.querySelectorAll<HTMLElement>(`.engage[data-thread="${CSS.escape(thread)}"]`);
export function show(thread: string, n: Partial<Counts> & { liked?: boolean }) {
  for (const b of bars(thread)) {
    for (const k of ['likes', 'comments', 'shares'] as const) { const el = b.querySelector(`[data-n="${k}"]`); if (el && n[k] !== undefined) el.textContent = compact(n[k]); }
    if (n.liked !== undefined) { const l = b.querySelector('[data-like]')!; l.setAttribute('aria-pressed', String(n.liked)); }
  }
}
export async function refresh(root: ParentNode = document) {
  const ids = [...new Set([...root.querySelectorAll<HTMLElement>('.engage[data-thread]')].map((b) => b.dataset.thread!))];
  if (!ids.length) return;
  try { for (const [id, n] of Object.entries(await call<Record<string, Counts & { liked: boolean }>>(`state?threads=${ids.join(',')}`))) show(id, n); } catch { /* the numbers from the server stay */ }
}
export async function like(thread: string, on?: boolean) {
  const b = bars(thread)[0]?.querySelector<HTMLElement>('[data-like]'); if (!b) return;
  const was = b.getAttribute('aria-pressed') === 'true', now = on ?? !was;
  if (now === was) return;
  show(thread, { liked: now });
  if (now) for (const x of bars(thread)) { const l = x.querySelector('[data-like]')!; l.classList.remove('pop'); void (l as HTMLElement).offsetWidth; l.classList.add('pop'); }
  try { show(thread, await call<Counts & { liked: boolean }>('like', { thread, on: now })); } catch (e) { show(thread, { liked: was }); toast((e as Error).message); }
}

/* ---- share ---- */
const pop = document.getElementById('share') as HTMLDialogElement | null;
let sharing: { thread: string; url: string; title: string; short: boolean } | null = null;
/* A short link says where it was shared to with one letter, see MARKS in lib/agent.ts. */
const MARK: Record<string, string> = { whatsapp: 'w', linkedin: 'l', facebook: 'f', x: 'x' };
function share(bar: HTMLElement) {
  if (!pop) return;
  const short = bar.dataset.short;
  sharing = { thread: bar.dataset.thread!, url: new URL(short || bar.dataset.url!, location.origin).href, title: bar.dataset.title!, short: !!short };
  const t = encodeURIComponent(sharing.title), u = (k: string) => encodeURIComponent(sharing!.short ? `${sharing!.url}?s=${MARK[k]}` : sharing!.url);
  const to: Record<string, string> = { whatsapp: `https://wa.me/?text=${t}%20${u('whatsapp')}`, linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u('linkedin')}`, facebook: `https://www.facebook.com/sharer/sharer.php?u=${u('facebook')}`, x: `https://x.com/intent/post?text=${t}&url=${u('x')}` };
  for (const a of pop.querySelectorAll<HTMLAnchorElement>('a[data-to]')) a.href = to[a.dataset.to!]!;
  pop.querySelector('[data-what]')!.textContent = sharing.title;
  pop.querySelector<HTMLAnchorElement>('[data-report-it]')!.href = `/report?about=${encodeURIComponent(new URL(bar.dataset.url!, location.origin).pathname)}`;
  pop.querySelector<HTMLElement>('[data-to=more]')!.parentElement!.hidden = !navigator.share;
  pop.showModal();
}
pop?.addEventListener('click', async (e) => {
  if (e.target === pop) return pop.close(); // the backdrop
  const to = (e.target as Element).closest<HTMLElement>('[data-to]')?.dataset.to;
  if (!to || !sharing) return;
  const s = sharing;
  try {
    if (to === 'copy') { await navigator.clipboard.writeText(s.url); toast('Link copied'); }
    if (to === 'more') await navigator.share({ title: s.title, url: s.url });
  } catch (x) { if ((x as Error).name !== 'AbortError') toast('That did not work here. Copy the address from the browser instead.'); return; }
  pop.close();
  call<Counts>('share', { thread: s.thread }).then((n) => show(s.thread, n), () => {});
});

document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-like], [data-share]'), bar = b?.closest<HTMLElement>('.engage');
  if (!b || !bar) return;
  if ('like' in b.dataset) void like(bar.dataset.thread!); else share(bar);
});

/* ---- comments ---- */
const ago = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
function when(iso: string) {
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  for (const [u, n] of [['year', 31536000], ['month', 2592000], ['day', 86400], ['hour', 3600], ['minute', 60]] as const) if (Math.abs(s) >= n) return ago.format(Math.round(s / n), u);
  return 'just now';
}
type Captcha = { ready(cb: () => void): void; render(el: HTMLElement, o: object): number; getResponse(id: number): string; reset(id: number): void };
let captchaFile: Promise<Captcha> | null = null;
export const loadCaptcha = () => (captchaFile ??= new Promise((ok, no) => {
  const s = h('script'); s.src = 'https://www.google.com/recaptcha/api.js?render=explicit'; s.async = true;
  s.onload = () => { const g = (window as unknown as { grecaptcha: Captcha }).grecaptcha; g.ready(() => ok(g)); };
  s.onerror = () => { captchaFile = null; s.remove(); no(new Error('The robot check could not be loaded. Check your ad blocker, then try again.')); };
  document.head.append(s);
}));

class Talk {
  thread = ''; page = 1; parent = ''; robot: number | null = null;
  list; form; told; total; more; to;
  constructor(public el: HTMLElement) {
    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    this.list = q<HTMLElement>('.list'); this.form = q<HTMLFormElement>('form.say'); this.told = q<HTMLElement>('.told'); this.total = q<HTMLElement>('[data-total]'); this.more = q<HTMLButtonElement>('.more-talk'); this.to = q<HTMLElement>('.to');
    this.field('name').value ||= localStorage.getItem('md-name') ?? ''; // on a slow line someone may have started typing already
    this.form.addEventListener('focusin', () => void this.check().catch((e) => this.say((e as Error).message, true)));
    this.form.addEventListener('submit', (e) => { e.preventDefault(); void this.send(); });
    this.more.onclick = () => { this.page++; void this.load(); };
    q<HTMLElement>('[data-untie]').onclick = () => this.answer(null);
    this.list.addEventListener('click', (e) => {
      const b = (e.target as Element).closest<HTMLElement>('[data-answer], [data-remove]'); if (!b) return;
      if (b.dataset.answer) return this.answer({ id: b.dataset.answer, name: b.dataset.name! });
      if (confirm('Delete your comment?')) call('delete', { id: b.dataset.remove }).then(() => this.open(this.thread), (x) => toast(x.message));
    });
  }
  field(n: string) { return this.form.elements.namedItem(n) as HTMLInputElement; }
  say(t: string, bad = false) { this.told.textContent = t; this.told.classList.toggle('bad', bad); }
  answer(c: { id: string; name: string } | null) {
    this.parent = c?.id ?? ''; this.to.hidden = !c; this.to.querySelector('span')!.textContent = c ? `Answering ${c.name}` : '';
    if (c) { this.form.scrollIntoView({ block: 'nearest' }); this.field('body').focus(); }
  }
  async check() {
    const key = this.el.dataset.captcha;
    if (!key || this.robot !== null) return;
    const g = await loadCaptcha();
    if (this.robot === null) this.robot = g.render(this.el.querySelector('.robot')!, { sitekey: key, size: this.el.clientWidth < 330 ? 'compact' : 'normal' });
  }
  open(thread: string) { this.thread = thread; this.page = 1; this.answer(null); this.say(''); this.total.textContent = ''; this.list.replaceChildren(h('p', 'mute', 'Loading comments')); return this.load(); }
  async load() {
    const thread = this.thread;
    try {
      const r = await call<{ comments: Note[]; more: boolean; total: number }>(`comments?thread=${thread}&page=${this.page}`);
      if (thread !== this.thread) return; // the visitor scrolled on
      const items = r.comments.map((c) => this.draw(c));
      if (this.page === 1) this.list.replaceChildren(...(items.length ? items : [h('p', 'first', 'No comments yet. Say the first thing.')])); else this.list.append(...items);
      this.more.hidden = !r.more; this.total.textContent = r.total ? compact(r.total) : ''; show(thread, { comments: r.total });
    } catch (e) { if (thread === this.thread) { const p = h('p', 'mute'); p.textContent = (e as Error).message; this.list.replaceChildren(p); } }
  }
  draw(c: Note, inner = false): HTMLElement {
    const a = h('article', `note${c.team ? ' team' : ''}`), face = h('span', 'dot'), box = h('div'), top = h('p', 'who'), n = h('b'), t = h('time'), body = h('p', 'words'), acts = h('p', 'acts');
    a.dataset.note = c.id;
    if (c.team) face.innerHTML = '<img src="/glasses.svg" alt="">'; else { face.textContent = [...c.name][0]?.toUpperCase() ?? '?'; face.style.setProperty('--c', String([...c.name].reduce((x, ch) => x + ch.codePointAt(0)!, 0) % 4)); }
    n.textContent = c.name; t.dateTime = c.at; t.textContent = when(c.at); body.textContent = c.body; top.append(n);
    if (c.team) top.append(h('span', 'chip', 'MD'));
    top.append(t);
    const r = h('button', '', 'Reply'); r.type = 'button'; r.dataset.answer = c.id; r.dataset.name = c.name; acts.append(r);
    if (c.mine && !c.team) { const d = h('button', '', 'Delete'); d.type = 'button'; d.dataset.remove = c.id; acts.append(d); }
    if (!c.mine && !c.team) { const f = h('a', '', 'Report'); f.href = `/report?comment=${c.id}`; f.setAttribute('aria-label', `Report the comment by ${c.name}`); acts.append(f); }
    box.append(top, body, acts);
    if (!inner) { const rs = h('div', 'answers'); rs.append(...(c.replies ?? []).map((x) => this.draw(x, true))); box.append(rs); }
    a.append(face, box);
    return a;
  }
  async send() {
    if (!this.form.reportValidity()) return;
    const b = this.form.querySelector<HTMLButtonElement>('.btn.go')!, thread = this.thread;
    try {
      let captcha = '';
      if (this.el.dataset.captcha) { await this.check(); captcha = (await loadCaptcha()).getResponse(this.robot!); if (!captcha) return this.say('Tick the "I\'m not a robot" box first.', true); }
      b.disabled = true; this.say('Reading your comment');
      this.form.classList.add('busy');
      const name = this.field('name').value.trim();
      const r = await call<{ status: 'published' | 'held' | 'rejected'; parent?: string | null; comment: Note | null }>('comment', { thread, parent: this.parent, name, body: this.field('body').value, website: this.field('website').value, captcha });
      localStorage.setItem('md-name', name);
      if (r.status === 'rejected') return this.say('This comment was not published because it does not follow the comment rules. You can change it and try again.', true);
      this.field('body').value = ''; this.answer(null);
      if (r.status === 'held' || !r.comment) return this.say('Thank you. Your comment is waiting for a quick review and will appear after that.');
      this.say('Your comment is live.');
      if (thread !== this.thread) return;
      this.list.querySelector('.first')?.remove();
      const el = this.draw(r.comment, !!r.parent); el.classList.add('new');
      const under = r.parent && this.list.querySelector(`[data-note="${CSS.escape(r.parent)}"] .answers`);
      if (under) under.append(el); else this.list.prepend(el);
      void refresh();
    } catch (e) { this.say((e as Error).message, true); } finally {
      b.disabled = false; this.form.classList.remove('busy');
      if (this.robot !== null) void loadCaptcha().then((g) => g.reset(this.robot!));
    }
  }
}

const made = new WeakMap<Element, Talk>();
export function openTalk(el: HTMLElement, thread: string) { let t = made.get(el); if (!t) made.set(el, (t = new Talk(el))); if (t.thread !== thread) void t.open(thread); }
const seen = new IntersectionObserver((list) => { for (const x of list) if (x.isIntersecting) { seen.unobserve(x.target); openTalk(x.target as HTMLElement, (x.target as HTMLElement).dataset.of!); } }, { rootMargin: '400px' });
for (const el of document.querySelectorAll<HTMLElement>('[data-comments]')) if (el.dataset.of) seen.observe(el);
void refresh();
