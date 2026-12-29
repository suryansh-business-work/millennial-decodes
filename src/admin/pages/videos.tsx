import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import { Link, useNavigate } from 'react-router';
import * as y from 'yup';
import { act, length, plural, useData, type MediaFile } from '../api';
import { local } from '../boot';
import { Form, Text } from '../fields';
import { StorageMeter, Thumb, Uploader, VIDEO } from '../media';
import { langName } from '../names';
import { linkOn, text } from '../rules';
import { I, Y } from '../theme';
import { Bones, Card, Empty, Fold, Hint, Page, Pager, SearchBox, State, Trouble, useFeedback, useQuery } from '../ui';
import { Tabs } from './posts';

const STATES = [['any', 'All'], ['published', 'Published'], ['draft', 'Drafts']] as const, rules = y.object({ title: text(200, 2, 'The title'), youtube: linkOn('youtube').required('Paste the YouTube link.') });

/** "Kite - English.mp4" and "Kite - Hindi.mp4" become one video with both languages. */
async function makeVideos(files: MediaFile[], bad: (text: string) => void) {
  const pairs = new Map<string, { language: 'en' | 'hi'; m: MediaFile }[]>(), made: string[] = [];
  for (const m of files) {
    if (m.kind !== 'video') { bad(`${m.filename} is not a video. It was saved in Media.`); continue; }
    const plain = m.filename.replace(/\.\w+$/, '').replace(/[_-]+/g, ' '), language = /\bhindi\b/i.test(plain) ? 'hi' : 'en', name = plain.replace(/\b(hindi|english)\b/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 190) || 'New video', list = pairs.get(name) ?? [], taken = list.some((x) => x.language === language);
    pairs.set(taken ? `${name} ${m.id.slice(-4)}` : name, [...(taken ? [] : list), { language, m }]);
  }
  for (const [title, l] of pairs) {
    const [main, other] = l.sort((a, b) => a.language.localeCompare(b.language)), v = await act<{ id: string }>('create_video', { title, mediaId: main!.m.id, language: main!.language });
    if (other) await act('set_video_version', { video: v.id, language: other.language, mediaId: other.m.id });
    made.push(v.id);
  }
  return made;
}
export default function Videos() {
  const q = useQuery(), state = q.oneOf('state', STATES.map((s) => s[0]), 'any'), search = q.get('q'), go = useNavigate(), { toast } = useFeedback(), { data, error, loading, reload } = useData('list_videos', { state, page: q.page, pageSize: 40, ...(search ? { search } : {}) });
  return (
    <Page title="Videos" intro="Your reels. Each one has a page of its own, and can play next to an article.">
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) 420px' }, gap: 2.5, mb: 2, alignItems: 'start' }}>
        <Card title="Upload"><Uploader multiple accept={VIDEO} text="Drop videos here, or click to choose" hint="Drop the English and the Hindi file together, with the word English or Hindi in the file name, and they become one video with a language switch. A thumbnail, a light copy for phones and a short preview are made for you." onDone={async (l) => { const made = await makeVideos(l, (t) => toast(t, true)); if (made.length === 1) return go(`/videos/${made[0]}`); if (made.length) toast(`${plural(made.length, 'video')} added as drafts`); await reload(); }} /></Card>
        <StorageMeter />
      </Box>
      <Box sx={{ mb: 3 }}><Fold id="youtube" title="Add a YouTube video without a file" hint="It plays from YouTube, so it takes no space."><Form fresh rules={rules} values={{ title: '', youtube: '' }} button="Add video" done="Added as a draft" save={async (v) => { const r = await act('create_video', { title: v.title, social: { youtube: v.youtube } }); await go(`/videos/${r.id}`); }}><Text name="title" label="Title" needed /><Text name="youtube" label="YouTube link" type="url" placeholder="https://youtube.com/shorts/..." needed /></Form></Fold></Box>
      <Stack direction="row" sx={{ gap: 1.5, mb: 2, flexWrap: 'wrap', justifyContent: 'space-between' }}><Tabs label="Videos by state" value={state} all={STATES} set={(v) => q.set({ state: v === 'any' ? null : v })} /><SearchBox label="Search videos" value={search} onChange={(v) => q.set({ q: v })} /></Stack>
      {error && <Trouble text={error} retry={reload} />}
      {!data ? !error && <Bones /> : !data.videos.length ? <Card><Empty>{search ? 'No video matches.' : 'No videos here yet.'}</Empty></Card>
        : <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 2, opacity: loading ? .6 : 1 }}>{data.videos.map((v: any) => (
          <Box key={v.id} component={Link} to={`/videos/${v.id}`} sx={{ display: 'flex', flexDirection: 'column', border: `2px solid ${I}`, borderRadius: 4, overflow: 'hidden', background: '#fff', textDecoration: 'none', transition: 'transform .12s, box-shadow .12s, background .12s', '&:hover': { transform: 'translate(-1px,-1px)', boxShadow: `4px 4px 0 ${I}`, background: Y } }}>
            <Thumb src={local(v.media?.poster)} kind="video" size="100%" ratio={.8} /><Stack sx={{ p: 1.5, gap: .75, flex: 1 }}><Typography sx={{ fontWeight: 800, lineHeight: 1.25, fontSize: '.95rem' }}>{v.title}</Typography><Hint sx={{ color: I }}>{[v.language, ...v.otherLanguages.map((x: any) => x.language)].map(langName).join(' + ')}{v.media?.duration ? `, ${length(v.media.duration)}` : ''}<br />{Object.keys(v.social).length} of 4 links</Hint><Box sx={{ mt: 'auto' }}><State is={v.state} /></Box></Stack>
          </Box>))}</Box>}
      {data && <Pager page={q.page} pages={data.pages} total={data.total} set={q.set} />}
    </Page>
  );
}
