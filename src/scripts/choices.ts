import { toast } from './talk';

/** Cookie choice and reading settings. Both live in this browser only. */

/* ---- cookies ---- */
const COOKIES = 'md-cookies', YEAR = 365 * 864e5, bar = document.getElementById('cookies');
const saved = (): { stats: boolean; at: number } | null => { try { const c = JSON.parse(localStorage.getItem(COOKIES) ?? 'null'); return c && Date.now() - c.at < YEAR ? c : null; } catch { return null; } };
const gtag = (...a: unknown[]) => (window as unknown as { gtag?: (...x: unknown[]) => void }).gtag?.(...a);
if (bar) {
  const state = bar.querySelector<HTMLElement>('[data-now]')!, measured = 'measured' in bar.dataset;
  const open = (focus: boolean) => { const c = saved(); state.textContent = c ? `Your choice now: ${c.stats ? 'statistics allowed' : 'only what is needed'}.` : ''; bar.hidden = false; if (focus) bar.querySelector<HTMLElement>('h2')!.focus(); };
  bar.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-allow]'); if (!b) return;
    const stats = b.dataset.allow === 'all';
    try { localStorage.setItem(COOKIES, JSON.stringify({ stats, at: Date.now() })); } catch { /* asked again next time */ }
    gtag('consent', 'update', { analytics_storage: stats ? 'granted' : 'denied' });
    // Taking a yes back also removes what Google Analytics stored.
    if (!stats) for (const c of document.cookie.split('; ')) { const n = c.split('=')[0]!; if (/^_ga/.test(n)) for (const d of ['', `; domain=${location.hostname}`, `; domain=.${location.hostname.replace(/^www\./, '')}`]) document.cookie = `${n}=; max-age=0; path=/${d}`; }
    bar.hidden = true; toast(stats ? 'Thank you. Statistics are on.' : 'Only what is needed. Statistics are off.');
  });
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-cookies]')) open(true); });
  if (measured && !saved()) open(false); // asks only when there is something to ask about
}

/* ---- reading settings ---- */
const READ = 'md-reading', dialog = document.getElementById('reading') as HTMLDialogElement | null, root = document.documentElement;
if (dialog) {
  const form = dialog.querySelector<HTMLFormElement>('[data-reading]')!, boxes = [...form.querySelectorAll<HTMLInputElement>('input[type=checkbox]')], sizes = [...form.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  const show = () => { sizes.forEach((s) => (s.checked = s.value === (root.dataset.size ?? '100'))); boxes.forEach((b) => (b.checked = b.name in root.dataset)); };
  form.addEventListener('change', () => {
    const size = sizes.find((s) => s.checked)?.value ?? '100', now: Record<string, unknown> = { size };
    if (size === '100') delete root.dataset.size; else root.dataset.size = size;
    for (const b of boxes) { now[b.name] = b.checked; if (b.checked) root.dataset[b.name] = ''; else delete root.dataset[b.name]; }
    try { localStorage.setItem(READ, JSON.stringify(now)); } catch { /* stays until the page is closed */ }
    document.dispatchEvent(new Event('md-reading'));
  });
  form.addEventListener('reset', (e) => { e.preventDefault(); sizes.forEach((s) => (s.checked = s.value === '100')); boxes.forEach((b) => (b.checked = false)); form.dispatchEvent(new Event('change')); });
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-open-reading]')) { show(); dialog.showModal(); } if (e.target === dialog) dialog.close(); });
}
