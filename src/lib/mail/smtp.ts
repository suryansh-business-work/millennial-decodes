import nodemailer, { type Transporter } from 'nodemailer';
import { env } from '../env';
import { smtpKeys } from '../keys';
import type { Mail } from './templates';

export type SmtpKeys = NonNullable<Awaited<ReturnType<typeof smtpKeys>>>;

const onThisMachine = (h: string) => h === 'localhost' || h === '127.0.0.1';
const open = (k: SmtpKeys, pool: boolean) => nodemailer.createTransport({
  host: k.host, port: k.port, secure: k.port === 465, requireTLS: k.port !== 465 && !onThisMachine(k.host), ignoreTLS: onThisMachine(k.host) && k.port !== 465,
  auth: { user: k.user, pass: k.password }, connectionTimeout: 12_000, greetingTimeout: 12_000, socketTimeout: 30_000, disableFileAccess: true, disableUrlAccess: true, ...(pool ? { pool: true as const, maxConnections: 1, maxMessages: 50 } : {}),
});

let cur: { id: string; t: Transporter } | null = null;
function transporter(k: SmtpKeys) {
  const id = JSON.stringify(k);
  if (cur?.id !== id) { cur?.t.close(); cur = { id, t: open(k, true) as Transporter }; }
  return cur.t;
}

type SmtpError = Error & { code?: string; responseCode?: number; command?: string };
/** What went wrong, in words a person can act on. */
export function whyMail(e: unknown): string {
  const x = e as SmtpError, said = x.message.replace(/\s+/g, ' ').slice(0, 220);
  if (x.code === 'EAUTH') return 'The mail server does not accept the user name or password. Gmail and Outlook need an app password, not your normal one.';
  if (x.code === 'EDNS' || /ENOTFOUND|EAI_AGAIN/.test(said)) return 'There is no mail server with this name. Check the host.';
  if (x.code === 'ETIMEDOUT' || x.code === 'ECONNECTION' || x.code === 'ESOCKET') return /certificate|self.signed|wrong version|SSL|TLS/i.test(said) ? `The secure connection failed. Port 465 and 587 work differently, so try the other one. (${said})` : `The mail server did not answer on this port. Try 465 or 587. (${said})`;
  return said;
}
/** person: this address does not work. server: nothing can go out right now. later: worth another try. */
export function blame(e: unknown): 'person' | 'server' | 'later' {
  const x = e as SmtpError, code = x.responseCode ?? 0;
  if (x.code === 'EAUTH' || ['EDNS', 'ECONNECTION', 'ESOCKET', 'ETIMEDOUT', 'ETLS'].includes(x.code ?? '')) return 'server';
  if (x.command === 'RCPT TO' && /5\.1\.[0-9]|user unknown|no such user|does not exist|mailbox (unavailable|not found)|invalid (recipient|mailbox)/i.test(x.message) && code >= 550) return 'person';
  return 'later';
}

export async function checkSmtp(k: SmtpKeys) { const t = open(k, false); try { await t.verify(); } finally { t.close(); } }

export async function sendMail(to: string, m: Mail, o: { token?: string; id: string }) {
  const k = await smtpKeys();
  if (!k) throw Object.assign(new Error('Mail is not connected.'), { code: 'ECONNECTION' });
  const oneClick = o.token && `${env.siteUrl}/newsletter/one-click?t=${o.token}`;
  await transporter(k).sendMail({
    from: { name: k.fromName, address: k.fromEmail }, to, subject: m.subject, html: m.html, text: m.text, messageId: `<${o.id.replace(/[^\w.-]/g, '-')}@${new URL(env.siteUrl).hostname}>`,
    headers: { 'Auto-Submitted': 'auto-generated', ...(oneClick ? { 'List-Unsubscribe': `<${oneClick}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : {}) },
  });
}
