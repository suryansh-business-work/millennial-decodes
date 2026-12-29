import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Collapse from '@mui/material/Collapse';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import MuiTabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link } from 'react-router';
import * as y from 'yup';
import { act, useData, when } from '../api';
import { Form, Text } from '../fields';
import { usePanel } from '../panel';
import { text } from '../rules';
import { EDGE } from '../theme';
import { A, Bones, Card, DoButton, Empty, Hint, Notice, Page, Pager, Rows, SearchBox, State, Trouble, useQuery } from '../ui';
import { Num, Nums } from './dashboard';
import { Tabs } from './posts';

const STATES = [['held', 'Waiting'], ['published', 'Published'], ['rejected', 'Rejected'], ['any', 'All']] as const, BY: Record<string, string> = { ai: 'AI check', rules: 'Your rules', person: 'You', none: 'Not checked' }, reply = y.object({ body: text(2000, 2, 'The answer') });

export default function Comments() {
  const q = useQuery(), tab = q.oneOf('tab', ['comments', 'likes'] as const, 'comments');
  return (
    <Page title="Comments and likes" intro="What people say about your posts and videos, and what they like and share." actions={<Button component={Link} to="/settings/comments">Comment rules</Button>}>
      <MuiTabs value={tab} onChange={(_, v) => q.set({ tab: v === 'comments' ? null : v, status: null, q: null, sort: null, thread: null })} aria-label="Comments and likes" sx={{ mb: 2.5 }}><Tab value="comments" label="Comments" /><Tab value="likes" label="Likes and shares" /></MuiTabs>
      {tab === 'comments' ? <CommentList /> : <Likes />}
    </Page>
  );
}
function CommentList() {
  const q = useQuery(), thread = q.get('thread'), status = q.oneOf('status', STATES.map((s) => s[0]), thread ? 'any' : 'held'), search = q.get('q'), { ai } = usePanel(), { data: s } = useData('get_settings');
  const { data, error, loading, reload } = useData('list_comments', { status, page: q.page, pageSize: 30, ...(search ? { search } : {}), ...(thread ? { thread } : {}) });
  return (
    <>
      {!ai && <Notice action={<Button size="small" component={Link} to="/integrations#openai">Connect OpenAI</Button>}><b>The AI check is off.</b> Every comment waits here until you decide.</Notice>}
      {ai && s && !s.comments.autoPublish && <Notice action={<Button size="small" component={Link} to="/settings/comments">Change it</Button>}><b>Automatic publishing is off,</b> so every comment waits for you.</Notice>}
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', justifyContent: 'space-between' }}><Tabs label="Comments by state" value={status} all={STATES} set={(v) => q.set({ status: v })} /><SearchBox label="Search comments" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {thread && <Hint sx={{ mb: 1.5 }}>Only comments on one page. <A to="/comments?status=any">Show all</A></Hint>}
      {error && <Trouble text={error} retry={reload} />}
      {!data ? !error && <Bones /> : !data.comments.length ? <Card><Empty>{search ? 'No comment matches.' : status === 'held' ? 'Nothing is waiting for you.' : 'No comments here yet.'}</Empty></Card>
        : <Stack component="ul" spacing={1.5} sx={{ listStyle: 'none', p: 0, m: 0, opacity: loading ? .6 : 1 }}>{data.comments.map((c: any) => <One key={c.id} c={c} ai={ai} reload={reload} />)}</Stack>}
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
    </>
  );
}
function One({ c, ai, reload }: { c: any; ai: boolean; reload(): Promise<void> }) {
  const [open, setOpen] = useState(false), team = c.by === 'team', set = (status: string, done: string) => ({ action: 'moderate_comment', input: { id: c.id, status }, done, then: reload, size: 'small' as const });
  return (
    <li><Card>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap' }}><Typography sx={{ fontWeight: 800 }}>{c.name}</Typography>{team && <State is="featured" text="You" />}<State is={c.status} /><Hint>{when(c.createdAt)}{c.page && <> on <A to={c.page.url}>{c.page.title}</A></>}</Hint></Stack>
      {c.answers && <Hint sx={{ borderLeft: `4px solid ${EDGE}`, pl: 1.5, my: 1 }}>Answer to: {c.answers}</Hint>}
      <Typography sx={{ my: 1.25, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', fontSize: '1.05rem' }}>{c.body}</Typography>
      <Hint sx={{ mb: 1.5 }}><b>{BY[c.check.by]}{c.check.by === 'person' ? '' : `: ${c.check.label}`}.</b> {c.check.by === 'person' ? '' : c.check.reason}</Hint>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {c.status !== 'published' && <DoButton {...set('published', 'Published')} variant="contained">Publish</DoButton>}{c.status !== 'rejected' && !team && <DoButton {...set('rejected', 'Rejected')}>Reject</DoButton>}
        {c.status === 'held' && ai && <DoButton size="small" action="recheck_comment" input={{ id: c.id }} done={(r) => `The check says: ${r.check.label.replace('_', ' ')}`} then={reload}>Check with AI again</DoButton>}
        {c.status === 'published' && !team && <Button size="small" onClick={() => setOpen(!open)} aria-expanded={open}>Answer</Button>}
        <DoButton size="small" color="error" action="delete_comment" input={{ id: c.id }} done="Deleted" then={reload} ask={{ title: 'Delete this comment forever?', text: 'Its answers are deleted too.', yes: 'Delete', danger: true }}>Delete</DoButton>
      </Stack>
      <Collapse in={open} unmountOnExit><Box sx={{ pt: 2 }}><Form fresh rules={reply} values={{ body: '' }} button="Post answer" done="Your answer is live" save={async (v) => { await act('reply_to_comment', { id: c.id, ...v }); setOpen(false); await reload(); }}><Text name="body" label={`Your answer to ${c.name}`} rows={3} hint="It appears with the MD badge." /></Form></Box></Collapse>
    </Card></li>
  );
}
const SORT = [['likes', 'Most likes'], ['comments', 'Most comments'], ['shares', 'Most shares'], ['newest', 'Newest']] as const;
function Likes() {
  const q = useQuery(), sort = q.oneOf('sort', SORT.map((s) => s[0]), 'likes'), { data, error, loading, reload } = useData('list_engagement', { sort, page: q.page, pageSize: 30 });
  return (
    <>
      {error && <Trouble text={error} retry={reload} />}
      {data && <Nums><Num n={data.totals.likes} name="likes" /><Num n={data.totals.comments} name="comments" /><Num n={data.totals.shares} name="shares" /></Nums>}
      <Box sx={{ mb: 2 }}><Tabs label="Sort by" value={sort} all={SORT} set={(v) => q.set({ sort: v })} /></Box>
      <Card flush><Rows label="Likes, comments and shares" rows={data?.content} loading={loading} id={(r: any) => r.thread} empty="No posts or videos yet." columns={[
        { head: 'Post or video', cell: (r) => <><A to={`/${r.kind}s/${r.id}`} strong>{r.title}</A><Hint>{r.kind === 'post' ? 'Article and its reel' : 'Video'}</Hint></> }, { head: 'Likes', cell: (r) => r.likes }, { head: 'Comments', cell: (r) => (r.comments ? <A to={`/comments?thread=${r.thread}`} label={`${r.comments} comments on ${r.title}`}>{r.comments}</A> : 0) }, { head: 'Shares', cell: (r) => r.shares }, { head: 'Date', wide: true, cell: (r) => <Hint>{when(r.at)}</Hint> }, { head: 'Page', hideHead: true, wide: true, cell: (r) => <A to={r.url} label={`Open ${r.title}`}>Open</A> },
      ]} /></Card>
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
    </>
  );
}
