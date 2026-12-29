import mjml2html from 'mjml';
import { env } from '../env';
import { langOf } from '../lang';
import { abs } from '../seo';
import type { PostView, Settings } from '../types';
import { UserError, escapeXml as x } from '../util';
import { say, textsOf, type TemplateKind, type Token } from './texts';

/** The newsletter in the look of the site, written in MJML. Its words are in texts.ts. {{CONFIRM}}, {{PREFS}} and {{LEAVE}} become personal links when a mail goes out. */

export interface Mail { subject: string; html: string; text: string }
const Y = '#FFD400', P = '#FF3D7F', I = '#111111', SOFT = '#F4F4F1';
const LETTERS = "'Titan One', 'Arial Black', Impact, sans-serif", BODY = "'Bricolage Grotesque', 'Segoe UI', Helvetica, Arial, sans-serif";

const text = (html: string, attrs = '') => `<mj-text ${attrs}>${html}</mj-text>`;
const button = (label: string, href: string, main = true) => `<mj-button href="${x(href)}" background-color="${main ? P : '#FFFFFF'}">${x(label)}</mj-button>`;
const section = (inner: string, attrs = '') => `<mj-section background-color="#FFFFFF" border-left="4px solid ${I}" border-right="4px solid ${I}" padding="0 14px" ${attrs}><mj-column>${inner}</mj-column></mj-section>`;
const gap = (px: number) => section(`<mj-spacer height="${px}px" />`);

