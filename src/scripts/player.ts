import { svg } from '@/lib/icons';
import { fmtDuration } from '@/lib/format';

/** The MD video player: pixel glasses ride the progress bar. The browser's own controls stay in place when this does not run. */

const system = matchMedia('(prefers-reduced-motion: reduce)');
/** Less motion: asked for in the system settings or in the reading settings of this site. */
export const calm = { get matches() { return system.matches || 'calm' in document.documentElement.dataset; } };
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; };
const time = (s: number) => fmtDuration(s) || '0:00';

/** Progress bar shared by the player and the reels feed. Knows the length before the file is loaded. */
export function scrubber(v: HTMLVideoElement): HTMLElement {
  const box = h('div', 'rail-bar'), r = h('input');
  const length = () => (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : Number(v.dataset.length) || 0);
  r.type = 'range'; r.min = '0'; r.max = String(length()); r.step = '0.1'; r.value = '0'; r.setAttribute('aria-label', 'Position');
  let held = false;
  const paint = () => {
    const at = held ? Number(r.value) : v.currentTime, max = length();
    if (!held) { r.max = String(max); r.value = String(at); }
    box.style.setProperty('--at', String(max ? at / max : 0));
    r.setAttribute('aria-valuetext', `${time(at)} of ${time(max)}`);
  };
  const seek = (to: number) => { if (v.readyState) v.currentTime = to; else { v.addEventListener('loadedmetadata', () => (v.currentTime = to), { once: true }); v.preload = 'metadata'; v.load(); } };
  r.addEventListener('input', () => { held = true; paint(); seek(Number(r.value)); box.dispatchEvent(new CustomEvent('scrub', { detail: Number(r.value), bubbles: true })); });
  r.addEventListener('change', () => { held = false; paint(); });
  for (const e of ['timeupdate', 'loadedmetadata', 'seeked']) v.addEventListener(e, paint);
  // timeupdate fires four times a second. While playing, move the glasses every frame instead.
  const run = () => { if (v.paused || v.ended) return; paint(); requestAnimationFrame(run); };
  v.addEventListener('playing', run);
  v.addEventListener('progress', () => { const b = v.buffered; if (b.length && length()) box.style.setProperty('--ready', String(b.end(b.length - 1) / length())); });
  const marks = JSON.parse(v.dataset.chapters ?? '[]') as { at: number; title: string }[];
  for (const c of marks) if (c.at > 0 && length()) { const m = h('i'); m.style.left = `${(c.at / length()) * 100}%`; box.append(m); }
  box.append(r); paint();
  return box;
}

/** Shows the outro when a video ends, and hides it when somebody plays or moves it again. */
export function outro(v: HTMLVideoElement, box: HTMLElement): HTMLElement | null {
  const card = v.parentElement!.querySelector<HTMLElement>('[data-outro]');
  if (!card) return null;
  const show = (on: boolean) => { card.hidden = !on; box.classList.toggle('over', on); };
  v.addEventListener('ended', () => show(true));
  for (const e of ['play', 'seeking', 'emptied']) v.addEventListener(e, () => show(false));
  card.querySelector('[data-again]')!.addEventListener('click', () => { (box.querySelector<HTMLElement>('[data-toggle]') ?? box).focus({ preventScroll: true }); v.currentTime = 0; void v.play().catch(() => {}); });
  return card;
}

const SPEEDS = [1, 1.25, 1.5, 2, 0.75];

