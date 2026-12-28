import { calm, h } from './player';

/** The home slider, short previews, and what moves while you scroll. Content is never hidden unless this script runs. */

const lean = () => calm.matches || (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
const peek = (v: HTMLVideoElement | null | undefined, on: boolean) => {
  if (!v) return;
  if (!on) { v.pause(); v.classList.remove('on'); return; }
  if (lean()) return;
  if (!v.src) v.src = (v.dataset.src ?? v.dataset.peek)!;
  v.play().then(() => v.classList.add('on'), () => {});
};

/* ---- slider ---- */
const deck = document.querySelector<HTMLElement>('[data-deck]');
if (deck) {
  const stack = deck.querySelector<HTMLElement>('[data-stack]')!, phones = [...stack.querySelectorAll<HTMLElement>('.phone')], panels = [...deck.querySelectorAll<HTMLElement>('.pick')], pips = [...deck.querySelectorAll<HTMLButtonElement>('[data-to]')], hold = deck.querySelector<HTMLButtonElement>('[data-hold]')!;
  const n = phones.length, TURN = 7000;
  let at = 0, visible = true, over = false, held = calm.matches, left = TURN, last = 0;
  const go = (to: number) => {
    at = ((to % n) + n) % n; left = TURN;
    phones.forEach((p, i) => { let d = (i - at + n) % n; if (n > 2 && d > n / 2) d -= n; p.style.setProperty('--d', String(d)); p.toggleAttribute('data-on', d === 0); p.tabIndex = d ? -1 : 0; p.inert = Math.abs(d) > 1; peek(p.querySelector('video'), d === 0 && visible); });
    panels.forEach((p, i) => { p.toggleAttribute('data-on', i === at); p.inert = i !== at; });
    pips.forEach((p, i) => { if (i === at) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
  };
  const paint = () => { deck.classList.toggle('held', held); hold.setAttribute('aria-pressed', String(held)); hold.setAttribute('aria-label', held ? 'Start the slider' : 'Pause the slider'); };
  const beat = (t: number) => {
    if (last && !held && !over && visible && !document.hidden && !deck.matches(':focus-within:has(:focus-visible)')) { left -= Math.min(100, t - last); if (left <= 0) go(at + 1); }
    last = t; deck.style.setProperty('--turn', String(1 - Math.max(0, left) / TURN)); requestAnimationFrame(beat);
  };
  deck.querySelector<HTMLElement>('[data-next]')!.onclick = () => go(at + 1);
  deck.querySelector<HTMLElement>('[data-prev]')!.onclick = () => go(at - 1);
  pips.forEach((p) => (p.onclick = () => go(Number(p.dataset.to))));
  hold.onclick = () => { held = !held; paint(); };
  deck.addEventListener('pointerenter', (e) => { over = e.pointerType === 'mouse'; }); deck.addEventListener('pointerleave', () => { over = false; });
  deck.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); });
  // Drag or swipe
  let from: number | null = null, moved = 0;
  stack.addEventListener('pointerdown', (e) => { if (e.button) return; from = e.clientX; moved = 0; });
  addEventListener('pointermove', (e) => { if (from === null) return; moved = e.clientX - from; if (Math.abs(moved) > 6) { stack.classList.add('drag'); stack.style.setProperty('--drag', String(moved / stack.clientWidth)); } });
  const drop = () => { if (from === null) return; from = null; stack.classList.remove('drag'); stack.style.setProperty('--drag', '0'); if (Math.abs(moved) > 50) go(at + (moved < 0 ? 1 : -1)); };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  stack.addEventListener('dragstart', (e) => e.preventDefault());
  stack.addEventListener('click', (e) => {
    const p = (e.target as Element).closest<HTMLElement>('.phone'); if (!p) return;
    if (Math.abs(moved) > 6) e.preventDefault(); else if (!p.hasAttribute('data-on')) { e.preventDefault(); go(phones.indexOf(p)); }
    moved = 0;
  });
  new IntersectionObserver(([x]) => { visible = x!.isIntersecting; peek(phones[at]!.querySelector('video'), visible); }, { threshold: 0.2 }).observe(stack);
  paint(); go(0); requestAnimationFrame(beat);
} else { const v = document.querySelector<HTMLVideoElement>('.hero .peek'); peek(v, !!v); }