async function frame(s: Settings, o: { subject: string; preview: string; title: string; lead: string; body: string; plain: string[]; why: string; leave?: boolean; lang?: string }): Promise<Mail> {
  const links = o.leave === false ? '' : `<a href="{{PREFS}}" style="color:${Y}">Choose your mails</a> &nbsp;|&nbsp; <a href="{{LEAVE}}" style="color:${Y}">Unsubscribe</a><br/>`;
  const source = `<mjml lang="${o.lang ?? 'en'}">
  <mj-head>
    <mj-title>${x(o.subject)}</mj-title><mj-preview>${x(o.preview)}</mj-preview>
    <mj-attributes>
      <mj-all font-family="${BODY}" /><mj-text font-size="17px" line-height="1.55" color="${I}" padding="8px 20px" />
      <mj-button color="${I}" font-size="17px" font-weight="700" border="3px solid ${I}" border-radius="12px" inner-padding="13px 24px" padding="8px 20px" align="left" />
      <mj-image padding="0" /><mj-section padding="0" />
    </mj-attributes>
    <mj-raw><meta name="color-scheme" content="light only" /><meta name="supported-color-schemes" content="light only" /></mj-raw>
    <mj-style>a { color: ${I}; } h1, h2, p, ul { margin: 0; } @media (max-width: 480px) { h1 { font-size: 32px !important; } }</mj-style>
  </mj-head>
  <mj-body background-color="${Y}" width="620px">
    <mj-section padding="26px 0 18px"><mj-column><mj-image src="${env.siteUrl}/icon-192.png" href="${env.siteUrl}" alt="${x(s.siteName)}" width="92px" align="center" /></mj-column></mj-section>
    <mj-section background-color="#FFFFFF" border="4px solid ${I}" border-bottom="0" border-radius="22px 22px 0 0" padding="26px 14px 6px"><mj-column>
      ${text(`<h1 style="font-family:${LETTERS};font-size:40px;line-height:1.08;font-weight:400;color:${I}">${x(o.title)}</h1>`)}
      ${o.lead.trim() ? text(x(o.lead).replace(/\r?\n/g, '<br/>'), 'font-size="18px"') : ''}
    </mj-column></mj-section>
    ${o.body}
    <mj-section background-color="${I}" border="4px solid ${I}" border-top="0" border-radius="0 0 22px 22px" padding="20px 14px"><mj-column>
      ${text(`${x(o.why)}<br/>${links}<a href="${env.siteUrl}" style="color:${Y}">${x(env.siteUrl.replace(/^https?:\/\//, ''))}</a>${s.newsletter.footer ? `<br/>${x(s.newsletter.footer)}` : ''}`, `color="#FFFFFF" font-size="14px" line-height="1.7"`)}
    </mj-column></mj-section>
    <mj-section padding="14px"><mj-column><mj-spacer height="10px" /></mj-column></mj-section>
  </mj-body>
</mjml>`;
  const r = await mjml2html(source, { validationLevel: 'strict', keepComments: false });
  const plain = [o.title, '', o.lead, '', ...o.plain, '', '--', o.why, ...(o.leave === false ? [] : ['Choose your mails: {{PREFS}}', 'Unsubscribe: {{LEAVE}}']), env.siteUrl, s.newsletter.footer].join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return { subject: o.subject, html: r.html, text: plain };
}

const reelOf = (p: PostView) => p.videos.find((v) => v.status === 'published' && v.media);
const picture = (p: PostView) => (p.cover ? section(`<mj-image src="${x(abs(p.cover.ogUrl ?? p.cover.url))}" href="${x(abs(p.url))}" alt="${x(p.cover.alt || p.title)}" border="3px solid ${I}" border-radius="14px" padding="10px 20px" />`) : '');
interface Labels { read: string; reel: string }
function story(p: PostView, l: Labels): string {
  const reel = reelOf(p);
  return `${picture(p)}${section(`${text(`<h2 style="font-size:23px;line-height:1.25;font-weight:800"><a href="${x(abs(p.url))}" style="text-decoration:none;color:${I}">${x(p.title)}</a></h2>`)}${text(x(p.excerpt))}${button(`${l.read}, ${p.readingMinutes} min`, abs(p.url))}${reel ? button(l.reel, `${env.siteUrl}/reels?v=${reel.slug}`, false) : ''}`)}`;
}
const plainStory = (p: PostView, l: Labels) => { const reel = reelOf(p); return [p.title, p.excerpt, `${l.read}: ${abs(p.url)}`, ...(reel ? [`${l.reel}: ${env.siteUrl}/reels?v=${reel.slug}`] : []), '']; };
const line = section(`<mj-divider border-width="3px" border-color="${I}" padding="16px 20px" />`);
const lines = (t: string) => x(t).replace(/\r?\n/g, '<br/>');
const closing = (t: string) => (t.trim() ? text(lines(t), 'font-size="15px"') : '');

/** The texts of one mail with everything filled in. */
function words(s: Settings, kind: TemplateKind, w: Partial<Record<Token, string>> = {}) {
  const all = { site: s.siteName, ...w };
  return Object.fromEntries(Object.entries(textsOf(kind, s.mail)).map(([k, v]) => [k, say(v, all)])) as Record<string, string>;
}

export const confirmMail = (s: Settings) => {
  const t = words(s, 'confirm');
  return frame(s, {
    subject: t.subject!, preview: t.preview!, title: t.title!, lead: t.lead!, body: section(`${button(t.button!, '{{CONFIRM}}')}${closing(t.closing!)}<mj-spacer height="14px" />`),
    plain: [`${t.button}: {{CONFIRM}}`, '', t.closing!], why: t.why!, leave: false,
  });
};

export const welcomeMail = (s: Settings, posts: PostView[]) => {
  const n = s.newsletter, days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], t = words(s, 'welcome'), l = { read: 'Read it', reel: 'Watch the reel' };
  const get = [n.newPosts && 'A mail when a new story is out.', n.weekly && `Every ${days[n.weekday]}, a few picks from the archive.`].filter((v): v is string => !!v);
  return frame(s, {
    subject: t.subject!, preview: t.preview!, title: t.title!, lead: t.lead!,
    body: `${get.length ? section(text(`<strong>${x(t.get!)}</strong><ul style="padding-left:20px;margin-top:6px">${get.map((g) => `<li>${x(g)}</li>`).join('')}</ul>`, `container-background-color="${SOFT}" padding="14px 20px"`), 'padding="10px 34px"') : ''}${posts.length ? section(text(`<strong>${x(t.start!)}</strong>`, 'padding="16px 20px 0"')) + posts.map((p) => story(p, l)).join(line) : ''}${gap(22)}`,
    plain: [...get.map((g) => `- ${g}`), '', ...posts.flatMap((p) => plainStory(p, l))], why: t.why!,
  });
};

type Told = Pick<PostView, 'title' | 'excerpt' | 'readingMinutes'>;
const postWords = (s: Settings, p: Told) => words(s, 'new_post', { title: p.title, excerpt: p.excerpt, minutes: String(p.readingMinutes) });
export const postSubject = (s: Settings, p: Told) => postWords(s, p).subject!;
export const newPostMail = (s: Settings, p: PostView) => {
  const reel = reelOf(p), t = postWords(s, p);
  return frame(s, {
    subject: t.subject!, preview: t.preview!, title: t.title!, lead: t.lead!, lang: langOf(p),
    body: `${picture(p)}${p.takeaways?.length ? section(text(`<strong>${x(t.points!)}</strong><ul style="padding-left:20px;margin-top:6px">${p.takeaways.map((v) => `<li style="margin-bottom:6px">${x(v)}</li>`).join('')}</ul>`, `container-background-color="${Y}" padding="14px 20px"`), 'padding="12px 34px"') : ''}${section(`${button(t.button!, abs(p.url))}${reel ? button(t.reel!, `${env.siteUrl}/reels?v=${reel.slug}`, false) : ''}${closing(t.closing!)}<mj-spacer height="14px" />`)}`,
    plain: [...(p.takeaways ?? []).map((v) => `- ${v}`), '', `${t.button}: ${abs(p.url)}`, ...(reel ? [`${t.reel}: ${env.siteUrl}/reels?v=${reel.slug}`] : []), '', t.closing!], why: t.why!,
  });
};

const weekWords = (s: Settings, posts: { title: string }[]) => words(s, 'weekly', { count: posts.length === 1 ? 'One' : String(posts.length), picks: posts.length === 1 ? 'pick' : 'picks', first: posts[0]!.title, titles: posts.map((p) => p.title).join(' / ') });
export const weeklySubject = (s: Settings, posts: { title: string }[]) => weekWords(s, posts).subject!;
export const weeklyMail = (s: Settings, posts: PostView[]) => {
  const t = weekWords(s, posts), l = { read: t.button!, reel: t.reel! };
  return frame(s, { subject: t.subject!, preview: t.preview!, title: t.title!, lead: t.lead!, body: posts.map((p) => story(p, l)).join(line) + gap(22), plain: posts.flatMap((p) => plainStory(p, l)), why: t.why! });
};

/** To the owner, when a visitor reports something. */
export const reportMail = (s: Settings, r: { takedown: boolean; what: string; reason: string; details: string; link: string }) => frame(s, {
  subject: `${r.takedown ? 'Take-down request' : 'Report'}: ${r.what}`.slice(0, 180), preview: r.reason, title: r.takedown ? 'Somebody asks you to take content down' : 'Somebody reported content', lead: r.what,
  body: section(`${text(`<strong>${x(r.reason)}</strong><br/>${lines(r.details)}`, `container-background-color="${SOFT}" padding="14px 20px"`)}${button('Open the report', r.link)}<mj-spacer height="14px" />`),
  plain: [r.reason, '', r.details, '', `Open the report: ${r.link}`], why: 'The content is still live. You decide what happens with it.', leave: false,
});

export const testMail = (s: Settings) => frame(s, {
  subject: `Test mail from ${s.siteName}`, preview: 'Your mail settings work.', title: 'It works!', lead: 'This is a test from your admin panel. If you can read it, your newsletter can go out.',
  body: section(`${button('Open the site', env.siteUrl)}<mj-spacer height="14px" />`), plain: [], why: 'You sent this test yourself.', leave: false,
});

/** Puts the personal links in. */
export function fill(m: Mail, token: string): Mail {
  const at = (page: string) => `${env.siteUrl}/newsletter/${page}?t=${token}`;
  const put = (v: string) => v.replaceAll('{{CONFIRM}}', at('confirm')).replaceAll('{{PREFS}}', at('preferences')).replaceAll('{{LEAVE}}', at('unsubscribe'));
  const out = { subject: m.subject, html: put(m.html), text: put(m.text) };
  if (/\{\{[A-Z]+\}\}/.test(out.html + out.text)) throw new UserError('A link in the mail is missing.', 500);
  return out;
}
