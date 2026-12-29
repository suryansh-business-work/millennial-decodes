import { MongoClient, type Collection, type Db } from 'mongodb';
import { env } from './env';
import { hashPassword } from './password';
import { newId } from './util';
import type * as T from './types';

const g = globalThis as { __mdb?: Promise<Db> };

async function connect(): Promise<Db> {
  const client = new MongoClient(env.mongoUrl, { maxPoolSize: 20, serverSelectionTimeoutMS: 8000, ignoreUndefined: true });
  await client.connect();
  const db = client.db(env.mongoDb);
  await setup(db);
  return db;
}

export function getDb(): Promise<Db> {
  g.__mdb ??= connect().catch((e) => { g.__mdb = undefined; throw e; });
  return g.__mdb;
}

const c = <D extends { _id: string }>(name: string) => async (): Promise<Collection<D>> => (await getDb()).collection<D>(name);

export const col = {
  posts: c<T.Post>('posts'), categories: c<T.Category>('categories'), tags: c<T.Tag>('tags'), authors: c<T.Author>('authors'),
  media: c<T.Media>('media'), videos: c<T.Video>('videos'), settings: c<T.Settings>('settings'), revisions: c<T.Revision>('revisions'),
  activity: c<T.Activity>('activity'), redirects: c<T.Redirect>('redirects'), users: c<T.User>('users'),
  sessions: c<{ _id: string; userId: string; expiresAt: Date }>('sessions'), tokens: c<T.Token>('tokens'),
  clients: c<T.OAuthClient>('oauthClients'), codes: c<T.OAuthCode>('oauthCodes'), tickets: c<T.UploadTicket>('uploadTickets'),
  comments: c<T.Comment>('comments'), likes: c<T.Like>('likes'), shares: c<{ _id: string; n: number }>('shares'), secrets: c<T.Secrets>('secrets'),
  subscribers: c<T.Subscriber>('subscribers'), runs: c<T.MailRun>('mailRuns'), deliveries: c<T.Delivery>('deliveries'), reports: c<T.Report>('reports'),
  links: c<T.ShortLink>('links'), clicks: c<T.Click>('clicks'),
};

export const COMMENT_DEFAULTS: T.CommentSettings = { enabled: true, autoPublish: true, criticism: 'hold', blockedWords: [], model: 'gpt-6-luna', dailyChecks: 300 };
export const NEWSLETTER_DEFAULTS: T.NewsletterSettings = { enabled: true, confirm: true, newPosts: true, delayMinutes: 10, weekly: true, weekday: 6, hour: 10, weeklyCount: 3, perMinute: 20, perDay: 400, footer: '' };
export const SITE_TEXT = {
  tagline: 'the things we use every day, explained',
  heroTitle: 'Millennial Decoded',
  heroText: 'One millennial, taking apart the things we use every day. Mostly tech, always in plain words. Watch the reel, then read the full story.',
  description: 'A millennial decodes the things we use every day. Mostly tech, always in plain words: a short reel and a full article for every topic.',
  about: `MD stands for Millennial Decoded. A millennial takes something you use every day, opens it up, and explains what is going on inside.

Most of it is tech, because that is what fills our days: the app that brings dinner, the toll gate that lets you through, the message that arrives a little late. The subject can change. The promise does not: plain words and real examples.

Every topic comes twice. The reel gives you the idea in about two minutes. The article next to it is the longer conversation, with the trade-offs, the numbers and the parts that did not fit in the video.

Seen something odd in an app and wondered why it works that way? Leave it in the comments. That is where the next one can come from.`,
};

