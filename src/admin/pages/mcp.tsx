import ContentCopy from '@mui/icons-material/ContentCopy';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useState } from 'react';
import * as y from 'yup';
import { auth, useData, when } from '../api';
import { Form, Text } from '../fields';
import { text } from '../rules';
import { EDGE, SOFT } from '../theme';
import { Bones, Card, DoButton, Empty, Fold, Hint, Page, Trouble, copy, useFeedback } from '../ui';

const rules = y.object({ name: text(60, 1, 'The name') });
function Copy({ value, label }: { value: string; label: string }) {
  const { toast } = useFeedback();
  return <Stack direction="row" sx={{ gap: 1, alignItems: 'stretch' }}><Box component="code" tabIndex={0} aria-label={label} sx={{ flex: 1, minWidth: 0, overflowX: 'auto', whiteSpace: 'nowrap', background: SOFT, border: `1px solid ${EDGE}`, borderRadius: 2.5, px: 1.5, py: 1.1 }}>{value}</Box><Button startIcon={<ContentCopy />} onClick={() => void copy(value, toast)}>Copy</Button></Stack>;
}
const Line = ({ name, note, children }: { name: string; note: string; children: React.ReactNode }) => <Stack direction="row" sx={{ gap: 1.5, alignItems: 'center', py: 1.25, borderBottom: `1px solid ${EDGE}` }}><Box sx={{ flex: 1, minWidth: 0 }}><Typography sx={{ fontWeight: 800 }}>{name}</Typography><Hint>{note}</Hint></Box>{children}</Stack>;
export default function Mcp() {
  const { data, error, reload } = useData('get_mcp_access'), [token, setToken] = useState('');
  if (!data) return <Page title="MCP connection">{error ? <Trouble text={error} retry={reload} /> : <Bones />}</Page>;
  const command = `claude mcp add --transport http millennial-decodes ${data.address}`;
  return (
    <Page title="MCP connection" intro="Let Claude or another app run the blog for you: write, upload, publish, answer comments and more.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'repeat(2, minmax(0, 1fr))' }, gap: 2.5, mb: 2.5, alignItems: 'start' }}>
        <Card title="Claude app and claude.ai"><Box component="ol" sx={{ m: 0, mb: 2, pl: 2.5 }}><li>Open Settings, then Connectors, then Add custom connector.</li><li>Paste this address.</li><li>Sign in here and choose Allow.</li></Box><Copy value={data.address} label="MCP address" /></Card>
        <Card title="Claude Code"><Typography sx={{ mb: 2 }}>Run this, then use /mcp to sign in.</Typography><Copy value={command} label="Command" /></Card>
        <Card title="Tokens for other tools" hint={'For n8n, scripts and clients that cannot sign in. Send it as the header "Authorization: Bearer ...". A token has full access.'}>
          {token && <Alert severity="success" onClose={() => setToken('')} sx={{ mb: 2, background: '#D3F3DA', '& .MuiAlert-message': { flex: 1, minWidth: 0 } }}><Typography sx={{ fontWeight: 800, mb: 1 }}>Copy the token now. It is shown only once.</Typography><Copy value={token} label="New token" /></Alert>}
          {data.tokens.map((t: any) => <Line key={t.id} name={t.name} note={`Ends in ${t.hint}, ${t.lastUsedAt ? `last used ${when(t.lastUsedAt)}` : 'never used'}`}><DoButton size="small" color="error" action={() => auth('revoke', { id: t.id })} aria-label={`Revoke ${t.name}`} done="Token revoked" then={reload} ask={{ title: `Revoke ${t.name}?`, text: 'What uses this token stops working at once.', yes: 'Revoke', danger: true }}>Revoke</DoButton></Line>)}
          <Box sx={{ mt: 2 }}><Form fresh rules={rules} values={{ name: '' }} button="Create token" done="Token created" save={async (v) => { setToken((await auth('token', v)).token); await reload(); }}><Text name="name" label="Name of the token" placeholder="n8n" /></Form></Box>
        </Card>
        <Card title="Connected apps">{data.apps.length ? data.apps.map((a: any) => <Line key={a.grantId} name={a.name} note={`Since ${when(a.since)}${a.lastUsedAt ? `, last used ${when(a.lastUsedAt)}` : ''}`}><DoButton size="small" color="error" action={() => auth('revoke', { grantId: a.grantId })} aria-label={`Disconnect ${a.name}`} done="Disconnected" then={reload} ask={{ title: `Disconnect ${a.name}?`, text: 'It has to ask you again before it can use the blog.', yes: 'Disconnect', danger: true }}>Disconnect</DoButton></Line>) : <Empty>No app is connected yet.</Empty>}</Card>
      </Box>
      <Fold id="tools" lazy title={`All ${data.tools.length} tools`} hint="What a connected app can do"><Box component="dl" sx={{ m: 0, '& dt': { fontWeight: 800, mt: 1.5 }, '& dd': { m: 0, color: 'text.secondary', fontSize: '.92rem' } }}>{data.tools.map((t: any) => <div key={t.name}><dt>{t.title} <code>{t.name}</code></dt><dd>{t.description}</dd></div>)}</Box></Fold>
    </Page>
  );
}
