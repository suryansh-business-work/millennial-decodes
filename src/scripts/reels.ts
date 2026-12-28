import { calm, h, languages, outro, scrubber } from './player';
import { like, openTalk, refresh } from './talk';

/** The full-screen feed. One reel plays at a time, and only the next one is loaded ahead. */
const feed = document.querySelector<HTMLElement>('[data-feed]');
if (feed) {
  const sheet = document.getElementById('talk-sheet')!, talk = sheet.querySelector<HTMLElement>('[data-comments]');
  let sound = sessionStorage.getItem('md-sound') === '1', now: HTMLElement | null = null, stopped = false;
  const clips = () => [...feed.querySelectorAll<HTMLElement>('.clip')];
  const video = (c: HTMLElement) => c.querySelector('video')!;
  const load = (c?: HTMLElement | null, how: 'auto' | 'metadata' = 'auto') => { if (!c) return; const v = video(c); if (!v.src) v.src = v.dataset.src!; v.preload = how; };

  const hear = (on: boolean) => {
    sound = on; sessionStorage.setItem('md-sound', on ? '1' : '0');
    for (const c of clips()) { video(c).muted = !on; const b = c.querySelector('[data-sound]')!; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Sound is on. Mute' : 'Sound is off. Turn it on'); }
    document.querySelector('.unmute')?.remove();
  };
  async function play(c: HTMLElement) {
    const v = video(c); v.muted = !sound;
    try { await v.play(); } catch (e) {
      // Browsers block sound before the first tap: start silent and offer the sound.
      if ((e as Error).name === 'NotAllowedError' && !v.muted) { v.muted = true; await v.play().catch(() => {}); offer(c); }
    }
  }
  function offer(c: HTMLElement) {
    if (document.querySelector('.unmute')) return;
    const b = h('button', 'unmute', 'Tap for sound'); b.type = 'button'; b.onclick = (e) => { e.stopPropagation(); hear(true); };
    c.querySelector('.screen')!.append(b);
  }
  function enter(c: HTMLElement) {
    if (now === c) return;
    if (now) { const v = video(now); v.pause(); if (v.readyState) v.currentTime = 0; now.classList.remove('here'); }
    now = c; stopped = false; c.classList.add('here');
    load(c); load(c.nextElementSibling?.matches('.clip') ? (c.nextElementSibling as HTMLElement) : null, 'metadata');
    if (!calm.matches) void play(c); // people who ask for less motion start each reel themselves
    if (!sound) offer(c);
    history.replaceState(null, '', `/reels?v=${c.dataset.slug}`);
    if (sheet.classList.contains('open') && talk) openTalk(talk, c.dataset.id!);
    const all = clips(), at = all.indexOf(c);
    document.querySelector<HTMLButtonElement>('[data-hop="-1"]')!.disabled = at === 0;
    document.querySelector<HTMLButtonElement>('[data-hop="1"]')!.disabled = at === all.length - 1;
    if (at >= all.length - 3) void more();
  }
  const eye = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) enter(x.target as HTMLElement); }, { root: feed, threshold: 0.6 });

  function ready(c: HTMLElement) {
    const v = video(c), screen = c.querySelector<HTMLElement>('.screen')!;
    c.querySelector('.scrub')!.append(scrubber(v));
    for (const e of ['play', 'pause']) v.addEventListener(e, () => c.classList.toggle('on', !v.paused));
    v.addEventListener('waiting', () => c.classList.add('slow')); v.addEventListener('playing', () => c.classList.remove('slow'));
    v.muted = !sound;
    languages(v);
    // The outro stays for a few seconds, then the reel starts again, unless somebody is busy with it.
    const card = outro(v, c);
    let next = 0;
    if (card) v.addEventListener('ended', () => { clearTimeout(next); next = window.setTimeout(function again() { if (card.hidden || now !== c || calm.matches) return; if (card.matches(':hover, :focus-within') || sheet.classList.contains('open')) next = window.setTimeout(again, 2000); else void play(c); }, 7000); });
    let last = 0;
    c.querySelector<HTMLElement>('[data-toggle]')!.addEventListener('click', (e) => {
      const t = performance.now(), twice = t - last < 320; last = twice ? 0 : t;
      if (v.paused) { stopped = false; void play(c); } else { stopped = true; v.pause(); }
      if (!twice || !e.clientX) return;
      const box = screen.getBoundingClientRect(), b = h('span', 'burst', '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 20.800 3.600 12.600a5.400 5.400 0 0 1 7.600-7.600l.8.800.8-.8a5.400 5.400 0 0 1 7.600 7.600z"/></svg><img src="/glasses.svg" alt="">');
      b.style.left = `${e.clientX - box.left}px`; b.style.top = `${e.clientY - box.top}px`; screen.append(b); setTimeout(() => b.remove(), 900);
      void like(c.dataset.id!, true);
    });
    eye.observe(c);
  }

  let busy = false;
  async function more() {
    const page = Number(feed!.dataset.page), pages = Number(feed!.dataset.pages);
    if (busy || page >= pages) return;
    busy = true;
    try {
      const doc = new DOMParser().parseFromString(await (await fetch(`/reels?page=${page + 1}`)).text(), 'text/html'), have = new Set(clips().map((c) => c.dataset.id));
      const fresh = [...doc.querySelectorAll<HTMLElement>('.clip')].filter((c) => !have.has(c.dataset.id));
      feed!.append(...fresh); fresh.forEach(ready); feed!.dataset.page = String(page + 1); void refresh(feed!);
      document.querySelector<HTMLButtonElement>('[data-hop="1"]')!.disabled = false;
    } catch { /* tried again at the next reel */ } finally { busy = false; }
  }

  const hop = (by: number) => { const all = clips(), to = all[all.indexOf(now!) + by]; to?.scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth' }); };
  const setSheet = (open: boolean) => {
    if (!talk) return;
    sheet.classList.toggle('open', open); sheet.inert = !open; document.body.classList.toggle('talking', open);
    if (open && now) { openTalk(talk, now.dataset.id!); sheet.querySelector<HTMLElement>('[data-shut]')!.focus({ preventScroll: true }); } else now?.querySelector<HTMLElement>('[data-talk]')?.focus({ preventScroll: true });
  };
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-hop], [data-sound], [data-talk], [data-shut]'); if (!b) return;
    if (b.dataset.hop) hop(Number(b.dataset.hop)); else if ('sound' in b.dataset) hear(!sound); else setSheet('talk' in b.dataset ? !sheet.classList.contains('open') : false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return setSheet(false);
    if ((e.target as Element).closest('input, textarea, dialog, .sheet') || e.ctrlKey || e.metaKey || e.altKey) return;
    const f: Record<string, () => void> = { ArrowDown: () => hop(1), ArrowUp: () => hop(-1), PageDown: () => hop(1), PageUp: () => hop(-1), m: () => hear(!sound), l: () => now && void like(now.dataset.id!), c: () => setSheet(!sheet.classList.contains('open')), k: () => now?.querySelector<HTMLElement>('[data-toggle]')!.click() };
    if (e.key === ' ' && !(e.target as Element).closest('button, a')) { e.preventDefault(); f.k!(); return; }
    if (f[e.key]) { e.preventDefault(); f[e.key]!(); }
  });
  document.addEventListener('visibilitychange', () => { if (!now || calm.matches) return; if (document.hidden) video(now).pause(); else if (!stopped) void play(now); });
  clips().forEach(ready);
  hear(sound);
  if (feed.dataset.start) feed.querySelector(`[data-slug="${CSS.escape(feed.dataset.start)}"]`)?.scrollIntoView({ behavior: 'instant' });
  feed.focus({ preventScroll: true });
}
