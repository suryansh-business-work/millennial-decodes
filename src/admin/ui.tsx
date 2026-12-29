import ExpandMore from '@mui/icons-material/ExpandMore';
import Accordion from '@mui/material/Accordion';
import AccordionDetails from '@mui/material/AccordionDetails';
import AccordionSummary from '@mui/material/AccordionSummary';
import Alert from '@mui/material/Alert';
import Box from '@mui/material/Box';
import Button, { type ButtonProps } from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Pagination from '@mui/material/Pagination';
import Paper from '@mui/material/Paper';
import Skeleton from '@mui/material/Skeleton';
import Snackbar from '@mui/material/Snackbar';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import type { SxProps, Theme } from '@mui/material/styles';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router';
import { act, changed } from './api';
import { I, P, Y } from './theme';

/* ---- messages and questions ---- */
interface Question { title: string; text?: ReactNode; yes: string; danger?: boolean }
interface Feedback { toast(text: string, bad?: boolean): void; ask(q: Question): Promise<boolean> }
const Ctx = createContext<Feedback>(null!);
export const useFeedback = () => useContext(Ctx);

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<{ text: string; bad: boolean; n: number } | null>(null), [open, setOpen] = useState(false), [q, setQ] = useState<Question | null>(null), [asking, setAsking] = useState(false), answer = useRef<(v: boolean) => void>(() => {}), n = useRef(0);
  const value = useMemo<Feedback>(() => ({
    toast(text, bad = false) { setMsg({ text, bad, n: ++n.current }); setOpen(true); },
    ask: (x) => new Promise((ok) => { answer.current = ok; setQ(x); setAsking(true); }),
  }), []);
  const reply = (v: boolean) => { setAsking(false); answer.current(v); };
  return (
    <Ctx value={value}>
      {children}
      <Snackbar key={msg?.n} open={open} onClose={(_, why) => { if (why !== 'clickaway') setOpen(false); }} autoHideDuration={msg?.bad ? 9000 : 3500} anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}>
        <Alert severity={msg?.bad ? 'error' : 'success'} variant="standard" onClose={() => setOpen(false)} sx={{ background: msg?.bad ? '#FFE8EE' : '#D3F3DA', boxShadow: `4px 4px 0 ${I}`, fontWeight: 600, maxWidth: 560 }}>{msg?.text}</Alert>
      </Snackbar>
      <Dialog open={asking} onClose={() => reply(false)} maxWidth="xs" fullWidth aria-labelledby="ask-title">
        <DialogTitle id="ask-title">{q?.title}</DialogTitle>
        {q?.text && <DialogContent><DialogContentText component="div" sx={{ color: 'text.primary' }}>{q.text}</DialogContentText></DialogContent>}
        <DialogActions><Button onClick={() => reply(false)} autoFocus>Cancel</Button><Button variant={q?.danger ? 'outlined' : 'contained'} color={q?.danger ? 'error' : 'primary'} onClick={() => reply(true)}>{q?.yes}</Button></DialogActions>
      </Dialog>
    </Ctx>
  );
}

/** A button that runs an action: asks first when needed, shows that it is busy, and says how it went. */
export function DoButton({ action, input, ask, done, then, children, icon, ...p }: Omit<ButtonProps, 'action' | 'onClick'> & { action: string | (() => Promise<unknown>); input?: object; ask?: Question; done?: string | ((r: any) => string); then?(r: any): unknown; icon?: ReactNode }) {
  const { toast, ask: question } = useFeedback(), [busy, setBusy] = useState(false);
  const run = async () => {
    if (ask && !(await question(ask))) return;
    setBusy(true);
    try { const r = typeof action === 'string' ? await act(action, input) : await action(); if (done) toast(typeof done === 'string' ? done : done(r)); changed(); await then?.(r); }
    catch (e) { toast((e as Error).message, true); } finally { setBusy(false); }
  };
  return <Button startIcon={busy ? <CircularProgress size={16} color="inherit" /> : icon} {...p} disabled={p.disabled || busy} onClick={() => void run()}>{children}</Button>;
}

