const base = document.body.dataset.base ?? '';
type Media = { id: string; kind: 'image' | 'video'; url: string; posterUrl?: string; filename: string; alt: string; variants: { url: string }[] };

export function toast(msg: string, bad = false) {
  const d = document.createElement('div');
  d.textContent = msg; if (bad) d.className = 'bad';
  document.getElementById('toast')!.append(d);
  setTimeout(() => d.remove(), bad ? 7000 : 3000);
}
async function post(url: string, body: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ error: `The server answered with ${r.status}.` }));
  if (!r.ok) throw new Error(j.error);
  return j.result;
}
export const act = <T = any>(name: string, input: unknown = {}): Promise<T> => post(`/api/${name}`, input);
export const go = (then?: string, id?: string) => { if (!then || then === 'reload') location.reload(); else if (then !== 'stay') location.href = base + then.replace(':id', id ?? ''); };

/** Turns a form into the JSON its action expects. Names may be paths (seo.title); data-t sets the type. */
export function read(form: HTMLElement): Record<string, unknown> {
  const out: Record<string, any> = {};
  for (const el of form.querySelectorAll<HTMLInputElement>('[name]')) {
    if (el.closest('[data-skip]')) continue;
    const t = el.dataset.t;
    let v: unknown = el.value;
    if (el.type === 'checkbox') v = el.checked;
    else if (el.value === '' && (el.dataset.was ?? el.defaultValue ?? '') === '') continue; // empty and untouched
    else if (t === 'csv') v = el.value.split(',').map((s) => s.trim()).filter(Boolean);
    else if (t === 'num') { if (el.value === '') continue; v = Number(el.value); }
    else if (t === 'json') v = JSON.parse(el.value);
    else if (t === 'lines') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (t === 'chapters') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean).map((s) => {
      const m = /^(?:(\d+):)?(\d{1,2}):(\d{2})\s+(.{2,})$/.exec(s); if (!m) throw new Error(`Write chapters like "0:18 Logging in". This line is different: "${s}"`);
      return { at: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), title: m[4]!.trim() };
    });
    const keys = el.name.split('.'), last = keys.pop()!;
    let o = out; for (const k of keys) o = o[k] ??= {};
    o[last] = v;
  }
  return out;
}

export function upload(file: File, store: string, onProgress: (p: number) => void): Promise<Media> {
  return new Promise((ok, no) => {
    const x = new XMLHttpRequest();
    x.open('PUT', `/api/upload?filename=${encodeURIComponent(file.name)}&store=${store}`);
    x.upload.onprogress = (e) => e.lengthComputable && onProgress(e.loaded / e.total);
    x.onload = () => { let j: any = {}; try { j = JSON.parse(x.responseText); } catch { /* not JSON */ } x.status === 200 ? ok(j.result) : no(new Error(j.error ?? `Upload failed with ${x.status}.`)); };
    x.onerror = () => no(new Error('The connection broke during the upload.'));
    x.send(file);
  });
}
async function uploadAll(files: Iterable<File>, store: string, list: HTMLElement): Promise<Media[]> {
  const done: Media[] = [];
  for (const f of files) {
    const row = document.createElement('div'), label = document.createElement('span'), bar = document.createElement('progress');
    label.textContent = f.name; bar.max = 1; bar.value = 0; row.append(label, bar); list.append(row);
    try { done.push(await upload(f, store, (p) => { bar.value = p; label.textContent = p < 1 ? `${f.name}: ${Math.round(p * 100)}%` : `${f.name}: ${store === 'imagekit' ? 'sending to ImageKit' : 'processing'}`; })); row.remove(); }
    catch (e) { bar.remove(); label.textContent = `${f.name}: ${(e as Error).message}`; label.className = 'error'; }
  }
  return done;
}

