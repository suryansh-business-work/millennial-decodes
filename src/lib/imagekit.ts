import { openAsBlob } from 'node:fs';
import path from 'node:path';
import { getKeys } from './keys';
import type { Remote } from './types';
import { UserError } from './util';

/** ImageKit as a second home for uploads. The files are already optimised here, so they are served as they are. */
const UPLOAD = process.env.IMAGEKIT_UPLOAD_URL ?? 'https://upload.imagekit.io/api/v1/files/upload', API = process.env.IMAGEKIT_API_URL ?? 'https://api.imagekit.io/v1';
export const FOLDER = 'millennialdecodes';

const auth = (key: string) => ({ authorization: `Basic ${Buffer.from(`${key}:`).toString('base64')}` });
async function call(url: string, init: RequestInit & { headers?: Record<string, string> }, key?: string) {
  const k = key ?? (await getKeys()).imagekitPrivateKey;
  if (!k) throw new UserError('Connect ImageKit on the Integrations page first.', 422);
  const r = await fetch(url, { ...init, headers: { ...auth(k), ...init.headers } }).catch(() => { throw new UserError('ImageKit could not be reached. Try again in a moment.', 502); });
  const body = (await r.json().catch(() => ({}))) as { message?: string; url?: string; fileId?: string; size?: number };
  return { status: r.status, body };
}

/** Uploads one finished file. rel is its place below the media folder, e.g. images/2026/12/name-480.webp. */
export async function ikPut(file: string, rel: string): Promise<Remote> {
  const p = path.posix.parse(rel), form = new FormData();
  form.set('file', await openAsBlob(file), p.base);
  form.set('fileName', p.base); form.set('folder', `/${FOLDER}/${p.dir}`); form.set('useUniqueFileName', 'false');
  const { status, body } = await call(UPLOAD, { method: 'POST', body: form, signal: AbortSignal.timeout(15 * 60_000) });
  if (status !== 200 || !body.url || !body.fileId) {
    const why = body.message ?? `it answered with ${status}`;
    throw new UserError(`ImageKit did not take the file: ${why}${/size|limit/i.test(why) ? ' Its free plan allows 100 MB per video and 25 MB per image. Save this one on your server instead.' : ''}`, 502);
  }
  const url = body.url.split('?')[0]!;
  // orig-true: the video is not converted again, which would use up the monthly video units.
  return { url: /\.(mp4|webm)$/.test(url) ? `${url}?tr=orig-true` : url, id: body.fileId, size: body.size ?? 0 };
}
export async function ikDelete(id: string) {
  const { status, body } = await call(`${API}/files/${encodeURIComponent(id)}`, { method: 'DELETE' });
  if (status !== 204 && status !== 200 && status !== 404) throw new UserError(`ImageKit did not delete the file: ${body.message ?? status}`, 502);
}
export const ikCheck = (key: string) => call(`${API}/files?limit=1`, { signal: AbortSignal.timeout(12_000) }, key);
