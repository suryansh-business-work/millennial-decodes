import { betterAddress, emailField, firstError } from '@/lib/address';
import { call, loadCaptcha } from './talk';

/** The newsletter forms, on the home page and in the footer. */
for (const form of document.querySelectorAll<HTMLFormElement>('[data-signup]')) {
  const input = form.elements.namedItem('email') as HTMLInputElement, told = form.querySelector<HTMLElement>('.told')!, button = form.querySelector<HTMLButtonElement>('.btn')!, key = form.dataset.captcha;
  let robot: number | null = null, asked = '';
  const say = (text: string, how: 'bad' | 'good' | '' = '') => { told.textContent = text; told.classList.toggle('bad', how === 'bad'); told.classList.toggle('good', how === 'good'); if (how === 'bad') input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); };
  // The robot check loads only when somebody starts to use the form.
  const check = async () => { if (!key || robot !== null) return; const g = await loadCaptcha(); robot ??= g.render(form.querySelector('.robot')!, { sitekey: key, size: form.clientWidth < 330 ? 'compact' : 'normal' }); };
  form.addEventListener('focusin', () => void check().catch((e) => say((e as Error).message, 'bad')), { once: true });
  const offer = (email: string) => {
    const better = betterAddress(email); if (!better || asked === email) return false;
    asked = email; say('Did you mean ');
    const b = document.createElement('button'); b.type = 'button'; b.textContent = better; b.onclick = () => { input.value = better; say(''); input.focus(); };
    told.append(b, '? If your address is right, press the button again.');
    return true;
  };
  input.addEventListener('blur', () => { if (!input.value.trim()) return; const p = emailField.safeParse(input.value); if (!p.success) say(firstError(p.error), 'bad'); else if (!offer(p.data) && told.classList.contains('bad')) say(''); });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const p = emailField.safeParse(input.value);
    if (!p.success) { say(firstError(p.error), 'bad'); return input.focus(); }
    if (offer(p.data)) return;
    try {
      let captcha = '';
      if (key) { await check(); captcha = (await loadCaptcha()).getResponse(robot!); if (!captcha) return say('Tick the "I\'m not a robot" box first.', 'bad'); }
      button.disabled = true; say('One moment');
      const r = await call<{ message: string }>('subscribe', { email: p.data, source: form.dataset.signup, website: (form.elements.namedItem('website') as HTMLInputElement).value, captcha });
      say(r.message, 'good'); form.classList.add('done'); input.value = '';
    } catch (x) { say((x as Error).message, 'bad'); } finally { button.disabled = false; if (robot !== null) void loadCaptcha().then((g) => g.reset(robot!)); }
  });
}
