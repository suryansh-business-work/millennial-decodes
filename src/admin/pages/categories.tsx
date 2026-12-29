import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import * as y from 'yup';
import { act, plural, useData } from '../api';
import { boot } from '../boot';
import { Choice, Form, Num, Text } from '../fields';
import { MoveAndDelete } from '../move';
import { number, slug, text } from '../rules';
import { I, P, Y } from '../theme';
import { A, Bones, Card, Empty, Fold, Page, Trouble } from '../ui';

const COLORS: [string, string][] = [['yellow', 'Yellow'], ['pink', 'Pink'], ['ink', 'Black'], ['white', 'White']], PAINT: Record<string, string> = { yellow: Y, pink: P, ink: I, white: '#fff' };
const rules = y.object({ name: text(60, 2, 'The name'), newSlug: slug(true), description: text(600), color: y.string().required(), order: number(0, 999), seoTitle: text(120), seoDescription: text(320) }), fresh = y.object({ name: text(60, 2, 'The name'), description: text(600), color: y.string().required() });

export default function Categories() {
  const { data, error, reload } = useData<any[]>('list_categories');
  return (
    <Page title="Categories" intro="The big topics of your blog. A post has one, and its colour paints the banner.">
      {error && <Trouble text={error} retry={reload} />}
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 360px' }, gap: 3, alignItems: 'start' }}>
        <Box>{!data ? <Bones /> : !data.length ? <Card><Empty>No categories yet.</Empty></Card> : data.map((c) => (
          <Fold key={c.slug} id={c.slug} title={c.name} hint={c.description ? undefined : 'No description yet'} icon={<Box sx={{ width: 26, height: 26, borderRadius: 2, border: `2px solid ${I}`, background: PAINT[c.color], flex: 'none' }} />} side={<Box component="span" sx={{ fontSize: '.9rem', mr: 1 }}>{plural(c.count, 'live post')}</Box>}>
            <Form label={`Edit ${c.name}`} rules={rules} values={{ name: c.name, newSlug: c.slug, description: c.description ?? '', color: c.color, order: c.order ?? 0, seoTitle: c.seoTitle ?? '', seoDescription: c.seoDescription ?? '' }} save={async (v) => { await act('save_category', { slug: c.slug, ...v }); await reload(); }}
              more={<MoveAndDelete what="category" action="delete_category" slug={c.slug} name={c.name} others={data.filter((x) => x.slug !== c.slug)} then={reload} note={c.count ? `${plural(c.count, 'live post')} use this category. Choose where they go.` : 'No live post uses it. If a draft does, choose where it goes.'} />}>
              <Text name="name" label="Name" needed /><Text name="description" label="Description" rows={2} hint="Shown at the top of the category page." />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><Choice name="color" label="Banner colour" options={COLORS} /><Num name="order" label="Position in lists" min={0} max={999} hint="Lower numbers come first." /></Stack>
              <Text name="newSlug" label="Address" prefix="/category/" hint="Changing it adds a redirect from the old address." needed /><Text name="seoTitle" label="Search title" placeholder="Same as the name" best={[30, 60]} /><Text name="seoDescription" label="Search description" placeholder="Same as the description" rows={2} best={[70, 160]} />
              <Stack direction="row" sx={{ gap: 2 }}><A to={`/posts?category=${c.slug}`}>See its posts</A><A to={`${boot.site}/category/${c.slug}`}>Open the page</A></Stack>
            </Form>
          </Fold>))}</Box>
        <Card title="Add a category"><Form fresh rules={fresh} values={{ name: '', description: '', color: 'yellow' }} button="Add category" done="Category added" save={async (v) => { await act('save_category', v); await reload(); }}><Text name="name" label="Name" needed /><Text name="description" label="Description" rows={2} /><Choice name="color" label="Banner colour" options={COLORS} /></Form></Card>
      </Box>
    </Page>
  );
}