const picker = document.getElementById('picker') as HTMLDialogElement;
let chosen: ((m: Media | null) => void) | null = null;
let pickKind: 'any' | 'image' | 'video' = 'any';
async function fill(search = '') {
  const box = picker.querySelector('.gallery')!;
  const { media } = await act<{ media: Media[] }>('list_media', { kind: pickKind, pageSize: 60, ...(search ? { search } : {}) });
  box.replaceChildren(...media.map((m) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tile';
    const im = document.createElement('span'); im.className = 'im';
    const src = m.variants[0]?.url; if (src) { const i = document.createElement('img'); i.src = src; i.alt = m.alt; i.loading = 'lazy'; im.append(i); }
    const tx = document.createElement('span'); tx.className = 'tx'; const n = document.createElement('b'); n.textContent = m.filename; tx.append(n);
    b.append(im, tx); b.onclick = () => close(m); return b;
  }));
  if (!media.length) box.textContent = 'Nothing here yet.';
}
function close(m: Media | null) { picker.close(); chosen?.(m); chosen = null; }
export function pick(kind: typeof pickKind): Promise<Media | null> {
  pickKind = kind; picker.showModal(); void fill().catch((e) => toast(e.message, true));
  picker.querySelector<HTMLInputElement>('[data-picker-upload]')!.accept = kind === 'video' ? 'video/mp4,video/quicktime,video/webm' : kind === 'image' ? 'image/*' : 'image/*,video/mp4,video/quicktime,video/webm';
  return new Promise((ok) => (chosen = ok));
}
picker?.addEventListener('cancel', () => { chosen?.(null); chosen = null; });
picker?.querySelector('[data-close]')?.addEventListener('click', () => close(null));
let wait = 0;
picker?.querySelector<HTMLInputElement>('input[type=search]')?.addEventListener('input', (e) => { clearTimeout(wait); wait = window.setTimeout(() => void fill((e.target as HTMLInputElement).value), 250); });

/* Drop zones: data-upload="media" adds files, data-upload="videos" also makes a video entry for each one. */
const HOME = 'md-store';
for (const box of document.querySelectorAll<HTMLElement>('.uploader')) {
  const zone = box.querySelector<HTMLElement>('.drop')!, input = zone.querySelector<HTMLInputElement>('input')!, list = box.querySelector<HTMLElement>('.up')!, homes = [...box.querySelectorAll<HTMLInputElement>('.where input')];
  // The last choice is remembered in this browser.
  const last = homes.find((h) => h.value === localStorage.getItem(HOME) && !h.disabled); if (last) last.checked = true;
  homes.forEach((h) => h.addEventListener('change', () => localStorage.setItem(HOME, h.value)));
  const take = async (files: FileList) => {
    const got = await uploadAll([...files], homes.find((h) => h.checked)?.value ?? 'server', list);
    input.value = '';
    if (!got.length) return;
    if ('pickerUpload' in input.dataset) { if (pickKind !== 'any' && got[0]!.kind !== pickKind) { toast(`Choose ${pickKind === 'image' ? 'an image' : 'a video'}.`, true); return fill(); } return close(got[0]!); }
    if (box.dataset.upload === 'version') {
      if (got[0]!.kind !== 'video') { toast('Choose a video.', true); return; }
      await act('set_video_version', { video: box.dataset.video, language: box.querySelector('select')!.value, mediaId: got[0]!.id }); return location.reload();
    }
    if (box.dataset.upload === 'videos') {
      const made = [];
      // "Kite - English.mp4" and "Kite - Hindi.mp4" become one entry with both languages.
      const pairs = new Map<string, { language: 'en' | 'hi'; m: Media }[]>();
      for (const m of got) {
        if (m.kind !== 'video') { toast(`${m.filename} is not a video. It was saved in Media.`, true); continue; }
        const plain = m.filename.replace(/\.\w+$/, '').replace(/[_-]+/g, ' '), language = /\bhindi\b/i.test(plain) ? 'hi' : 'en', name = plain.replace(/\b(hindi|english)\b/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) || 'New video', list = pairs.get(name) ?? [];
        pairs.set(list.some((x) => x.language === language) ? `${name} ${m.id.slice(-4)}` : name, [...(list.some((x) => x.language === language) ? [] : list), { language, m }]);
      }
      for (const [title, files] of pairs) {
        const [main, other] = files.sort((a, b) => a.language.localeCompare(b.language)), v = await act<{ id: string }>('create_video', { title, mediaId: main!.m.id, language: main!.language });
        if (other) await act('set_video_version', { video: v.id, language: other.language, mediaId: other.m.id });
        made.push(v);
      }
      if (made.length === 1) return go('/videos/:id', made[0]!.id);
    }
    location.reload();
  };
  input.addEventListener('change', () => input.files?.length && void take(input.files).catch((e) => toast(e.message, true)));
  zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('over'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('over'));
  zone.addEventListener('drop', (e) => { e.preventDefault(); zone.classList.remove('over'); if (e.dataTransfer?.files.length) void take(e.dataTransfer.files).catch((er) => toast(er.message, true)); });
}

