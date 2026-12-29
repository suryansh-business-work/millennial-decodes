import type { Reason, ReportReason, ReportRole } from './address';
import type { Lang } from './lang';
import type { MailTexts } from './mail/texts';

export interface Social { instagram?: string; facebook?: string; linkedin?: string; youtube?: string }
export interface ProfileLinks extends Social { x?: string; threads?: string; whatsapp?: string; telegram?: string; github?: string; website?: string }

export interface Media {
  _id: string;
  kind: 'image' | 'video';
  filename: string;
  url: string;
  mime: string;
  size: number;
  width: number;
  height: number;
  duration?: number;
  codec?: string;
  /** Smaller WebP renditions, for images and for video posters. */
  variants: { url: string; width: number }[];
  /** 1200x630 JPEG for link previews. */
  ogUrl?: string;
  posterUrl?: string;
  /** The second the poster was taken from. The preview clip starts there. */
  posterAt?: number;
  /** Lighter 720p copy for streaming. Empty when the original is already light, missing while it is being made. */
  webUrl?: string;
  /** Eight silent seconds for cards and the home slider. */
  previewUrl?: string;
  previewAt?: number;
  alt: string;
  caption: string;
  generated?: boolean;
  /** Where the files live. Missing means this server. */
  store?: 'imagekit';
  /** The ids ImageKit gave to those files, needed to delete them. */
  remote?: Remote[];
  createdAt: Date;
}
export interface Remote { url: string; id: string; size: number }
export interface Category { _id: string; slug: string; name: string; description: string; color: Color; order: number; seoTitle?: string; seoDescription?: string }
export type Color = 'yellow' | 'pink' | 'ink' | 'white';
export interface Tag { _id: string; slug: string; name: string; description: string }
export interface Author { _id: string; slug: string; name: string; role: string; bio: string; avatarId?: string; links: ProfileLinks }
export interface Chapter { at: number; title: string }
export interface Version { language: Lang; mediaId: string; transcript: string; chapters?: Chapter[]; social?: Social }
export interface Video {
  _id: string; slug: string; title: string; description: string; mediaId?: string; transcript: string; chapters?: Chapter[]; language?: Lang;
  /** The same video spoken in other languages. The fields above are the main version, the one that plays first. */
  versions?: Version[];
  /** Show the outro when it ends. Missing means yes. */
  endCard?: boolean;
  social: Social; status: 'draft' | 'published'; publishedAt: Date | null; createdAt: Date; updatedAt: Date;
}
export interface TocItem { id: string; text: string; level: number }
export interface Seo { title?: string; description?: string; keywords?: string[]; canonical?: string; noindex?: boolean }
export interface Post {
  _id: string; slug: string; title: string; excerpt: string; content: string;
  html: string; toc: TocItem[]; words: number; readingMinutes: number;
  status: 'draft' | 'published' | 'trash'; publishedAt: Date | null; featured: boolean;
  category: string | null; tags: string[]; author: string | null;
  coverId?: string; videoIds: string[]; related: string[]; social: Social;
  takeaways?: string[]; faq: { question: string; answer: string }[]; seo: Seo; createdAt: Date; updatedAt: Date;
  /** The language of the article. Missing means English. */
  language?: Lang;
  /** False until the owner was told on Slack that it is live. Missing on posts from before that existed. */
  announced?: boolean;
  /** Mail to subscribers: off = do not send, wait = goes out soon after the post is live, sent, late = it was too old when mail started to work. */
  mail?: { state: 'off' | 'wait' | 'sent' | 'late'; run?: string };
}
export interface CommentSettings {
  enabled: boolean;
  /** Let the AI check publish comments it finds fine. Off: every comment waits for a person. */
  autoPublish: boolean;
  /** What to do with negative but civil comments. */
  criticism: 'hold' | 'publish';
  blockedWords: string[]; model: string; dailyChecks: number;
}
export interface NewsletterSettings {
  /** Show the sign-up forms. */
  enabled: boolean;
  /** Ask new people to confirm their address first. */
  confirm: boolean;
  newPosts: boolean;
  /** Minutes between a post going live and its mail, to leave time for a correction. */
  delayMinutes: number;
  weekly: boolean; weekday: number; hour: number; weeklyCount: number;
  perMinute: number; perDay: number;
  /** Shown at the bottom of every mail, for example a postal address. */
  footer: string;
}
export interface Settings {
  _id: 'site'; siteName: string; tagline: string; comments: CommentSettings; newsletter: NewsletterSettings; heroTitle: string; heroText: string; description: string; about: string;
  links: ProfileLinks; defaultAuthor: string; postsPerPage: number; googleVerification?: string; bingVerification?: string;
  /** Which Slack channel hears about what. An event without a channel is silent. */
  slack?: Partial<Record<SlackEvent, SlackChannel>>;
  /** Words of the mails that the owner changed. */
  mail?: MailTexts;
}
export type SlackEvent = 'post_live' | 'newsletter_sent' | 'like' | 'share' | 'comment_live' | 'comment_waiting' | 'report_new' | 'subscriber_new' | 'subscriber_left' | 'deploy' | 'problem';
export interface SlackChannel { id: string; name: string }
export interface Revision { _id: string; postId: string; title: string; content: string; excerpt: string; at: Date; by: string }
export interface Activity { _id: string; at: Date; actor: string; via: string; action: string; summary: string; ok: boolean }
/** A short link to an article. The first code is the one that is shared, the others are older ones that still work. */
export interface ShortLink { _id: string; postId: string; codes: string[]; label: string; main: boolean; createdAt: Date }
export interface Click {
  _id: string; linkId: string; postId: string; code: string; at: Date;
  ip: string; visitor: string; ua: string; bot: boolean; device: string; os: string; browser: string; model?: string;
  source: string; referrer?: string; referrerHost?: string; language?: string; utm?: Record<string, string>;
  country?: string; countryCode?: string; region?: string; city?: string; latitude?: number; longitude?: number; network?: string;
  /* sent by the page itself */
  screen?: string; viewport?: string; pixelRatio?: number; timezone?: string; languages?: string; connection?: string; touch?: boolean; seconds?: number; scrolled?: number;
}
export interface Redirect { _id: string; from: string; to: string; permanent: boolean }
export interface User { _id: string; email: string; username?: string; name: string; passwordHash: string; createdAt: Date; passwordChangedAt?: Date }
export interface Token {
  _id: string; name: string; kind: 'personal' | 'access' | 'refresh'; userId: string; clientId?: string; grantId?: string;
  createdAt: Date; lastUsedAt?: Date; expiresAt?: Date; hint: string;
}
export interface OAuthClient { _id: string; name: string; redirectUris: string[]; createdAt: Date }
export interface OAuthCode { _id: string; clientId: string; userId: string; redirectUri: string; challenge: string; expiresAt: Date }
export interface UploadTicket { _id: string; filename: string; alt: string; caption: string; actor: string; store?: 'imagekit'; expiresAt: Date; mediaId?: string; usedAt?: Date }

