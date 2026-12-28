import type { APIRoute } from 'astro';
import { col } from '@/lib/db';

/** The whole list for a spreadsheet. A leading = + - @ would run as a formula there, so it gets a quote in front. */
const cell = (v: unknown) => { const s = v instanceof Date ? v.toISOString() : String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export const GET: APIRoute = async () => {
  const rows = await (await col.subscribers()).find().sort({ createdAt: -1 }).toArray();
  const out = [['email', 'state', 'new posts', 'weekly', 'signed up', 'confirmed', 'left', 'reason', 'note', 'from'], ...rows.map((s) => [s.email, s.status, s.prefs.newPosts, s.prefs.weekly, s.createdAt, s.confirmedAt, s.leftAt, s.reason, s.note, s.source])];
  return new Response(`\uFEFF${out.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"` } });
};
