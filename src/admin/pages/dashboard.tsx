import CheckCircle from '@mui/icons-material/CheckCircle';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Children, type ReactNode } from 'react';
import { Link } from 'react-router';
import { useData, when } from '../api';
import { StorageMeter } from '../media';
import { langName } from '../names';
import { EDGE, I, P, Y } from '../theme';
import { A, Bones, Card, Empty, Hint, Page, State, Trouble } from '../ui';

export function Num({ n, name, to, hot }: { n: number; name: string; to?: string; hot?: boolean }) {
  const look = { display: 'block', border: `2px solid ${I}`, borderRadius: 4, p: 2, background: hot ? P : '#fff', color: I, textDecoration: 'none', transition: 'transform .12s, box-shadow .12s, background .12s' }, inside = <><Box component="b" sx={{ display: 'block', font: "400 1.9rem/1 'Titan One'" }}>{n.toLocaleString('en-IN')}</Box><Box component="span" sx={{ fontWeight: 600, fontSize: '.92rem' }}>{name}</Box></>;
  return to ? <Box component={Link} to={to} sx={{ ...look, '&:hover': { background: hot ? P : Y, transform: 'translate(-1px,-1px)', boxShadow: `3px 3px 0 ${I}` } }}>{inside}</Box> : <Box sx={look}>{inside}</Box>;
}
/** Full rows, whatever the number: 8 are two rows of 4, 6 are one row of 6 or two of 3. */
export const Nums = ({ children }: { children: ReactNode }) => { const n = Children.count(children), row = n > 6 ? 4 : n; return <Box sx={{ display: 'grid', gridTemplateColumns: { xs: `repeat(${n === 3 ? 3 : 2}, 1fr)`, sm: `repeat(${n === 6 ? 3 : row}, 1fr)`, lg: `repeat(${row}, 1fr)` }, gap: 1.5, mb: 3 }}>{children}</Box>; };
const Lines = ({ children }: { children: ReactNode }) => <Box component="ul" sx={{ listStyle: 'none', p: 0, m: 0, '& > li': { display: 'flex', gap: 1.5, alignItems: 'center', justifyContent: 'space-between', py: 1.1, borderTop: `1px solid ${EDGE}` }, '& > li:first-of-type': { borderTop: 0, pt: 0 } }}>{children}</Box>;

export default function Dashboard() {
  const { data: o, error, reload } = useData('get_overview'), { data: todo } = useData<{ title: string; to: string }[]>('get_setup'), { data: log } = useData<any[]>('list_activity', { pageSize: 7 }), { data: n } = useData('get_newsletter_stats'), c = o?.counts;
  return (
    <Page title="Dashboard" actions={<><Button component={Link} to="/videos">Upload a video</Button><Button component={Link} to="/posts/new" variant="contained">Write a post</Button></>}>
      {error && <Trouble text={error} retry={reload} />}
      {!c ? !error && <Bones /> : <>
        <Nums>
          <Num n={c.live} name="live posts" to="/posts?state=live" /><Num n={c.drafts} name="drafts" to="/posts?state=draft" /><Num n={c.scheduled} name="scheduled" to="/posts?state=scheduled" /><Num n={c.videos} name="videos" to="/videos" />
          <Num n={c.commentsWaiting} name="comments waiting" to="/comments" hot={c.commentsWaiting > 0} /><Num n={c.reportsOpen} name="reports to decide" to="/reports" hot={c.reportsOpen > 0} /><Num n={c.likes} name="likes" to="/comments?tab=likes" /><Num n={n?.active ?? 0} name="subscribers" to="/newsletter" />
        </Nums>
        <Box sx={{ columnCount: { xs: 1, md: 2 }, columnGap: 2.5, '& > *': { breakInside: 'avoid', mb: 2.5 } }}>
          {!!todo?.length && <Card title="Finish the setup" hint={`${todo.length} left`}><Lines>{todo.map((t) => <li key={t.title}><A to={t.to}>{t.title}</A></li>)}</Lines></Card>}
          <Card title="Recently edited">{o.recentlyUpdated.length ? <Lines>{o.recentlyUpdated.map((p: any) => <li key={p.id}><A to={`/posts/${p.id}`} strong>{p.title}</A><State is={p.state} /></li>)}</Lines> : <Hint>No posts yet. Write the first one.</Hint>}</Card>
          <StorageMeter />
          <Card title="Posts that still miss social links">{o.missingSocialLinks.length ? <Lines>{o.missingSocialLinks.slice(0, 6).map((p: any) => <li key={p.id}><Box><A to={`/posts/${p.id}#social`} strong>{p.title}</A><Hint>No link for {p.missing.map((m: string) => ({ instagram: 'Instagram', facebook: 'Facebook', linkedin: 'LinkedIn', youtube: 'YouTube' })[m]).join(', ')}</Hint></Box></li>)}</Lines> : <AllGood>Every live post has all four links.</AllGood>}</Card>
          <Card title="Videos in one language only">{o.videosInOneLanguage.length ? <Lines>{o.videosInOneLanguage.slice(0, 8).map((v: any) => <li key={v.id}><Box><A to={`/videos/${v.id}#languages`} strong>{v.title}</A><Hint>Only in {langName(v.language)}. Add the other one.</Hint></Box></li>)}</Lines> : <AllGood>Every video has both languages.</AllGood>}</Card>
          <Card title="Latest activity" action={<A to="/activity">See all</A>}>{log?.length ? <Lines>{log.map((l) => <li key={l._id}><Box sx={{ minWidth: 0 }}><Typography sx={{ fontWeight: 700, fontSize: '.95rem', '&::first-letter': { textTransform: 'uppercase' } }}>{l.action.replaceAll('_', ' ')}{!l.ok && ' (failed)'}</Typography><Hint sx={{ overflowWrap: 'anywhere' }}>{l.summary}</Hint></Box><Hint sx={{ textAlign: 'right', flex: 'none' }}>{l.actor}<br />{when(l.at)}</Hint></li>)}</Lines> : <Empty>Nothing yet.</Empty>}</Card>
        </Box>
      </>}
    </Page>
  );
}
const AllGood = ({ children }: { children: ReactNode }) => <Stack direction="row" sx={{ gap: 1, alignItems: 'center' }}><CheckCircle color="success" fontSize="small" /><Typography>{children}</Typography></Stack>;
