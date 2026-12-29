/** The words in the mails to subscribers. The owner can change every one of them in the admin panel. Used on the server and in the browser. */

export const TEMPLATE_KINDS = ['new_post', 'weekly', 'confirm', 'welcome'] as const;
export type TemplateKind = (typeof TEMPLATE_KINDS)[number];
/** What the owner changed. A missing text means the standard one. */
export type MailTexts = Partial<Record<TemplateKind, Record<string, string>>>;

export const TOKENS = {
  site: 'Name of your site', title: 'Title of the post', excerpt: 'Description of the post', minutes: 'Reading time in minutes', count: 'How many posts are in the mail', picks: '"pick" or "picks", to go with the number', first: 'Title of the first post', titles: 'All titles',
} as const;
export type Token = keyof typeof TOKENS;

export interface MailText { key: string; label: string; hint?: string; max: number; long?: boolean; text: string; /** Can be left out of the mail. */ optional?: boolean }
export interface Template { name: string; when: string; tokens: Token[]; texts: MailText[] }

const subject = (text: string): MailText => ({ key: 'subject', label: 'Subject', hint: 'The line people see in their inbox. About 50 characters fit on a phone.', max: 150, text });
const preview = (text: string): MailText => ({ key: 'preview', label: 'Preview line', hint: 'Shown in grey after the subject in most mail programs.', max: 200, text });
const title = (text: string): MailText => ({ key: 'title', label: 'Headline', hint: 'The big letters at the top of the mail.', max: 150, text });
const lead = (text: string): MailText => ({ key: 'lead', label: 'Opening text', max: 600, long: true, text });
const why = (text: string): MailText => ({ key: 'why', label: 'Why they get this mail', hint: 'In the black part at the bottom, above the links to change or stop the mails.', max: 200, text });

export const TEMPLATES: Record<TemplateKind, Template> = {
  new_post: {
    name: 'New post', when: 'Goes out a few minutes after a post is live, to everyone who wants new posts.', tokens: ['site', 'title', 'excerpt', 'minutes'],
    texts: [
      subject('{title}'), preview('{excerpt}'), title('{title}'), lead('{excerpt}'),
      { key: 'points', label: 'Title of the yellow box', hint: 'Above the short points of the article. The box is left out when a post has none.', max: 80, text: 'In short' },
      { key: 'button', label: 'Main button', max: 60, text: 'Read the full story, {minutes} min' }, { key: 'reel', label: 'Reel button', hint: 'Shown when the post has a reel.', max: 60, text: 'Watch the reel first' },
      { key: 'closing', label: 'Last line', max: 300, long: true, optional: true, text: 'Got a question about it? Leave a comment under the story. I read them.' }, why('You get this because you signed up on the site.'),
    ],
  },
  weekly: {
    name: 'Weekly mail', when: 'Goes out once a week with a few posts picked at random.', tokens: ['site', 'count', 'picks', 'first', 'titles'],
    texts: [
      subject('Your weekly {picks}: {first}'), preview('{titles}'), title('{count} to read this week'), lead('Picked at random from everything decoded so far. Maybe you missed one.'),
      { key: 'button', label: 'Button under each post', hint: 'The reading time is added after it.', max: 40, text: 'Read it' }, { key: 'reel', label: 'Reel button', max: 60, text: 'Watch the reel' }, why('You get this because you signed up on the site.'),
    ],
  },
  confirm: {
    name: 'Confirm address', when: 'The first mail after somebody signs up. They are on the list only after they press the button.', tokens: ['site'],
    texts: [
      subject('One tap to confirm your {site} mails'), preview('Then the next story comes to you.'), title('Is this really you?'), lead('Someone, hopefully you, typed this address on our site to get new stories by mail. Tap the button and you are in.'),
      { key: 'button', label: 'Button', max: 60, text: 'Yes, sign me up' }, { key: 'closing', label: 'Last line', max: 300, long: true, optional: true, text: 'Not you? Ignore this mail and nothing more will come.' }, why('This is a one-time mail.'),
    ],
  },
  welcome: {
    name: 'Welcome', when: 'Goes out right after somebody confirmed.', tokens: ['site'],
    texts: [
      subject('You are in. Welcome to {site}'), preview('What you will get, and where to start.'), title('You are in!'), lead('Thanks for signing up. I take apart the things we use every day and explain them in plain words.'),
      { key: 'get', label: 'Title of the grey box', hint: 'Above the list of mails they will get. That list follows your newsletter settings.', max: 80, text: 'What you will get' }, { key: 'start', label: 'Title above the example post', max: 80, text: 'A good place to start' }, why('You get this because you signed up on the site.'),
    ],
  },
};

/** What is wrong with a text, in words for the owner, or null. */
export function textProblem(kind: TemplateKind, key: string, value: string): string | null {
  const f = TEMPLATES[kind].texts.find((t) => t.key === key);
  if (!f) return `This mail has no text "${key}".`;
  if (!value.trim() && !f.optional) return `${f.label} cannot be empty.`;
  if (value.length > f.max) return `${f.label} can have ${f.max} characters at most.`;
  if (!f.long && /[\r\n]/.test(value)) return `${f.label} has to stay on one line.`;
  for (const m of value.matchAll(/\{([^{}]*)\}?/g)) if (!(TEMPLATES[kind].tokens as string[]).includes(m[1]!) || !m[0].endsWith('}')) return `"${m[0]}" does not work here. You can use ${TEMPLATES[kind].tokens.map((t) => `{${t}}`).join(', ')}.`;
  return null;
}
/** Every text of one mail: what the owner wrote, or else the standard one. */
export const textsOf = (kind: TemplateKind, own?: MailTexts): Record<string, string> => Object.fromEntries(TEMPLATES[kind].texts.map((t) => [t.key, own?.[kind]?.[t.key] ?? t.text]));
/** Fills in the {words}. What is filled in is never read again, so a title with braces stays as it is. */
export const say = (text: string, words: Partial<Record<Token, string>>) => text.replace(/\{(\w+)\}/g, (all, k: string) => words[k as Token] ?? all);
