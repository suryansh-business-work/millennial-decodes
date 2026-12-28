import { Readable } from 'node:stream';
import type { ReadableStream as WebStream } from 'node:stream/web';
import type { APIRoute } from 'astro';
import { col } from '@/lib/db';
import { errorResponse, json } from '@/lib/http';
import { ingest, streamToTemp } from '@/lib/media';
import { abs } from '@/lib/seo';
import { newId, sha256 } from '@/lib/util';

/** One-time upload links made by the create_upload_link tool. The link itself is the credential. */
export const PUT: APIRoute = async ({ request, params }) => {
  const tickets = await col.tickets();
  const _id = sha256(params.ticket!);
  const t = await tickets.findOneAndUpdate({ _id, usedAt: { $exists: false }, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } });
  if (!t) return json({ error: 'This upload link has expired or was already used. Create a new one.' }, 403);
  try {
    if (!request.body) throw new Error('empty body');
    const m = await ingest(await streamToTemp(Readable.fromWeb(request.body as WebStream)), t.filename, { alt: t.alt, caption: t.caption, store: t.store });
    await (await col.activity()).insertOne({ _id: newId(), at: new Date(), actor: t.actor, via: 'mcp', action: 'upload', summary: t.filename, ok: true });
    return json({ ok: true, id: m._id, kind: m.kind, url: abs(m.url), width: m.width, height: m.height, duration: m.duration, codec: m.codec });
  } catch (e) {
    await tickets.updateOne({ _id }, { $unset: { usedAt: '' } }); // a failed upload may be tried again
    return errorResponse(e);
  }
};
export const POST = PUT;
