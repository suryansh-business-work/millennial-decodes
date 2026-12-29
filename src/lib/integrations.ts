import { col } from './db';
import { ikCheck } from './imagekit';
import { forgetKeys, getKeys } from './keys';
import { checkSmtp, whyMail } from './mail/smtp';
import { AiError, askAi, modelInUse, why } from './moderate';
import { retryNow } from './newsletter';
import { checkSlack } from './slack';
import type { Secrets } from './types';
import { UserError } from './util';

type Key = Exclude<keyof Secrets, '_id'>;
type Values = Partial<Record<Key, string>>;
/** bad: the key is certainly wrong, so it is not saved. Without it, a problem is shown but the key is kept. */
interface Result { ok: boolean; message: string; bad?: boolean }
interface Field { key: Key; label: string; placeholder: string; hint: string; secret: boolean; shape: RegExp; wrong: string }
export interface Integration {
  id: 'smtp' | 'openai' | 'recaptcha' | 'analytics' | 'imagekit' | 'slack'; name: string; logo: string; what: string; on: string; off: string; fields: Field[]; steps: string[]; link: { href: string; text: string }; note?: string;
  test(v: Values): Promise<Result>;
}
const noNet = { ok: false, message: 'The service could not be reached from your server. Try again in a moment.' };

/** Slack fills in its own form from this, so no permission can be forgotten. */
const SLACK_APP = JSON.stringify({
  display_information: { name: 'Millennial Decodes', description: 'News from the blog', background_color: '#111111' },
  features: { bot_user: { display_name: 'Millennial Decodes', always_online: true } },
  oauth_config: { scopes: { bot: ['chat:write', 'chat:write.public', 'channels:read', 'groups:read', 'channels:manage'] } },
});

