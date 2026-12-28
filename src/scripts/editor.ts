import { act, pick, read, toast } from './admin';

const form = document.querySelector<HTMLFormElement>('#editor')!;
const base = document.body.dataset.base ?? '';
const md = form.querySelector<HTMLTextAreaElement>('textarea.md')!;
let id = form.dataset.id ?? '';
let dirty = false;
const mark = () => { dirty = true; };
form.addEventListener('input', mark);
form.addEventListener('picked', mark);
window.addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });

/* Markdown toolbar */
function wrap(a: string, b = a, sample = 'text') {
  const { selectionStart: s, selectionEnd: e, value } = md;
  const t = value.slice(s, e) || sample;
  md.setRangeText(a + t + b, s, e, 'end'); md.setSelectionRange(s + a.length, s + a.length + t.length); md.focus(); mark();
}
const line = (p: string, sample: string) => { const at = md.value.lastIndexOf('\n', md.selectionStart - 1) + 1; md.setRangeText(p + (md.value.slice(at).startsWith('\n') || at === md.value.length ? sample : ''), at, at, 'end'); md.focus(); mark(); };
const TOOLS: Record<string, () => void> = {
  h2: () => line('## ', 'Heading'), h3: () => line('### ', 'Heading'), bold: () => wrap('**'), italic: () => wrap('*'), link: () => wrap('[', '](https://)', 'link text'),
  list: () => line('- ', 'Item'), quote: () => line('> ', 'Quote'), code: () => wrap('\n```js\n', '\n```\n', 'code'), table: () => wrap('\n| Column | Column |\n| --- | --- |\n| ', ' | value |\n', 'value'),
};
form.querySelector('.tools')!.addEventListener('click', async (e) => {
  const t = (e.target as HTMLElement).dataset.tool; if (!t) return;
  if (t !== 'media') return TOOLS[t]?.();
  const m = await pick('any'); if (!m) return;
  const alt = m.kind === 'image' ? m.alt || prompt('Describe this image for people who cannot see it:') || '' : '';
  md.setRangeText(`\n![${alt}](${m.url})\n`, md.selectionStart, md.selectionEnd, 'end'); md.focus(); mark();
});

/* FAQ rows */
const faq = document.querySelector<HTMLElement>('#faq')!, faqValue = form.querySelector<HTMLInputElement>('[name=faq]')!;
const addFaq = (q = '', a = '') => {
  const row = document.createElement('div'); row.className = 'qa-row';
  const i = document.createElement('input'), t = document.createElement('textarea'), x = document.createElement('button');
  i.placeholder = 'Question'; i.value = q; t.placeholder = 'Answer'; t.value = a; x.type = 'button'; x.className = 'btn small bad'; x.textContent = 'Remove'; x.onclick = () => { row.remove(); mark(); };
  row.append(i, t, x); faq.append(row);
};
(JSON.parse(faqValue.value) as { question: string; answer: string }[]).forEach((f) => addFaq(f.question, f.answer));
document.querySelector('#add-faq')!.addEventListener('click', () => addFaq());

/* Attached videos */
const vids = document.querySelector<HTMLElement>('#vids')!, vidSelect = document.querySelector<HTMLSelectElement>('#add-video')!;
vidSelect.addEventListener('change', () => {
  const o = vidSelect.selectedOptions[0]; if (!o?.value) return;
  if (!vids.querySelector(`[data-id="${o.value}"]`)) {
    const li = document.createElement('li'); li.dataset.id = o.value;
    const im = document.createElement('img'); im.alt = ''; if (o.dataset.poster) im.src = o.dataset.poster;
    const s = document.createElement('span'); s.textContent = o.textContent; const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small'; x.textContent = 'Remove'; x.dataset.drop = '';
    li.append(im, s, x); vids.append(li); mark();
  }
  vidSelect.value = '';
});
vids.addEventListener('click', (e) => { const x = (e.target as HTMLElement).closest('[data-drop]'); if (x) { x.closest('li')!.remove(); mark(); } });

/* Word count, and how the post looks in search results */
const field = (n: string) => form.querySelector<HTMLInputElement>(`[name="${n}"]`)!.value.trim();
const preview = () => {
  const words = md.value.split(/\s+/).filter(Boolean).length, cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s), url = document.querySelector<HTMLElement>('#serp-url')!;
  document.querySelector('#words')!.textContent = `${words} words, about ${Math.max(1, Math.round(words / 220))} min to read. ${words < 800 ? 'Aim for 800 words or more.' : ''}`;
  const slug = field('slug') || field('title').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-post';
  url.textContent = `${url.dataset.site} › blog › ${slug}`; document.querySelector('#serp-title')!.textContent = cut(field('seo.title') || field('title') || 'Title', 60); document.querySelector('#serp-text')!.textContent = cut(field('seo.description') || field('excerpt') || 'Description', 160);
};
form.addEventListener('input', preview); preview();

async function save(): Promise<string> {
  faqValue.value = JSON.stringify([...faq.children].map((r) => ({ question: r.querySelector('input')!.value.trim(), answer: r.querySelector('textarea')!.value.trim() })).filter((f) => f.question && f.answer));
  const data: Record<string, unknown> = { ...read(form), faq: JSON.parse(faqValue.value), videoIds: [...vids.children].map((l) => (l as HTMLElement).dataset.id!) };
  const r = await act<{ id: string }>(id ? 'update_post' : 'create_post', id ? { post: id, ...data } : data);
  dirty = false;
  if (!id) { id = r.id; form.dataset.id = id; history.replaceState(null, '', `${base}/posts/${id}`); }
  return id;
}

document.addEventListener('click', async (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-edit]'); if (!b) return;
  b.disabled = true;
  const tab = b.dataset.edit === 'preview' ? window.open('about:blank', '_blank') : null;
  try {
    if (!form.reportValidity()) { tab?.close(); return; }
    await save();
    switch (b.dataset.edit) {
      case 'save': toast('Saved'); break;
      case 'preview': if (tab) tab.location.href = `${base}/preview/${id}`; break;
      case 'publish': await act('publish_post', { post: id }); toast('Published'); location.reload(); break;
      case 'schedule': {
        const at = document.querySelector<HTMLInputElement>('#publish-at')!.value;
        if (!at) throw new Error('Choose a date and time first.');
        await act('publish_post', { post: id, publishAt: new Date(at).toISOString() }); toast('Scheduled'); location.reload(); break;
      }
      case 'cover': await act('generate_cover', { post: id }); location.reload(); break;
      case 'audit': {
        const r = await act<{ score: number; fix: { check: string; how: string }[] }>('seo_audit', { post: id });
        const out = document.querySelector('#audit')!; const h = document.createElement('p'); h.innerHTML = '<b></b>'; h.firstElementChild!.textContent = `${r.score} out of 100`;
        const ul = document.createElement('ul'); r.fix.forEach((f) => { const li = document.createElement('li'); li.className = 'hint'; li.style.marginTop = '.4rem'; li.textContent = f.how; ul.append(li); }); out.replaceChildren(h, ul); break;
      }
    }
  } catch (x) { tab?.close(); toast((x as Error).message, true); } finally { b.disabled = false; }
});
document.addEventListener('keydown', (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); document.querySelector<HTMLButtonElement>('[data-edit=save]')!.click(); } });
