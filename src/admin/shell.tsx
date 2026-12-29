import Add from '@mui/icons-material/Add';
import ExpandMore from '@mui/icons-material/ExpandMore';
import Logout from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu';
import OpenInNew from '@mui/icons-material/OpenInNew';
import Person from '@mui/icons-material/Person';
import Search from '@mui/icons-material/Search';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import Dialog from '@mui/material/Dialog';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import InputBase from '@mui/material/InputBase';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Suspense, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link, Outlet, useLocation, useNavigate, useNavigation } from 'react-router';
import { act, auth } from './api';
import { boot } from './boot';
import { LeaveGuard } from './fields';
import { MORE, NAV, type Item } from './nav';
import { usePanel } from './panel';
import { theme, EDGE, I, P, Y } from './theme';
import { Bones, useFeedback } from './ui';

const WIDE = 296, here = (path: string, to: string) => (to === '/' ? path === '/' : path === to || path.startsWith(`${to}/`));
const OPEN = 'md-menu';

function Row({ item, inner, go }: { item: Item; inner?: boolean; go(): void }) {
  const { pathname } = useLocation(), on = here(pathname, item.to), n = usePanel()[item.badge ?? 'commentsWaiting'], badge = item.badge ? n : 0, Icon = item.icon;
  return (
    <ListItem disablePadding><ListItemButton component={Link} to={item.to} onClick={go} selected={on} aria-current={on ? 'page' : undefined}
      sx={{ borderRadius: 2.5, py: .75, pl: inner ? 2.25 : 1.5, pr: 1.25, minHeight: 42, color: '#fff', '&:hover': { background: '#2C2C2A' }, '&.Mui-selected, &.Mui-selected:hover': { background: Y, color: I }, '&.Mui-focusVisible': { outline: `3px solid ${P}`, outlineOffset: -3 } }}>
      <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}><Icon fontSize="small" /></ListItemIcon><ListItemText primary={item.name} slotProps={{ primary: { sx: { fontWeight: on ? 800 : 600, fontSize: '.95rem' } } }} />
      {badge > 0 && <Box component="span" aria-label={`${badge} waiting`} sx={{ background: P, color: I, borderRadius: 99, minWidth: 26, textAlign: 'center', px: .75, fontWeight: 800, fontSize: '.82rem', lineHeight: '22px' }}>{badge}</Box>}
    </ListItemButton></ListItem>
  );
}
function SideMenu({ go }: { go(): void }) {
  const { pathname } = useLocation(), panel = usePanel(), [open, setOpen] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem(OPEN) ?? '{}'); } catch { return {}; } });
  return (
    <Box component="nav" aria-label="Admin" sx={{ px: 1.25, pb: 3, flex: 1 }}>
      <List disablePadding sx={{ display: 'grid', gap: .25 }}>{NAV.map((g) => {
        if (!('items' in g)) return <Row key={g.to} item={g} go={go} />;
        // The group you are in is open. The others stay as you left them; Blog starts open.
        const inside = g.items.some((i) => here(pathname, i.to)), shown = open[g.id] ?? (inside || g.id === 'blog'), waiting = g.items.reduce((n, i) => n + (i.badge ? panel[i.badge] : 0), 0), Icon = g.icon;
        const flip = () => { const n = { ...open, [g.id]: !shown }; setOpen(n); localStorage.setItem(OPEN, JSON.stringify(n)); };
        return (
          <ListItem key={g.id} disablePadding sx={{ display: 'block' }}>
            <ListItemButton onClick={flip} aria-expanded={shown} aria-controls={`menu-${g.id}`} sx={{ borderRadius: 2.5, py: .75, px: 1.5, minHeight: 42, color: '#fff', '&:hover': { background: '#2C2C2A' }, '&.Mui-focusVisible': { outline: `3px solid ${P}`, outlineOffset: -3 } }}>
              <ListItemIcon sx={{ minWidth: 36, color: inside ? Y : 'inherit' }}><Icon fontSize="small" /></ListItemIcon><ListItemText primary={g.name} slotProps={{ primary: { sx: { fontWeight: 800, fontSize: '.95rem', color: inside ? Y : 'inherit' } } }} />
              {!shown && waiting > 0 && <Box component="span" aria-label={`${waiting} waiting`} sx={{ width: 10, height: 10, borderRadius: 9, background: P, mr: 1 }} />}
              <ExpandMore fontSize="small" sx={{ transition: 'transform .2s', transform: shown ? 'rotate(180deg)' : 'none' }} />
            </ListItemButton>
            <Collapse in={shown} id={`menu-${g.id}`}><List disablePadding sx={{ ml: 2.75, pl: .75, my: .5, borderLeft: '2px solid #4A4A46', display: 'grid', gap: .25 }}>{g.items.map((i) => <Row key={i.to} item={i} inner go={go} />)}</List></Collapse>
          </ListItem>
        );
      })}</List>
    </Box>
  );
}

