import * as z from 'zod/mini';

/** Used by the forms in the browser and by the server, so both say the same thing. */
export const emailField = z.string({ error: 'Write your email address.' }).check(z.trim(), z.toLowerCase(), z.minLength(1, { error: 'Write your email address.', abort: true }), z.maxLength(254, 'That address is too long.'), z.email('Check the address. It should look like name@example.com.'));
export const subscribeInput = z.object({ email: emailField, source: z.optional(z.enum(['home', 'footer', 'article'])), website: z.optional(z.string()), captcha: z.optional(z.string()) });
export const REASONS = { too_many: 'Too many emails', not_useful: 'The topics are not for me', never_signed_up: 'I never signed up', other_place: 'I follow you somewhere else', other: 'Something else' } as const;
export type Reason = keyof typeof REASONS;
export const choicesInput = z.object({ newPosts: z.boolean(), weekly: z.boolean() });
export const leaveInput = z.object({ reason: z.optional(z.enum(Object.keys(REASONS) as [Reason, ...Reason[]])), note: z.optional(z.string().check(z.trim(), z.maxLength(500, 'Keep it under 500 characters.'))) });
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
