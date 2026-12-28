/** Languages a post or a video can be in. The keys are the codes browsers and search engines understand. */
export const LANGUAGES = { en: 'English', hi: 'Hindi', 'hi-Latn': 'Hinglish' } as const;
export type Lang = keyof typeof LANGUAGES;
export const LANGS = Object.keys(LANGUAGES) as [Lang, ...Lang[]];
/** The name of a language in that language, for the switch on the player. */
export const OWN_NAMES: Record<Lang, string> = { en: 'English', hi: 'हिन्दी', 'hi-Latn': 'Hinglish' };
export const langOf = (x: { language?: Lang } | null | undefined): Lang => x?.language ?? 'en';
export const langName = (x: { language?: Lang } | null | undefined) => LANGUAGES[langOf(x)];