/* ---- a reel shows a silent preview while you point at it, or while it is in the middle of a touch screen ---- */
const hover = matchMedia('(hover: hover)').matches;
const near = new IntersectionObserver((l) => { for (const x of l) peek(x.target.querySelector('video'), x.isIntersecting); }, { rootMargin: '-30% 0px -30% 0px', threshold: 0.5 });
for (const r of document.querySelectorAll<HTMLElement>('.reel:has([data-peek])')) {
  const v = r.querySelector<HTMLVideoElement>('[data-peek]');
  if (hover) { for (const e of ['pointerenter', 'focus']) r.addEventListener(e, () => peek(v, true)); for (const e of ['pointerleave', 'blur']) r.addEventListener(e, () => peek(v, false)); } else near.observe(r);
}

document.addEventListener('md-reading', () => { if (calm.matches) document.querySelectorAll<HTMLVideoElement>('.peek').forEach((v) => peek(v, false)); });

/* ---- on scroll ---- */
if (!calm.matches) {
  // Only what starts below the fold is animated, so nothing flashes on load.
  const items = [...document.querySelectorAll<HTMLElement>('.card, .reels .item, .toplist li, .cloud a, .short, .teaser, .bio, .qa, .prose > figure, .prose > blockquote, .prose > .table, .prose > pre, .talk')].filter((e) => e.getBoundingClientRect().top > innerHeight * 0.92);
  const rise = new IntersectionObserver((l) => {
    let i = 0;
    for (const x of l) if (x.isIntersecting) { const e = x.target as HTMLElement; rise.unobserve(e); e.style.transitionDelay = `${Math.min(i++ * 60, 480)}ms`; e.classList.add('in'); e.addEventListener('transitionend', () => { e.classList.remove('rise', 'in'); e.style.transitionDelay = ''; }, { once: true }); }
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach((e) => { e.classList.add('rise'); rise.observe(e); });

  // Headings arrive scrambled and decode themselves.
  const GLYPHS = 'MDXKZQWEYNVA%#&?';
  const decode = (e: HTMLElement) => {
    const text = e.textContent!, start = performance.now(), len = 260 + text.length * 55;
    e.setAttribute('aria-label', text); e.style.width = `${Math.ceil(e.getBoundingClientRect().width)}px`; e.style.whiteSpace = 'nowrap';
    const step = (t: number) => {
      const done = Math.floor(((t - start) / len) * (text.length + 2)) - 1;
      if (done >= text.length) { e.textContent = text; e.style.width = e.style.whiteSpace = ''; e.removeAttribute('aria-label'); return; }
      e.replaceChildren(text.slice(0, Math.max(0, done)), h('span', 'raw')); e.lastElementChild!.textContent = [...text.slice(Math.max(0, done))].map((c) => (c === ' ' ? ' ' : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join('');
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const read = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { read.unobserve(x.target); decode(x.target as HTMLElement); } }, { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll<HTMLElement>('[data-decode]').forEach((e) => read.observe(e));
}

/* ---- header steps aside while you read down, and comes back when you scroll up ---- */
const top = document.querySelector<HTMLElement>('header.top');
if (top && !document.body.classList.contains('is-feed')) {
  let y = scrollY;
  addEventListener('scroll', () => { const n = scrollY; if (Math.abs(n - y) < 6) return; top.classList.toggle('away', n > y && n > 220 && !top.matches(':focus-within')); top.classList.toggle('stuck', n > 20); y = n; }, { passive: true });
}

/* ---- the glasses show how far you are in an article ---- */
const prose = document.querySelector<HTMLElement>('body.is-read .prose');
if (prose) {
  const bar = h('div', 'reading', '<i></i><img src="/glasses.svg" alt="">'); bar.setAttribute('aria-hidden', 'true'); document.body.append(bar);
  const draw = () => { const r = prose.getBoundingClientRect(), p = Math.max(0, Math.min(1, (innerHeight * 0.4 - r.top) / r.height)); bar.style.setProperty('--at', p.toFixed(4)); bar.classList.toggle('on', p > 0 && p < 1); };
  addEventListener('scroll', draw, { passive: true }); addEventListener('resize', draw); draw();
  // Mark the section being read in the table of contents.
  const links = new Map([...document.querySelectorAll<HTMLAnchorElement>('.toc a')].map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
  const spy = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { links.forEach((a) => a.removeAttribute('aria-current')); links.get(x.target.id)?.setAttribute('aria-current', 'true'); } }, { rootMargin: '-10% 0px -75% 0px' });
  links.forEach((_, id) => { const e = document.getElementById(id); if (e) spy.observe(e); });
}
