import './arrival';
import './player';
import './talk';
import './motion';
import './reels';
import './letter';
import './report';
import './choices';
import { call } from './talk';

document.addEventListener('click', async (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-yt], [data-copy-link], .copy');
  if (!el) return;
  if (el.dataset.yt) {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${el.dataset.yt}?autoplay=1`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.title = el.getAttribute('aria-label') ?? 'Video';
    el.replaceWith(f);
    return;
  }
  const label = el.querySelector('span') ?? el;
  const text = el.dataset.copyLink ?? el.parentElement?.querySelector('code')?.textContent ?? '';
  const old = label.textContent;
  try { await navigator.clipboard.writeText(text); label.textContent = 'Copied'; } catch { label.textContent = 'Could not copy'; }
  setTimeout(() => (label.textContent = old), 1600);
});
// Shares from the row at the end of an article count too.
document.addEventListener('click', (e) => { const row = (e.target as Element).closest('[data-counted]')?.closest<HTMLElement>('[data-share-thread]'); if (row) call('share', { thread: row.dataset.shareThread }).catch(() => {}); });

for (const pre of document.querySelectorAll('.prose pre')) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'copy'; b.textContent = 'Copy';
  pre.append(b);
}

// Only one video with sound plays at a time.
document.addEventListener('play', (e) => {
  if ((e.target as HTMLVideoElement).muted) return;
  for (const v of document.querySelectorAll('video')) if (v !== e.target) v.pause();
}, true);
