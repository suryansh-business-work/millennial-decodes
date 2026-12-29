import Download from '@mui/icons-material/Download';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Tab from '@mui/material/Tab';
import MuiTabs from '@mui/material/Tabs';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import * as y from 'yup';
import { REASONS, type Reason } from '@/lib/address';
import { act, useData, when } from '../api';
import { boot } from '../boot';
import { Choice, Form, Hour, Num as NumField, Text, Toggle } from '../fields';
import { email, number } from '../rules';
import { EDGE } from '../theme';
import { A, Bones, Card, DoButton, Hint, Notice, Page, Pager, Rows, SearchBox, State, Trouble, useQuery } from '../ui';
import { Num, Nums } from './dashboard';
import { Tabs } from './posts';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], clock = (h: number) => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
export const MAILS: Record<string, string> = { confirm: 'Confirm address', welcome: 'Welcome', new_post: 'New post', weekly: 'Weekly', test: 'Test', report: 'Report' }, FROM: Record<string, string> = { home: 'Home page', footer: 'Footer', article: 'Article', admin: 'Added by you' };
const TABS = ['people', 'mails', 'settings'] as const;

export default function Newsletter() {
  const q = useQuery(), tab = q.oneOf('tab', TABS, 'people'), { data: n, error, reload } = useData('get_newsletter_stats'), settings = useData('get_settings'), s = settings.data?.newsletter;
  return (
    <Page title="Newsletter" intro={s && `${s.newPosts ? 'New posts go out by themselves.' : 'New posts are not mailed.'} ${s.weekly ? `Weekly mail: ${DAYS[s.weekday]}, ${clock(s.hour)} India time.` : 'The weekly mail is off.'}`}
      actions={<><Button component={Link} to="/settings/emails">Email templates</Button>{n && s && <DoButton action="send_weekly_now" disabled={!n.connected || !n.wantWeekly} done="On its way" then={async () => { await reload(); q.set({ tab: 'mails' }); }} ask={{ title: 'Send the weekly mail now?', text: `${s.weeklyCount} random posts go to ${n.wantWeekly} ${n.wantWeekly === 1 ? 'person' : 'people'}. This cannot be undone.`, yes: 'Send it' }}>Send the weekly mail now</DoButton>}</>}>
      {error && <Trouble text={error} retry={reload} />}
      {!n ? !error && <Bones rows={3} /> : <>
        {!n.connected && <Notice action={<Button size="small" component={Link} to="/integrations#smtp">Connect your email</Button>}><b>No mailbox is connected.</b> People can sign up, but nothing is sent yet.</Notice>}
        {n.problem && <Notice tone="error" action={<Button size="small" component={Link} to="/integrations#smtp">Check the connection</Button>}><b>Mails are stuck.</b> {n.problem} We try again every five minutes.</Notice>}
        <Nums><Num n={n.active} name="subscribed" to="/newsletter?status=active" /><Num n={n.waiting} name="waiting to confirm" to="/newsletter?status=pending" /><Num n={n.unsubscribed} name="left" to="/newsletter?status=unsubscribed" /><Num n={n.last30Days.sent} name="mails in 30 days" to="/newsletter?tab=mails&status=sent" /><Num n={n.last30Days.queued} name="in the queue" to="/newsletter?tab=mails&status=queued" /><Num n={n.last30Days.failed} name="failed" to="/newsletter?tab=mails&status=failed" hot={n.last30Days.failed > 0} /></Nums>
      </>}
      <MuiTabs value={tab} onChange={(_, v) => q.set({ tab: v === 'people' ? null : v, status: null, q: null, run: null })} aria-label="Newsletter" variant="scrollable" sx={{ mb: 2.5 }}><Tab value="people" label="Subscribers" /><Tab value="mails" label="Sent mails" /><Tab value="settings" label="Settings" /></MuiTabs>
      {tab === 'people' && <People stats={n} confirm={s?.confirm} refresh={reload} />}{tab === 'mails' && <Mails runs={n?.newsletters} />}{tab === 'settings' && (s ? <Setup s={s} reload={settings.reload} /> : <Bones />)}
    </Page>
  );
}

