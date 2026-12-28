import path from 'node:path';
import { Readable } from 'node:stream';
import type { ReadableStream as WebStream } from 'node:stream/web';
import type { APIRoute } from 'astro';
import { errorResponse, json } from '@/lib/http';
import { checkStore, ingest, streamToTemp } from '@/lib/media';

export const PUT: APIRoute = async ({ request, url, locals }) => {
  if (!locals.user) return json({ error: 'Sign in again.' }, 401);
  try {
    const filename = path.basename(url.searchParams.get('filename') ?? '');
    if (!filename || !request.body) return json({ error: 'No file was sent.' }, 400);
    const store = await checkStore(url.searchParams.get('store') ?? undefined);
    const { remote: _r, ...m } = await ingest(await streamToTemp(Readable.fromWeb(request.body as WebStream)), filename, { store });
    return json({ ok: true, result: { ...m, id: m._id } });
  } catch (e) { return errorResponse(e); }
};
