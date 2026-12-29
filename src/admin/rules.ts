import * as y from 'yup';
import { emailField } from '@/lib/address';

/** What the forms accept, checked while you type. The server checks the same again in lib/actions.ts. */

const HOSTS: Record<string, [RegExp, string]> = {
  instagram: [/(^|\.)instagram\.com$/, 'an instagram.com'], facebook: [/(^|\.)(facebook\.com|fb\.watch|fb\.com)$/, 'a facebook.com'], linkedin: [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'a linkedin.com'], youtube: [/(^|\.)(youtube\.com|youtu\.be)$/, 'a youtube.com'],
};
const parse = (v?: string | null) => { try { const u = new URL(v ?? ''); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
export const link = () => y.string().trim().default('').test('url', 'Paste the whole address, starting with https://', (v) => !v || !!parse(v));
export const linkOn = (k: string) => link().test('host', `This should be ${HOSTS[k]![1]} link.`, (v) => !v || !parse(v) || HOSTS[k]![0].test(parse(v)!.hostname));
export const socialRules = y.object({ instagram: linkOn('instagram'), youtube: linkOn('youtube'), facebook: linkOn('facebook'), linkedin: linkOn('linkedin') });
export const profileRules = socialRules.concat(y.object({ x: link(), threads: link(), whatsapp: link(), telegram: link(), github: link(), website: link() }));
export const text = (max: number, min = 0, what = 'This') => { const s = y.string().trim().default('').max(max, `Keep it under ${max} characters.`); return min ? s.required(`${what} cannot be empty.`).min(min, `${what} needs at least ${min} characters.`) : s; };
export const number = (min: number, max: number) => y.number().transform((v, o) => (o === '' || Number.isNaN(v) ? undefined : v)).typeError('Write a number.').required('Write a number.').integer('Write a whole number.').min(min, `At least ${min}.`).max(max, `At most ${max}.`);
export const slug = (needed = false) => { const s = y.string().trim().default('').max(100, 'Keep it under 100 characters.').matches(/^[a-z0-9-]*$/, 'Use small letters, numbers and hyphens only.'); return needed ? s.required('The address cannot be empty.') : s; };
export const email = () => y.string().trim().default('').required('Write an email address.').test('email', 'It should look like name@example.com.', (v) => !v || emailField.safeParse(v).success);
export const list = (max: number, what: string, each = 60) => y.array(y.string().trim().max(each, `Keep each one under ${each} characters.`).required()).default([]).max(max, `${max} ${what} at most.`);
export const username = () => y.string().trim().default('').required('Choose a username.').matches(/^[A-Za-z0-9][A-Za-z0-9._-]+$/, 'Letters, numbers, dots, hyphens and underscores. Start with a letter or number.').min(3, 'At least 3 characters.').max(30, 'At most 30 characters.');
export const newPassword = () => y.string().default('').required('Choose a password.').min(12, 'At least 12 characters. A few random words work well.');
export const path = () => y.string().trim().default('').required('Write the old address.').matches(/^\/(?!\/)\S*$/, 'Start with /, for example /old-page');

/** "0:18 Logging in", one per line. */
export const readChapters = (t: string) => t.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const m = /^(?:(\d+):)?(\d{1,3}):(\d{2})\s+(.+)$/.exec(l); return m ? { at: Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), title: m[4]!.trim() } : null; });
export const writeChapters = (c: { at: number; title: string }[] = []) => c.map((x) => `${Math.floor(x.at / 60)}:${String(Math.floor(x.at % 60)).padStart(2, '0')} ${x.title}`).join('\n');
export const chapters = () => y.string().default('').test('chapters', (v, c) => {
  const l = (v ?? '').split('\n').filter((x) => x.trim()), got = readChapters(v ?? ''), bad = got.findIndex((x) => !x || x.title.length < 2 || x.title.length > 80);
  if (l.length > 30) return c.createError({ message: '30 chapters at most.' });
  return bad < 0 || c.createError({ message: `Line ${bad + 1} should look like "0:18 Logging in".` });
});
