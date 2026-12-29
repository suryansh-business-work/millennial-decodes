import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { useNavigate, useParams } from 'react-router';
import * as y from 'yup';
import { act, useData } from '../api';
import { Form, Text } from '../fields';
import { Clicks, Credit, LinkStats, PERIODS, Period } from '../linkstats';
import { slug, text } from '../rules';
import { A, Bones, Card, DoButton, Hint, Page, Pager, Trouble, useQuery } from '../ui';
import { Copy, short } from './links';

const rules = y.object({ code: slug(true), label: text(80, 2, 'The label') });

export default function Link() {
  const { id = '' } = useParams(), go = useNavigate(), q = useQuery(), days = q.oneOf('days', PERIODS.map((p) => p[0]), '30');
  const stats = useData('get_link_stats', { link: id, days: Number(days) }), clicks = useData('list_link_clicks', { link: id, days: Number(days), page: q.page, pageSize: 25 });
  const s = stats.data, l = s?.link, error = stats.error ?? clicks.error;
  if (!l) return error ? <Page title="Short link"><Trouble text={error} /></Page> : <Bones rows={8} />;
  return (
    <Page title="Short link" tab={l.code} intro={<><A to="/links">All links</A> · <A to={`/posts/${l.postId}`}>The article</A></>} actions={<Period value={days} set={(v) => q.set({ days: v === '30' ? null : v })} />}>
      {error && <Trouble text={error} retry={() => { void stats.reload(); void clicks.reload(); }} />}
      <Card sx={{ mb: 2.5 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: 1, flexWrap: 'wrap' }}><Box component="code" sx={{ fontSize: '1.15rem', fontWeight: 800, overflowWrap: 'anywhere' }}>{short(l.url)}</Box><Copy url={l.url} /></Stack>
        <Hint sx={{ mt: .5 }}>To count a place apart without a new link, add <code>?s=name</code>, for example <code>{short(l.url)}?s=bio</code>.{l.oldCodes.length > 0 && ` Older links that still work: ${l.oldCodes.map((c: string) => `/post/${c}`).join(', ')}.`}</Hint>
      </Card>
      <LinkStats stats={s} />
      <Card title="Single clicks" flush sx={{ mb: 2.5 }}><Clicks data={clicks.data} /></Card>
      {clicks.data && <Pager page={q.page} pages={clicks.data.pages} total={clicks.data.total} set={q.set} />}
      <Card title="Change the link" sx={{ maxWidth: 520, mt: 2.5 }}>
        <Form rules={rules} values={{ code: l.code, label: l.label }} done="Saved. The old link works too." save={async (v) => { await act('update_link', { link: l.id, ...v }); await stats.reload(); }}>
          <Text name="code" label="Link" prefix="/post/" needed /><Text name="label" label="What it is for" needed />
        </Form>
        {!l.main && <Box sx={{ mt: 2 }}><DoButton size="small" color="error" action="delete_link" input={{ link: l.id }} done="Deleted" then={() => go('/links')} ask={{ title: 'Delete this link?', text: 'It stops working, and its clicks are gone for good.', yes: 'Delete', danger: true }}>Delete this link</DoButton></Box>}
      </Card>
      <Credit />
    </Page>
  );
}
