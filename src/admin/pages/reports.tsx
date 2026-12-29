import Flag from '@mui/icons-material/Flag';
import Gavel from '@mui/icons-material/Gavel';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import { Link } from 'react-router';
import * as y from 'yup';
import { REPORT_REASONS, REPORT_ROLES } from '@/lib/address';
import { act, useData, when } from '../api';
import { boot } from '../boot';
import { Form, Text } from '../fields';
import { text } from '../rules';
import { EDGE, P, Y } from '../theme';
import { A, Bones, Card, DoButton, Empty, Hint, Page, Pager, SearchBox, State, Trouble, useQuery } from '../ui';
import { Tabs } from './posts';

const STATES = [['open', 'To decide'], ['taken_down', 'Taken down'], ['kept', 'Kept live'], ['any', 'All']] as const, KINDS = [['any', 'Everything'], ['report', 'Reports'], ['takedown', 'Take-down requests']] as const, rules = y.object({ note: text(500) });
const WHAT: Record<string, string> = { post: 'Article', video: 'Video', comment: 'Comment', page: 'Page' };
type Deciding = { r: any; decision: 'take_down' | 'keep' } | null;

export default function Reports() {
  const q = useQuery(), one = q.get('id'), status = q.oneOf('status', STATES.map((s) => s[0]), 'open'), kind = q.oneOf('kind', KINDS.map((s) => s[0]), 'any'), search = q.get('q'), [deciding, setDeciding] = useState<Deciding>(null);
  const list = useData(one ? null : 'list_reports', { status, kind, page: q.page, pageSize: 20, ...(search ? { search } : {}) }), single = useData(one ? 'get_report' : null, { id: one }), { error, loading } = one ? single : list, reload = one ? single.reload : list.reload, rows: any[] | undefined = one ? single.data && [single.data] : list.data?.reports;
  const after = async (v: { note: string }) => { await act('decide_report', { id: deciding!.r.id, decision: deciding!.decision, note: v.note }); setDeciding(null); await reload(); };
  return (
    <Page title="Reports" intro="What visitors reported, and requests to take content down. Nothing goes offline by itself: you decide." actions={<><Button component="a" href={`${boot.site}/report`} target="_blank" rel="noopener">Report form</Button><Button component="a" href={`${boot.site}/takedown`} target="_blank" rel="noopener">Take-down form</Button></>}>
      {one ? <Hint sx={{ mb: 2 }}>One report. <A to="/reports">See all reports</A></Hint>
        : <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}><Tabs label="Reports by state" value={status} all={STATES} set={(v) => q.set({ status: v })} /><Tabs label="Kind of report" value={kind} all={KINDS} set={(v) => q.set({ kind: v === 'any' ? null : v })} /><Box sx={{ flex: 1 }} /><SearchBox label="Search reports" value={search} onChange={(v) => q.set({ q: v })} /></Stack>}
      {error && <Trouble text={error} retry={reload} />}
      {!rows ? !error && <Bones /> : !rows.length ? <Card><Empty>{search ? 'No report matches.' : status === 'open' ? 'Nothing to decide. New reports show up here, in Slack and in your mailbox.' : 'No reports here yet.'}</Empty></Card>
        : <Stack component="ul" spacing={2} sx={{ listStyle: 'none', p: 0, m: 0, opacity: loading ? .6 : 1 }}>{rows.map((r) => <li key={r.id}><Report r={r} decide={(decision) => setDeciding({ r, decision })} reload={one ? async () => q.set({ id: null }) : reload} /></li>)}</Stack>}
      {!one && list.data && <Pager page={q.page} pages={list.data.pages} total={list.data.total} set={q.set} />}
      <Dialog open={!!deciding} onClose={() => setDeciding(null)} maxWidth="xs" fullWidth aria-labelledby="decide-title">{deciding && <><DialogTitle id="decide-title">{deciding.decision === 'take_down' ? 'Take it down?' : deciding.r.canComeBack ? 'Bring it back?' : 'Keep it live?'}</DialogTitle><DialogContent>
        <Typography sx={{ mb: 2 }}>{deciding.decision === 'keep' ? (deciding.r.canComeBack ? 'What this report took down goes live again.' : 'Nothing changes on the site. The report leaves the list of open ones.') : { post: 'The article goes back to draft, with the videos that only it shows. You can bring it back later.', video: 'The video goes back to draft. You can bring it back later.', comment: 'The comment disappears from the page. You can bring it back later.', page: 'This page is not a post, video or comment, so it cannot be switched off here. The report is only marked. Change the page yourself.' }[deciding.r.target.kind as 'post']}</Typography>
        <Form fresh rules={rules} values={{ note: deciding.r.note ?? '' }} button={deciding.decision === 'take_down' ? 'Take it down' : deciding.r.canComeBack ? 'Bring it back' : 'Keep it live'} done={deciding.decision === 'take_down' ? 'Taken down' : 'Decided'} save={after} more={<Button onClick={() => setDeciding(null)}>Cancel</Button>}><Text name="note" label="Your reason" rows={2} hint="Only you see it. Useful when someone asks later." /></Form></DialogContent></>}</Dialog>
    </Page>
  );
}
function Report({ r, decide, reload }: { r: any; decide(d: 'take_down' | 'keep'): void; reload(): Promise<unknown> }) {
  const formal = r.kind === 'takedown', edit = r.target.kind === 'post' ? `/posts/${r.target.id}` : r.target.kind === 'video' ? `/videos/${r.target.id}` : r.target.kind === 'comment' ? `/comments?status=any&q=${encodeURIComponent((r.target.quote ?? '').slice(0, 60))}` : null;
  return (
    <Card sx={{ borderLeft: `10px solid ${r.status === 'open' ? (formal ? P : Y) : EDGE}` }}>
      <Stack direction="row" sx={{ gap: 1, alignItems: 'center', flexWrap: 'wrap', mb: 1 }}>{formal ? <Gavel fontSize="small" aria-hidden /> : <Flag fontSize="small" aria-hidden />}<Typography variant="h2" sx={{ fontSize: '1.1rem' }}>{formal ? 'Take-down request' : REPORT_REASONS[r.reason as 'other']}</Typography><State is={r.status} /><Hint>{when(r.createdAt)}</Hint></Stack>
      <Typography><b>{WHAT[r.target.kind]}:</b> <A to={r.target.url}>{r.target.title}</A> {!r.target.live && <State is="draft" text="Offline now" />}</Typography>
      {r.target.quote && <Box component="blockquote" sx={{ borderLeft: `4px solid ${EDGE}`, m: 0, my: 1, pl: 1.5, overflowWrap: 'anywhere' }}>{r.target.quote}</Box>}
      {formal && <Box component="dl" sx={{ m: 0, mt: 1, '& dt': { fontWeight: 800, fontSize: '.88rem' }, '& dd': { m: 0, mb: 1, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' } }}><dt>Who asks</dt><dd>{REPORT_ROLES[r.role as 'owner']}</dd><dt>The original</dt><dd>{r.work}</dd></Box>}
      <Typography sx={{ my: 1.25, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#FBFAF5', border: `1px solid ${EDGE}`, borderRadius: 3, p: 1.5 }}>{r.details}</Typography>
      <Hint sx={{ mb: 1.5 }}>{r.name || r.email ? <>From {[r.name, r.email].filter(Boolean).join(', ')}{r.email && <>. <a href={`mailto:${r.email}?subject=${encodeURIComponent(`Your ${formal ? 'request' : 'report'} about ${r.target.title}`)}`}>Answer by mail</a></>}</> : 'Sent without a name.'}{r.decidedAt && <><br />Decided {when(r.decidedAt)} by {r.decidedBy}{r.note && `: ${r.note}`}</>}</Hint>
      <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
        {r.status !== 'taken_down' && <Button size="small" color="error" onClick={() => decide('take_down')}>Take it down</Button>}{r.status === 'open' && <Button size="small" variant="contained" onClick={() => decide('keep')}>Keep it live</Button>}{r.status === 'taken_down' && <Button size="small" variant="contained" onClick={() => decide('keep')}>{r.canComeBack ? 'Bring it back' : 'Mark as kept'}</Button>}
        {edit && <Button size="small" variant="text" component={Link} to={edit}>Open in the panel</Button>}<Box sx={{ flex: 1 }} />
        <DoButton size="small" variant="text" action="delete_report" input={{ id: r.id }} done="Removed from the log" then={reload} ask={{ title: 'Delete this report?', text: 'It leaves the log for good. The content stays as it is.', yes: 'Delete', danger: true }}>Delete from the log</DoButton>
      </Stack>
    </Card>
  );
}
