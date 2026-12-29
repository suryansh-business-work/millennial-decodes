import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import { Link } from 'react-router';
import * as y from 'yup';
import { act, useData } from '../api';
import { Choice, Form } from '../fields';
import { EDGE } from '../theme';
import { Bones, Card, DoButton, Hint, Notice, Page, Trouble } from '../ui';

const OFF = 'off', rules = y.object({ channels: y.object().required() });
export default function Slack() {
  const { data: s, error, reload } = useData('get_slack_alerts'), rooms = useData<{ id: string; name: string; private: boolean }[]>(s?.connected ? 'list_slack_channels' : null), ready = s?.connected && !!rooms.data, missing = s?.alerts.filter((a: any) => !a.channel).length ?? 0;
  const connect = <Button size="small" component={Link} to="/integrations#slack">{s?.connected ? 'Check the connection' : 'Connect Slack'}</Button>;
  // A chosen channel stays in the list, also when Slack no longer shows it.
  const choices = (c: { id: string; name: string } | null): [string, string][] => [[OFF, 'Do not send'], ...(c && !rooms.data?.some((r) => r.id === c.id) ? [[c.id, `#${c.name}`] as [string, string]] : []), ...(rooms.data ?? []).map((r) => [r.id, `${r.private ? 'Private: ' : '#'}${r.name}`] as [string, string])];
  return (
    <Page title="Slack alerts" intro="Choose what you want to hear about, and in which channel. Every message links to the post, comment or log it is about."
      actions={ready && <><DoButton action={rooms.reload} done="Channels read again">Reload channels</DoButton>{missing > 0 && <DoButton variant="contained" action="create_slack_channels" done={(r) => r.message} then={async () => { await Promise.all([reload(), rooms.reload()]); }} ask={{ title: 'Create the channels?', text: `Public channels such as #blog-comments and #blog-reports are made in your workspace, and used for the ${missing} alerts that have no channel yet.`, yes: 'Create them' }}>Create channels for me</DoButton>}</>}>
      {error && <Trouble text={error} retry={reload} />}
      {s && !s.connected && <Notice action={connect}><b>Slack is not connected yet.</b> It takes about two minutes. You create a small app in your own workspace and paste its token.</Notice>}
      {rooms.error && <Notice tone="error" action={connect}><b>Your channels could not be read.</b> {rooms.error}</Notice>}{s?.problem && <Notice tone="error"><b>The last message did not arrive.</b> {s.problem}</Notice>}
      {!s ? !error && <Bones rows={8} /> : <Card><Form rules={rules} values={{ channels: Object.fromEntries(s.alerts.map((a: any) => [a.event, a.channel?.id ?? OFF])) }} save={async (v) => { await act('set_slack_alerts', { channels: Object.fromEntries(Object.entries(v.channels).map(([k, c]) => [k, c === OFF ? '' : c])) }); await reload(); }}>
        <Box>{s.alerts.map((a: any) => <Box key={a.event} role="group" aria-label={a.title} sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) 260px auto' }, gap: { xs: 1.25, md: 2 }, alignItems: 'center', py: 1.75, borderBottom: `1px solid ${EDGE}` }}><Box><Typography sx={{ fontWeight: 800 }}>{a.title}</Typography><Hint>{a.when}</Hint></Box><Choice name={`channels.${a.event}`} label="Channel" options={choices(a.channel)} disabled={!ready} />
          <DoButton size="small" action="send_slack_example" input={{ event: a.event }} done={(r) => r.message} disabled={!s.connected || !a.channel} aria-label={`Send example: ${a.title}`}>Send example</DoButton></Box>)}</Box></Form></Card>}
      <Card title="Good to know" sx={{ mt: 2.5 }}><Box component="ul" sx={{ m: 0, pl: 2.5, '& li': { mb: .75 } }}><li>A private channel appears here after you type <code>/invite @Millennial Decodes</code> in it.</li><li>Likes and shares within a minute come as one message, so a busy post does not flood the channel.</li><li>Addresses of subscribers are partly hidden, because everyone in the channel can read them.</li></Box></Card>
    </Page>
  );
}