/* ---- dialogs and integrations ---- */
const dialogFor = (hash: string) => (hash ? (document.getElementById(`dlg-${hash.slice(1)}`) as HTMLDialogElement | null) : null);
document.addEventListener('click', (e) => {
  const t = e.target as Element, open = t.closest<HTMLElement>('[data-open]'), show = t.closest<HTMLElement>('[data-reveal]');
  if (open) (document.getElementById(open.dataset.open!) as HTMLDialogElement).showModal();
  if (t.closest('[data-close-dialog]') || (t instanceof HTMLDialogElement && t.id !== 'picker')) t.closest('dialog')!.close();
  if (show) { const i = show.parentElement!.querySelector('input')!, on = i.type === 'password'; i.type = on ? 'text' : 'password'; show.textContent = on ? 'Hide' : 'Show'; show.setAttribute('aria-pressed', String(on)); }
});
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-integration]')) {
  const service = form.dataset.integration!, out = form.querySelector<HTMLElement>('.result')!, buttons = [...form.querySelectorAll('button')];
  const say = (text: string, ok?: boolean) => { out.textContent = text; if (ok === undefined) delete out.dataset.ok; else out.dataset.ok = String(ok); };
  const run = async (action: string, busy: string) => {
    buttons.forEach((b) => (b.disabled = true)); say(busy);
    try { const r = await act<{ ok: boolean; message: string }>(action, { service, values: Object.fromEntries([...new FormData(form)].filter(([, v]) => v) as [string, string][]) }); say(r.message, r.ok); return r; }
    catch (x) { say((x as Error).message, false); return null; } finally { buttons.forEach((b) => (b.disabled = false)); }
  };
  form.querySelector('[data-test]')!.addEventListener('click', () => void run('test_integration', 'Testing the connection...'));
  form.addEventListener('submit', async (e) => { e.preventDefault(); const r = await run('save_integration', 'Testing and saving...'); if (r) { toast('Saved'); if (r.ok) setTimeout(() => location.reload(), 1600); } });
  form.querySelector('[data-disconnect]')?.addEventListener('click', async () => {
    if (!confirm(service === 'imagekit' ? 'Disconnect ImageKit? Files already there keep working, but you cannot delete them from here.' : 'Disconnect this service? Its keys are removed from your server.')) return;
    try { await act('disconnect_integration', { service }); location.reload(); } catch (x) { say((x as Error).message, false); }
  });
}
dialogFor(location.hash)?.showModal();
addEventListener('hashchange', () => { const d = dialogFor(location.hash); if (d && !d.open) d.showModal(); });

/* ---- search everything: Ctrl K ---- */
const finder = document.querySelector<HTMLDialogElement>('#find')!, findBox = finder.querySelector('input')!, found = finder.querySelector<HTMLElement>('#found')!;
const PAGES: [string, string, string][] = [['Dashboard', '/', 'overview counts storage'], ['New post', '/posts/new', 'write article blog'], ['Posts', '/posts', 'articles blog drafts'], ['Videos', '/videos', 'reels upload'], ['Media', '/files', 'images files alt text'], ['Uploads and space', '/uploads', 'upload storage disk size vps imagekit'], ['Comments', '/comments', 'approve reject reply'], ['Newsletter', '/newsletter', 'subscribers email people'], ['Sent mails', '/newsletter?tab=mails', 'newsletter log failed delivery'], ['Newsletter settings', '/newsletter?tab=settings', 'weekly automatic confirm test mail template'], ['Topics and tags', '/topics', 'categories'], ['Authors', '/authors', 'bio photo'],
  ['Integrations', '/integrations', 'keys api connect'], ['OpenAI', '/integrations#openai', 'ai key comment check'], ['Google reCAPTCHA', '/integrations#recaptcha', 'captcha robot key'], ['Google Analytics', '/integrations#analytics', 'visitors traffic measurement id'], ['ImageKit', '/integrations#imagekit', 'images cdn storage'], ['Email (SMTP)', '/integrations#smtp', 'mail server newsletter'], ['Slack', '/integrations#slack', 'messages token connect'], ['Slack alerts', '/slack', 'channel notification messages'],
  ['Settings', '/settings', 'site name headline about'], ['Comment rules', '/settings#comments', 'blocked words ai model'], ['Social profiles', '/settings#profiles', 'instagram youtube linkedin facebook'], ['Search engines', '/settings#search', 'google search console bing seo'], ['Redirects', '/settings#redirects', 'old address'], ['Profile', '/profile', 'password username email account'], ['MCP connection', '/mcp-connection', 'claude token'], ['Activity', '/activity', 'log history']];
