import * as z from 'zod/mini';

/** Used by the forms in the browser and by the server, so both say the same thing. */
export const emailField = z.string({ error: 'Write your email address.' }).check(z.trim(), z.toLowerCase(), z.minLength(1, { error: 'Write your email address.', abort: true }), z.maxLength(254, 'That address is too long.'), z.email('Check the address. It should look like name@example.com.'));
export const subscribeInput = z.object({ email: emailField, source: z.optional(z.enum(['home', 'footer', 'article'])), website: z.optional(z.string()), captcha: z.optional(z.string()) });
export const REASONS = { too_many: 'Too many emails', not_useful: 'The topics are not for me', never_signed_up: 'I never signed up', other_place: 'I follow you somewhere else', other: 'Something else' } as const;
export type Reason = keyof typeof REASONS;
export const choicesInput = z.object({ newPosts: z.boolean(), weekly: z.boolean() });
export const leaveInput = z.object({ reason: z.optional(z.enum(Object.keys(REASONS) as [Reason, ...Reason[]])), note: z.optional(z.string().check(z.trim(), z.maxLength(500, 'Keep it under 500 characters.'))) });

/* Reports of content, and requests to take it down. */
export const REPORT_REASONS = { wrong: 'It is wrong or misleading', hate: 'Hate, insults or bullying', privacy: 'It shows private information', copyright: 'It uses my work without permission', adult: 'Violent or sexual content', spam: 'Spam or fraud', other: 'Something else' } as const;
export type ReportReason = keyof typeof REPORT_REASONS;
export const REPORT_ROLES = { owner: 'It is my own work', agent: 'I act for the owner', person: 'It shows me or my private information' } as const;
export type ReportRole = keyof typeof REPORT_ROLES;
const words = (ask: string, min: number, max: number) => z.string({ error: ask }).check(z.trim(), z.minLength(min, { error: ask, abort: true }), z.maxLength(max, `Keep it under ${max} characters.`));
const both = { url: words('Paste the address of the page.', 1, 500), comment: z.optional(z.string().check(z.maxLength(40))), website: z.optional(z.string()), captcha: z.optional(z.string()) };
export const reportInput = z.object({
  ...both, reason: z.enum(Object.keys(REPORT_REASONS) as [ReportReason, ...ReportReason[]], 'Choose what is wrong.'), details: words('Tell us in a sentence what is wrong.', 10, 3000),
  name: z.optional(z.string().check(z.trim(), z.maxLength(80, 'Keep it under 80 characters.'))), email: z.optional(z.union([z.literal(''), emailField], 'Check the address. It should look like name@example.com.')),
});
export const takedownInput = z.object({
  ...both, role: z.enum(Object.keys(REPORT_ROLES) as [ReportRole, ...ReportRole[]], 'Choose what you have to do with it.'), work: words('Tell us what the original is, with a link if there is one.', 5, 1000), details: words('Tell us which part should go, and why.', 10, 3000),
  name: words('Write your full name.', 2, 80), email: emailField, sure: z.literal(true, 'Tick the box to confirm.'),
});
export const firstError = (e: { issues: { message: string }[] }) => e.issues[0]!.message;

const SLIPS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail.in': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com', 'iclod.com': 'icloud.com', 'icloud.con': 'icloud.com',
};
/** "asha@gmial.com" gives "asha@gmail.com"; a normal address gives null. */
export function betterAddress(email: string): string | null {
  const at = email.lastIndexOf('@'), fix = SLIPS[email.slice(at + 1).toLowerCase()];
  return fix ? `${email.slice(0, at)}@${fix}` : null;
}
