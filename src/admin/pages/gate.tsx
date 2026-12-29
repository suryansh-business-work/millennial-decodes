import Box from '@mui/material/Box';
import Paper from '@mui/material/Paper';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { useEffect, type ReactNode } from 'react';
import * as y from 'yup';
import { auth } from '../api';
import { boot } from '../boot';
import { Form, Text } from '../fields';
import { I, Y } from '../theme';
import { DoButton, Hint } from '../ui';

/** Sign in, and "may this app use your blog?" */
function Gate({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => { document.title = `${title} | MD admin`; }, [title]);
  return <Box component="main" sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: Y, p: 2 }}><Paper sx={{ width: '100%', maxWidth: 440, border: `4px solid ${I}`, borderRadius: 6, boxShadow: `8px 8px 0 ${I}`, p: { xs: 3, sm: 4 } }}><Box component="img" src="/logo-mark.webp" alt="Millennial Decodes" width={229} height={192} sx={{ height: 84, width: 'auto', display: 'block', mb: 2 }} /><Typography variant="h1" sx={{ fontSize: '1.7rem', mb: 2.5 }}>{title}</Typography>{children}</Paper></Box>;
}
const rules = y.object({ login: y.string().trim().default('').required('Write your email or username.'), password: y.string().default('').required('Write your password.') });
export const Login = () => (
  <Gate title="Sign in to the admin panel"><Form fresh rules={rules} values={{ login: '', password: '' }} button="Sign in" done="Welcome back" save={async (v) => { await auth('login', v); location.assign(boot.next ?? '/'); }}>
    <Text name="login" label="Email or username" autoComplete="username" needed /><Text name="password" label="Password" secret autoComplete="current-password" needed />
  </Form></Gate>
);
export function Consent() {
  const c = boot.consent!;
  if ('problem' in c) return <Gate title="This connection cannot be made"><Typography sx={{ color: 'error.main', fontWeight: 700 }}>{c.problem}</Typography></Gate>;
  const answer = (allow: boolean) => async () => { location.assign((await auth<{ redirect: string }>('consent', { query: location.search, allow })).redirect); };
  return (
    <Gate title={`Connect ${c.app} to your blog?`}><Typography>It will be able to write, publish, change and delete posts, videos, files and settings, the same as you can here.</Typography>
      <Hint sx={{ my: 2 }}>After you allow it, you return to <b>{c.host}</b>. Allow this only if you started the connection yourself. You can disconnect it any time under MCP connection.</Hint>
      <Stack direction="row" sx={{ gap: 1 }}><DoButton action={answer(false)}>Cancel</DoButton><DoButton action={answer(true)} variant="contained">Allow</DoButton></Stack></Gate>
  );
}
