import mjml2html from 'mjml';
import { env } from '../env';
import { langOf } from '../lang';
import { abs } from '../seo';
import type { PostView, Settings } from '../types';
import { UserError, escapeXml as x } from '../util';

/** The newsletter in the look of the site, written in MJML. {{CONFIRM}}, {{PREFS}} and {{LEAVE}} become personal links when a mail goes out. */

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
      ${text(x(o.lead), 'font-size="18px"')}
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
function story(p: PostView): string {
  const reel = reelOf(p);
  return `${picture(p)}${section(`${text(`<h2 style="font-size:23px;line-height:1.25;font-weight:800"><a href="${x(abs(p.url))}" style="text-decoration:none;color:${I}">${x(p.title)}</a></h2>`)}${text(x(p.excerpt))}${button(`Read it, ${p.readingMinutes} min`, abs(p.url))}${reel ? button('Watch the reel', `${env.siteUrl}/reels?v=${reel.slug}`, false) : ''}`)}`;
}
const plainStory = (p: PostView) => { const reel = reelOf(p); return [p.title, p.excerpt, `Read: ${abs(p.url)}`, ...(reel ? [`Reel: ${env.siteUrl}/reels?v=${reel.slug}`] : []), '']; };
const line = section(`<mj-divider border-width="3px" border-color="${I}" padding="16px 20px" />`);
const WHY = 'You get this because you signed up on the site.';

export const confirmMail = (s: Settings) => frame(s, {
  subject: `One tap to confirm your ${s.siteName} mails`, preview: 'Then the next story comes to you.', title: 'Is this really you?',
  lead: 'Someone, hopefully you, typed this address on our site to get new stories by mail. Tap the button and you are in.',
  body: section(`${button('Yes, sign me up', '{{CONFIRM}}')}${text('Not you? Ignore this mail and nothing more will come.', 'font-size="15px"')}<mj-spacer height="14px" />`),
  plain: ['Yes, sign me up: {{CONFIRM}}', '', 'Not you? Ignore this mail and nothing more will come.'], why: 'This is a one-time mail.', leave: false,
});

export const welcomeMail = (s: Settings, posts: PostView[]) => {
  const n = s.newsletter, days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const get = [n.newPosts && 'A mail when a new story is out.', n.weekly && `Every ${days[n.weekday]}, a few picks from the archive.`].filter((v): v is string => !!v);
  return frame(s, {
    subject: `You are in. Welcome to ${s.siteName}`, preview: 'What you will get, and where to start.', title: 'You are in!',
    lead: 'Thanks for signing up. I take apart the things we use every day and explain them in plain words.',
    body: `${get.length ? section(text(`<strong>What you will get</strong><ul style="padding-left:20px;margin-top:6px">${get.map((g) => `<li>${x(g)}</li>`).join('')}</ul>`, `container-background-color="${SOFT}" padding="14px 20px"`), 'padding="10px 34px"') : ''}${posts.length ? section(text('<strong>A good place to start</strong>', 'padding="16px 20px 0"')) + posts.map(story).join(line) : ''}${gap(22)}`,
    plain: [...get.map((g) => `- ${g}`), '', ...posts.flatMap(plainStory)], why: WHY,
  });
};

export const newPostMail = (s: Settings, p: PostView) => {
  const reel = reelOf(p);
  return frame(s, {
    subject: p.title, preview: p.excerpt, title: p.title, lead: p.excerpt, lang: langOf(p),
    body: `${picture(p)}${p.takeaways?.length ? section(text(`<strong>In short</strong><ul style="padding-left:20px;margin-top:6px">${p.takeaways.map((t) => `<li style="margin-bottom:6px">${x(t)}</li>`).join('')}</ul>`, `container-background-color="${Y}" padding="14px 20px"`), 'padding="12px 34px"') : ''}${section(`${button(`Read the full story, ${p.readingMinutes} min`, abs(p.url))}${reel ? button('Watch the reel first', `${env.siteUrl}/reels?v=${reel.slug}`, false) : ''}${text('Got a question about it? Leave a comment under the story. I read them.', 'font-size="15px"')}<mj-spacer height="14px" />`)}`,
    plain: [...(p.takeaways ?? []).map((t) => `- ${t}`), '', `Read the full story: ${abs(p.url)}`, ...(reel ? [`Watch the reel: ${env.siteUrl}/reels?v=${reel.slug}`] : [])], why: WHY,
  });
};

export const weeklySubject = (posts: { title: string }[]) => (posts.length > 1 ? `Your weekly picks: ${posts[0]!.title}` : `Your weekly pick: ${posts[0]!.title}`);
export const weeklyMail = (s: Settings, posts: PostView[]) => frame(s, {
  subject: weeklySubject(posts), preview: posts.map((p) => p.title).join(' / '), title: posts.length > 1 ? `${posts.length} to read this week` : 'One to read this week',
  lead: 'Picked at random from everything decoded so far. Maybe you missed one.', body: posts.map(story).join(line) + gap(22), plain: posts.flatMap(plainStory), why: WHY,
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
