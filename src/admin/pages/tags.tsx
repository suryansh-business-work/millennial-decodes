import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import { useState } from 'react';
import * as y from 'yup';
import { act, plural, useData } from '../api';
import { Form, Pick, Text } from '../fields';
import { text } from '../rules';
import { A, Card, DoButton, Hint, Page, Rows, SearchBox, Trouble, useQuery } from '../ui';

const rules = y.object({ name: text(60, 1, 'The name'), description: text(600) }), joinRules = y.object({ into: text(60, 1, 'This') });
export default function Tags() {
  const { data, error, loading, reload } = useData<any[]>('list_tags'), q = useQuery(), search = q.get('q').toLowerCase(), [edit, setEdit] = useState<any>(null), [join, setJoin] = useState<any>(null), [order, setOrder] = useState('Name');
  const rows = data?.filter((t) => !search || t.name.toLowerCase().includes(search) || t.slug.includes(search)).sort((a, b) => (order === 'Name' ? 0 : b.count - a.count));
  return (
    <Page title="Tags" intro="Small topics. A post can have several. They are made when you write them in a post, and the number of posts sets their size in the tag cloud." actions={<Button variant="contained" onClick={() => setEdit({ name: '', description: '' })}>Add a tag</Button>}>
      <Stack direction="row" sx={{ mb: 2, gap: 1.5, flexWrap: 'wrap' }}><SearchBox label="Search tags" value={q.get('q')} onChange={(v) => q.set({ q: v })} /><Autocomplete disableClearable options={['Name', 'Most posts']} value={order} onChange={(_, v) => setOrder(v)} renderInput={(p) => <TextField {...p} label="Sort by" />} sx={{ width: 170 }} /></Stack>
      {error && <Trouble text={error} retry={reload} />}
      <Card flush><Rows label="Tags" rows={rows} loading={loading} id={(t: any) => t.slug} empty={search ? 'No tag matches.' : 'Tags appear here when you add them to a post.'} columns={[
        { head: 'Tag', cell: (t) => <Box sx={{ fontWeight: 700 }}>{t.name}</Box> }, { head: 'Live posts', cell: (t) => (t.count ? <A to={`/posts?tag=${t.slug}`} label={`${plural(t.count, 'live post')} with ${t.name}`}>{t.count}</A> : 0) }, { head: 'Description', wide: true, cell: (t) => <Hint>{t.description || 'None'}</Hint> },
        { head: 'Actions', hideHead: true, width: 1, cell: (t) => <Stack direction="row" sx={{ gap: 1 }}><Button size="small" onClick={() => setEdit(t)} aria-label={`Edit ${t.name}`}>Edit</Button><Button size="small" onClick={() => setJoin(t)} aria-label={`Rename or merge ${t.name}`}>Rename or merge</Button><DoButton size="small" color="error" action="delete_tag" input={{ slug: t.slug }} done="Tag deleted" then={reload} aria-label={`Delete ${t.name}`} ask={{ title: `Delete ${t.name}?`, text: 'It is taken off every post. The posts stay.', yes: 'Delete', danger: true }}>Delete</DoButton></Stack> },
      ]} /></Card>
      <Dialog open={!!edit} onClose={() => setEdit(null)} maxWidth="xs" fullWidth aria-labelledby="tag-title"><DialogTitle id="tag-title">{edit?.slug ? `Edit ${edit.name}` : 'Add a tag'}</DialogTitle><DialogContent><Box sx={{ pt: 1 }}>{edit && <Form fresh={!edit.slug} rules={rules} values={{ name: edit.name, description: edit.description ?? '' }} save={async (v) => { await act('save_tag', { ...(edit.slug ? { slug: edit.slug } : {}), ...v }); setEdit(null); await reload(); }} more={<Button onClick={() => setEdit(null)}>Cancel</Button>}><Text name="name" label="Name" needed /><Text name="description" label="Description" rows={3} hint="Shown at the top of the tag page, and in search results." /></Form>}</Box></DialogContent></Dialog>
      <Dialog open={!!join} onClose={() => setJoin(null)} maxWidth="xs" fullWidth aria-labelledby="join-title"><DialogTitle id="join-title">Rename or merge {join?.name}</DialogTitle><DialogContent>{join && <><Hint sx={{ mb: 2 }}>Pick another tag to join the two, or write a new name. Its posts move along, and the old address leads to the new one.</Hint><Form fresh rules={joinRules} values={{ into: '' }} button="Move the posts" done={(r) => `${plural(r.updatedPosts, 'post')} moved`} save={async (v) => { const r = await act('merge_tags', { from: [join.slug], into: v.into }); setJoin(null); await reload(); return r; }} more={<Button onClick={() => setJoin(null)}>Cancel</Button>}><Pick name="into" label="Tag or new name" options={data!.filter((t) => t.slug !== join.slug).map((t) => ({ value: t.slug, name: t.name }))} /></Form></>}</DialogContent></Dialog>
    </Page>
  );
}
