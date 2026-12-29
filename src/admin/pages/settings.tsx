import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import { useState } from 'react';
import { Navigate, useParams } from 'react-router';
import * as y from 'yup';
import { MODELS } from '@/lib/models';
import { act, useData } from '../api';
import { Choice, Form, Num, Text, Toggle, Words } from '../fields';
import { PROFILES, filled } from '../names';
import { usePanel } from '../panel';
import { list, number, profileRules, text } from '../rules';
import { A, Bones, Card, Hint, Page, Trouble } from '../ui';

type Part = { s: any; save(v: object): Promise<void> };
const about = 'Markdown: an empty line starts a new paragraph, ## makes a heading, **bold**, [text](link).';
const siteRules = y.object({ siteName: text(60, 2, 'The name'), tagline: text(80), heroTitle: text(60, 2, 'The headline'), heroText: text(240), description: text(320), about: text(20_000), defaultAuthor: y.string().required('Choose an author.'), postsPerPage: number(3, 48) });
const commentRules = y.object({ enabled: y.boolean().required(), autoPublish: y.boolean().required(), criticism: y.string().required(), blockedWords: y.array(y.string().trim().min(2, 'Each word needs at least 2 letters.').max(60, 'Keep each one under 60 characters.').required()).default([]).max(500, '500 words at most.'), model: y.string().required(), dailyChecks: number(0, 5000) });
const searchRules = y.object({ googleVerification: code(), bingVerification: code() }), tryRules = y.object({ text: text(1000, 2, 'The comment') });
/** Only the part inside content="...", but people paste the whole tag. */
function code() { return y.string().transform((v: string) => /content=["']([^"']+)["']/.exec(v ?? '')?.[1] ?? v).trim().default('').max(120, 'Keep it under 120 characters.').matches(/^[\w.=-]*$/, 'Paste the tag, or only the part inside content="...".'); }

const PARTS: Record<string, { title: string; intro: string; View(p: Part): React.ReactNode }> = {
  site: { title: 'Site', intro: 'The name, the headline and the texts of your site.', View: Site }, comments: { title: 'Comment rules', intro: 'Who may comment, and what is published without asking you.', View: Comments },
  profiles: { title: 'Social profiles', intro: 'Your channels. They show up as icons in the footer, on the about page, in mails and after every video.', View: Profiles }, search: { title: 'Search engines', intro: 'These codes prove that the site is yours.', View: SearchEngines },
};
export default function Settings() {
  const p = PARTS[useParams().part ?? ''], { data: s, error, reload } = useData('get_settings');
  if (!p) return <Navigate replace to="/settings/site" />;
  return <Page title={p.title} intro={p.intro}>{error && <Trouble text={error} retry={reload} />}{s ? <p.View key={p.title} s={s} save={async (v) => { await act('update_settings', v); await reload(); }} /> : !error && <Bones />}</Page>;
}
const two = { display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) 400px' }, gap: 2.5, alignItems: 'start' };

function Site({ s, save }: Part) {
  const { data: authors } = useData<any[]>('list_authors');
  if (!authors) return <Bones />;
  return (
    <Box sx={{ maxWidth: 820 }}><Card><Form rules={siteRules} values={Object.fromEntries(Object.keys(siteRules.fields).map((k) => [k, s[k] ?? ''])) as y.InferType<typeof siteRules>} save={save}>
      <Text name="siteName" label="Site name" hint="In the browser tab, link previews and the footer." needed /><Text name="tagline" label="Tagline" best={[20, 80]} hint="Follows the site name in search results of the home page." />
      <Text name="heroTitle" label="Home page headline" best={[5, 30]} hint="The big letters in the banner. The first letter of each word is pink." needed /><Text name="heroText" label="Text under the headline" rows={2} best={[60, 200]} hint="Say in one or two sentences what a visitor finds here." />
      <Text name="description" label="Site description" rows={2} best={[70, 160]} hint="Used by search engines, link previews and the footer." /><Text name="about" label="About page" rows={8} maxRows={24} hint={about} />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><Choice name="defaultAuthor" label="Author of new posts" options={authors.map((a) => [a.slug, a.name])} hint={<A to="/authors">Edit authors</A>} /><Num name="postsPerPage" label="Posts per page" min={3} max={48} hint="In article lists. 12 fits the grid well." /></Stack>
    </Form></Card></Box>
  );
}
function Comments({ s, save }: Part) {
  const c = s.comments, { ai } = usePanel(), [says, setSays] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <Box sx={two}>
      <Card><Form rules={commentRules} values={{ enabled: c.enabled, autoPublish: c.autoPublish, criticism: c.criticism, blockedWords: c.blockedWords, model: c.model, dailyChecks: c.dailyChecks }} save={(v) => save({ comments: v })}>
        <Toggle name="enabled" label="People can comment" hint="Off hides the comment form everywhere. Old comments stay." /><Toggle name="autoPublish" label="Publish what the AI finds fine" hint="Off: every comment waits until you approve it." />
        <Choice name="criticism" label="Negative but polite comments" options={[['hold', 'Wait for me'], ['publish', 'Publish them']]} hint={'For example "boring video". Insults are always rejected.'} />
        <Words name="blockedWords" label="Blocked words" hint="Press Enter after each one. A comment with one of these is rejected without asking the AI." />
        <Choice name="model" label="AI model" options={MODELS.map(([v, n]) => [v, n])} hint={ai ? undefined : <>Works after you <A to="/integrations#openai">connect OpenAI</A>.</>} /><Num name="dailyChecks" label="AI checks per day" min={0} max={5000} hint="Protects you from a surprise bill. Comments above it wait for you." />
      </Form></Card>
      <Card title="Try the AI check" hint="In any language. Nothing is saved or published."><Form fresh rules={tryRules} values={{ text: '' }} button="Check it" done="Checked" save={async (v) => setSays(await act('test_comment_check', v))}><Text name="text" label="A sample comment" rows={2} /></Form>{says && <Alert severity={says.ok ? 'success' : 'warning'} role="status" sx={{ mt: 2, background: says.ok ? '#D3F3DA' : '#FFF6C7' }}>{says.message}</Alert>}</Card>
    </Box>
  );
}
const linkRules = y.object({ links: profileRules });
function Profiles({ s, save }: Part) {
  return <Box sx={{ maxWidth: 820 }}><Card><Form rules={linkRules} values={{ links: filled(PROFILES, s.links) }} save={save}><Hint>Paste the address of each profile. Empty ones are hidden.</Hint><Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2.25 }}>{PROFILES.map(([k, n]) => <Text key={k} name={`links.${k}`} label={n} type="url" placeholder="https://" />)}</Box></Form></Card></Box>;
}
function SearchEngines({ s, save }: Part) {
  return (
    <Box sx={{ maxWidth: 820 }}><Card><Form rules={searchRules} values={{ googleVerification: s.googleVerification ?? '', bingVerification: s.bingVerification ?? '' }} save={save}>
      <Text name="googleVerification" label="Google Search Console code" hint={<>In <A to="https://search.google.com/search-console">Search Console</A>, choose the HTML tag method and paste the tag here.</>} /><Text name="bingVerification" label="Bing Webmaster code" hint={<>From <A to="https://www.bing.com/webmasters">Bing Webmaster Tools</A>, also the meta tag.</>} />
      <Hint>For visitor numbers, <A to="/integrations#analytics">connect Google Analytics</A>.</Hint></Form></Card></Box>
  );
}
