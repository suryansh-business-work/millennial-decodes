import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import * as y from 'yup';
import { auth, useData, when } from '../api';
import { boot } from '../boot';
import { Form, Text } from '../fields';
import { email, newPassword, text, username } from '../rules';
import { Bones, Card, DoButton, Notice, Page, Trouble } from '../ui';

const current = y.string().default('').required('Write your current password.');
const account = y.object({ name: text(60, 2, 'Your name'), username: username(), email: email(), current }), password = y.object({ current, next: newPassword().notOneOf([y.ref('current')], 'Choose one you do not have now.'), again: y.string().default('').required('Write it once more.').oneOf([y.ref('next')], 'The two are not the same.') });
export default function Profile() {
  const { data: u, error, reload } = useData('get_profile');
  return (
    <Page title="Profile" intro="What you use to sign in to this admin panel. Visitors never see it.">
      {error && <Trouble text={error} retry={reload} />}
      {!u ? !error && <Bones /> : <>
        {!u.passwordChangedAt && <Notice><b>You still use the first password.</b> Choose your own below.</Notice>}
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 1fr' }, gap: 2.5, alignItems: 'start' }}>
          <Card title="Your account"><Form rules={account} values={{ name: u.name, username: u.username, email: u.email, current: '' }} button="Save account" forget={['current']} save={async (v) => { await auth('profile', v); await reload(); }}>
            <Text name="name" label="Name" hint="Shown in the activity log." autoComplete="name" needed /><Text name="username" label="Username" hint="You can sign in with this or with your email." autoComplete="username" needed /><Text name="email" label="Email" type="email" autoComplete="email" needed /><Text name="current" label="Current password" secret hint="Needed to save these changes." autoComplete="current-password" needed /></Form></Card>
          <Card title="Password" hint={`${u.passwordChangedAt ? `Last changed ${when(u.passwordChangedAt)}.` : 'Never changed.'} After a change you sign in again on every device.`}><Form fresh rules={password} values={{ current: '', next: '', again: '' }} button="Change password" done="Password changed. Sign in again." save={async (v) => { await auth('password', { current: v.current, next: v.next }); setTimeout(() => location.assign(`${boot.base}/login`), 1200); }}>
            <Text name="current" label="Current password" secret autoComplete="current-password" needed /><Text name="next" label="New password" secret autoComplete="new-password" hint="At least 12 characters. A few random words work well." needed /><Text name="again" label="New password again" secret autoComplete="new-password" needed /></Form></Card>
          <Card title="Signed-in devices"><Typography sx={{ mb: u.devices > 1 ? 2 : 0 }}>{u.devices === 1 ? 'Only this browser is signed in.' : `${u.devices} browsers are signed in, with this one.`}</Typography>{u.devices > 1 && <DoButton action={() => auth('others')} done="The others are signed out" then={reload}>Sign out the others</DoButton>}</Card>
        </Box></>}
    </Page>
  );
}
