import { UserError } from './util';

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...headers } });

export function errorResponse(e: unknown): Response {
  if (e instanceof UserError) return json({ error: e.message }, e.status);
  console.error(e);
  return json({ error: 'Something went wrong on the server.' }, 500);
}
export const clientIp = (r: Request) => r.headers.get('x-real-ip') ?? 'local';
