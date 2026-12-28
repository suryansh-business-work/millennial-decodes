import path from 'node:path';

const strip = (s: string) => s.replace(/\/+$/, '');

export const env = {
  siteUrl: strip(process.env.SITE_URL ?? 'http://localhost:4321'),
  adminUrl: strip(process.env.ADMIN_URL ?? 'http://localhost:4321'),
  mongoUrl: process.env.MONGO_URL ?? 'mongodb://127.0.0.1:27099',
  mongoDb: process.env.MONGO_DB ?? 'millennialdecodes',
  mediaDir: path.resolve(process.env.MEDIA_DIR ?? '.dev-data/media'),
  adminEmail: process.env.ADMIN_EMAIL ?? '',
  adminPassword: process.env.ADMIN_PASSWORD ?? '',
  /** Largest single upload. */
  maxUploadBytes: Number(process.env.MAX_UPLOAD_MB ?? 1024) * 1024 * 1024,
  /** Refuse uploads that would leave less free disk than this: the server is shared. */
  minFreeBytes: Number(process.env.MIN_FREE_DISK_GB ?? 8) * 1024 ** 3,
};

export const adminHost = new URL(env.adminUrl).host;
export const siteHost = new URL(env.siteUrl).host;
/** Both sites share one origin only in local development. */
export const singleHost = adminHost === siteHost;
