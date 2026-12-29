import ArrowDownward from '@mui/icons-material/ArrowDownward';
import ArrowUpward from '@mui/icons-material/ArrowUpward';
import Close from '@mui/icons-material/Close';
import Code from '@mui/icons-material/Code';
import Delete from '@mui/icons-material/Delete';
import FormatBold from '@mui/icons-material/FormatBold';
import FormatItalic from '@mui/icons-material/FormatItalic';
import FormatListBulleted from '@mui/icons-material/FormatListBulleted';
import FormatQuote from '@mui/icons-material/FormatQuote';
import ImageIcon from '@mui/icons-material/Image';
import LinkIcon from '@mui/icons-material/Link';
import TableChart from '@mui/icons-material/TableChart';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { FormProvider, useController, useFieldArray, useFormContext, useWatch } from 'react-hook-form';
import { useLocation, useNavigate, useParams } from 'react-router';
import * as y from 'yup';
import { act, changed, plural, useData, when, type MediaFile } from '../api';
import { boot, local } from '../boot';
import { Choice, DateTime, Many, Pick, Text, Toggle, Words, letGo, useGuard, useRules } from '../fields';
import { Thumb, usePick } from '../media';
import { FOUR, filled, langName, languages } from '../names';
import { link, list, slug, socialRules, text } from '../rules';
import { Copy, short } from './links';
import { EDGE, I, SOFT } from '../theme';
import { A, Bones, Card, DoButton, Fold, Hint, Page, State, Trouble, openFold, useFeedback } from '../ui';

