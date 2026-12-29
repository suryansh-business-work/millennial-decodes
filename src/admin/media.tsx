import CloudUpload from '@mui/icons-material/CloudUpload';
import Movie from '@mui/icons-material/Movie';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonBase from '@mui/material/ButtonBase';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Typography from '@mui/material/Typography';
import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { bytes, changed, length, plural, upload, useData, type MediaFile, type Store } from './api';
import { local } from './boot';
import { usePanel } from './panel';
import { EDGE, I, P, Y } from './theme';
import { A, Bones, Card, Empty, Hint, Pager, SearchBox, Trouble, useFeedback } from './ui';

export const VIDEO = 'video/mp4,video/quicktime,video/webm', IMAGE = 'image/*';
const HOME = 'md-store', remembered = () => (localStorage.getItem(HOME) === 'imagekit' ? 'imagekit' : 'server') as Store;

/** Drop files here. They go up one after the other, each with its own progress. */
export function Uploader({ accept = `${IMAGE},${VIDEO}`, multiple, text, hint, onDone, slim }: { accept?: string; multiple?: boolean; text: string; hint?: ReactNode; onDone(files: MediaFile[]): unknown; slim?: boolean }) {
  const { imagekit } = usePanel(), { toast } = useFeedback(), [store, setStore] = useState<Store>(remembered), [over, setOver] = useState(false), [now, setNow] = useState<{ name: string; share: number } | null>(null), input = useRef<HTMLInputElement>(null), home = imagekit ? store : 'server';
  const take = async (files: File[]) => {
    if (!files.length || now) return;
    const done: MediaFile[] = [];
    for (const f of multiple ? files : files.slice(0, 1)) {
      setNow({ name: f.name, share: 0 });
      try { done.push(await upload(f, home, (share) => setNow({ name: f.name, share }))); } catch (e) { toast(`${f.name}: ${(e as Error).message}`, true); }
    }
    setNow(null);
    if (input.current) input.current.value = '';
    if (done.length) try { await onDone(done); changed(); } catch (e) { toast((e as Error).message, true); }
  };
  return (
    <Box>
      <Box component="label" onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take([...e.dataTransfer.files]); }}
        sx={{ position: 'relative', display: 'grid', placeItems: 'center', textAlign: 'center', gap: .5, border: `3px dashed ${I}`, borderRadius: 4, background: over ? Y : '#FFFBE6', p: slim ? 2 : 4, cursor: now ? 'progress' : 'pointer', transition: 'background .15s', '&:hover': { background: '#FFF3B0' }, '&:focus-within': { outline: `3px solid ${P}`, outlineOffset: 2 } }}>
        <CloudUpload fontSize={slim ? 'medium' : 'large'} aria-hidden /><Typography component="span" sx={{ fontWeight: 800 }}>{text}</Typography>{hint && <Hint sx={{ maxWidth: 520 }}>{hint}</Hint>}
        <Box component="input" ref={input} type="file" accept={accept} multiple={multiple} disabled={!!now} onChange={(e: any) => void take([...(e.target.files ?? [])])} sx={{ position: 'absolute', opacity: 0, width: '1px', height: '1px', pointerEvents: 'none' }} />
      </Box>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, mt: 1.25, flexWrap: 'wrap' }}><Typography variant="body2" id="save-to" sx={{ fontWeight: 700 }}>Save to</Typography>
        <ToggleButtonGroup exclusive size="small" value={home} aria-labelledby="save-to" onChange={(_, v) => { if (v) { setStore(v); localStorage.setItem(HOME, v); } }}><ToggleButton value="server">My server</ToggleButton><ToggleButton value="imagekit" disabled={!imagekit}>ImageKit</ToggleButton></ToggleButtonGroup>
        {!imagekit && <Typography variant="body2"><A to="/integrations#imagekit">Connect ImageKit</A></Typography>}</Stack>
      {now && <Box role="status" sx={{ mt: 1.5 }}><Typography variant="body2" sx={{ mb: .5, overflowWrap: 'anywhere' }}>{now.name}: {now.share < 1 ? `${Math.round(now.share * 100)}%` : home === 'imagekit' ? 'sending to ImageKit' : 'processing'}</Typography><LinearProgress aria-label={`Upload of ${now.name}`} variant={now.share < 1 ? 'determinate' : 'indeterminate'} value={now.share * 100} /></Box>}
    </Box>
  );
}

