import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useRef, useState, type RefObject } from 'react';
import { useNavigate, useParams } from 'react-router';
import * as y from 'yup';
import { LANGS } from '@/lib/lang';
import { act, length, useData } from '../api';
import { local } from '../boot';
import { Choice, Form, Text, Toggle } from '../fields';
import { Uploader, VIDEO, usePick } from '../media';
import { FOUR, filled, langName, languages } from '../names';
import { chapters, readChapters, slug, socialRules, text, writeChapters } from '../rules';
import { A, Bones, Card, DoButton, Fold, Hint, Page, State, Trouble } from '../ui';

const words = y.string().default('').max(60_000, 'Keep it under 60,000 characters.');
const rules = y.object({ title: text(200, 2, 'The title'), description: text(2000), language: y.string().required(), endCard: y.boolean().required(), social: socialRules, chapters: chapters(), transcript: words, slug: slug(true) }), otherRules = y.object({ chapters: chapters(), transcript: words, social: socialRules });
const Player = ({ src, poster, label, at }: { src?: string; poster?: string; label: string; at?: RefObject<HTMLVideoElement | null> }) => <Box component="video" ref={at} src={src} poster={poster} controls preload="metadata" aria-label={label} sx={{ width: '100%', maxHeight: '56vh', borderRadius: 3, background: '#111', display: 'block' }} />;
const Links = ({ hint }: { hint: string }) => <><Hint>{hint}</Hint>{FOUR.map(([k, n, ph]) => <Text key={k} name={`social.${k}`} label={n} type="url" placeholder={ph} />)}</>;
const CHAPTERS = '0:00 The question\n0:18 Logging in';