const GROUPS = [['any', 'All'], ['active', 'Subscribed'], ['pending', 'Waiting to confirm'], ['unsubscribed', 'Left'], ['bounced', 'Address does not work']] as const, one = y.object({ address: email() });
function People({ stats, confirm, refresh }: { stats: any; confirm?: boolean; refresh(): Promise<void> }) {
  const q = useQuery(), status = q.oneOf('status', GROUPS.map((g) => g[0]), 'any'), search = q.get('q'), { data, error, loading, reload } = useData('list_subscribers', { status, page: q.page, pageSize: 50, ...(search ? { search } : {}) }), again = async () => { await Promise.all([reload(), refresh()]); };
  return (
    <>
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}><Tabs label="Subscribers by state" value={status} all={GROUPS} set={(v) => q.set({ status: v === 'any' ? null : v })} /><Box sx={{ flex: 1 }} /><SearchBox label="Search addresses" value={search} onChange={(v) => q.set({ q: v })} /><Button component="a" href={`${boot.base}/subscribers.csv`} download startIcon={<Download />}>Download list</Button></Stack>
      {error && <Trouble text={error} retry={reload} />}
      <Card flush><Rows label="Subscribers" rows={data?.people} loading={loading} id={(p: any) => p.id} empty={search || status !== 'any' ? 'Nobody matches.' : 'No subscribers yet. The sign-up form is on the home page and at the bottom of every page.'} columns={[
        { head: 'Address', cell: (p) => <Box sx={{ overflowWrap: 'anywhere' }}><A strong to={`/newsletter?tab=mails&q=${encodeURIComponent(p.email)}`} label={`Mails to ${p.email}`}>{p.email}</A></Box> }, { head: 'State', cell: (p) => <State is={p.status} /> },
        { head: 'Wants', wide: true, cell: (p) => (p.status === 'active' ? [p.prefs.newPosts && 'New posts', p.prefs.weekly && 'Weekly'].filter(Boolean).join(', ') || 'Nothing' : '') }, { head: 'Signed up', wide: true, cell: (p) => <Hint>{when(p.createdAt)}<br />{FROM[p.source]}</Hint> },
        { head: 'Why they left', wide: true, cell: (p) => <>{p.reason && REASONS[p.reason as Reason]}{(p.note || p.leftAt) && <Hint>{p.note}{p.note && p.leftAt && <br />}{when(p.leftAt)}</Hint>}</> },
        { head: 'Actions', hideHead: true, width: 1, cell: (p) => <Stack direction="row" sx={{ gap: 1 }}>{p.status === 'pending' && <DoButton size="small" action="resend_confirmation" input={{ id: p.id }} done="Reminder sent" then={again}>Remind</DoButton>}<DoButton size="small" color="error" action="remove_subscriber" input={{ id: p.id }} aria-label={`Delete ${p.email}`} done="Deleted" then={again} ask={{ title: 'Delete this subscriber?', text: <><b>{p.email}</b> leaves the list forever.</>, yes: 'Delete', danger: true }}>Delete</DoButton></Stack> },
      ]} /></Card>
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mt: 3, alignItems: 'start' }}>
        <Card title="Add someone"><Form fresh rules={one} values={{ address: '' }} button="Add" done={confirm ? 'They get a mail to confirm' : 'Added'} save={async (v) => { await act('add_subscriber', v); await again(); }}><Text name="address" label="Email address" type="email" hint={`Only people who asked you for it.${confirm ? ' They confirm by mail first.' : ''}`} needed /></Form></Card>
        <Card title="Why people leave">{stats?.reasons.length ? <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, '& li': { display: 'flex', justifyContent: 'space-between', py: 1, borderBottom: `1px solid ${EDGE}` } }}>{stats.reasons.map((r: any) => <li key={r.reason}><span>{REASONS[r.reason as Reason]}</span><b>{r.people}</b></li>)}</Box> : <Hint>Nobody has given a reason yet.</Hint>}</Card>
      </Box>
    </>
  );
}

