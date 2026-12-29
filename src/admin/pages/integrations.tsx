import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Typography from '@mui/material/Typography';
import { useMemo, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import * as y from 'yup';
import { act, useData } from '../api';
import { Form, Text } from '../fields';
import { EDGE, I } from '../theme';
import { Bones, DoButton, Fold, Hint, Page, State, Trouble } from '../ui';

interface Field { key: string; label: string; placeholder: string; hint: string; secret: boolean; wrong: string; rule: string; flags: string; value: string; ends: string }
interface Service { id: string; name: string; logo: string; what: string; on: string; off: string; connected: boolean; fields: Field[]; steps: string[]; link: { href: string; text: string }; note?: string }

export default function Integrations() {
  const { data, error, reload } = useData<Service[]>('get_integrations');
  return (
    <Page title="Integrations" intro="Services your blog works with. Keys are kept on your server and are never shown again.">
      {error && <Trouble text={error} retry={reload} />}
      {!data ? !error && <Bones rows={6} /> : data.map((s) => (
        <Fold key={s.id} id={s.id} lazy title={s.name} hint={s.what} side={<Box sx={{ mr: 1 }}><State is={s.connected ? 'connected' : 'off'} /></Box>} icon={<Box sx={{ width: 44, height: 44, flex: 'none', display: 'grid', placeItems: 'center', border: `1px solid ${EDGE}`, borderRadius: 3, background: '#fff' }}><Box component="img" src={s.logo} alt="" sx={{ width: 28, height: 28, objectFit: 'contain' }} /></Box>}><Setup s={s} reload={reload} /></Fold>))}
    </Page>
  );
}
function Setup({ s, reload }: { s: Service; reload(): Promise<void> }) {
  const [says, setSays] = useState<{ ok: boolean; message: string } | null>(null), [testing, setTesting] = useState(false);
  const rules = useMemo(() => y.object(Object.fromEntries(s.fields.map((f) => [f.key, y.string().trim().default('').test('shape', (v, c) => (!v ? !!f.ends || c.createError({ message: `Fill in the ${f.label.toLowerCase()}.` }) : new RegExp(f.rule, f.flags).test(v) || c.createError({ message: `${f.wrong}.` })))]))), [s]);
  const values = Object.fromEntries(s.fields.map((f) => [f.key, f.value]));
  const test = (form: UseFormReturn<any>) => form.handleSubmit(async (v) => { setTesting(true); setSays(null); try { setSays(await act('test_integration', { service: s.id, values: v })); } catch (e) { setSays({ ok: false, message: (e as Error).message }); } finally { setTesting(false); } })();
  return (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1.2fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
      <Form label={s.name} rules={rules} values={values} forget={s.fields.filter((f) => f.secret).map((f) => f.key)} button={s.connected ? 'Save changes' : 'Test and save'} done={(r) => (r.ok ? `${s.name} is connected` : 'Saved, but look at the note')} save={async (v) => { setSays(null); const r = await act('save_integration', { service: s.id, values: v }); setSays(r); await reload(); return r; }}
        more={s.connected && <DoButton color="error" action="disconnect_integration" input={{ service: s.id }} done={`${s.name} is disconnected`} then={async () => { setSays(null); await reload(); }} ask={{ title: `Disconnect ${s.name}?`, text: `The saved keys are removed. ${s.off}`, yes: 'Disconnect', danger: true }}>Disconnect</DoButton>}>
        {(form) => <>
          <Typography sx={{ fontWeight: 600 }}>{s.connected ? s.on : s.off}</Typography>
          {s.fields.map((f) => <Text key={f.key} name={f.key} label={f.label} secret={f.secret} hint={f.hint} placeholder={f.ends ? `Saved, ends in ${f.ends}. Leave empty to keep it.` : f.placeholder} />)}
          {says && <Alert severity={says.ok ? 'success' : 'warning'} role="status" sx={{ background: says.ok ? '#D3F3DA' : '#FFF6C7' }}>{says.message}</Alert>}
          <Box><Button size="small" disabled={testing} startIcon={testing ? <CircularProgress size={16} color="inherit" /> : undefined} onClick={() => void test(form)}>Test connection</Button></Box>
        </>}
      </Form>
      <Box sx={{ border: `1px solid ${EDGE}`, borderRadius: 4, p: 2.5, background: '#FBFAF5' }}><Typography variant="h3" component="h3">Where do I find this?</Typography><Box component="ol" sx={{ pl: 2.5, my: 1.5, '& li': { mb: .75, '&::marker': { fontWeight: 800, color: I } } }}>{s.steps.map((x) => <li key={x}>{x}</li>)}</Box><Button size="small" component="a" href={s.link.href} target="_blank" rel="noopener">{s.link.text}</Button>{s.note && <Hint sx={{ mt: 1.5 }}>{s.note}</Hint>}</Box>
    </Box>
  );
}
