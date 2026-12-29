/** A visitor who came through a short link: tells the server what only the page knows. Nothing is stored in the browser. */
const hit = /^#c=([a-f0-9]{24})$/.exec(location.hash);
const refused = () => { try { return JSON.parse(localStorage.getItem('md-cookies') ?? 'null')?.stats === false; } catch { return false; } };

if (hit) {
  history.replaceState(null, '', location.pathname + location.search);
  if (!refused()) {
    const id = hit[1]!, send = (more: object) => void fetch('/community/click', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, ...more }), keepalive: true }).catch(() => {});
    send({
      screen: `${screen.width}x${screen.height}`, viewport: `${innerWidth}x${innerHeight}`, pixelRatio: devicePixelRatio, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      languages: navigator.languages.join(', '), connection: (navigator as unknown as { connection?: { effectiveType?: string } }).connection?.effectiveType, touch: navigator.maxTouchPoints > 0,
    });
    // How long the page was looked at and how far it was read, sent each time it is put away.
    let seen = 0, from = document.visibilityState === 'visible' ? Date.now() : 0, far = 0;
    const mark = () => { const h = document.documentElement; far = Math.max(far, Math.min(100, ((scrollY + innerHeight) / h.scrollHeight) * 100)); };
    mark();
    addEventListener('scroll', mark, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') { from = Date.now(); return; }
      if (from) seen += Date.now() - from;
      from = 0;
      send({ seconds: seen / 1000, scrolled: far });
    });
  }
}
