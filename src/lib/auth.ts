import type { APIContext } from 'astro';
import { col } from './db';
import { env } from './env';
import { hashPassword, verifyPassword } from './password';
import type { Token, User } from './types';
import { UserError, randomToken, sha256 } from './util';

export const COOKIE = env.adminUrl.startsWith('https:') ? '__Host-mdsession' : 'mdsession';
const SESSION_MS = 14 * 86400_000;

/* Failed sign-ins per address and per account. One process serves the site, so memory is enough. */
const fails = new Map<string, { n: number; until: number }>();
const WINDOW = 15 * 60_000;
function blocked(key: string, max: number) {
  const f = fails.get(key);
  if (f && f.until < Date.now()) { fails.delete(key); return false; }
  return !!f && f.n >= max;
}
function fail(key: string) {
  if (fails.size > 5000) for (const [k, v] of fails) if (v.until < Date.now()) fails.delete(k);
  const f = fails.get(key);
  fails.set(key, { n: (f && f.until > Date.now() ? f.n : 0) + 1, until: Date.now() + WINDOW });
}

let decoy: Promise<string> | undefined;

/** login is the email address or the username. */
export async function signIn(login: string, password: string, ip: string): Promise<string> {
  const keys: [string, number][] = [[`ip:${ip}`, 10], [`acct:${login.trim().toLowerCase()}`, 20]];
  if (keys.some(([k, max]) => blocked(k, max))) throw new UserError('Too many attempts. Try again in 15 minutes.', 429);
  const user = await (await col.users()).findOne({ $or: [{ email: login.trim().toLowerCase() }, { username: login.trim().toLowerCase() }] });
  // Always do the same work, so response time does not reveal which accounts exist.
  const ok = await verifyPassword(password, user?.passwordHash ?? (await (decoy ??= hashPassword(randomToken()))));
  if (!user || !ok) { keys.forEach(([k]) => fail(k)); throw new UserError('Wrong email, username or password.', 401); }
  keys.forEach(([k]) => fails.delete(k));
  const token = randomToken();
  await (await col.sessions()).insertOne({ _id: sha256(token), userId: user._id, expiresAt: new Date(Date.now() + SESSION_MS) });
  return token;
}

export const cookieOptions = { httpOnly: true, secure: env.adminUrl.startsWith('https:'), sameSite: 'lax', path: '/', maxAge: SESSION_MS / 1000 } as const;

export async function sessionUser(cookies: APIContext['cookies']): Promise<User | null> {
  const raw = cookies.get(COOKIE)?.value;
  if (!raw) return null;
  const s = await (await col.sessions()).findOne({ _id: sha256(raw), expiresAt: { $gt: new Date() } });
  return s ? (await col.users()).findOne({ _id: s.userId }) : null;
}

export async function signOut(cookies: APIContext['cookies']) {
  const raw = cookies.get(COOKIE)?.value;
  if (raw) await (await col.sessions()).deleteOne({ _id: sha256(raw) });
  cookies.delete(COOKIE, { path: '/', secure: cookieOptions.secure });
}

export async function changePassword(userId: string, current: string, next: string) {
  const u = await (await col.users()).findOne({ _id: userId });
  if (!u || !(await verifyPassword(current, u.passwordHash))) throw new UserError('The current password is wrong.', 403);
  if (next.length < 12) throw new UserError('Use at least 12 characters.');
  await (await col.users()).updateOne({ _id: userId }, { $set: { passwordHash: await hashPassword(next), passwordChangedAt: new Date() } });
  await (await col.sessions()).deleteMany({ userId });
}

/** Name, username and email. Asks for the password again, because these are what you sign in with. */
export async function saveProfile(userId: string, current: string, i: { name: string; username: string; email: string }) {
  const c = await col.users(), u = await c.findOne({ _id: userId });
  if (!u || !(await verifyPassword(current, u.passwordHash))) throw new UserError('The current password is wrong.', 403);
  const name = i.name.trim(), username = i.username.trim().toLowerCase(), email = i.email.trim().toLowerCase();
  if (name.length < 2 || name.length > 60) throw new UserError('Write a name of 2 to 60 characters.', 422);
  if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username)) throw new UserError('A username has 3 to 30 characters: letters, numbers, dots, dashes and underscores.', 422);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) throw new UserError('That is not an email address.', 422);
  if (await c.findOne({ _id: { $ne: userId }, $or: [{ email }, { username }] })) throw new UserError('Another account already uses that email or username.', 409);
  await c.updateOne({ _id: userId }, { $set: { name, username, email } });
}
/** Signs out every browser except the one that asks. */
export async function signOutOthers(userId: string, cookies: APIContext['cookies']) {
  const raw = cookies.get(COOKIE)?.value ?? '';
  return (await (await col.sessions()).deleteMany({ userId, _id: { $ne: sha256(raw) } })).deletedCount;
}

/* ------------------------------------------------------------------ API tokens */

export async function issueToken(t: Pick<Token, 'name' | 'kind' | 'userId'> & Partial<Pick<Token, 'clientId' | 'grantId'>>, ttlMs?: number): Promise<string> {
  const raw = randomToken({ personal: 'mdp_', access: 'mda_', refresh: 'mdr_' }[t.kind]);
  await (await col.tokens()).insertOne({ _id: sha256(raw), ...t, createdAt: new Date(), hint: raw.slice(-4), ...(ttlMs ? { expiresAt: new Date(Date.now() + ttlMs) } : {}) });
  return raw;
}

export async function bearer(request: Request): Promise<{ actor: string; userId: string } | null> {
  const raw = /^Bearer\s+(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!raw) return null;
  const c = await col.tokens();
  const t = await c.findOne({ _id: sha256(raw), kind: { $in: ['personal', 'access'] } });
  if (!t || (t.expiresAt && t.expiresAt <= new Date())) return null;
  if (!t.lastUsedAt || Date.now() - t.lastUsedAt.getTime() > 60_000) await c.updateOne({ _id: t._id }, { $set: { lastUsedAt: new Date() } });
  return { actor: t.name, userId: t.userId };
}

/** Only allow redirects to a path on this site. */
export const safeNext = (s: string | null | undefined) => (s && /^\/(?![/\\])[^\s\\]*$/.test(s) ? s : null);
