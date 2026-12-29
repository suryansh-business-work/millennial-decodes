import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { Link } from 'react-router';
import * as y from 'yup';
import { TEMPLATES, TEMPLATE_KINDS, TOKENS, textProblem, textsOf, type MailTexts, type TemplateKind } from '@/lib/mail/texts';
import { act, useData } from '../api';
import { Choice, Form, Text } from '../fields';
import { usePanel } from '../panel';
import { email, text } from '../rules';
import { EDGE, I, Y } from '../theme';
import { Bones, Card, DoButton, Fold, Hint, Notice, Page, Trouble } from '../ui';

const rulesOf = (kind: TemplateKind) => y.object(Object.fromEntries(TEMPLATES[kind].texts.map((t) => [t.key, y.string().default('').test('words', (v, c) => { const wrong = textProblem(kind, t.key, v ?? ''); return !wrong || c.createError({ message: wrong }); })])));
const testRules = y.object({ address: email(), kind: y.string().required() }), footerRules = y.object({ footer: text(200) });

export default function Emails() {
  const { data, error, reload } = useData<{ kind: TemplateKind; texts: { key: string; own: string | null }[] }[]>('get_mail_templates'), settings = useData('get_settings'), { user, mailbox } = usePanel();
  const own = useMemo(() => Object.fromEntries((data ?? []).map((t) => [t.kind, Object.fromEntries(t.texts.filter((x) => x.own !== null).map((x) => [x.key, x.own]))])) as MailTexts, [data]);
  return (
    <Page title="Email templates" intro="The words of every mail your subscribers get. The look, the links and the unsubscribe line stay as they are.">
      {!mailbox && <Notice action={<Button size="small" component={Link} to="/integrations#smtp">Connect your email</Button>}><b>No mailbox is connected.</b> You can write and preview the mails, but none goes out yet.</Notice>}
      {error && <Trouble text={error} retry={reload} />}
      {!data ? !error && <Bones /> : TEMPLATE_KINDS.map((kind, i) => { const n = Object.keys(own[kind] ?? {}).length; return (
        <Fold key={kind} id={kind} lazy open={!i} title={TEMPLATES[kind].name} hint={TEMPLATES[kind].when} side={<Chip size="small" label={n ? `${n} changed` : 'Standard words'} sx={{ background: n ? Y : '#ECEBE3', mr: 1, display: { xs: 'none', sm: 'inline-flex' } }} />}><Template kind={kind} own={own} reload={reload} /></Fold>); })}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.5, mt: 3, alignItems: 'start' }}>
        <Card title="Send yourself a test" hint="With the words you saved, and your latest posts."><Form fresh rules={testRules} values={{ address: user.email, kind: 'new_post' }} button="Send test mail" done="Sent. Look in your inbox, and in spam too." save={(v) => act('send_test_mail', v)}><Choice name="kind" label="Which mail" options={TEMPLATE_KINDS.map((k) => [k, TEMPLATES[k].name])} /><Text name="address" label="Your address" type="email" needed /></Form></Card>
        <Card title="Line at the bottom of every mail" hint="Some countries ask for a postal address here. It can stay empty.">{settings.data ? <Form rules={footerRules} values={{ footer: settings.data.newsletter.footer ?? '' }} save={async (v) => { await act('update_settings', { newsletter: v }); await settings.reload(); }}><Text name="footer" label="Last line" /></Form> : <Bones rows={2} />}</Card>
      </Box>
    </Page>
  );
}
function Template({ kind, own, reload }: { kind: TemplateKind; own: MailTexts; reload(): Promise<void> }) {
  const rules = useMemo(() => rulesOf(kind), [kind]), values = textsOf(kind, own), t = TEMPLATES[kind], last = useRef<{ key: string; el: HTMLInputElement | null }>({ key: 'subject', el: null });
  /** Puts a {word} where the cursor was. */
  const insert = (form: UseFormReturn<any>, token: string) => { const { key, el } = last.current, v = String(form.getValues(key) ?? ''), a = el?.selectionStart ?? v.length, b = el?.selectionEnd ?? a; form.setValue(key, `${v.slice(0, a)}{${token}}${v.slice(b)}`, { shouldDirty: true, shouldValidate: true }); setTimeout(() => { el?.focus(); el?.setSelectionRange(a + token.length + 2, a + token.length + 2); }); };
  return (
    <Form label={t.name} rules={rules} values={values} save={async (v) => { await act('update_mail_template', { kind, texts: v }); await reload(); }} button={`Save ${t.name.toLowerCase()}`}
      more={Object.keys(own[kind] ?? {}).length > 0 && <DoButton action="update_mail_template" input={{ kind, texts: Object.fromEntries(t.texts.map((x) => [x.key, null])) }} done="The standard words are back" then={reload} ask={{ title: 'Put the standard words back?', text: `What you wrote for "${t.name}" is lost.`, yes: 'Put them back', danger: true }}>Reset all</DoButton>}>
      {(form) => <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(0, 1fr)' }, gap: 3, alignItems: 'start' }}>
        <Stack spacing={2} onFocus={(e) => { const el = e.target as unknown as HTMLInputElement; if (el.name) last.current = { key: el.name, el }; }}>
          <Box sx={{ border: `1px solid ${EDGE}`, borderRadius: 3, p: 1.5, background: '#FBFAF5' }}><Hint sx={{ mb: 1 }}>These words are filled in when the mail goes out. Click one to put it where your cursor is.</Hint><Stack direction="row" sx={{ gap: .75, flexWrap: 'wrap' }}>{t.tokens.map((k) => <Tooltip key={k} title={TOKENS[k]}><Chip clickable label={`{${k}}`} onMouseDown={(e) => e.preventDefault()} onClick={() => insert(form, k)} aria-label={`Insert ${k}: ${TOKENS[k]}`} sx={{ background: Y, border: `1px solid ${I}`, '&:hover': { background: Y, boxShadow: `2px 2px 0 ${I}` } }} /></Tooltip>)}</Stack></Box>
          {t.texts.map((x) => <Box key={x.key}><Text name={x.key} label={x.label} rows={x.long ? 2 : undefined} hint={x.hint} />{form.watch(x.key) !== x.text && <Button size="small" variant="text" sx={{ mt: .25, px: .5, minHeight: 28 }} onClick={() => form.setValue(x.key, x.text, { shouldDirty: true, shouldValidate: true })} aria-label={`Standard words for ${x.label}`}>Use the standard words</Button>}</Box>)}
        </Stack>
        <Preview kind={kind} texts={form.watch()} />
      </Box>}
    </Form>
  );
}
function Preview({ kind, texts }: { kind: TemplateKind; texts: Record<string, string> }) {
  const good = TEMPLATES[kind].texts.every((t) => !textProblem(kind, t.key, texts[t.key] ?? '')), key = JSON.stringify(texts), [m, setM] = useState<{ subject: string; html: string } | null>(null), [error, setError] = useState(''), [phone, setPhone] = useState(true);
  useEffect(() => { if (!good) return; let old = false; const t = setTimeout(() => act('preview_mail_template', { kind, texts: JSON.parse(key) }).then((r) => { if (!old) { setM(r); setError(''); } }, (e) => { if (!old) setError(e.message); }), m ? 450 : 0); return () => { old = true; clearTimeout(t); }; }, [key, kind, good]); // eslint-disable-line
  return (
    <Box sx={{ position: { lg: 'sticky' }, top: 84 }}>
      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 1, gap: 1 }}><Typography variant="h3" component="h3">Preview</Typography><ToggleButtonGroup exclusive size="small" value={phone} onChange={(_, v) => v !== null && setPhone(v)} aria-label="Width of the preview"><ToggleButton value={true}>Phone</ToggleButton><ToggleButton value={false}>Computer</ToggleButton></ToggleButtonGroup></Stack>
      {error && <Trouble text={error} />}
      {(m || !error) && <Box sx={{ border: `2px solid ${I}`, borderRadius: 4, overflow: 'hidden', maxWidth: phone ? 390 : '100%', mx: 'auto', background: '#fff' }}>
        <Box sx={{ px: 2, py: 1.25, borderBottom: `2px solid ${I}`, background: '#FBFAF5' }}><Hint>Subject</Hint><Typography sx={{ fontWeight: 800, overflowWrap: 'anywhere' }}>{m?.subject ?? 'Loading'}</Typography></Box>
        {m ? <Box component="iframe" title={`Preview of the mail: ${TEMPLATES[kind].name}`} srcDoc={m.html} sandbox="allow-same-origin" sx={{ display: 'block', width: '100%', height: 560, border: 0, opacity: good ? 1 : .5 }} /> : <Bones />}
      </Box>}
      <Hint sx={{ mt: 1, textAlign: 'center' }}>{good ? 'Filled in with your latest posts.' : 'Fix the marked text to see it here.'}</Hint>
    </Box>
  );
}