export function mount(root: HTMLElement) {
  const v = root.querySelector('video')!;
  const chapters = JSON.parse(v.dataset.chapters ?? '[]') as { at: number; title: string }[];
  v.controls = false;
  root.tabIndex = 0; root.setAttribute('role', 'group'); root.setAttribute('aria-label', `Video player: ${v.getAttribute('aria-label')}`);
  const btn = (icon: string, label: string, cls = '') => { const b = h('button', cls, svg(icon)); b.type = 'button'; b.setAttribute('aria-label', label); b.title = label; return b; };
  const set = (b: HTMLButtonElement, icon: string, label: string) => { b.innerHTML = svg(icon); b.setAttribute('aria-label', label); b.title = label; };

  const tap = h('button', 'tap'); tap.type = 'button'; tap.tabIndex = -1; tap.setAttribute('aria-hidden', 'true');
  const big = h('span', 'play', svg('play', 34)), wait = h('img', 'wait'), said = h('span', 'said'), chapter = h('span', 'now');
  wait.src = '/glasses.svg'; wait.alt = '';
  const bar = h('div', 'ctl'), row = h('div', 'row');
  const play = btn('play', 'Play (k)'), mute = btn('sound', 'Mute (m)'), clock = h('span', 'clock'), speed = h('button', 'txt', '1x'), hd = h('button', 'txt', 'HD'), pip = btn('pip', 'Picture in picture'), full = btn('full', 'Full screen (f)');
  const vol = h('input', 'vol'); vol.type = 'range'; vol.min = '0'; vol.max = '1'; vol.step = '0.05'; vol.value = '1'; vol.setAttribute('aria-label', 'Volume');
  speed.type = hd.type = 'button'; speed.setAttribute('aria-label', 'Speed'); speed.title = 'Speed';
  hd.setAttribute('aria-pressed', 'false'); hd.setAttribute('aria-label', 'High quality'); hd.title = 'High quality';
  row.append(play, mute, vol, clock, speed);
  if (v.dataset.hd) row.append(hd);
  if (document.pictureInPictureEnabled) row.append(pip);
  row.append(full);
  bar.append(chapter, scrubber(v), row);
  root.append(tap, big, wait, said, bar);
  root.classList.add('ready');
  outro(v, root);

  let hide = 0;
  const wake = () => { root.classList.remove('idle'); clearTimeout(hide); if (!v.paused) hide = window.setTimeout(() => { if (!bar.matches(':focus-within:has(:focus-visible)')) root.classList.add('idle'); }, 2400); };
  let quiet = 0;
  const say = (t: string) => { said.textContent = t; said.classList.remove('go'); void said.offsetWidth; said.classList.add('go'); clearTimeout(quiet); quiet = window.setTimeout(() => said.classList.remove('go'), 700); };
  const toggle = () => { if (v.paused) void v.play().catch(() => {}); else v.pause(); };
  const jump = (by: number) => { v.currentTime = Math.max(0, Math.min((v.duration || 0) - 0.1, v.currentTime + by)); say(by > 0 ? `+${by}s` : `${by}s`); wake(); };
  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (root.requestFullscreen) void root.requestFullscreen().catch(() => {});
    else (v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }).webkitEnterFullscreen?.(); // iPhone
  };
  const paint = () => {
    root.classList.toggle('on', !v.paused); root.classList.toggle('begun', v.currentTime > 0 || !v.paused);
    set(play, v.ended ? 'again' : v.paused ? 'play' : 'pause', v.ended ? 'Play again' : v.paused ? 'Play (k)' : 'Pause (k)');
    big.innerHTML = svg(v.ended ? 'again' : 'play', 34);
  };
  const tick = () => {
    clock.textContent = `${time(v.currentTime)} / ${time(v.duration || Number(v.dataset.length) || 0)}`;
    const c = chapters.findLast((x) => x.at <= v.currentTime + 0.05); chapter.textContent = c?.title ?? '';
  };
  for (const e of ['play', 'pause', 'ended', 'seeked']) v.addEventListener(e, () => { paint(); wake(); });
  for (const e of ['timeupdate', 'loadedmetadata']) v.addEventListener(e, tick);
  v.addEventListener('waiting', () => root.classList.add('slow'));
  for (const e of ['playing', 'canplay', 'error', 'pause']) v.addEventListener(e, () => root.classList.remove('slow'));
  v.addEventListener('error', () => { if (v.error) say('This video could not be loaded'); });
  v.addEventListener('volumechange', () => { const off = v.muted || !v.volume; set(mute, off ? 'mute' : 'sound', off ? 'Sound on (m)' : 'Mute (m)'); vol.value = off ? '0' : String(v.volume); vol.style.setProperty('--v', vol.value); });

  // One tap plays or pauses. A double tap on a side skips ten seconds.
  let last = 0;
  tap.addEventListener('click', (e) => {
    const box = root.getBoundingClientRect(), x = (e.clientX - box.left) / box.width, now = performance.now(), again = now - last < 320;
    last = again ? 0 : now;
    if (again && x < 0.35) { toggle(); return jump(-10); }
    if (again && x > 0.65) { toggle(); return jump(10); }
    toggle();
  });
  play.onclick = toggle;
  mute.onclick = () => { v.muted = !v.muted; if (!v.muted && !v.volume) v.volume = 1; };
  vol.oninput = () => { v.volume = Number(vol.value); v.muted = v.volume === 0; };
  speed.onclick = () => { const n = SPEEDS[(SPEEDS.indexOf(v.playbackRate) + 1) % SPEEDS.length]!; v.defaultPlaybackRate = v.playbackRate = n; speed.textContent = `${n}x`; speed.setAttribute('aria-label', `Speed: ${n}x`); };
  hd.onclick = () => {
    const at = v.currentTime, was = !v.paused, rate = v.playbackRate, other = v.dataset.hd!, on = hd.getAttribute('aria-pressed') !== 'true';
    v.dataset.hd = v.getAttribute('src')!; v.src = other; v.load();
    v.addEventListener('loadedmetadata', () => { v.currentTime = at; v.playbackRate = rate; if (was) void v.play().catch(() => {}); }, { once: true });
    hd.setAttribute('aria-pressed', String(on)); say(on ? 'High quality' : 'Data saver');
  };
  pip.onclick = () => { if (document.pictureInPictureElement) void document.exitPictureInPicture(); else void v.requestPictureInPicture().catch(() => say('Start the video first')); };
  full.onclick = fullscreen;
  document.addEventListener('fullscreenchange', () => { const on = document.fullscreenElement === root; set(full, on ? 'small' : 'full', on ? 'Leave full screen (f)' : 'Full screen (f)'); });
  for (const e of ['pointermove', 'pointerdown', 'focusin']) root.addEventListener(e, wake);
  root.addEventListener('pointerleave', () => { if (!v.paused) root.classList.add('idle'); });
  root.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const on = e.target as HTMLElement, k = e.key;
    if (on === vol || (k === ' ' && on !== root && on.tagName === 'BUTTON')) return;
    const act: Record<string, () => void> = {
      ' ': toggle, k: toggle, K: toggle, ArrowRight: () => jump(5), ArrowLeft: () => jump(-5), l: () => jump(10), j: () => jump(-10), m: () => mute.click(), f: fullscreen,
      ArrowUp: () => { v.muted = false; v.volume = Math.min(1, v.volume + 0.1); say(`${Math.round(v.volume * 100)}%`); }, ArrowDown: () => { v.volume = Math.max(0, v.volume - 0.1); say(`${Math.round(v.volume * 100)}%`); },
      Home: () => { v.currentTime = 0; },
    };
    if (act[k]) { e.preventDefault(); act[k](); wake(); }
  });
  paint(); tick(); vol.style.setProperty('--v', '1');
}

/** Start a player at a given second, from a chapter button or a ?t= link. */
function startAt(v: HTMLVideoElement, at: number, go = true) {
  const set = () => { v.currentTime = at; if (go) void v.play().catch(() => {}); };
  if (v.readyState) set(); else { v.addEventListener('loadedmetadata', set, { once: true }); v.preload = 'metadata'; v.load(); }
}

for (const p of document.querySelectorAll<HTMLElement>('[data-player]')) mount(p);
document.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('[data-seek]');
  if (!b) return;
  const v = (b.closest('.clip') ?? document).querySelector<HTMLVideoElement>('.screen video, [data-player] video');
  if (!v) return;
  startAt(v, Number(b.dataset.seek));
  if (!b.closest('.clip')) v.closest('.player')?.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
});
const t = Number(new URLSearchParams(location.search).get('t'));
const first = document.querySelector<HTMLVideoElement>('[data-player] video');
if (first && t > 0) startAt(first, t, false);
