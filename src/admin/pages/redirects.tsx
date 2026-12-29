import Box from '@mui/material/Box';
import * as y from 'yup';
import { act, useData } from '../api';
import { Form, Text } from '../fields';
import { path } from '../rules';
import { Card, DoButton, Page, Rows, Trouble } from '../ui';

const rules = y.object({ from: path(), to: y.string().trim().default('').required('Write the new address.').matches(/^(\/(?!\/)\S*|https?:\/\/\S+)$/, 'Start with / for a page here, or paste a whole address.').notOneOf([y.ref('from')], 'Both are the same.') });
export default function Redirects() {
  const { data, error, loading, reload } = useData<any[]>('list_redirects');
  return (
    <Page title="Redirects" intro="Send visitors from an old address to a new one. They are made for you when you rename a live post.">
      {error && <Trouble text={error} retry={reload} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 380px' }, gap: 2.5, alignItems: 'start' }}>
        <Card flush><Rows label="Redirects" rows={data} loading={loading} id={(r: any) => r.from} empty="No redirects yet." columns={[
          { head: 'Old address', cell: (r) => <Box sx={{ overflowWrap: 'anywhere', fontWeight: 700 }}>{r.from}</Box> }, { head: 'Goes to', cell: (r) => <Box sx={{ overflowWrap: 'anywhere' }}>{r.to}</Box> },
          { head: 'Actions', hideHead: true, width: 1, cell: (r) => <DoButton size="small" color="error" action="delete_redirect" input={{ from: r.from }} aria-label={`Delete the redirect from ${r.from}`} done="Deleted" then={reload} ask={{ title: 'Delete this redirect?', text: `Links to ${r.from} will show "not found".`, yes: 'Delete', danger: true }}>Delete</DoButton> },
        ]} /></Card>
        <Card title="Add a redirect"><Form fresh rules={rules} values={{ from: '', to: '' }} button="Add redirect" done="Redirect added" save={async (v) => { await act('save_redirect', v); await reload(); }}><Text name="from" label="Old address" placeholder="/old-page" needed /><Text name="to" label="New address" placeholder="/blog/new-page" needed /></Form></Card>
      </Box>
    </Page>
  );
}