export const INTEGRATIONS: Integration[] = [
  {
    id: 'smtp', name: 'Email (SMTP)', logo: '/logos/smtp.svg', what: 'Your own mailbox, used to send the newsletter.',
    on: 'New subscribers, new posts and the weekly mail go out by themselves.', off: 'People can sign up, but no mail goes out yet.',
    fields: [
      { key: 'smtpHost', label: 'Mail server', placeholder: 'smtp.hostinger.com', hint: 'Hostinger: smtp.hostinger.com. Gmail: smtp.gmail.com. Outlook: smtp.office365.com.', secret: false, shape: /^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i, wrong: 'The mail server is a name like smtp.example.com, without https' },
      { key: 'smtpPort', label: 'Port', placeholder: '465', hint: '465 or 587. Both are encrypted.', secret: false, shape: /^([1-9]\d{1,4})$/, wrong: 'The port is a number, usually 465 or 587' },
      { key: 'smtpUser', label: 'User name', placeholder: 'hello@millennialdecodes.com', hint: 'Usually the full email address.', secret: false, shape: /^\S{2,200}$/, wrong: 'The user name has no spaces' },
      { key: 'smtpPassword', label: 'Password', placeholder: 'The password of the mailbox', hint: 'For Gmail and Outlook, make an app password.', secret: true, shape: /^.{4,300}$/, wrong: 'That password is too short' },
      { key: 'smtpFromName', label: 'Sender name', placeholder: 'Millennial Decodes', hint: 'What people see in their inbox.', secret: false, shape: /^[^<>"\r\n]{2,60}$/, wrong: 'The sender name needs 2 to 60 characters, without quotes' },
      { key: 'smtpFromEmail', label: 'Sender address', placeholder: 'hello@millennialdecodes.com', hint: 'Use an address of the same mailbox, or mails can end up in spam.', secret: false, shape: /^[^\s@<>]+@[^\s@<>]+\.[a-z]{2,}$/i, wrong: 'The sender address should look like name@example.com' },
    ],
    steps: ['Make a mailbox on your own domain. In Hostinger, open Emails and add one.', 'Open its settings for mail apps and copy the server, port and user name.', 'Check that SPF, DKIM and DMARC are set for the domain. Your mail provider shows how. Without them many mails land in spam.'],
    link: { href: 'https://hpanel.hostinger.com/emails', text: 'Open Hostinger Emails' }, note: 'The test signs in to the mail server and sends nothing. You can send yourself a real test mail on the Newsletter page.',
    async test(v) {
      try { await checkSmtp({ host: v.smtpHost!, port: Number(v.smtpPort), user: v.smtpUser!, password: v.smtpPassword!, fromName: v.smtpFromName!, fromEmail: v.smtpFromEmail! }); return { ok: true, message: 'Signed in to the mail server. Now send yourself a test mail on the Newsletter page.' }; }
      catch (e) { return { ok: false, message: whyMail(e), bad: (e as { code?: string }).code === 'EAUTH' }; }
    },
  },
  {
    id: 'openai', name: 'OpenAI', logo: '/logos/openai.svg', what: 'Reads every new comment and publishes it only when it is fine.',
    on: 'New comments are checked by AI before they appear.', off: 'Every new comment waits for you.',
    fields: [{ key: 'openaiKey', label: 'API key', placeholder: 'sk-...', hint: 'Shown only once by OpenAI, so copy it when you create it.', secret: true, shape: /^sk-[\w-]{20,}$/, wrong: 'An OpenAI key starts with sk-' }],
    steps: ['Open the API keys page and sign in.', 'Choose "Create new secret key" and copy it.', 'Add a little credit under Billing. A ChatGPT subscription does not include API use.'],
    link: { href: 'https://platform.openai.com/api-keys', text: 'Open OpenAI API keys' }, note: 'The name and text of a comment are sent to OpenAI for this check. The test sends one sample comment.',
    async test(v) {
      try {
        const r = await askAi({ name: 'Asha', text: 'Loved this one, the toll gate example made it click.', page: 'Connection test' }, await modelInUse(), v.openaiKey!);
        return { ok: true, message: `Connected. A friendly sample comment was labelled "${r.label.replace('_', ' ')}".` };
      } catch (e) { return { ok: false, message: `OpenAI said no: ${why(e)}`, bad: e instanceof AiError && e.status === 401 }; }
    },
  },
  {
    id: 'recaptcha', name: 'Google reCAPTCHA', logo: '/logos/recaptcha.svg', what: 'The "I\'m not a robot" box under the comment form.',
    on: 'Visitors tick the box before they comment.', off: 'No box is shown. Limits per visitor still apply.',
    fields: [
      { key: 'captchaSiteKey', label: 'Site key', placeholder: '6L...', hint: 'Public. It appears in the page.', secret: false, shape: /^[\w-]{30,60}$/, wrong: 'That does not look like a site key' },
      { key: 'captchaSecret', label: 'Secret key', placeholder: '6L...', hint: 'Private. In Google Cloud it is called the legacy secret key.', secret: true, shape: /^[\w-]{30,60}$/, wrong: 'That does not look like a secret key' },
    ],
    steps: ['Open the reCAPTCHA admin and add a site.', 'Choose the type: Challenge (v2), "I\'m not a robot" checkbox.', 'Add the domain millennialdecodes.com and copy both keys.'],
    link: { href: 'https://www.google.com/recaptcha/admin/create', text: 'Open reCAPTCHA admin' },
    async test(v) {
      try {
        const signal = AbortSignal.timeout(10_000);
        const [a, page] = await Promise.all([
          fetch('https://www.google.com/recaptcha/api/siteverify', { method: 'POST', body: new URLSearchParams({ secret: v.captchaSecret!, response: 'connection-test' }), signal }).then((r) => r.json() as Promise<{ 'error-codes'?: string[] }>),
          fetch(`https://www.google.com/recaptcha/api/fallback?k=${encodeURIComponent(v.captchaSiteKey!)}`, { signal }).then((r) => r.text()),
        ]);
        if (a['error-codes']?.includes('invalid-input-secret')) return { ok: false, bad: true, message: 'Google does not accept the secret key.' };
        // Google answers an unknown site key with an error page instead of a challenge.
        if (/Sorry, something went wrong/i.test(page)) return { ok: false, message: 'Google does not seem to know this site key. Check that you copied the site key, and that the type is the v2 checkbox.' };
        return { ok: true, message: 'Google answered. After saving, open any article and tick the box once to be sure the domain is right.' };
      } catch { return noNet; }
    },
  },
  {
    id: 'analytics', name: 'Google Analytics', logo: '/logos/analytics.svg', what: 'Counts visits and shows where people come from.',
    on: 'The Google tag is on every public page.', off: 'Visits are not counted.',
    fields: [{ key: 'analyticsId', label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX', hint: 'Not a secret. It starts with G-.', secret: false, shape: /^G-[A-Z0-9]{6,14}$/, wrong: 'A measurement ID looks like G-XXXXXXXXXX' }],
    steps: ['Open Google Analytics and create a property for the blog.', 'Add a web data stream with the address of your site.', 'Copy the Measurement ID shown in the stream details.'],
    link: { href: 'https://analytics.google.com/analytics/web/', text: 'Open Google Analytics' }, note: 'The admin panel is never counted.',
    async test(v) {
      try {
        const js = await (await fetch(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(v.analyticsId!)}`, { signal: AbortSignal.timeout(12_000) })).text();
        // The script of a real property carries its settings; for an unknown ID Google sends a bare one.
        return js.includes('__ogt_') ? { ok: true, message: 'Google knows this ID. After saving, visit your site and look at Reports, Realtime.' }
          : { ok: false, message: 'The ID has the right form, but Google has no settings for it yet. Check it for typing mistakes. A brand new stream can need a little time.' };
      } catch { return noNet; }
    },
  },
  {
    id: 'imagekit', name: 'ImageKit', logo: '/logos/imagekit.svg', what: 'A second place for images and videos, outside your server.',
    on: 'You can choose ImageKit when you upload.', off: 'Uploads are saved on your server only.',
    fields: [{ key: 'imagekitPrivateKey', label: 'Private key', placeholder: 'private_...', hint: 'The standard private key. The public key is not needed.', secret: true, shape: /^private_\S{10,}$/, wrong: 'The private key starts with private_' }],
    steps: ['Sign in to ImageKit.', 'Open Developer options, then API keys.', 'Reveal the standard private key and copy it.'],
    link: { href: 'https://imagekit.io/dashboard/developer/api-keys', text: 'Open ImageKit API keys' }, note: 'The free plan holds 3 GB, with up to 100 MB per video and 25 MB per image.',
    async test(v) {
      try {
        const r = await ikCheck(v.imagekitPrivateKey!);
        return r.status === 200 ? { ok: true, message: 'Connected. ImageKit now shows up as a choice when you upload.' } : { ok: false, bad: r.status === 401 || r.status === 403, message: `ImageKit said no: ${r.body.message ?? r.status}` };
      } catch (e) { return { ok: false, message: (e as Error).message }; }
    },
  },
  {
    id: 'slack', name: 'Slack', logo: '/logos/slack.svg', what: 'Tells you in Slack about likes, comments, subscribers, posts and deployments.',
    on: 'Choose the channels on the Slack alerts page.', off: 'You get no messages in Slack.',
    fields: [{ key: 'slackToken', label: 'Bot token', placeholder: 'xoxb-...', hint: 'In the settings of your Slack app, under OAuth & Permissions.', secret: true, shape: /^xoxb-[\w-]{20,}$/, wrong: 'A bot token starts with xoxb-' }],
    steps: ['Press the button below. Slack opens with the app filled in. Choose your workspace and create it.', 'Choose "Install to Workspace" and allow it.', 'Open OAuth & Permissions and copy the Bot User OAuth Token.', 'Save it here, then open Slack alerts in the menu and choose the channels.'],
    link: { href: `https://api.slack.com/apps?new_app=1&manifest_json=${encodeURIComponent(SLACK_APP)}`, text: 'Create the Slack app' }, note: 'The app can post messages, see the names of channels and create channels. It cannot read what people write.',
    test: (v) => checkSlack(v.slackToken!),
  },
];

const find = (id: string) => { const i = INTEGRATIONS.find((x) => x.id === id); if (!i) throw new UserError('Unknown integration.', 404); return i; };
/** What was typed, with saved keys for the fields left empty. */
async function values(i: Integration, typed: Record<string, string>): Promise<Values> {
  const saved = await getKeys(), out: Values = {};
  for (const f of i.fields) {
    const v = typed[f.key]?.trim() || saved[f.key];
    if (!v) throw new UserError(`Fill in the ${f.label.toLowerCase()}.`, 422);
    if (!f.shape.test(v)) throw new UserError(`${f.wrong}.`, 422);
    out[f.key] = v;
  }
  return out;
}
export const testIntegration = async (id: string, typed: Record<string, string>) => { const i = find(id), { ok, message } = await i.test(await values(i, typed)); return { ok, message }; };
export async function saveIntegration(id: string, typed: Record<string, string>) {
  const i = find(id), v = await values(i, typed), r = await i.test(v);
  if (r.bad) throw new UserError(`${r.message} Nothing was saved.`, 422);
  await (await col.secrets()).updateOne({ _id: 'keys' }, { $set: v }, { upsert: true });
  forgetKeys();
  if (id === 'smtp') retryNow();
  return { ok: r.ok, message: r.ok ? r.message : `Saved, but look at this: ${r.message}` };
}
export async function disconnectIntegration(id: string) {
  await (await col.secrets()).updateOne({ _id: 'keys' }, { $unset: Object.fromEntries(find(id).fields.map((f) => [f.key, ''])) as Record<Key, ''> });
  forgetKeys();
}
/** For the page: which are connected, and how a saved key ends. Secrets themselves never leave the server. */
export async function integrationStates() {
  const k = await getKeys();
  return INTEGRATIONS.map(({ test: _test, ...i }) => ({ ...i, connected: i.fields.every((f) => k[f.key]), fields: i.fields.map(({ shape, ...f }) => ({ ...f, rule: shape.source, flags: shape.flags, value: f.secret ? '' : k[f.key] ?? '', ends: f.secret && k[f.key] ? k[f.key]!.slice(-4) : '' })) }));
}