async function setup(db: Db) {
  // Posts have a "language" field. A text index reads that name as the language of its word list, and refuses the ones it does not know.
  const old = (await db.collection('posts').indexes().catch(() => [])).find((i) => i.name === 'search');
  if (old && old.language_override !== 'searchLanguage') await db.collection('posts').dropIndex('search');
  await Promise.all([
    db.collection('posts').createIndexes([
      { key: { slug: 1 }, unique: true }, { key: { status: 1, publishedAt: -1 } }, { key: { category: 1, publishedAt: -1 } },
      { key: { tags: 1, publishedAt: -1 } }, { key: { author: 1, publishedAt: -1 } }, { key: { videoIds: 1 } },
      { key: { title: 'text', excerpt: 'text', content: 'text', tags: 'text' }, name: 'search', weights: { title: 10, tags: 6, excerpt: 4, content: 1 }, default_language: 'english', language_override: 'searchLanguage' },
    ]),
    ...['categories', 'tags', 'authors', 'videos'].map((n) => db.collection(n).createIndex({ slug: 1 }, { unique: true })),
    db.collection('videos').createIndex({ status: 1, publishedAt: -1 }),
    db.collection('media').createIndex({ createdAt: -1 }),
    db.collection('comments').createIndexes([{ key: { thread: 1, status: 1, createdAt: -1 } }, { key: { status: 1, createdAt: -1 } }, { key: { parent: 1 } }]),
    db.collection('likes').createIndex({ thread: 1 }),
    db.collection('subscribers').createIndexes([{ key: { email: 1 }, unique: true }, { key: { token: 1 }, unique: true }, { key: { status: 1, createdAt: -1 } }]),
    db.collection('deliveries').createIndexes([{ key: { status: 1, rank: 1, nextAt: 1 } }, { key: { run: 1, status: 1 } }, { key: { queuedAt: 1 }, expireAfterSeconds: 400 * 86400 }, { key: { subscriber: 1, kind: 1, queuedAt: -1 } }]),
    db.collection('mailRuns').createIndex({ at: -1 }),
    db.collection('redirects').createIndex({ from: 1 }, { unique: true }),
    db.collection('links').createIndexes([{ key: { codes: 1 }, unique: true }, { key: { postId: 1 }, unique: true, partialFilterExpression: { main: true }, name: 'one-main-link' }, { key: { postId: 1, createdAt: 1 } }]),
    // A click is forgotten after 13 months.
    db.collection('clicks').createIndexes([{ key: { at: 1 }, expireAfterSeconds: 395 * 86400 }, { key: { linkId: 1, at: -1 } }, { key: { postId: 1, at: -1 } }]),
    db.collection('users').createIndex({ email: 1 }, { unique: true }),
    db.collection('revisions').createIndex({ postId: 1, at: -1 }),
    db.collection('activity').createIndex({ at: 1 }, { expireAfterSeconds: 180 * 86400 }),
    ...['sessions', 'tokens', 'oauthCodes', 'uploadTickets'].map((n) => db.collection(n).createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })),
  ]);

  const authors = db.collection<T.Author>('authors');
  if (!(await authors.findOne({}))) {
    await authors.updateOne({ slug: 'millennial-decodes' }, { $setOnInsert: {
      _id: newId(), name: 'Millennial Decodes', role: 'Editor',
      bio: 'A millennial who takes apart the things we use every day and explains them in plain words, one reel and one full article at a time.', links: {},
    } }, { upsert: true });
  }
  await db.collection<T.Settings>('settings').updateOne({ _id: 'site' }, { $setOnInsert: {
    siteName: 'Millennial Decodes', ...SITE_TEXT, comments: COMMENT_DEFAULTS, newsletter: NEWSLETTER_DEFAULTS,
    links: {}, defaultAuthor: 'millennial-decodes', postsPerPage: 12,
  } }, { upsert: true });

  if (env.adminEmail && env.adminPassword && !(await db.collection('users').findOne({}))) {
    await db.collection<T.User>('users').insertOne({
      _id: newId(), email: env.adminEmail.toLowerCase(), name: 'Admin', passwordHash: await hashPassword(env.adminPassword), createdAt: new Date(),
    });
  }
}