const KINDS: Record<string, [string, (r: any) => string]> = { posts: ['Posts', (r) => `/posts/${r.id}`], videos: ['Videos', (r) => `/videos/${r.id}`], media: ['Media', (r) => `/files?q=${encodeURIComponent(r.title)}`], comments: ['Comments', (r) => `/comments?status=${r.status}&q=${encodeURIComponent(r.title.slice(0, 60))}`], categories: ['Categories', () => '/topics'], tags: ['Tags', () => '/topics'], authors: ['Authors', () => '/authors'], subscribers: ['Subscribers', (r) => `/newsletter?q=${encodeURIComponent(r.title)}`] };
let turn = 0, typing = 0;
const group = (title: string, rows: { title: string; note?: string; href: string }[]) => {
  const s = document.createElement('section'), h = document.createElement('h3'); h.textContent = title; s.append(h);
  for (const r of rows) { const a = document.createElement('a'), b = document.createElement('b'), n = document.createElement('span'); a.href = base + r.href; b.textContent = r.title; n.textContent = r.note ?? ''; a.append(b, n); s.append(a); }
  return s;
};
const note = (text: string, cls = '') => { const p = document.createElement('p'); p.className = `empty ${cls}`; p.textContent = text; return p; };
async function look() {
  const q = findBox.value.trim(), mine = ++turn, low = q.toLowerCase();
  const pages = PAGES.filter(([n, , k]) => !q || `${n} ${k}`.toLowerCase().includes(low)).slice(0, q ? 6 : 99).map(([title, href]) => ({ title, href })), parts = pages.length ? [group(q ? 'Pages' : 'Go to', pages)] : [];
  if (!q) return found.replaceChildren(...parts);
  try {
    const r = await act<Record<string, { title: string; note?: string }[]>>('search_everything', { q });
    if (mine !== turn) return; // a newer search is on its way
    const hits = Object.entries(r).filter(([, l]) => l.length).map(([k, l]) => group(KINDS[k]![0], l.map((x) => ({ title: x.title, note: x.note, href: KINDS[k]![1](x) }))));
    found.replaceChildren(...(hits.length || parts.length ? [...hits, ...parts] : [note(`Nothing contains "${q}".`)]));
  } catch (x) { if (mine === turn) found.replaceChildren(note((x as Error).message, 'error')); }
}
const openFinder = () => { if (finder.open) return; findBox.value = ''; finder.showModal(); void look(); };
const findButton = document.querySelector('[data-find]');
if (findButton) {
  findButton.addEventListener('click', openFinder);
  document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openFinder(); } });
  findBox.addEventListener('input', () => { clearTimeout(typing); typing = window.setTimeout(() => void look(), 160); });
  finder.addEventListener('keydown', (e) => {
    const links = [...found.querySelectorAll('a')], at = links.indexOf(document.activeElement as HTMLAnchorElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const to = at + (e.key === 'ArrowDown' ? 1 : -1); (to < 0 ? findBox : links[Math.min(to, links.length - 1)])?.focus(); }
    else if (e.key === 'Enter' && document.activeElement === findBox) { e.preventDefault(); links[0]?.click(); }
  });
  found.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) finder.close(); });
}