const RESULTS = [['any', 'All'], ['sent', 'Sent'], ['queued', 'In the queue'], ['failed', 'Failed'], ['skipped', 'Not sent']] as const;
function Mails({ runs }: { runs?: any[] }) {
  const q = useQuery(), status = q.oneOf('status', RESULTS.map((g) => g[0]), 'any'), search = q.get('q'), run = q.get('run'), { data, error, loading, reload } = useData('list_deliveries', { status, page: q.page, pageSize: 50, ...(search ? { search } : {}), ...(run ? { run } : {}) });
  return (
    <>
      <Card flush title="Newsletters" sx={{ mb: 3 }}><Rows label="Newsletters" rows={runs} id={(r: any) => r.id} empty="No newsletter has gone out yet." columns={[
        { head: 'Subject', cell: (r) => <A strong to={`/newsletter?tab=mails&run=${encodeURIComponent(r.id)}`}>{r.subject}</A> }, { head: 'Kind', wide: true, cell: (r) => <>{MAILS[r.kind]}<Hint>{r.by === 'automatic' ? 'Automatic' : `By ${r.by}`}</Hint></> }, { head: 'Started', wide: true, cell: (r) => <Hint>{when(r.at)}</Hint> }, { head: 'Sent', cell: (r) => `${r.sent} of ${r.total - r.skipped}` }, { head: 'Failed', cell: (r) => r.failed }, { head: 'Left', cell: (r) => r.left },
      ]} /></Card>
      <Typography variant="h2" sx={{ mb: 1.5 }}>Every mail</Typography>
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}><Tabs label="Mails by result" value={status} all={RESULTS} set={(v) => q.set({ status: v === 'any' ? null : v })} />{run && <Button size="small" onClick={() => q.set({ run: null })}>Show every newsletter</Button>}<Box sx={{ flex: 1 }} /><SearchBox label="Search addresses" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {error && <Trouble text={error} retry={reload} />}
      <Card flush><Rows label="Mail log" rows={data?.mails} loading={loading} id={(m: any) => m.id} empty="No mails here." columns={[
        { head: 'When', wide: true, cell: (m) => <Hint>{when(m.at)}</Hint> }, { head: 'To', cell: (m) => <Box sx={{ overflowWrap: 'anywhere' }}>{m.email}</Box> }, { head: 'Mail', cell: (m) => <>{m.subject}<Hint>{MAILS[m.kind]}</Hint></> }, { head: 'Result', cell: (m) => <><State is={m.status} />{m.error && m.status !== 'sent' && <Hint>{m.error}</Hint>}</> },
        { head: 'Actions', hideHead: true, width: 1, cell: (m) => m.canRetry && <DoButton size="small" action="send_mail_again" input={{ id: m.id }} done="Back in the queue" then={reload}>Send again</DoButton> },
      ]} /></Card>
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
    </>
  );
}

const setup = y.object({ enabled: y.boolean().required(), confirm: y.boolean().required(), newPosts: y.boolean().required(), delayMinutes: number(0, 1440), weekly: y.boolean().required(), weekday: number(0, 6), hour: number(0, 23), weeklyCount: number(1, 6), perMinute: number(1, 120), perDay: number(10, 100_000) });
function Setup({ s, reload }: { s: any; reload(): Promise<void> }) {
  const { footer: _footer, ...rest } = s, values = Object.fromEntries(Object.keys(setup.fields).map((k) => [k, rest[k]])) as y.InferType<typeof setup>;
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 400px' }, gap: 2.5, alignItems: 'start' }}>
      <Card title="What goes out"><Form rules={setup} values={values} save={async (v) => { await act('update_settings', { newsletter: v }); await reload(); }}>{(form) => { const [newPosts, weekly] = form.watch(['newPosts', 'weekly']); return <>
        <Toggle name="enabled" label="Show the sign-up forms" hint="On the home page and at the bottom of every page." /><Toggle name="confirm" label="Ask people to confirm their address" hint="Keep this on. It stops strangers from signing up others, and keeps you out of spam folders." />
        <Toggle name="newPosts" label="Mail every new post" hint="You can switch it off for one post in the post editor." /><NumField name="delayMinutes" label="Minutes to wait before mailing a new post" min={0} max={1440} disabled={!newPosts} hint="After it goes live. Time to fix a typo." />
        <Toggle name="weekly" label="Send a weekly mail with random posts" hint="Posts that were not in a recent weekly mail are picked first." />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><Choice number name="weekday" label="Day" options={DAYS.map((d, i) => [i, d])} disabled={!weekly} /><Hour name="hour" label="Time in India" disabled={!weekly} /><NumField name="weeklyCount" label="Posts in it" min={1} max={6} disabled={!weekly} /></Stack>
        <Typography variant="h3" component="h3">Speed</Typography><Hint>Mail providers block accounts that send too much. Gmail allows about 500 a day. Look up the limit of yours.</Hint>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><NumField name="perMinute" label="Mails per minute" min={1} max={120} /><NumField name="perDay" label="Mails per day" min={10} max={100_000} /></Stack></>; }}</Form></Card>
      <Card title="How the mails look"><Hint sx={{ mb: 1.5 }}>Change the words of every mail, see how it looks, and send yourself a test.</Hint><Button component={Link} to="/settings/emails" variant="contained">Open email templates</Button></Card>
    </Box>
  );
}