export type CommentStatus = 'published' | 'held' | 'rejected';
export interface Comment {
  _id: string; thread: string; parent: string | null; name: string; body: string; by: 'visitor' | 'team'; visitor: string; status: CommentStatus;
  check: { by: 'ai' | 'rules' | 'person' | 'none'; label: string; reason: string }; createdAt: Date;
}
export interface TakenDown { kind: 'post' | 'video' | 'comment'; id: string }
/** Something a visitor reported. It stays live until the owner decides. */
export interface Report {
  _id: string; kind: 'report' | 'takedown'; reason: ReportReason; details: string;
  target: { kind: 'post' | 'video' | 'comment' | 'page'; id?: string; title: string; url: string; /** The words of a reported comment. */ quote?: string };
  name?: string; email?: string;
  /** For take-down requests: the original, and what the person has to do with it. */
  work?: string; role?: ReportRole;
  status: 'open' | 'taken_down' | 'kept'; note?: string; createdAt: Date; decidedAt?: Date; decidedBy?: string;
  /** What went offline with the decision, so it can come back. */
  took?: TakenDown[];
}
export interface Like { _id: string; thread: string; at: Date }
/** Keys saved on the Integrations page. Secret ones are never sent to a browser or to MCP. */
export interface Secrets { _id: 'keys'; openaiKey?: string; captchaSiteKey?: string; captchaSecret?: string; analyticsId?: string; imagekitPrivateKey?: string;
  slackToken?: string; smtpHost?: string; smtpPort?: string; smtpUser?: string; smtpPassword?: string; smtpFromName?: string; smtpFromEmail?: string }

export type SubscriberStatus = 'pending' | 'active' | 'unsubscribed' | 'bounced';
export interface Subscriber {
  _id: string; email: string; status: SubscriberStatus;
  /** Goes into the links of their mails. Whoever has it can change these settings, and nothing else. */
  token: string;
  prefs: { newPosts: boolean; weekly: boolean }; source: 'home' | 'footer' | 'article' | 'admin';
  createdAt: Date; confirmedAt?: Date; leftAt?: Date; reason?: Reason; note?: string;
}
export type MailKind = 'confirm' | 'welcome' | 'new_post' | 'weekly' | 'test' | 'report';
/** One newsletter to many people. */
export interface MailRun { _id: string; kind: 'new_post' | 'weekly'; subject: string; postIds: string[]; at: Date; state: 'preparing' | 'ready'; by: string }
/** One mail to one person: the queue and the log in one. */
export interface Delivery {
  _id: string; run?: string; kind: MailKind; subscriber?: string; email: string; subject: string; status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped';
  /** 0 goes first: mails somebody is waiting for. */
  rank: 0 | 1; tries: number; error?: string; queuedAt: Date; nextAt: Date; sentAt?: Date;
}
export interface Engagement { likes: number; comments: number; shares: number }

/** One language of a video, ready to play. The main one comes first. */
export interface Track { language: Lang; media: Media; poster: string | null; transcript: string; chapters: Chapter[]; social: Social }
export type VideoView = Video & { media: Media | null; poster: string | null; url: string; tracks: Track[] };
export type PostView = Post & {
  url: string;
  /** Where likes and comments live: the main video, so the article and its reel share them. */
  thread: string; categoryDoc: Category | null; tagDocs: Tag[]; authorDoc: AuthorView | null; cover: Media | null; videos: VideoView[];
};
export type AuthorView = Author & { avatar: Media | null };