/* ---- pieces of a page ---- */
export function Page({ title, intro, actions, children, tab }: { title: ReactNode; intro?: ReactNode; actions?: ReactNode; children: ReactNode; /** For the browser tab, when the title is not plain text. */ tab?: string }) {
  const name = tab ?? (typeof title === 'string' ? title : '');
  useEffect(() => { document.title = `${name} | MD admin`; }, [name]);
  return (
    <Box>
      <Stack direction="row" sx={{ alignItems: 'flex-end', flexWrap: 'wrap', gap: 1.5, mb: 3 }}>
        <Box sx={{ flex: '1 1 18rem', minWidth: 0 }}><Typography variant="h1" tabIndex={-1} id="page-title" sx={{ outline: 'none !important' }}>{title}</Typography>{intro && <Typography sx={{ mt: 1, color: 'text.secondary', maxWidth: '44rem' }}>{intro}</Typography>}</Box>
        {actions && <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, alignItems: 'center' }}>{actions}</Stack>}
      </Stack>
      {children}
    </Box>
  );
}
export function Card({ title, hint, action, children, sx, id, flush }: { title?: ReactNode; hint?: ReactNode; action?: ReactNode; children?: ReactNode; sx?: SxProps<Theme>; id?: string; flush?: boolean }) {
  return (
    <Paper id={id} component="section" sx={[{ border: `2px solid ${I}`, borderRadius: 4, overflow: 'hidden', scrollMarginTop: 90 }, ...(Array.isArray(sx) ? sx : [sx])]}>
      {(title || action) && <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, px: 2.5, pt: 2, pb: flush ? 1.5 : 0 }}><Box sx={{ flex: 1, minWidth: 0 }}>{title && <Typography variant="h2">{title}</Typography>}{hint && <Typography variant="body2" sx={{ color: 'text.secondary', mt: .5 }}>{hint}</Typography>}</Box>{action}</Stack>}
      {flush ? children : <Box sx={{ p: 2.5, pt: title ? 1.75 : 2.5 }}>{children}</Box>}
    </Paper>
  );
}
/** One part of a page that opens and closes. A link with #id opens it and scrolls there. */
export function Fold({ id, title, hint, icon, side, open: first = false, lazy, children }: { id: string; title: ReactNode; hint?: ReactNode; icon?: ReactNode; side?: ReactNode; open?: boolean; /** Nothing inside is made before it is opened for the first time. */ lazy?: boolean; children: ReactNode }) {
  const { hash } = useLocation(), [open, setOpen] = useState(first || hash === `#${id}`), box = useRef<HTMLDivElement>(null), was = useRef(open);
  if (open) was.current = true;
  useEffect(() => { const show = (e: Event) => { if ((e as CustomEvent).detail === id) setOpen(true); }; addEventListener('md-open', show); return () => removeEventListener('md-open', show); }, [id]);
  useEffect(() => { if (hash === `#${id}`) { setOpen(true); const t = setTimeout(() => box.current?.scrollIntoView({ block: 'start' }), 250); return () => clearTimeout(t); } }, [hash, id]);
  return (
    <Accordion ref={box} id={id} expanded={open} onChange={(_, v) => setOpen(v)} sx={{ scrollMarginTop: 90 }}>
      <AccordionSummary expandIcon={<ExpandMore sx={{ color: I }} />} aria-controls={`${id}-body`} id={`${id}-head`}>
        {icon}<Box component="span" sx={{ flex: 1, minWidth: 0 }}><Typography component="span" sx={{ fontWeight: 800, fontSize: '1.05rem', display: 'block', lineHeight: 1.3 }}>{title}</Typography>{hint && <Typography component="span" variant="body2" sx={{ color: 'text.secondary', display: 'block' }}>{hint}</Typography>}</Box>{side}
      </AccordionSummary>
      <AccordionDetails>{(!lazy || was.current) && children}</AccordionDetails>
    </Accordion>
  );
}
/** Opens a Fold from code, for example the one with a mistake in it. */
export const openFold = (id: string) => dispatchEvent(new CustomEvent('md-open', { detail: id }));

const LOOK: Record<string, [string, string, string?]> = {
  live: ['Live', '#D3F3DA'], published: ['Published', '#D3F3DA'], active: ['Subscribed', '#D3F3DA'], sent: ['Sent', '#D3F3DA'], done: ['Done', '#D3F3DA'], connected: ['Connected', '#D3F3DA'], kept: ['Kept live', '#D3F3DA'],
  draft: ['Draft', '#ECEBE3'], scheduled: ['Scheduled', '#DCE7FF'], held: ['Waiting', Y], open: ['To decide', Y], pending: ['Waiting to confirm', Y], queued: ['In the queue', Y], sending: ['Going out', Y], featured: ['Featured', Y],
  trash: ['Trash', '#FFE0E8'], rejected: ['Rejected', '#FFE0E8'], failed: ['Failed', '#FFE0E8'], bounced: ['Address does not work', '#FFE0E8'], taken_down: ['Taken down', '#FFE0E8'], unsubscribed: ['Left', '#ECEBE3'], skipped: ['Not sent', '#ECEBE3'], unused: ['Not used', '#ECEBE3'], off: ['Not connected', '#ECEBE3'],
};
export const State = ({ is, text }: { is: string; text?: string }) => <Chip size="small" label={text ?? LOOK[is]?.[0] ?? is} sx={{ background: LOOK[is]?.[1] ?? '#ECEBE3', color: I }} />;

