import { defineMiddleware } from 'astro:middleware';
import { sessionUser } from '@/lib/auth';
import { col } from '@/lib/db';
import { adminHost, env, singleHost } from '@/lib/env';
import { json } from '@/lib/http';
import { getKeys } from '@/lib/keys';
import { catchUpRenditions } from '@/lib/media';
import { startMail } from '@/lib/newsletter';
import { startSlack } from '@/lib/slack';

/* Once per start, a little after the first request, so a restart never slows the first page.
   The spare that helps out during a release (see deploy/release.sh) leaves mails and other background work to the main one. */
let started = false;
function onStart() { if (started || process.env.SPARE) return; started = true; setTimeout(() => { void catchUpRenditions().catch((e) => console.error(e)); void startMail().catch((e) => console.error(e)); startSlack(); }, 5000).unref(); }

const ADMIN_ONLY = /^\/(admin|api|mcp|oauth|\.well-known\/oauth-[^/]*)(\/|$)/;
const SHARED = /^\/(api|mcp|oauth|\.well-known|media|_astro|fonts)(\/|$)|^\/(favicon\.\w+|icon-\d+\.png|apple-touch-icon\.png|logo\.png|og\.jpg)$/;
/** These carry their own credential (a bearer token, a one-time link or a PKCE code), never the session cookie. */
const NO_COOKIE = /^\/(mcp|oauth\/(token|register|revoke)|api\/upload\/[^/]+|api\/hooks\/deploy)\/?$/;

/* Google's addresses are allowed only for what is connected on the Integrations page, and only on the public site. */
const csp = (captcha: boolean, analytics: boolean) => {
  const add = (on: boolean, hosts: string) => (on ? ` ${hosts}` : ''), robot = 'https://www.google.com/recaptcha/', tag = 'https://www.googletagmanager.com';
  return [
    "default-src 'self'", `script-src 'self'${add(captcha, `${robot} https://www.gstatic.com/recaptcha/`)}${add(analytics, tag)}`, "style-src 'self' 'unsafe-inline'", "img-src 'self' data: https:", "media-src 'self' https:",
    `connect-src 'self'${add(captcha, robot)}${add(analytics, `${tag} https://*.google-analytics.com https://*.google.com`)}`,
    `frame-src https://www.youtube-nocookie.com${add(captcha, `${robot} https://recaptcha.google.com/recaptcha/`)}${add(analytics, tag)}`, "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'",
  ].join('; ');
};

export const onRequest = defineMiddleware(async (ctx, next) => {
  const { request, locals, url } = ctx;
  onStart();
  const path = url.pathname;
  const onAdminHost = !singleHost && request.headers.get('host') === adminHost;
  locals.isAdminHost = onAdminHost || (singleHost && ADMIN_ONLY.test(path));
  locals.adminBase = singleHost ? '/admin' : '';
  locals.user = null;

  if (!singleHost && !onAdminHost && ADMIN_ONLY.test(path)) return new Response('Not found', { status: 404 });

  let rewriteTo: string | null = null;
  if (locals.isAdminHost) {
    const cookieAuth = !NO_COOKIE.test(path);
    if (cookieAuth) {
      if (!['GET', 'HEAD'].includes(request.method) && request.headers.get('origin') !== env.adminUrl) return json({ error: 'Cross-site request refused.' }, 403);
      const u = await sessionUser(ctx.cookies);
      locals.user = u && { id: u._id, email: u.email, username: u.username ?? '', name: u.name };
    }
    if (onAdminHost && !SHARED.test(path)) rewriteTo = `/admin${path === '/' ? '' : path}${url.search}`;
    const target = (rewriteTo ?? path).split('?')[0]!;
    if (/^\/admin(\/|$)/.test(target) && !/^\/admin\/login\/?$/.test(target) && !locals.user) {
      return ctx.redirect(`${locals.adminBase}/login?next=${encodeURIComponent(path + url.search)}`, 302);
    }
  }

  let res = await (rewriteTo ? next(rewriteTo) : next());

  if (res.status === 404 && request.method === 'GET' && !locals.isAdminHost) {
    const from = decodeURI(path).replace(/(.)\/+$/, '$1');
    const hit = await (await col.redirects()).findOne({ from });
    if (hit) return ctx.redirect(hit.to, hit.permanent ? 301 : 302);
  }

  res = new Response(res.body, res);
  const h = res.headers;
  h.set('x-content-type-options', 'nosniff');
  if (!h.has('referrer-policy')) h.set('referrer-policy', 'strict-origin-when-cross-origin');
  h.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  if (h.get('content-type')?.includes('text/html')) { const k = locals.isAdminHost ? {} : await getKeys(); h.set('content-security-policy', csp(!!(k.captchaSiteKey && k.captchaSecret), !!k.analyticsId)); }
  if (locals.isAdminHost) {
    h.set('x-robots-tag', 'noindex, nofollow');
    if (!h.has('cache-control')) h.set('cache-control', 'no-store');
  } else if (!h.has('cache-control') && request.method === 'GET') {
    h.set('cache-control', res.status === 200 ? 'public, max-age=60, stale-while-revalidate=300' : 'no-cache');
  }
  return res;
});