/** How full the server is, and what the uploads take. */
export function StorageMeter() {
  const { data, error, reload } = useData('get_storage');
  useEffect(() => { const again = () => void reload(); addEventListener('md-changed', again); return () => removeEventListener('md-changed', again); }, [reload]);
  if (error) return <Trouble text={error} retry={reload} />;
  if (!data) return <Card title="Space"><Bones rows={2} /></Card>;
  const s = data.server, k = data.imagekit, pc = (n: number) => `${Math.max(0, (n / s.total) * 100)}%`, low = s.canUpload < 5 * 1024 ** 3;
  const dot = (c: string) => <Box component="i" sx={{ width: 14, height: 14, borderRadius: '4px', border: `2px solid ${I}`, background: c, flex: 'none' }} />;
  return (
    <Card title={`${bytes(s.canUpload)} left for uploads`} hint={`${bytes(s.uploads)} uploaded in ${plural(s.files, 'file')}`}>
      <Box role="img" aria-label={`${bytes(s.uploads)} of uploads, ${bytes(s.others)} used by everything else, ${bytes(s.free)} free of ${bytes(s.total)}`} sx={{ display: 'flex', height: 26, border: `2px solid ${I}`, borderRadius: 99, overflow: 'hidden', background: '#fff' }}><Box sx={{ width: `max(${pc(s.uploads)}, 5px)`, background: P }} /><Box sx={{ width: pc(s.others), background: I }} /></Box>
      <Stack component="ul" spacing={.5} sx={{ listStyle: 'none', p: 0, my: 1.5, fontSize: '.92rem', '& li': { display: 'flex', alignItems: 'center', gap: 1 } }}><li>{dot(P)}<span>Your uploads <b>{bytes(s.uploads)}</b></span></li><li>{dot(I)}<span>Other apps and system <b>{bytes(s.others)}</b></span></li><li>{dot('#fff')}<span>Free on the VPS <b>{bytes(s.free)}</b> of {bytes(s.total)}</span></li></Stack>
      <Hint>{bytes(s.reserve)} always stays free, so the server never fills up. One file can be up to {bytes(s.maxFile)}.{low && <Box component="b" sx={{ color: 'error.main' }}> Space is getting low. Delete files you do not use, or save new ones to ImageKit.</Box>}</Hint>
      <Hint sx={{ mt: 1 }}>{k.connected || k.items ? <>ImageKit: {plural(k.items, 'file')}, {bytes(k.bytes)}</> : <>ImageKit is not connected. <A to="/integrations#imagekit">Connect it</A> to keep files outside your server.</>}</Hint>
    </Card>
  );
}

export const Thumb = ({ src, kind, alt = '', size = 56, ratio = 1 }: { src?: string | null; kind?: string; alt?: string; size?: number | string; ratio?: number }) => <Box sx={{ width: size, aspectRatio: String(ratio), flex: 'none', borderRadius: 2, border: `1px solid ${EDGE}`, background: '#ECEBE3', overflow: 'hidden', display: 'grid', placeItems: 'center' }}>{src ? <Box component="img" src={src} alt={alt} loading="lazy" sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} /> : kind === 'video' ? <Movie aria-hidden sx={{ color: '#6B6B64' }} /> : null}</Box>;

/* ---- choose a file from everything that was uploaded ---- */
type Kind = 'any' | 'image' | 'video';
const Ctx = createContext<(kind: Kind) => Promise<MediaFile | null>>(null!);
export const usePick = () => useContext(Ctx);
export function PickProvider({ children }: { children: ReactNode }) {
  const [kind, setKind] = useState<Kind>('any'), [open, setOpen] = useState(false), answer = useRef<(m: MediaFile | null) => void>(() => {});
  const pick = useMemo(() => (k: Kind) => new Promise<MediaFile | null>((ok) => { answer.current = ok; setKind(k); setOpen(true); }), []);
  const close = (m: MediaFile | null) => { setOpen(false); answer.current(m); };
  return <Ctx value={pick}>{children}<Dialog open={open} onClose={() => close(null)} maxWidth="md" fullWidth aria-labelledby="pick-title"><DialogTitle id="pick-title">{kind === 'video' ? 'Choose a video' : kind === 'image' ? 'Choose an image' : 'Choose a file'}</DialogTitle>{open && <Library kind={kind} choose={close} />}<DialogActions><Button onClick={() => close(null)}>Cancel</Button></DialogActions></Dialog></Ctx>;
}
function Library({ kind, choose }: { kind: Kind; choose(m: MediaFile): void }) {
  const [search, setSearch] = useState(''), [page, setPage] = useState(1), { toast } = useFeedback(), { data, error, reload } = useData('list_media', { kind, page, pageSize: 24, ...(search ? { search } : {}) });
  return (
    <DialogContent>
      <Uploader slim text="Drop a file here, or click to upload" accept={kind === 'video' ? VIDEO : kind === 'image' ? IMAGE : undefined} onDone={([m]) => { if (kind !== 'any' && m!.kind !== kind) { toast(`Choose ${kind === 'image' ? 'an image' : 'a video'}.`, true); return reload(); } choose(m!); }} />
      <Box sx={{ my: 2 }}><SearchBox label="Search files" value={search} onChange={(v) => { setSearch(v); setPage(1); }} /></Box>
      {error ? <Trouble text={error} retry={reload} /> : !data ? <Bones /> : !data.media.length ? <Empty>No files here yet.</Empty>
        : <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 1.5 }}>{data.media.map((m: MediaFile) => <ButtonBase key={m.id} onClick={() => choose(m)} sx={{ display: 'block', textAlign: 'left', border: `2px solid ${EDGE}`, borderRadius: 3, overflow: 'hidden', '&:hover, &.Mui-focusVisible': { borderColor: I, background: Y } }}><Thumb src={local(m.variants[0]?.url)} kind={m.kind} size="100%" ratio={1.3} /><Typography variant="body2" sx={{ p: 1, overflowWrap: 'anywhere', lineHeight: 1.3 }}>{m.filename}{m.kind === 'video' && `, ${length(m.duration)}`}</Typography></ButtonBase>)}</Box>}
      {data && <Pager page={page} pages={data.pages} set={(o) => setPage(o.page)} />}
    </DialogContent>
  );
}