export default function Video() {
  const { id } = useParams(), { data, error, reload } = useData('get_video', { video: id }), v = data && (data.id === id || data.slug === id) ? data : null;
  if (!v) return error ? <Page title="Video"><Trouble text={error} retry={reload} /></Page> : <Bones />;
  return <Edit key={v.id} v={v} reload={reload} />;
}
function Edit({ v, reload }: { v: any; reload(): Promise<void> }) {
  const go = useNavigate(), pick = usePick(), at = useRef<HTMLVideoElement>(null), main = langName(v.language), free = LANGS.filter((l) => l !== v.language && !v.otherLanguages.some((x: any) => x.language === l)), [next, setNext] = useState<string>(''), to = free.includes(next as 'en') ? next : v.language !== 'en' && free.includes('en') ? 'en' : free[0]!;
  const poster = (input: object) => async () => { await act('set_video_poster', { video: v.id, ...input }); await reload(); };
  return (
    <Page tab={v.title} title={<>Edit video <State is={v.state} /></>} intro={v.title} actions={<>{v.state === 'live' && <Button component="a" href={v.url} target="_blank" rel="noopener">View</Button>}{v.state === 'draft' ? <DoButton variant="contained" action="update_video" input={{ video: v.id, status: 'published' }} done="The video is live" then={reload}>Publish</DoButton> : <DoButton action="update_video" input={{ video: v.id, status: 'draft' }} done="Back to draft" then={reload} ask={{ title: 'Take this video offline?', text: 'It goes back to draft. You can publish it again any time.', yes: 'Unpublish' }}>Unpublish</DoButton>}</>}>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1fr) minmax(0, 420px)' }, gap: 3, alignItems: 'start' }}>
        <Card title="Details"><Form rules={rules} values={{ title: v.title, description: v.description ?? '', language: v.language, endCard: v.endCard, social: filled(FOUR, v.social), chapters: writeChapters(v.chapters), transcript: v.transcript ?? '', slug: v.slug }} save={async (x) => { await act('update_video', { video: v.id, ...x, chapters: readChapters(x.chapters) }); await reload(); }}>
          <Text name="title" label="Title" best={[20, 60]} hint="Shown under the reel and on the video page." needed /><Text name="description" label="Description" rows={2} best={[70, 160]} hint="What people learn from it. Search engines read it too." />
          <Choice name="language" label="Language spoken in this video" options={languages.filter(([l]) => l === v.language || free.includes(l))} hint="What people hear in the main file." />
          <Toggle name="endCard" label="Show the outro when the video ends" hint={'"Millennial Decoded", "Subscribe to us" and your social links. Switch it off if the file itself already ends with it.'} />
          <Text name="chapters" label="Chapters" rows={6} mono placeholder={CHAPTERS} hint="One per line, start time first. They show as marks on the player and as a list." /><Text name="transcript" label="Transcript" rows={8} hint="Helps search engines, and people who watch without sound." />
          <Links hint="The same video on your channels. Each link becomes a button next to the video." /><Text name="slug" label="Address" prefix="/videos/" hint="Changing it on a published video adds a redirect." needed />
        </Form></Card>
        <Stack spacing={2.5}>
          {v.media ? <Card title={`${main} video`} hint={`Plays first. ${v.media.width} x ${v.media.height}, ${length(v.media.duration)}. ${v.media.webVersion === 'being made' ? 'The light copy for phones is being made right now.' : v.media.webVersion ? 'A light copy for phones is ready.' : 'The file is light enough for phones as it is.'}`}>
            <Player at={at} src={local(v.media.url)} poster={local(v.media.poster)} label={v.title} />
            <Hint sx={{ mt: 1.5, mb: 1 }}>For a new thumbnail, stop the video at a good moment, or choose an image.</Hint>
            <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}><DoButton size="small" action={() => poster({ atSeconds: Math.max(0, Math.round((at.current?.currentTime ?? 0) * 10) / 10) })()} done="New thumbnail saved">Use this moment</DoButton><DoButton size="small" action={async () => { const m = await pick('image'); if (!m) throw new Error('No image chosen.'); await poster({ imageMediaId: m.id })(); }} done="New thumbnail saved">Choose an image</DoButton></Stack>
          </Card> : <Card title="Video file"><Hint sx={{ mb: 1.5 }}>There is no file yet, so the YouTube video is shown.</Hint><Uploader slim accept={VIDEO} text="Upload the file" onDone={async ([m]) => { await act('update_video', { video: v.id, mediaId: m!.id }); await reload(); }} /></Card>}
          {v.media && <Box id="languages" sx={{ scrollMarginTop: 90 }}><Card title="Other languages" hint="The same video in another language. Visitors get a switch on the player, and it goes on from the same moment.">
            <Stack spacing={1.5}>{v.otherLanguages.map((x: any) => <Version key={x.language} v={v} x={x} reload={reload} />)}</Stack>
            {free.length > 0 && <Box sx={{ mt: v.otherLanguages.length ? 2.5 : 0 }}><TextField select label="Language of the new file" value={to} onChange={(e) => setNext(e.target.value)} sx={{ mb: 1.5 }}>{free.map((l) => <MenuItem key={l} value={l}>{langName(l)}</MenuItem>)}</TextField><Uploader slim accept={VIDEO} text={`Add the ${langName(to)} video`} onDone={async ([m]) => { await act('set_video_version', { video: v.id, language: to, mediaId: m!.id }); await reload(); }} /></Box>}
          </Card></Box>}
          <Card title="Used in">{v.posts.length ? <Box component="ul" sx={{ m: 0, pl: 2.5 }}>{v.posts.map((p: any) => <li key={p.id}><A to={`/posts/${p.id}`}>{p.title}</A></li>)}</Box> : <Hint>No post yet. Attach it in the post editor.</Hint>}</Card>
          <Box><DoButton color="error" action="delete_video" input={{ video: v.id }} done="Video deleted" then={() => go('/videos')} ask={{ title: 'Delete this video?', text: 'Its page, comments and likes go away, and posts lose it. The files stay in Media.', yes: 'Delete', danger: true }}>Delete video</DoButton></Box>
        </Stack>
      </Box>
    </Page>
  );
}
function Version({ v, x, reload }: { v: any; x: any; reload(): Promise<void> }) {
  const name = langName(x.language), args = { video: v.id, language: x.language }, at = useRef<HTMLVideoElement>(null);
  return (
    <Fold id={`lang-${x.language}`} lazy title={name} hint={`${length(x.duration)}${x.transcript ? '' : ', no transcript yet'}`}>
      <Player at={at} src={local(x.url)} poster={local(x.poster)} label={`${v.title}, ${name}`} />
      <Stack direction="row" sx={{ gap: 1, my: 1.5, flexWrap: 'wrap' }}><DoButton size="small" action={async () => { await act('set_video_version', { ...args, posterAtSeconds: Math.round((at.current?.currentTime ?? 0) * 10) / 10 }); await reload(); }} done="New thumbnail saved">Use this moment as thumbnail</DoButton><DoButton size="small" action="set_main_language" input={args} done={`${name} plays first now`} then={reload}>Play {name} first</DoButton></Stack>
      <Form label={`${name} version`} rules={otherRules} values={{ chapters: writeChapters(x.chapters), transcript: x.transcript ?? '', social: filled(FOUR, x.social) }} button={`Save ${name}`} save={async (i) => { await act('set_video_version', { ...args, ...i, chapters: readChapters(i.chapters) }); await reload(); }}
        more={<DoButton color="error" action="remove_video_version" input={args} done={`${name} removed`} then={reload} ask={{ title: `Remove the ${name} version?`, text: 'The file stays in Media.', yes: 'Remove', danger: true }}>Remove</DoButton>}>
        <Text name="chapters" label={`Chapters in ${name}`} rows={4} mono placeholder={CHAPTERS} hint="With the same number of chapters as the main version, the switch lands on the exact moment." /><Text name="transcript" label={`Transcript in ${name}`} rows={5} lang={x.language} />
        <Links hint={`Links of the ${name} video, only if it has its own posts. Otherwise the links of the main version are shown.`} />
      </Form>
      {v.media.webVersion === 'being made' && <Typography variant="body2">The light copy for phones is being made.</Typography>}
    </Fold>
  );
}
