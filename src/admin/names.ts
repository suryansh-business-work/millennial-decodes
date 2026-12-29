import { LANGS, LANGUAGES, type Lang } from '@/lib/lang';
export const languages = LANGS.map((l) => [l, LANGUAGES[l]] as [Lang, string]);
export const langName = (l?: string) => LANGUAGES[l as Lang] ?? 'English';
export const FOUR = [['instagram', 'Instagram', 'https://www.instagram.com/reel/...'], ['youtube', 'YouTube Short or video', 'https://youtube.com/shorts/...'], ['facebook', 'Facebook', 'https://www.facebook.com/reel/...'], ['linkedin', 'LinkedIn', 'https://www.linkedin.com/posts/...']] as const;
export const PROFILES = [['youtube', 'YouTube'], ['instagram', 'Instagram'], ['facebook', 'Facebook'], ['linkedin', 'LinkedIn'], ['x', 'X'], ['threads', 'Threads'], ['whatsapp', 'WhatsApp channel'], ['telegram', 'Telegram'], ['github', 'GitHub'], ['website', 'Website']] as const;
/** Every key present, so a form starts complete and an emptied field removes the link. */
export const filled = (keys: readonly (readonly [string, ...string[]])[], from?: Record<string, string | undefined>) => Object.fromEntries(keys.map(([k]) => [k, from?.[k] ?? ''])) as Record<string, string>;
