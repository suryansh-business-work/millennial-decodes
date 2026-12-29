import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { useController } from 'react-hook-form';
import * as y from 'yup';
import { act, plural, useData } from '../api';
import { boot, local } from '../boot';
import { Form, Text } from '../fields';
import { usePick } from '../media';
import { MoveAndDelete } from '../move';
import { PROFILES, filled } from '../names';
import { profileRules, slug, text } from '../rules';
import { I, Y } from '../theme';
import { A, Bones, Card, Fold, Hint, Page, Trouble } from '../ui';

const rules = y.object({ name: text(80, 2, 'The name'), role: text(80), bio: text(1500), newSlug: slug(true), avatarMediaId: y.string().default(''), links: profileRules }), fresh = y.object({ name: text(80, 2, 'The name'), role: text(80), bio: text(1500) });
const Face = ({ src, name, size = 34 }: { src?: string; name: string; size?: number }) => <Avatar src={src} alt="" sx={{ width: size, height: size, border: `2px solid ${I}`, background: Y, color: I, fontFamily: "'Titan One'", fontSize: size / 2.2 }}>{name[0]}</Avatar>;
function Photo({ src, name }: { src?: string; name: string }) {
  const { field } = useController({ name: 'avatarMediaId' }), pick = usePick(), [shown, setShown] = useState(src);
  return <Stack direction="row" sx={{ gap: 2, alignItems: 'center' }}><Face src={field.value ? shown : undefined} name={name} size={72} /><Button size="small" onClick={async () => { const m = await pick('image'); if (m) { setShown(local(m.variants[0]?.url ?? m.url)); field.onChange(m.id); } }}>Choose a photo</Button>{field.value && <Button size="small" variant="text" onClick={() => field.onChange('')}>Remove</Button>}</Stack>;
}
export default function Authors() {
  const { data, error, reload } = useData<any[]>('list_authors');
  return (
    <Page title="Authors" intro="Who writes. Each author has a page with a photo, a few words and links.">
      {error && <Trouble text={error} retry={reload} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' }, gap: 3, alignItems: 'start' }}>
        <Box>{!data ? <Bones /> : data.map((a) => { const src = local(a.avatar?.variants?.[0]?.url); return (
          <Fold key={a.slug} id={a.slug} open={data.length === 1} title={a.name} hint={a.role} icon={<Face src={src} name={a.name} />} side={<Box component="span" sx={{ fontSize: '.9rem', mr: 1 }}>{plural(a.count, 'live post')}</Box>}>
            <Form label={`Edit ${a.name}`} rules={rules} values={{ name: a.name, role: a.role ?? '', bio: a.bio ?? '', newSlug: a.slug, avatarMediaId: a.avatarId ?? '', links: filled(PROFILES, a.links) }} save={async (v) => { await act('save_author', { slug: a.slug, ...v }); await reload(); }}
              more={<MoveAndDelete what="author" action="delete_author" slug={a.slug} name={a.name} always others={data.filter((x) => x.slug !== a.slug)} then={reload} note={data.length > 1 ? 'Every post has an author, so choose who takes over.' : 'This is the only author.'} />}>
              <Photo src={src} name={a.name} /><Text name="name" label="Name" needed /><Text name="role" label="Role" hint="A few words, for example: Software engineer and founder." /><Text name="bio" label="About" rows={3} /><Text name="newSlug" label="Address" prefix="/author/" hint="Changing it adds a redirect from the old address." needed />
              <Hint>Profile links. Empty ones are not shown.</Hint><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>{PROFILES.map(([k, n]) => <Text key={k} name={`links.${k}`} label={n} type="url" />)}</Box>
              <Stack direction="row" sx={{ gap: 2 }}><A to={`/posts?author=${a.slug}`}>See the posts</A><A to={`${boot.site}/author/${a.slug}`}>Open the page</A></Stack>
            </Form>
          </Fold>); })}</Box>
        <Card title="Add an author"><Form fresh rules={fresh} values={{ name: '', role: '', bio: '' }} button="Add author" done="Author added" save={async (v) => { await act('save_author', v); await reload(); }}><Text name="name" label="Name" needed /><Text name="role" label="Role" /><Text name="bio" label="About" rows={3} /></Form></Card>
      </Box>
    </Page>
  );
}