const lines = (s?: string) => (s ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
const rules = y.object({
  title: text(200, 3, 'The title'), excerpt: text(400), content: y.string().default('').max(200_000, 'Keep it under 200,000 characters.'),
  takeaways: y.string().default('').test('points', (v, c) => { const l = lines(v), bad = l.find((x) => x.length < 3 || x.length > 240); return l.length > 8 ? c.createError({ message: '8 points at most.' }) : !bad || c.createError({ message: `"${bad.slice(0, 40)}" needs between 3 and 240 characters.` }); }),
  faq: y.array(y.object({ question: text(300, 3, 'The question'), answer: text(2000, 3, 'The answer') })).default([]).max(15, '15 questions at most.'),
  social: socialRules, videoIds: y.array(y.string().required()).default([]).max(12, '12 videos at most.'), category: text(60), tags: list(20, 'tags'), language: y.string().required(), author: y.string().default(''), featured: y.boolean().required(), coverMediaId: y.string().default(''), emailSubscribers: y.boolean().required(),
  publishAt: y.string().default('').test('whole', 'Fill in the whole date and time, or clear it.', (v) => v !== 'half').test('date', 'Choose a date and time in the future.', (v) => !v || v === 'half' || (v !== 'bad' && Date.parse(v) > Date.now())),
  slug: slug(), related: y.array(y.string().required()).default([]), seo: y.object({ title: text(120), description: text(320), keywords: list(20, 'keywords', 80), canonical: link(), noindex: y.boolean().required() }),
});
type Values = y.InferType<typeof rules>;
/** Where a field lives, to open that part when something in it is wrong. */
const PART: Record<string, string> = { social: 'social', videoIds: 'videos', faq: 'faq', category: 'sorting', tags: 'sorting', language: 'sorting', author: 'sorting', publishAt: 'publishing', slug: 'search-engines', related: 'search-engines', seo: 'search-engines' };
const firstMessage = (e: any): string => { if (!e || typeof e !== 'object') return ''; if (typeof e.message === 'string' && e.message) return e.message; for (const v of Object.values(e)) { const m = firstMessage(v); if (m) return m; } return ''; };

export default function PostPage() {
  const { id = 'new' } = useParams(), here = useLocation().key, go = useNavigate(), made = useRef(''), was = useRef(id), born = useRef(here);
  // A new post gets its address with the first save. The editor stays the same one then, so nothing on the screen is lost.
  if (id !== was.current) { if (id === 'new') born.current = here; if (id !== made.current) made.current = ''; was.current = id; }
  const mine = id !== 'new' && made.current === id;
  const post = useData(id === 'new' || mine ? null : 'get_post', { post: id }), cats = useData<any[]>('list_categories'), tags = useData<any[]>('list_tags'), authors = useData<any[]>('list_authors'), videos = useData('list_videos', { pageSize: 100 }), posts = useData('list_posts', { state: 'live', pageSize: 100 }), settings = useData('get_settings');
  const p = post.data && (post.data.id === id || post.data.slug === id) ? post.data : null, error = post.error ?? cats.error ?? authors.error ?? videos.error ?? settings.error;
  if (!cats.data || !tags.data || !authors.data || !videos.data || !posts.data || !settings.data || (id !== 'new' && !mine && !p)) return error ? <Page title="Post"><Trouble text={error} retry={() => location.reload()} /></Page> : <Bones rows={8} />;
  return <Editor key={mine || id === 'new' ? born.current : id} first={mine ? null : p} lists={{ cats: cats.data, tags: tags.data, authors: authors.data, videos: videos.data.videos, posts: posts.data.posts, settings: settings.data }}
    onMade={(n) => { made.current = n; void go(`/posts/${n}`, { replace: true, state: { stay: true } }); }} />;
}
interface Lists { cats: any[]; tags: any[]; authors: any[]; videos: any[]; posts: any[]; settings: any }

function Editor({ first, lists, onMade }: { first: any; lists: Lists; onMade(id: string): void }) {
  const values = (p: any): Values => ({
    title: p?.title ?? '', excerpt: p?.excerpt ?? '', content: p?.content ?? '', takeaways: (p?.takeaways ?? []).join('\n'), faq: p?.faq ?? [], social: filled(FOUR, p?.social) as Values['social'], videoIds: (p?.videos ?? []).map((v: any) => v.id), category: p?.category ?? '',
    tags: (p?.tags ?? []).map((s: string) => lists.tags.find((t) => t.slug === s)?.name ?? s), language: p?.language ?? 'en', author: p?.author ?? lists.settings.defaultAuthor, featured: !!p?.featured, coverMediaId: p?.cover?.mediaId ?? '', emailSubscribers: p?.newsletter !== 'off', publishAt: p?.state === 'scheduled' ? p.publishedAt : '',
    slug: p?.slug ?? '', related: p?.related ?? [], seo: { title: p?.seo?.title ?? '', description: p?.seo?.description ?? '', keywords: p?.seo?.keywords ?? [], canonical: p?.seo?.canonical ?? '', noindex: !!p?.seo?.noindex },
  });
  const [p, setP] = useState<any>(first), form = useRules<Values>(rules, values(first)), { toast } = useFeedback(), go = useNavigate(), [busy, setBusy] = useState(''), [audit, setAudit] = useState<{ score: number; fix: { check: string; how: string }[] } | null>(null), [cover, setCover] = useState<string | undefined>(local(first?.cover?.url));
  const { isDirty } = form.formState, at = useWatch({ control: form.control, name: 'publishAt' }), later = !!at && at !== 'bad' && Date.parse(at) > Date.now(), live = p?.state === 'live', isNew = !p, revs = useData<any[]>(p ? 'list_revisions' : null, { post: p?.id }), canMail = !p || ['when published', 'off', 'wait'].includes(p.newsletter);
  useGuard(isDirty);
  const show = (r: any) => { setP(r); setCover(local(r.cover?.url)); form.reset(values(r)); void revs.reload(); };

  async function save(): Promise<any> {
    let v: Values | null = null;
    await form.handleSubmit((x) => { v = x; }, (e) => { const key = Object.keys(e)[0]!; if (PART[key]) openFold(PART[key]); toast(firstMessage(e) || 'Something is not filled in right.', true); })();
    if (!v) return null;
    const { publishAt: _at, takeaways, slug: s, emailSubscribers, ...rest } = v as Values;
    const r = await act(p ? 'update_post' : 'create_post', { ...(p ? { post: p.id } : {}), ...rest, takeaways: lines(takeaways), ...(s ? { slug: s } : {}), ...(canMail ? { emailSubscribers } : {}) });
    // What was typed while saving stays, and counts as a new change.
    form.reset(v, { keepValues: true }); setP(r); changed();
    if (!s) form.resetField('slug', { defaultValue: r.slug });
    if (!p) { letGo(); onMade(r.id); } else void revs.reload();
    return r;
  }
  const run = async (what: 'save' | 'preview' | 'publish' | 'cover' | 'audit') => {
    if (busy) return;
    setBusy(what);
    const tab = what === 'preview' ? window.open('about:blank', '_blank') : null;
    try {
      const date = form.getValues('publishAt'), r = await save();
      if (!r) { tab?.close(); return; }
      if (what === 'save') toast('Saved');
      if (what === 'preview' && tab) tab.location.href = `${boot.base}/preview/${r.id}`;
      if (what === 'publish') { const q = await act('publish_post', { post: r.id, ...(date && r.state !== 'live' ? { publishAt: date } : {}) }); show(q); changed(); toast(q.state === 'scheduled' ? `Goes live on ${when(q.publishedAt)}` : live ? 'The live post is updated' : 'Published. It is live now.'); }
      if (what === 'cover') { const m = await act('generate_cover', { post: r.id }); setCover(local(m.url)); form.resetField('coverMediaId', { defaultValue: m.id }); toast('New banner drawn'); }
      if (what === 'audit') setAudit(await act('seo_audit', { post: r.id }));
    } catch (e) { tab?.close(); toast((e as Error).message, true); } finally { setBusy(''); }
  };
  const latest = useRef(run); latest.current = run;
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); void latest.current('save'); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const B = ({ what, children, main, small }: { what: Parameters<typeof run>[0]; children: ReactNode; main?: boolean; small?: boolean }) => <Button size={small ? 'small' : undefined} variant={main ? 'contained' : 'outlined'} disabled={!!busy} startIcon={busy === what ? <CircularProgress size={16} color="inherit" /> : undefined} onClick={() => void run(what)}>{children}</Button>;

  return (
    <FormProvider {...form}><Page tab={p?.title ?? 'New post'} title={isNew ? 'New post' : <>Edit post <State is={p.state} /></>} intro={<span role="status">{isDirty ? 'You have changes that are not saved.' : isNew ? 'Start with the title. Nothing is public before you publish.' : live ? `Live since ${when(p.publishedAt)}.` : p.state === 'scheduled' ? `Goes live on ${when(p.publishedAt)}.` : `Draft, last saved ${when(p.updatedAt)}.`}</span>}
      actions={<>{live && <Button component="a" href={p.url} target="_blank" rel="noopener">View</Button>}{B({ what: 'preview', children: 'Save and preview' })}{!live && B({ what: 'save', children: 'Save' })}{B({ what: 'publish', main: true, children: live ? 'Update live post' : later ? 'Schedule' : 'Publish now' })}</>}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 400px' }, gap: 3, alignItems: 'start' }}>
        <Stack spacing={2.5}>
          <Card><Stack spacing={2.25}><Text name="title" label="Title" best={[30, 60]} hint="Say what the reader gets. A question or a surprise works well." needed /><Text name="excerpt" label="Description" rows={2} best={[70, 160]} hint="Shown on cards and in search results. One or two sentences." /><Text name="takeaways" label="In short" rows={4} hint="Three to five points for people in a hurry, one per line. Shown in a box at the top of the article." /></Stack></Card>
          <Article />
          <Box><Faq /></Box>
        </Stack>
        <Box>
          <Fold id="publishing" title="Publishing" open><Stack spacing={2.25}>
            {!live && <DateTime name="publishAt" label="Go live at" hint="Leave it empty to publish at once. India time, if your computer is set to it." />}
            <Toggle name="featured" label="Featured on the home page" hint="Only one post can be featured. This one takes the place of the last." />
            {canMail ? <Toggle name="emailSubscribers" label="Mail it to subscribers" hint={`Once, ${lists.settings.newsletter.delayMinutes} minutes after it goes live for the first time.`} />
              : <Box><Hint sx={{ mb: 1 }}>{p.newsletter === 'sent' ? 'Subscribers got a mail about this post.' : 'Subscribers did not get a mail about this post.'}</Hint><DoButton size="small" action="send_post_to_subscribers" input={{ post: p.id }} done="On its way" then={() => go('/newsletter?tab=mails')} ask={{ title: 'Mail this post now?', text: 'It goes to everyone who wants new posts. This cannot be undone.', yes: 'Send it' }}>{p.newsletter === 'sent' ? 'Send it again' : 'Send it now'}</DoButton></Box>}
          </Stack></Fold>
          {p?.shortLink && <Fold id="short-link" title="Short link" hint="The share buttons hand this out" open><Stack direction="row" sx={{ alignItems: 'center', gap: 1 }}><Box component="code" sx={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere', fontWeight: 700 }}>{short(p.shortLink)}</Box><Copy url={p.shortLink} /></Stack><Box sx={{ mt: 1 }}><A to={`/links/${p.shortLink.split('/').pop()}`}>See the clicks</A></Box></Fold>}
          <Fold id="sorting" title="Category, tags and author" open><Stack spacing={2.25}>
            <Pick name="category" label="Category" hint="One per post. It sets the colour of the banner. A new name makes a new category." options={lists.cats.map((c) => ({ value: c.slug, name: c.name }))} />
            <Words name="tags" label="Tags" hint="Three to eight. Press Enter after each one." options={lists.tags.map((t) => t.name)} />
            <Choice name="author" label="Author" options={lists.authors.map((a) => [a.slug, a.name])} /><Choice name="language" label="Language of the article" options={languages} hint="The language you wrote it in. Readers and search engines see it." />
          </Stack></Fold>
          <Fold id="banner" title="Banner" open><Banner src={cover} onPick={(m) => setCover(local(m.url))} draw={B({ what: 'cover', small: true, children: 'Draw one for me' })} /></Fold>
          <Fold id="videos" title="Videos" hint="The first one plays next to the article" open><Videos all={lists.videos} /></Fold>
          <Fold id="social" title="Social links" hint="The same video on your channels"><Stack spacing={2}>{FOUR.map(([k, n, ph]) => <Text key={k} name={`social.${k}`} label={n} type="url" placeholder={ph} />)}</Stack></Fold>
          <Fold id="search-engines" title="Search engines" hint="Title, description and address"><Stack spacing={2.25}>
            <Serp /><Text name="seo.title" label="Search title" placeholder="Same as the title" best={[30, 60]} /><Text name="seo.description" label="Meta description" rows={2} placeholder="Same as the description" best={[70, 160]} /><Words name="seo.keywords" label="Keywords" hint="What people would type to find this." />
            <Text name="slug" label="Address" prefix="/blog/" placeholder="made-from-the-title" hint="Changing it on a live post adds a redirect." /><Many name="related" label="Related posts to show first" max={6} options={lists.posts.filter((x) => x.id !== p?.id).map((x) => ({ value: x.slug, name: x.title }))} hint="The rest is picked for you." />
            <Text name="seo.canonical" label="Original source" type="url" hint="Only if this was first published on another site." /><Toggle name="seo.noindex" label="Hide from search engines" />
          </Stack></Fold>
          <Fold id="check" title="SEO check" side={audit && <Box component="b" sx={{ mr: 1 }}>{audit.score} of 100</Box>}>{audit && <Box sx={{ mb: 2 }}><LinearProgress variant="determinate" value={audit.score} aria-label="SEO score" sx={{ mb: 1.5 }} />{audit.fix.length ? <Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { mb: .75 } }}>{audit.fix.map((f) => <li key={f.check}><b>{f.check}.</b> {f.how}</li>)}</Box> : <Typography>Everything is fine.</Typography>}</Box>}{B({ what: 'audit', small: true, children: audit ? 'Save and check again' : 'Save and check' })}</Fold>
          {!!revs.data?.length && <Fold id="versions" title="Earlier versions" hint={plural(revs.data.length, 'version')}><Stack spacing={1}>{revs.data.map((r) => <Stack key={r.id} direction="row" sx={{ alignItems: 'center', gap: 1 }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: '.92rem', fontWeight: 600 }}>{r.title}</Typography><Hint>{when(r.at)}, {r.by}</Hint></Box><DoButton size="small" action="restore_revision" input={{ revisionId: r.id }} done="The earlier version is back" then={show} ask={{ title: 'Put this version back?', text: `From ${when(r.at)}. The text you have now is kept as a version too.`, yes: 'Put it back' }}>Restore</DoButton></Stack>)}</Stack></Fold>}
          {p && <Stack direction="row" sx={{ gap: 1, mt: 2, flexWrap: 'wrap' }}>{['live', 'scheduled'].includes(p.state) && <DoButton size="small" action="unpublish_post" input={{ post: p.id }} done="Back to draft" then={(r) => setP(r)} ask={{ title: live ? 'Take this post offline?' : 'Cancel the schedule?', text: 'It goes back to draft. You can publish it again any time.', yes: 'Back to draft' }}>{live ? 'Unpublish' : 'Cancel the schedule'}</DoButton>}
            <DoButton size="small" color="error" action="trash_post" input={{ post: p.id }} done="Moved to the trash" then={() => { letGo(); return go('/posts'); }} ask={{ title: 'Move this post to the trash?', text: 'It goes offline. You can restore it from the trash.', yes: 'Move to trash', danger: true }}>Move to trash</DoButton></Stack>}
        </Box>
      </Box>
    </Page></FormProvider>
  );
}

