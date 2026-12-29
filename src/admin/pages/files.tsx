import ContentCopy from '@mui/icons-material/ContentCopy';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import * as y from 'yup';
import { act, bytes, length, plural, useData, when } from '../api';
import { boot, local } from '../boot';
import { Form, Text } from '../fields';
import { StorageMeter, Thumb, Uploader } from '../media';
import { text } from '../rules';
import { A, Card, DoButton, Hint, Page, Pager, Rows, SearchBox, State, Trouble, copy, useFeedback, useQuery } from '../ui';
import { Tabs } from './posts';

const KINDS = [['any', 'Everything'], ['image', 'Images'], ['video', 'Videos']] as const, SORT = [['newest', 'Newest'], ['largest', 'Largest']] as const, rules = y.object({ alt: text(300) });
export default function Files() {
  const q = useQuery(), kind = q.oneOf('kind', KINDS.map((k) => k[0]), 'any'), sort = q.oneOf('sort', SORT.map((k) => k[0]), 'newest'), search = q.get('q'), { toast } = useFeedback(), [open, setOpen] = useState<any>(null);
  const { data, error, loading, reload } = useData('list_uploads', { kind, sort, page: q.page, pageSize: 40, ...(search ? { search } : {}) }), t = data?.totals;
  const parts: [string, number][] | undefined = t && ([['Videos', t.videos], ['Light copies for phones', t.phoneCopies], ['Short previews', t.previews], ['Images', t.images], ['Thumbnails', t.pictures]] as [string, number][]).filter((p) => p[1] > 0);
  return (
    <Page title="Media and space" intro="Every image and video you uploaded, how much room each one takes, and where it is used.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 420px' }, gap: 2.5, mb: 3, alignItems: 'start' }}>
        <Card title="Upload"><Uploader multiple text="Drop images or videos here, or click to choose" hint="Several at once is fine. To make a video page with a title and links, upload it under Videos instead." onDone={async (l) => { toast(`${plural(l.length, 'file')} uploaded`); await reload(); }} /></Card>
        <StorageMeter />
      </Box>
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}><Tabs label="Kind of file" value={kind} all={KINDS} set={(v) => q.set({ kind: v === 'any' ? null : v })} /><Tabs label="Sort by" value={sort} all={SORT} set={(v) => q.set({ sort: v === 'newest' ? null : v })} /><Box sx={{ flex: 1 }} /><SearchBox label="Search files" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {error && <Trouble text={error} retry={reload} />}
      {!!parts?.length && <Hint sx={{ mb: 1.5 }}>{plural(data.total, 'file')}, {bytes(t.all)}: {parts.map(([n, b]) => `${n.toLowerCase()} ${bytes(b)}`).join(', ')}</Hint>}
      <Card flush><Rows label="Files" rows={data?.uploads} loading={loading} id={(f: any) => f.id} empty={search ? 'No file matches.' : 'Nothing uploaded yet.'} columns={[
        { head: 'Preview', hideHead: true, width: 76, cell: (f) => <Thumb src={local(f.thumb)} kind={f.kind} /> },
        { head: 'File', cell: (f) => <><Typography sx={{ fontWeight: 700, overflowWrap: 'anywhere', fontSize: '.95rem' }}>{f.filename}</Typography><Hint>{f.width} x {f.height}{f.duration ? `, ${length(f.duration)}` : ''}{f.generated && ', drawn for you'}{f.store === 'imagekit' && ', at ImageKit'}</Hint>{f.kind === 'image' && !f.alt && !f.generated && <State is="held" text="No description" />}</> },
        { head: 'Size', cell: (f) => <><b>{bytes(f.bytes.total)}</b>{f.bytes.total > f.bytes.main && <Hint>file {bytes(f.bytes.main)}</Hint>}</> }, { head: 'Used in', wide: true, cell: (f) => (f.usedBy.length ? <Box component="ul" sx={{ m: 0, pl: 2 }}>{f.usedBy.slice(0, 3).map((u: string) => <li key={u}>{u[0]!.toUpperCase() + u.slice(1)}</li>)}{f.usedBy.length > 3 && <li>and {f.usedBy.length - 3} more</li>}</Box> : <State is="unused" />) },
        { head: 'Uploaded', wide: true, cell: (f) => <Hint>{when(f.uploadedAt)}</Hint> },
        { head: 'Actions', hideHead: true, width: 1, cell: (f) => <Stack direction="row" sx={{ gap: .5, alignItems: 'center' }}><Tooltip title="Copy the link"><IconButton size="small" aria-label={`Copy the link of ${f.filename}`} onClick={() => void copy(f.url, toast)}><ContentCopy fontSize="small" /></IconButton></Tooltip><Button size="small" onClick={() => setOpen(f)} aria-label={`Details of ${f.filename}`}>Details</Button></Stack> },
      ]} /></Card>
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
      <Dialog open={!!open} onClose={() => setOpen(null)} maxWidth="sm" fullWidth aria-labelledby="file-title"><DialogTitle id="file-title" sx={{ overflowWrap: 'anywhere' }}>{open?.filename}</DialogTitle>
        {open && <DialogContent><Stack spacing={2}>
          {open.kind === 'video' ? <Box component="video" src={local(open.url)} poster={local(open.thumb)} controls preload="none" aria-label={open.filename} sx={{ width: '100%', maxHeight: '46vh', background: '#111', borderRadius: 3 }} /> : <Box component="img" src={local(open.url)} alt={open.alt} sx={{ width: '100%', maxHeight: '46vh', objectFit: 'contain', background: '#ECEBE3', borderRadius: 3 }} />}
          <Hint>{open.width} x {open.height}{open.duration ? `, ${length(open.duration)}` : ''}, {bytes(open.bytes.total)}, uploaded {when(open.uploadedAt)}, kept {open.store === 'imagekit' ? 'at ImageKit' : 'on your server'}. <A to={open.url.startsWith('http') ? open.url : `${boot.site}${open.url}`}>Open the file</A></Hint>
          <Form fresh={false} rules={rules} values={{ alt: open.alt ?? '' }} save={async (v) => { await act('update_media', { mediaId: open.id, ...v }); setOpen(null); await reload(); }} more={<DoButton color="error" action="delete_media" input={{ mediaId: open.id }} disabled={open.usedBy.length > 0} done="File deleted" then={async () => { setOpen(null); await reload(); }} ask={{ title: 'Delete this file forever?', text: `${bytes(open.bytes.total)} becomes free. This cannot be undone.`, yes: 'Delete forever', danger: true }}>Delete</DoButton>}>
            <Text name="alt" label={open.kind === 'image' ? 'What the image shows' : 'What the video shows'} rows={2} hint="Read aloud to people who cannot see it. Search engines use it too." />
          </Form>
          {open.usedBy.length > 0 && <Hint>Used by {open.usedBy.join(', ')}. Take it out there before you delete it.</Hint>}
        </Stack></DialogContent>}
      </Dialog>
    </Page>
  );
}
