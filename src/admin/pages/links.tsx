import ContentCopy from '@mui/icons-material/ContentCopy';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import * as y from 'yup';
import { act, useData, when } from '../api';
import { Choice, Form, Text } from '../fields';
import { Credit, LinkStats, PERIODS, Period } from '../linkstats';
import { slug, text } from '../rules';
import { A, Card, Hint, Page, Rows, SearchBox, State, Trouble, copy, useFeedback, useQuery } from '../ui';

const rules = y.object({ post: y.string().default('').required('Choose an article.'), code: slug(), label: text(80, 2, 'The label') });

export function Copy({ url }: { url: string }) {
  const { toast } = useFeedback();
  return <IconButton size="small" aria-label={`Copy ${url}`} title="Copy the link" onClick={() => void copy(url, toast)}><ContentCopy fontSize="small" /></IconButton>;
}
export const short = (url: string) => url.replace(/^https?:\/\//, '');

export default function Links() {
  const q = useQuery(), days = q.oneOf('days', PERIODS.map((p) => p[0]), '30'), search = q.get('q').toLowerCase();
  const list = useData<any[]>('list_links', { days: Number(days) }), stats = useData('get_link_stats', { days: Number(days) });
  const rows = list.data?.filter((l) => !search || `${l.post.title} ${l.code} ${l.label}`.toLowerCase().includes(search));
  const posts = list.data?.filter((l) => l.main && l.post.live).sort((a, b) => Date.parse(b.post.publishedAt) - Date.parse(a.post.publishedAt)) ?? [];
  const error = list.error ?? stats.error;
  return (
    <Page title="Short links" intro="Every article has a short link that its share buttons hand out. See who clicked it, from where and on what." actions={<><Period value={days} set={(v) => q.set({ days: v === '30' ? null : v })} /><Button href="#new-link">New link</Button></>}>
      {error && <Trouble text={error} retry={() => { void list.reload(); void stats.reload(); }} />}
      <Box sx={{ mb: 1.5 }}><SearchBox label="Search links" value={q.get('q')} onChange={(v) => q.set({ q: v })} /></Box>
      <Card flush sx={{ mb: 2.5 }}><Rows label="Short links" rows={rows} loading={list.loading} id={(l: any) => l.id} empty={search ? `No link contains "${search}".` : 'No links yet. Publish an article and it gets one.'} columns={[
        { head: 'Article', cell: (l) => <><A to={`/links/${l.id}`} strong>{l.post.title}</A><Stack direction="row" sx={{ alignItems: 'center', gap: .5 }}><Box component="code" sx={{ overflowWrap: 'anywhere' }}>{short(l.url)}</Box><Copy url={l.url} /></Stack>{!l.main && <Hint>{l.label}</Hint>}{!l.post.live && <State is="draft" text="Article is offline" />}</> },
        { head: 'Clicks', cell: (l) => <Box component="b">{l.clicks.toLocaleString('en-IN')}</Box> }, { head: 'Visitors', wide: true, cell: (l) => l.visitors.toLocaleString('en-IN') }, { head: 'Last click', wide: true, cell: (l) => <Hint>{l.lastClickAt ? when(l.lastClickAt) : 'None'}</Hint> },
      ]} /></Card>
      {stats.data && <><Box component="h2" sx={{ fontSize: '1.25rem', fontWeight: 800 }}>All links together</Box><LinkStats stats={stats.data} /></>}
      <Card id="new-link" title="New link" hint="An extra link to an article, to count one place on its own." sx={{ maxWidth: 520 }}>
        <Form fresh rules={rules} values={{ post: '', code: '', label: '' }} button="Make the link" done={(r: any) => `Made ${short(r.url)}`} save={async (v) => { const r = await act('create_link', v); await list.reload(); return r; }}>
          <Choice name="post" label="Article" options={posts.map((l) => [l.postId, l.post.title])} />
          <Text name="label" label="What it is for" placeholder="Instagram bio" needed />
          <Text name="code" label="Link" prefix="/post/" placeholder="made-from-the-title" />
        </Form>
      </Card>
      <Credit />
    </Page>
  );
}