/* ---- search everything: Ctrl K ---- */
interface Hit { title: string; note?: string; to: string }
const enc = encodeURIComponent, KINDS: Record<string, [string, (r: any) => string]> = {
  posts: ['Posts', (r) => `/posts/${r.id}`], videos: ['Videos', (r) => `/videos/${r.id}`], media: ['Media', (r) => `/files?q=${enc(r.title)}`], comments: ['Comments', (r) => `/comments?status=${r.status}&q=${enc(r.title.slice(0, 60))}`],
  categories: ['Categories', (r) => `/categories#${r.id}`], tags: ['Tags', (r) => `/tags?q=${enc(r.title)}`], authors: ['Authors', (r) => `/authors#${r.id}`], subscribers: ['Subscribers', (r) => `/newsletter?q=${enc(r.title)}`],
};
const PAGES = [...NAV.flatMap((n) => ('items' in n ? n.items.map((i) => ({ to: i.to, name: i.name, also: `${i.also} ${n.name}` })) : [n])), ...MORE];
function Finder({ open, close }: { open: boolean; close(): void }) {
  const [q, setQ] = useState(''), [hits, setHits] = useState<[string, Hit[]][]>([]), [at, setAt] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState(''), go = useNavigate(), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { setQ(''); setHits([]); setAt(0); setError(''); } }, [open]);
  useEffect(() => {
    const t = q.trim(); setAt(0); setError('');
    if (!t) { setHits([]); setBusy(false); return; }
    let old = false; setBusy(true);
    const timer = setTimeout(() => act<Record<string, any[]>>('search_everything', { q: t }).then((r) => { if (!old) { setHits(Object.entries(r).filter(([, l]) => l.length).map(([k, l]) => [KINDS[k]![0], l.map((x) => ({ title: x.title, note: x.note, to: KINDS[k]![1](x) }))])); setBusy(false); } }, (e) => { if (!old) { setError(e.message); setBusy(false); } }), 180);
    return () => { old = true; clearTimeout(timer); };
  }, [q]);
  const low = q.trim().toLowerCase(), pages = PAGES.filter((p) => !low || `${p.name} ${p.also}`.toLowerCase().includes(low)).slice(0, low ? 6 : 99).map((p) => ({ title: p.name, to: p.to })), groups: [string, Hit[]][] = [...hits, ...(pages.length ? [[low ? 'Pages' : 'Go to', pages] as [string, Hit[]]] : [])], flat = groups.flatMap((g) => g[1]);
  const pick = (h?: Hit) => { if (h) { close(); void go(h.to); } };
  const key = (e: KeyboardEvent) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = Math.max(0, Math.min(flat.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1))); setAt(n); box.current?.querySelector(`#hit-${n}`)?.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); pick(flat[at]); } };
  let n = -1;
  return (
    <Dialog open={open} onClose={close} maxWidth="sm" fullWidth aria-label="Search everything" sx={{ '& .MuiDialog-container': { alignItems: 'flex-start' } }}>
      <Stack direction="row" sx={{ alignItems: 'center', gap: 1.5, px: 2.5, py: 1.5, borderBottom: `2px solid ${I}` }}><Search aria-hidden /><InputBase autoFocus fullWidth value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={key} placeholder="Search posts, videos, files, comments, settings" inputProps={{ 'aria-label': 'Search everything', role: 'combobox', 'aria-expanded': true, 'aria-controls': 'hits', 'aria-activedescendant': flat.length ? `hit-${at}` : undefined, maxLength: 100 }} sx={{ fontSize: '1.1rem' }} />{busy && <CircularProgress size={20} />}</Stack>
      <Box ref={box} id="hits" role="listbox" aria-label="Results" sx={{ maxHeight: '60vh', overflowY: 'auto', p: 1.25 }}>
        {error && <Typography sx={{ p: 2, color: 'error.main', fontWeight: 700 }}>{error}</Typography>}
        {groups.map(([name, l]) => <Box key={name} role="group" aria-label={name}><Typography variant="body2" sx={{ fontWeight: 800, color: 'text.secondary', px: 1.25, pt: 1.25, pb: .5 }}>{name}</Typography>{l.map((h) => { const i = ++n; return (
          <Box key={h.to + h.title} id={`hit-${i}`} role="option" aria-selected={i === at} onMouseMove={() => { if (at !== i) setAt(i); }} onClick={() => pick(h)} sx={{ display: 'flex', gap: 2, justifyContent: 'space-between', px: 1.25, py: .9, borderRadius: 2, cursor: 'pointer', background: i === at ? Y : undefined }}><Box component="span" sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.title}</Box>{h.note && <Box component="span" sx={{ color: i === at ? I : 'text.secondary', fontSize: '.88rem', flex: 'none', maxWidth: '40%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{h.note}</Box>}</Box>); })}</Box>)}
        {!flat.length && !busy && !error && <Typography sx={{ p: 2 }}>Nothing contains "{q}".</Typography>}
      </Box>
    </Dialog>
  );
}

function Pop({ label, children, button }: { label: string; button: (o: { onClick(e: any): void; 'aria-expanded': boolean; 'aria-haspopup': 'menu' }) => React.ReactNode; children(close: () => void): React.ReactNode }) {
  const [el, setEl] = useState<HTMLElement | null>(null), close = () => setEl(null);
  return <>{button({ onClick: (e) => setEl(e.currentTarget), 'aria-expanded': !!el, 'aria-haspopup': 'menu' })}<Menu anchorEl={el} open={!!el} onClose={close} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { mt: 1, minWidth: 210 } }, list: { 'aria-label': label } }}>{children(close)}</Menu></>;
}

export function Shell() {
  const wide = useMediaQuery(theme.breakpoints.up('lg')), [menu, setMenu] = useState(false), [find, setFind] = useState(false), { user } = usePanel(), go = useNavigate(), { pathname } = useLocation(), { state } = useLocation(), { toast } = useFeedback(), moving = useNavigation().state !== 'idle', first = useRef(true);
  useEffect(() => { const k = (e: globalThis.KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setFind(true); } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  // A new page starts at the top, and screen readers hear its name.
  useEffect(() => { if (first.current) { first.current = false; return; } if (state?.stay) return; if (!location.hash) scrollTo({ top: 0 }); const t = setTimeout(() => document.getElementById('page-title')?.focus({ preventScroll: true }), 60); return () => clearTimeout(t); }, [pathname]);
  const out = async () => { try { await auth('logout'); location.assign(`${boot.base}/login`); } catch (e) { toast((e as Error).message, true); } };
  const side = <Box sx={{ background: I, minHeight: '100%', display: 'flex', flexDirection: 'column' }}><Box component={Link} to="/" onClick={() => setMenu(false)} sx={{ display: 'flex', alignItems: 'center', gap: 1.5, p: 2, color: Y, textDecoration: 'none', font: "400 1.05rem/1.05 'Titan One'" }}><Box component="img" src="/icon-192.png" alt="" sx={{ width: 52, height: 52, borderRadius: 3 }} />Millennial<br />Decodes</Box><SideMenu go={() => setMenu(false)} /></Box>;
  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <Box component="a" href="#main" sx={{ position: 'absolute', left: -9999, '&:focus': { left: 12, top: 12, zIndex: 2000, background: I, color: '#fff', p: 1.5, borderRadius: 2 } }}>Skip to content</Box>
      {wide ? <Box component="aside" sx={{ width: WIDE, flex: 'none' }}><Box sx={{ position: 'fixed', width: WIDE, inset: '0 auto 0 0', overflowY: 'auto', background: I, scrollbarColor: '#555 #111' }}>{side}</Box></Box>
        : <Drawer open={menu} onClose={() => setMenu(false)} slotProps={{ paper: { sx: { width: WIDE + 20, background: I } } }}>{side}</Drawer>}
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <AppBar position="sticky" elevation={0} sx={{ background: Y, color: I, borderBottom: `2px solid ${I}` }}><Toolbar sx={{ gap: 1, minHeight: '64px !important' }}>
          {!wide && <IconButton onClick={() => setMenu(true)} aria-label="Open the menu" edge="start"><MenuIcon /></IconButton>}
          <Button onClick={() => setFind(true)} startIcon={<Search />} aria-keyshortcuts="Control+K" sx={{ flex: { xs: '0 0 auto', sm: '0 1 340px' }, justifyContent: 'flex-start', borderRadius: 99, minWidth: 0, '& .MuiButton-startIcon': { mr: { xs: 0, sm: 1 }, ml: 0 }, '&:hover': { background: '#fff', transform: 'none' } }}><Box component="span" sx={{ position: { xs: 'absolute', sm: 'static' }, clipPath: { xs: 'inset(50%)', sm: 'none' }, flex: 1, textAlign: 'left', color: 'text.secondary', fontWeight: 500 }}>Search</Box><Box component="kbd" sx={{ display: { xs: 'none', md: 'inline' }, font: 'inherit', fontSize: '.78rem', border: `1px solid ${EDGE}`, borderRadius: 1.5, px: .75 }}>Ctrl K</Box></Button>
          <Box sx={{ flex: 1 }} />
          <Pop label="Make something new" button={(p) => <Button variant="contained" startIcon={<Add />} {...p}>New</Button>}>{(close) => [['Post', '/posts/new'], ['Video', '/videos'], ['Upload', '/files'], ['Category', '/categories'], ['Author', '/authors']].map(([t, to]) => <MenuItem key={to} onClick={() => { close(); void go(to!); }}>{t}</MenuItem>)}</Pop>
          <Tooltip title="Open the site"><IconButton component="a" href={boot.site} target="_blank" rel="noopener" aria-label="Open the site"><OpenInNew /></IconButton></Tooltip>
          <Pop label="Your account" button={(p) => <Tooltip title={user.name}><IconButton {...p} aria-label={`Your account, ${user.name}`} sx={{ p: .5 }}><Avatar sx={{ width: 36, height: 36, background: I, color: Y, fontFamily: "'Titan One'", fontSize: '1rem' }}>{user.name[0]?.toUpperCase()}</Avatar></IconButton></Tooltip>}>{(close) => [
            <Box key="who" sx={{ px: 2, py: 1, borderBottom: `1px solid ${EDGE}`, mb: .5 }} role="presentation"><Typography sx={{ fontWeight: 800 }}>{user.name}</Typography><Typography variant="body2" sx={{ color: 'text.secondary' }}>{user.email}</Typography></Box>,
            <MenuItem key="p" onClick={() => { close(); void go('/profile'); }}><ListItemIcon><Person fontSize="small" sx={{ color: I }} /></ListItemIcon>Profile and password</MenuItem>, <MenuItem key="o" onClick={() => void out()}><ListItemIcon><Logout fontSize="small" sx={{ color: I }} /></ListItemIcon>Sign out</MenuItem>]}</Pop>
        </Toolbar></AppBar>
        <Box component="main" id="main" tabIndex={-1} aria-busy={moving} sx={{ flex: 1, p: { xs: 2, sm: 3 }, pb: 8, width: '100%', maxWidth: 1500, outline: 'none !important' }}><Suspense fallback={<Bones />}><Outlet /></Suspense></Box>
      </Box>
      <LeaveGuard />
      <Finder open={find} close={() => setFind(false)} />
    </Box>
  );
}