/* ---- how long a text is, next to how long it should be ---- */
for (const el of document.querySelectorAll<HTMLInputElement>('[data-count]')) {
  const [min, max] = el.dataset.count!.split('-').map(Number) as [number, number], out = document.createElement('span'); out.className = 'hint counted'; el.after(out);
  const show = () => { const n = el.value.length; out.textContent = n ? `${n} characters. Best between ${min} and ${max}.` : `Best between ${min} and ${max} characters.`; out.dataset.ok = String(n >= min && n <= max); };
  el.addEventListener('input', show); show();
}

document.addEventListener('submit', async (e) => {
  const form = e.target as HTMLFormElement;
  const name = form.dataset.action, auth = form.dataset.auth;
  if (!name && !auth) return;
  e.preventDefault();
  const btn = form.querySelector<HTMLButtonElement>('button:not([type=button])'), err = form.querySelector('.error');
  const twin = form.querySelector<HTMLInputElement>('[data-same]');
  if (twin && twin.value !== form.querySelector<HTMLInputElement>(`[name=${twin.dataset.same}]`)!.value) { if (err) err.textContent = 'The two new passwords are different.'; return twin.focus(); }
  if (btn) btn.disabled = true; if (err) err.textContent = '';
  try {
    if (auth === 'login') { await post('/api/auth/login', read(form)); location.href = form.dataset.next || base || '/'; return; }
    if (auth) {
      const r = await post(`/api/auth/${auth}`, read(form));
      if (r?.token) { const o = document.querySelector<HTMLElement>('#new-token')!; o.hidden = false; o.querySelector('input')!.value = r.token; form.reset(); } else location.reload();
      return;
    }
    const r = await act<{ id?: string; ok?: boolean; message?: string }>(name!, read(form));
    if (form.dataset.show) { const o = document.querySelector<HTMLElement>(form.dataset.show)!; o.textContent = r.message ?? 'Done'; o.dataset.ok = String(r.ok); return; }
    toast('Saved'); go(form.dataset.then ?? 'reload', r?.id);
  } catch (x) { if (err) err.textContent = (x as Error).message; else toast((x as Error).message, true); }
  finally { if (btn) btn.disabled = false; }
});

document.addEventListener('click', async (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-do], [data-logout], [data-copy], [data-pick], [data-revoke], [data-consent]');
  if (!b) return;
  const d = b.dataset;
  try {
    if ('logout' in d) { await post('/api/auth/logout', {}); location.href = `${base}/login`; }
    else if (d.copy !== undefined) { const t = d.copy || (b.parentElement!.querySelector('input, pre') as HTMLInputElement).value || b.parentElement!.querySelector('pre')!.textContent!; await navigator.clipboard.writeText(t); toast('Copied'); }
    else if (d.revoke) { if (confirm('Disconnect this client? It loses access at once.')) { await post('/api/auth/revoke', JSON.parse(d.revoke)); location.reload(); } }
    else if (d.consent) { const r = await post('/api/auth/consent', { query: location.search.slice(1), allow: d.consent === 'yes' }); location.assign(r.redirect); }
    else if (d.pick) {
      const m = await pick(d.kind as 'image'); if (!m) return;
      const input = document.querySelector<HTMLInputElement>(d.pick)!; input.value = m.id; input.dispatchEvent(new CustomEvent('picked', { detail: m, bubbles: true }));
      const img = document.querySelector<HTMLImageElement>(`${d.pick}-img`); if (img) { img.src = m.variants[0]?.url ?? m.url; img.hidden = false; }
    } else if (d.do) {
      if (d.confirm && !confirm(d.confirm)) return;
      const args = JSON.parse(d.args ?? '{}');
      if (d.ask) { const v = prompt(d.ask); if (!v) return; args[d.askKey!] = d.askKey === 'atSeconds' ? Number(v) : v; }
      (b as HTMLButtonElement).disabled = true;
      const r = await act<{ id?: string }>(d.do, args).finally(() => ((b as HTMLButtonElement).disabled = false));
      toast('Done'); go(d.then ?? 'reload', r?.id);
    }
  } catch (x) { toast((x as Error).message, true); }
});
