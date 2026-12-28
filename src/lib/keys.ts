import { col } from './db';
import type { Secrets } from './types';

/** Keys saved on the Integrations page. Kept in memory for half a minute, because every public page asks for them. */
let cache: { at: number; keys: Omit<Secrets, '_id'> } | null = null;
export async function getKeys(): Promise<Omit<Secrets, '_id'>> {
  if (!cache || Date.now() - cache.at > 30_000) cache = { at: Date.now(), keys: (await (await col.secrets()).findOne({ _id: 'keys' })) ?? {} };
  return cache.keys;
}
export const forgetKeys = () => { cache = null; };
export async function smtpKeys() {
  const k = await getKeys();
  return k.smtpHost && k.smtpPort && k.smtpUser && k.smtpPassword && k.smtpFromEmail ? { host: k.smtpHost, port: Number(k.smtpPort), user: k.smtpUser, password: k.smtpPassword, fromName: k.smtpFromName ?? '', fromEmail: k.smtpFromEmail } : null;
}
export async function captchaKeys(): Promise<{ siteKey: string; secret: string } | null> {
  const k = await getKeys();
  return k.captchaSiteKey && k.captchaSecret ? { siteKey: k.captchaSiteKey, secret: k.captchaSecret } : null;
}
