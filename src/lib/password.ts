import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const derive = (pw: string, salt: Buffer) =>
  new Promise<Buffer>((ok, no) => scrypt(pw, salt, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? no(e) : ok(k))));

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString('base64')}.${(await derive(pw, salt)).toString('base64')}`;
}
export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [salt, key] = stored.split('.').map((p) => Buffer.from(p, 'base64'));
  if (!salt || !key) return false;
  const got = await derive(pw, salt);
  return got.length === key.length && timingSafeEqual(got, key);
}
