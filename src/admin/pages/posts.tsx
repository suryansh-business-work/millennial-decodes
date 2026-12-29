import Add from '@mui/icons-material/Add';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { Link } from 'react-router';
import { useData, when } from '../api';
import { langName } from '../names';
import { A, Card, DoButton, Hint, Page, Pager, Rows, SearchBox, State, Trouble, useQuery } from '../ui';

const STATES = [['any', 'All'], ['live', 'Live'], ['scheduled', 'Scheduled'], ['draft', 'Drafts'], ['trash', 'Trash']] as const;
export function Tabs<T extends string>({ value, all, set, label }: { value: T; all: readonly (readonly [T, string])[]; set(v: T): void; label: string }) {
  return <ToggleButtonGroup exclusive size="small" value={value} aria-label={label} onChange={(_, v) => v && set(v)} sx={{ flexWrap: 'wrap' }}>{all.map(([v, t]) => <ToggleButton key={v} value={v}>{t}</ToggleButton>)}</ToggleButtonGroup>;
}
export default function Posts() {
  const q = useQuery(), state = q.oneOf('state', STATES.map((s) => s[0]), 'any'), search = q.get('q'), category = q.get('category'), tag = q.get('tag'), author = q.get('author');
  const { data, error, loading, reload } = useData('list_posts', { state, page: q.page, pageSize: 30, ...(search ? { search } : {}), ...(category ? { category } : {}), ...(tag ? { tag } : {}), ...(author ? { author } : {}) }), only = category || tag || author;
  return (
    <Page title="Posts" intro="Every article, with its reel, banner and links." actions={<Button component={Link} to="/posts/new" variant="contained" startIcon={<Add />}>New post</Button>}>
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}><Tabs label="Posts by state" value={state} all={STATES} set={(v) => q.set({ state: v === 'any' ? null : v })} /><SearchBox label="Search posts" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {only && <Hint sx={{ mb: 1.5 }}>Only posts {category ? 'in the category' : tag ? 'with the tag' : 'by'} <b>{only}</b>. <A to="/posts">Show all</A></Hint>}
      {error && <Trouble text={error} retry={reload} />}
      <Card flush><Rows label="Posts" rows={data?.posts} loading={loading} id={(p: any) => p.id} empty={search ? `No post contains "${search}".` : state === 'trash' ? 'The trash is empty.' : 'No posts here yet.'} columns={[
        { head: 'Title', cell: (p) => <><A to={`/posts/${p.id}`} strong>{p.title}</A>{p.featured && <> <State is="featured" /></>}</> }, { head: 'State', cell: (p) => <State is={p.state} /> }, { head: 'Category', wide: true, cell: (p) => p.category }, { head: 'Language', wide: true, cell: (p) => langName(p.language) },
        { head: 'Videos', wide: true, cell: (p) => p.videos.length || 'None' }, { head: 'Links', wide: true, cell: (p) => `${Object.keys(p.social).length} of 4` }, { head: 'Date', wide: true, cell: (p) => <Hint>{when(p.publishedAt ?? p.updatedAt)}</Hint> },
        { head: 'Actions', hideHead: true, cell: (p) => (p.state === 'trash' ? <Stack direction="row" sx={{ gap: 1 }}><DoButton size="small" action="restore_post" input={{ post: p.id }} done="Restored as a draft" then={reload}>Restore</DoButton><DoButton size="small" color="error" action="delete_post_forever" input={{ post: p.id }} done="Deleted" then={reload} ask={{ title: 'Delete this post forever?', text: <><b>{p.title}</b> and its earlier versions are gone for good.</>, yes: 'Delete forever', danger: true }}>Delete</DoButton></Stack> : p.state === 'live' && <A to={p.url} label={`View ${p.title}`}>View</A>) },
      ]} /></Card>
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
    </Page>
  );
}