/* ---- the article ---- */
function Article() {
  const { field, fieldState: { error } } = useController({ name: 'content' }), box = useRef<HTMLTextAreaElement>(null), pick = usePick(), [alt, setAlt] = useState<{ url: string; text: string } | null>(null), spot = useRef<[number, number]>([0, 0]), words = String(field.value ?? '').split(/\s+/).filter(Boolean).length;
  /** Typed as if by hand, so Ctrl+Z takes it back. */
  const put = (t: string, from: number, to: number, select?: [number, number]) => { const el = box.current!; el.focus(); el.setSelectionRange(from, to); if (!document.execCommand('insertText', false, t)) { el.setRangeText(t, from, to, 'end'); field.onChange(el.value); } if (select) el.setSelectionRange(...select); };
  const wrap = (a: string, b = a, sample = 'text') => { const el = box.current!, s = el.selectionStart, t = el.value.slice(s, el.selectionEnd) || sample; put(a + t + b, s, el.selectionEnd, [s + a.length, s + a.length + t.length]); };
  const start = (mark: string, sample: string) => { const el = box.current!, from = el.value.lastIndexOf('\n', el.selectionStart - 1) + 1, end = el.value.indexOf('\n', from), has = el.value.slice(from, end < 0 ? undefined : end).trim(); put(mark + (has ? '' : sample), from, from, has ? undefined : [from + mark.length, from + mark.length + sample.length]); };
  const media = async () => { const el = box.current!; spot.current = [el.selectionStart, el.selectionEnd]; const m = await pick('any'); if (!m) return; if (m.kind === 'image' && !m.alt) setAlt({ url: m.url, text: '' }); else insert(m.url, m.kind === 'image' ? m.alt : ''); };
  const insert = (url: string, text: string) => { setAlt(null); setTimeout(() => put(`\n![${text.replace(/[[\]\n]/g, ' ')}](${url})\n`, ...spot.current), 250); };
  const tools: [string, ReactNode, () => void][] = [['Heading', 'H2', () => start('## ', 'Heading')], ['Subheading', 'H3', () => start('### ', 'Heading')], ['Bold', <FormatBold key="b" />, () => wrap('**')], ['Italic', <FormatItalic key="i" />, () => wrap('*')], ['Link', <LinkIcon key="l" />, () => wrap('[', '](https://)', 'link text')], ['List', <FormatListBulleted key="u" />, () => start('- ', 'Item')], ['Quote', <FormatQuote key="q" />, () => start('> ', 'Quote')],
    ['Code', <Code key="c" />, () => wrap('\n```js\n', '\n```\n', 'code')], ['Table', <TableChart key="t" />, () => wrap('\n| Column | Column |\n| --- | --- |\n| ', ' | value |\n', 'value')], ['Image or video', <ImageIcon key="m" />, () => void media()]];
  return (
    <Card title="Article" hint="Start with the answer, then explain. Give each part a heading: headings become the table of contents. Link to another post with /blog/its-address.">
      <Box role="toolbar" aria-label="Formatting" sx={{ display: 'flex', flexWrap: 'wrap', gap: .25, border: `1px solid #77766E`, borderBottom: 0, borderRadius: '12px 12px 0 0', p: .5, background: SOFT, position: 'sticky', top: 66, zIndex: 2 }}>{tools.map(([n, icon, go]) => <Tooltip key={n} title={n}><IconButton size="small" aria-label={typeof icon === 'string' ? `${icon}, ${n.toLowerCase()}` : n} onMouseDown={(e) => e.preventDefault()} onClick={go} sx={{ borderRadius: 2, width: 38, height: 36, fontWeight: 800, fontSize: '.95rem' }}>{icon}</IconButton></Tooltip>)}</Box>
      <TextField {...field} inputRef={(el) => { box.current = el; field.ref(el); }} multiline minRows={20} maxRows={44} error={!!error} slotProps={{ htmlInput: { 'aria-label': 'Article, in Markdown', spellCheck: true, style: { fontFamily: "ui-monospace, 'Cascadia Code', Menlo, Consolas, monospace", fontSize: '.95rem', lineHeight: 1.65 } }, input: { sx: { borderRadius: '0 0 12px 12px', p: 2 } } }}
        helperText={error?.message ?? `${plural(words, 'word')}, about ${Math.max(1, Math.round(words / 220))} min to read. ${words < 800 ? 'Aim for 800 words or more.' : ''}`} />
      <Dialog open={!!alt} onClose={() => setAlt(null)} maxWidth="xs" fullWidth aria-labelledby="alt-title"><DialogTitle id="alt-title">What does the image show?</DialogTitle><DialogContent><TextField autoFocus multiline minRows={2} label="Description" value={alt?.text ?? ''} onChange={(e) => setAlt((a) => a && { ...a, text: e.target.value.slice(0, 300) })} helperText="Read aloud to people who cannot see it." sx={{ mt: 1 }} /></DialogContent><DialogActions><Button onClick={() => alt && insert(alt.url, '')}>Skip</Button><Button variant="contained" onClick={() => alt && insert(alt.url, alt.text)}>Insert</Button></DialogActions></Dialog>
    </Card>
  );
}
function Faq() {
  const { control } = useFormContext(), { fields, append, remove } = useFieldArray({ control, name: 'faq' });
  return (
    <Fold id="faq" title="Questions people ask" hint="Shown at the end of the article, and given to search engines" open side={<Box component="span" sx={{ mr: 1, fontSize: '.9rem' }}>{fields.length || 'None'}</Box>}>
      <Stack spacing={2}>{fields.map((f, i) => <Box key={f.id} role="group" aria-label={`Question ${i + 1}`} sx={{ border: `1px solid ${EDGE}`, borderRadius: 3, p: 2, background: '#FBFAF5' }}><Stack spacing={2}><Stack direction="row" sx={{ gap: 1, alignItems: 'flex-start' }}><Text name={`faq.${i}.question`} label="Question" /><IconButton onClick={() => remove(i)} aria-label={`Remove question ${i + 1}`}><Delete /></IconButton></Stack><Text name={`faq.${i}.answer`} label="Answer" rows={2} /></Stack></Box>)}
        <Box><Button size="small" disabled={fields.length >= 15} onClick={() => append({ question: '', answer: '' })}>Add a question</Button></Box></Stack>
    </Fold>
  );
}
function Videos({ all }: { all: any[] }) {
  const { field, fieldState: { error } } = useController({ name: 'videoIds' }), ids = field.value as string[], find = (id: string) => all.find((v) => v.id === id), move = (i: number, by: number) => { const n = [...ids]; [n[i], n[i + by]] = [n[i + by]!, n[i]!]; field.onChange(n); };
  return (
    <Stack spacing={1.25}>
      {ids.map((id, i) => { const v = find(id), name = v?.title ?? id; return <Stack key={id} direction="row" sx={{ alignItems: 'center', gap: 1, border: `1px solid ${EDGE}`, borderRadius: 3, p: .75 }}><Thumb src={local(v?.media?.poster)} kind="video" size={44} /><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontSize: '.9rem', fontWeight: 700, lineHeight: 1.25 }}><A to={`/videos/${id}`}>{name}</A></Typography>{v && <Hint>{[v.language, ...v.otherLanguages.map((x: any) => x.language)].map(langName).join(' + ')}{v.state === 'draft' && ', draft'}</Hint>}</Box>
        {ids.length > 1 && <><IconButton size="small" disabled={!i} onClick={() => move(i, -1)} aria-label={`Move ${name} up`}><ArrowUpward fontSize="small" /></IconButton><IconButton size="small" disabled={i === ids.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${name} down`}><ArrowDownward fontSize="small" /></IconButton></>}<IconButton size="small" onClick={() => field.onChange(ids.filter((x) => x !== id))} aria-label={`Take ${name} off this post`}><Close fontSize="small" /></IconButton></Stack>; })}
      <Autocomplete blurOnSelect clearOnBlur value={null} options={all.filter((v) => !ids.includes(v.id))} getOptionLabel={(v) => v.title} getOptionKey={(v) => v.id} onChange={(_, v) => { if (v) field.onChange([...ids, v.id]); }} renderOption={({ key, ...o }, v) => <Box component="li" key={key} {...o} sx={{ gap: 1.25 }}><Thumb src={local(v.media?.poster)} kind="video" size={36} /><span>{v.title}</span></Box>} renderInput={(x) => <TextField {...x} label="Attach a video" error={!!error} helperText={error?.message ?? <A to="/videos">Upload a new one</A>} />} />
    </Stack>
  );
}
function Banner({ src, onPick, draw }: { src?: string; onPick(m: MediaFile): void; draw: ReactNode }) {
  const { field } = useController({ name: 'coverMediaId' }), pick = usePick();
  return (
    <>{field.value && src ? <Box component="img" src={src} alt="The banner of this post" sx={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', borderRadius: 3, border: `2px solid ${I}`, display: 'block' }} /> : <Box sx={{ aspectRatio: '16 / 9', borderRadius: 3, border: `2px dashed #77766E`, display: 'grid', placeItems: 'center', p: 2, textAlign: 'center' }}><Hint>No banner yet. One is drawn when you publish.</Hint></Box>}
      <Stack direction="row" sx={{ gap: 1, mt: 1.5, flexWrap: 'wrap' }}>{draw}<Button size="small" onClick={async () => { const m = await pick('image'); if (m) { onPick(m); field.onChange(m.id); } }}>Choose an image</Button>{field.value && <Button size="small" variant="text" onClick={() => field.onChange('')}>Remove</Button>}</Stack></>
  );
}
function Serp() {
  const { control } = useFormContext(), [title, excerpt, slug, seo] = useWatch({ control, name: ['title', 'excerpt', 'slug', 'seo'] }), cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
  const address = slug || String(title).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'new-post';
  return <Box role="group" aria-label="How it looks in search results" sx={{ border: `1px solid ${EDGE}`, borderRadius: 3, p: 2, background: '#fff', fontFamily: 'Arial, sans-serif' }}><Box sx={{ fontSize: '.8rem', color: '#4D5156', overflowWrap: 'anywhere' }}>{boot.site.replace(/^https?:\/\//, '')} › blog › {address}</Box><Box sx={{ color: '#1A0DAB', fontSize: '1.15rem', lineHeight: 1.3, my: .5 }}>{cut(seo?.title || title || 'Title', 60)}</Box><Box sx={{ fontSize: '.86rem', color: '#4D5156', lineHeight: 1.5 }}>{cut(seo?.description || excerpt || 'Description', 160)}</Box></Box>;
}
