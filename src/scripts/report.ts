import { betterAddress, reportInput, takedownInput } from '@/lib/address';
import { call, loadCaptcha } from './talk';

/** The forms on /report and /takedown. Every field is checked while you type, with the same rules as on the server. */
const form = document.querySelector<HTMLFormElement>('[data-report]');
if (form) {
  const kind = form.dataset.report as 'report' | 'takedown', rules = kind === 'takedown' ? takedownInput : reportInput, key = form.dataset.captcha, all = form.querySelector<HTMLElement>('[data-all]')!, button = form.querySelector<HTMLButtonElement>('.btn.go')!;
  const seen = new Set<string>(); let robot: number | null = null;
  const read = () => { const d = new FormData(form), s = (k: string) => String(d.get(k) ?? ''); return { url: s('url'), comment: s('comment'), website: s('website'), details: s('details'), name: s('name'), email: s('email'), ...(kind === 'takedown' ? { role: d.get('role') ?? undefined, work: s('work'), sure: d.has('sure') } : { reason: d.get('reason') ?? undefined }) }; };
  const problems = () => { const p = rules.safeParse(read()), out = new Map<string, string>(); if (!p.success) for (const i of p.error.issues) if (!out.has(String(i.path[0]))) out.set(String(i.path[0]), i.message); return out; };
  const put = (told: HTMLElement, text: string) => { if (told.textContent !== text) told.textContent = text; told.classList.toggle('bad', !!text); };
  const show = () => {
    const bad = problems();
    for (const name of seen) {
      const told = document.getElementById(`r-${name}-told`); if (!told) continue;
      put(told, bad.get(name) ?? '');
      for (const el of form.querySelectorAll<HTMLInputElement>(`[name="${name}"]`)) if (bad.has(name)) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid');
      const better = name === 'email' && !bad.has(name) && betterAddress(read().email.trim());
      if (better) { const b = document.createElement('button'); b.type = 'button'; b.textContent = better; b.onclick = () => { (form.elements.namedItem('email') as HTMLInputElement).value = better; show(); }; told.replaceChildren('Did you mean ', b, '?'); }
    }
    return bad;
  };
  const check = async () => { if (!key || robot !== null) return; const g = await loadCaptcha(); robot ??= g.render(form.querySelector('.robot')!, { sitekey: key, size: form.clientWidth < 330 ? 'compact' : 'normal' }); };
  form.addEventListener('focusin', () => void check().catch((e) => put(all, (e as Error).message)), { once: true });
  // A field that was never finished does not complain yet. After that it answers to every key.
  form.addEventListener('focusout', (e) => { const el = e.target as HTMLInputElement; if (el.name && el.name !== 'website' && el.type !== 'radio' && (el.value || seen.has(el.name))) { seen.add(el.name); show(); } });
  form.addEventListener('input', (e) => { const el = e.target as HTMLInputElement; if (el.type === 'radio' || el.type === 'checkbox') seen.add(el.name); show(); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); put(all, '');
    for (const k of Object.keys(read())) seen.add(k);
    const bad = show();
    if (bad.size) { put(all, bad.size === 1 ? 'One answer still needs a look.' : `${bad.size} answers still need a look.`); return form.querySelector<HTMLElement>('[aria-invalid]')?.focus(); }
    try {
      let captcha = '';
      if (key) { await check(); captcha = (await loadCaptcha()).getResponse(robot!); if (!captcha) return put(all, 'Tick the "I\'m not a robot" box first.'); }
      button.disabled = true;
      const r = await call<{ message: string }>(kind, { ...read(), captcha }), thanks = document.querySelector<HTMLElement>('[data-thanks]')!;
      thanks.querySelector('p')!.textContent = r.message; thanks.hidden = false; form.remove(); thanks.focus(); thanks.scrollIntoView({ block: 'center' });
    } catch (x) { put(all, (x as Error).message); } finally { button.disabled = false; if (robot !== null) void loadCaptcha().then((g) => g.reset(robot!)); }
  });
}