export const Empty = ({ children }: { children: ReactNode }) => <Typography sx={{ color: 'text.secondary', py: 3, px: 2.5 }}>{children}</Typography>;
export const Bones = ({ rows = 5 }: { rows?: number }) => <Stack spacing={1} aria-hidden="true" sx={{ p: 1 }}>{Array.from({ length: rows }, (_, i) => <Skeleton key={i} variant="rounded" height={44} />)}</Stack>;
export const Trouble = ({ text, retry }: { text: string; retry?(): void }) => <Alert severity="error" sx={{ mb: 2, background: '#FFE8EE' }} action={retry && <Button size="small" onClick={retry}>Try again</Button>}>{text}</Alert>;
export const Notice = ({ children, action, tone = 'warning' }: { children: ReactNode; action?: ReactNode; tone?: 'warning' | 'error' }) => <Alert severity={tone} sx={{ mb: 2.5, background: tone === 'warning' ? '#FFF6C7' : '#FFE8EE' }} action={action}>{children}</Alert>;
export const Hint = ({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) => <Typography variant="body2" sx={[{ color: 'text.secondary' }, ...(Array.isArray(sx) ? sx : [sx])]}>{children}</Typography>;
/** A link inside the panel, or to somewhere else in a new tab. */
export const A = ({ to, children, strong, label }: { to: string; children: ReactNode; strong?: boolean; label?: string }) => (/^https?:/.test(to)
  ? <Box component="a" href={to} target="_blank" rel="noopener" aria-label={label} sx={{ fontWeight: strong ? 700 : 600, textUnderlineOffset: 3 }}>{children}</Box> : <Box component={Link} to={to} aria-label={label} sx={{ fontWeight: strong ? 700 : 600, textUnderlineOffset: 3, textDecorationColor: strong ? P : undefined }}>{children}</Box>);

export interface Column<T> { head: string; cell(row: T): ReactNode; width?: number | string; hideHead?: boolean; /** Left out on small screens. */ wide?: boolean }
export function Rows<T>({ label, rows, columns, id, empty, loading }: { label: string; rows?: T[]; columns: Column<T>[]; id(row: T): string; empty: ReactNode; loading?: boolean }) {
  if (!rows) return loading === false ? null : <Bones />;
  if (!rows.length) return <Empty>{empty}</Empty>;
  const hide = (c: Column<T>) => (c.wide ? { display: { xs: 'none', md: 'table-cell' } } : undefined);
  return (
    <TableContainer tabIndex={0} role="region" aria-label={label} sx={{ position: 'relative', opacity: loading ? .6 : 1, transition: 'opacity .15s' }}>
      <Table size="small"><TableHead><TableRow>{columns.map((c) => <TableCell key={c.head} sx={{ width: c.width === 1 ? '1%' : c.width, ...hide(c) }}>{c.hideHead ? <Box component="span" sx={{ position: 'absolute', clipPath: 'inset(50%)', width: '1px', height: '1px', overflow: 'hidden' }}>{c.head}</Box> : c.head}</TableCell>)}</TableRow></TableHead>
        <TableBody>{rows.map((r) => <TableRow key={id(r)} sx={{ '&:last-child td': { border: 0 }, '&:hover': { background: '#FBFAF5' } }}>{columns.map((c) => <TableCell key={c.head} sx={hide(c)}>{c.cell(r)}</TableCell>)}</TableRow>)}</TableBody></Table>
    </TableContainer>
  );
}

/** Filters, search and page number live in the address, so a view can be linked, reloaded and gone back to. */
export function useQuery() {
  const [q, setQ] = useSearchParams();
  const set = useCallback((o: Record<string, string | number | null>) => setQ((old) => { const n = new URLSearchParams(old); if (!('page' in o)) n.delete('page'); for (const [k, v] of Object.entries(o)) if (v === null || v === '') n.delete(k); else n.set(k, String(v)); return n; }, { replace: !('page' in o || 'tab' in o) }), [setQ]);
  return { get: (k: string) => q.get(k) ?? '', page: Math.max(1, Number(q.get('page')) || 1), set, oneOf: <T extends string>(k: string, all: readonly T[], or: T) => (all.includes(q.get(k) as T) ? (q.get(k) as T) : or) };
}
export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange(v: string): void }) {
  const [v, setV] = useState(value), sent = useRef(value);
  useEffect(() => { if (value !== sent.current) { sent.current = value; setV(value); } }, [value]);
  useEffect(() => { if (v === sent.current) return; const t = setTimeout(() => { sent.current = v; onChange(v.trim()); }, 300); return () => clearTimeout(t); });
  return <TextField type="search" label={label} value={v} onChange={(e) => setV(e.target.value)} sx={{ width: { xs: '100%', sm: 250 } }} />;
}
export function Pager({ page, pages, total, set }: { page: number; pages: number; total?: number; set(o: { page: number }): void }) {
  if (pages <= 1) return null;
  return <Stack direction="row" sx={{ mt: 2, alignItems: 'center', justifyContent: 'center', gap: 2, flexWrap: 'wrap' }}><Pagination count={pages} page={page} onChange={(_, p) => { set({ page: p }); scrollTo({ top: 0 }); }} />{total !== undefined && <Hint>{total} in total</Hint>}</Stack>;
}
export async function copy(text: string, toast: Feedback['toast']) { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('Copying is blocked in this browser. Select the text and copy it yourself.', true); } }
