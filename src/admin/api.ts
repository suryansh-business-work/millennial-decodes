import { useCallback, useEffect, useRef, useState } from 'react';
import { boot } from './boot';

export class ApiError extends Error { constructor(message: string, public status: number) { super(message); } }
export async function post<T = any>(url: string, body: unknown = {}): Promise<T> {
  let r: Response;
  try { r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); } catch { throw new ApiError('The server could not be reached. Check your internet connection.', 0); }
  const j = await r.json().catch(() => ({ error: `The server answered with ${r.status}. Try again in a moment.` }));
  if (r.status === 401 && boot.view === 'panel') location.assign(`${boot.base}/login?next=${encodeURIComponent(location.pathname + location.search)}`);
  if (!r.ok) throw new ApiError(j.error, r.status);
  return j.result as T;
}
/** The same actions that MCP uses, see lib/actions.ts. */
export const act = <T = any>(name: string, input: object = {}) => post<T>(`/api/${name}`, input);
export const auth = <T = any>(op: string, input: object = {}) => post<T>(`/api/auth/${op}`, input);

/** Badges in the menu listen to this. */
export const changed = () => dispatchEvent(new Event('md-changed'));

export interface Loaded<T> { data?: T; error?: string; loading: boolean; reload(): Promise<void> }
/** Reads something and keeps the old answer on screen while a newer one is on its way. */
export function useData<T = any>(name: string | null, input: object = {}): Loaded<T> {
  const key = name && `${name} ${JSON.stringify(input)}`, [s, set] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: !!name }), turn = useRef(0);
  const reload = useCallback(async () => {
    if (!key) return;
    const mine = ++turn.current, at = key.indexOf(' ');
    set((o) => ({ ...o, loading: true }));
    try { const data = await act<T>(key.slice(0, at), JSON.parse(key.slice(at + 1))); if (mine === turn.current) set({ data, loading: false }); }
    catch (e) { if (mine === turn.current) set((o) => ({ data: o.data, error: (e as Error).message, loading: false })); }
  }, [key]);
  useEffect(() => { void reload(); }, [reload]);
  return { ...s, reload };
}

export type Store = 'server' | 'imagekit';
export interface MediaFile { id: string; kind: 'image' | 'video'; url: string; filename: string; alt: string; variants: { url: string; width: number }[]; duration?: number; width: number; height: number; size: number }
export const upload = (file: File, store: Store, onProgress: (share: number) => void) => new Promise<MediaFile>((ok, no) => {
  const x = new XMLHttpRequest();
  x.open('PUT', `/api/upload?filename=${encodeURIComponent(file.name)}&store=${store}`);
  x.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
  x.onload = () => { let j: any = {}; try { j = JSON.parse(x.responseText); } catch { /* not JSON */ } if (x.status < 300) ok(j.result); else no(new Error(j.error ?? `The server answered with ${x.status}.`)); };
  x.onerror = () => no(new Error('The connection broke during the upload.'));
  x.send(file);
});

export const bytes = (n: number) => { const u = ['B', 'KB', 'MB', 'GB', 'TB']; let i = 0; while (n >= 1024 && i < 4) { n /= 1024; i++; } return `${n >= 100 || i === 0 ? Math.round(n) : n.toFixed(1)} ${u[i]}`; };
export const length = (s?: number | null) => (s ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '');
const day = new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
export const when = (d?: string | null) => (d ? day.format(new Date(d)) : '');
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
