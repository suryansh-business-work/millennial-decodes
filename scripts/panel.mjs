// Clicks through the admin panel and the public forms in a real Chrome. Part of `npm test`; test.mjs calls it.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';

const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const RULES = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

export async function clickThrough({ ok, admin, site, cookie, call, panel, tag, png, login }) {
  const browser = await chromium.launch({ channel: 'chrome' }), [name, value] = cookie.split('=');
  const context = async (width = 1360, signedIn = true) => { const c = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' }); c.setDefaultTimeout(8000); if (signedIn) await c.addCookies([{ name, value, url: admin }]); return c; };
  /** A page that remembers every error the browser reports. */
  const visit = async (c, url) => { const p = await c.newPage(); p.errors = []; p.on('pageerror', (e) => p.errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Content Security Policy|status of 4\d\d/.test(m.text())) p.errors.push(m.text().slice(0, 300)); }); await p.goto(url); return p; };
  const clean = (p) => assert.deepEqual(p.errors, []);
  const said = (p, text) => p.getByRole('alert').filter({ hasText: text }).first().waitFor();
  const desk = await context(), sample = await call('create_post', { title: `Sample ${tag}`, excerpt: 'A live post for the previews.', content: '## One\n\nText', category: 'News', emailSubscribers: false, publish: true });

  const code = sample.shortLink.split('/').pop();
  const jobs = [
    ['chrome: a short link brings the reader to the article, and the page tells the rest', async () => {
      const c = await context(390, false), v = await visit(c, `${site}/post/${code}?s=w`); await v.waitForURL(`${site}/blog/${sample.slug}`);
      let one; for (let i = 0; i < 60 && !one?.screen; i++) { await new Promise((r) => setTimeout(r, 150)); [one] = (await panel('list_link_clicks', { link: code })).clicks; }
      assert.equal(one.screen.split('x').length, 2); assert.ok(one.timezone); clean(v); await c.close();
      const p = await visit(desk, `${admin}/links`); await p.getByRole('link', { name: `Sample ${tag}` }).click(); await p.getByRole('heading', { name: 'Single clicks' }).waitFor(); await p.getByRole('cell', { name: /WhatsApp/ }).first().waitFor();
      await p.getByLabel(/^Link/).fill(`renamed-${tag}`); await p.getByRole('button', { name: 'Save' }).click(); await said(p, 'Saved'); assert.equal((await fetch(`${site}/post/renamed-${tag}`, { redirect: 'manual' })).status, 302); clean(p); await p.close();
    }],
    ['chrome: sign in, with checks while typing', async () => {
      const c = await context(1360, false), p = await visit(c, `${admin}/posts`); await p.waitForURL(/\/login\?next=/);
      await p.getByRole('button', { name: 'Sign in' }).click(); await p.getByText('Write your password.').waitFor();
      await p.getByLabel(/^Email or username/).fill(login.login); await p.getByRole('textbox', { name: /^Password/ }).fill(login.password);
      assert.equal(await p.getByText('Write your password.').count(), 0); await p.getByRole('button', { name: 'Sign in' }).click();
      await p.waitForURL(`${admin}/posts`); await p.getByRole('heading', { name: 'Posts', level: 1 }).waitFor(); clean(p); await c.close();
    }],
    ['chrome: write a post, live validation, unsaved changes, date and time, schedule', async () => {
      const p = await visit(desk, `${admin}/posts/new`), box = p.getByLabel(/^Title/).first();
      await box.fill('ab'); await p.getByText(/The title needs|at least 3/i).first().waitFor();
      await box.fill(`Written in Chrome ${tag}`); await p.getByLabel(/^Description/).first().fill('A post that a real browser wrote, field by field.');
      const text = p.getByLabel('Article, in Markdown'); await text.fill('Some words'); await text.press('Home'); await p.getByRole('button', { name: /H2, heading/ }).click(); assert.match(await text.inputValue(), /^## Some words/);
      await p.getByRole('link', { name: 'Tags', exact: true }).click(); const ask = p.getByRole('dialog', { name: 'Leave without saving?' }); await ask.waitFor(); await ask.getByRole('button', { name: 'Cancel' }).click(); assert.match(p.url(), /posts\/new$/);
      const cat = p.getByRole('combobox', { name: /^Category/ }); await cat.fill(`Chrome ${tag}`); await cat.press('Enter'); await cat.press('Tab');
      await p.getByRole('button', { name: 'Save', exact: true }).click(); await said(p, 'Saved'); await p.waitForURL(/\/posts\/[a-f0-9]{24}$/); assert.equal(await box.inputValue(), `Written in Chrome ${tag}`);
      const id = p.url().split('/').pop(), saved = await call('get_post', { post: id }); assert.equal(saved.state, 'draft'); assert.match(saved.content, /^## Some words/); assert.equal(saved.category, `chrome-${tag}`);
      const date = p.getByRole('group', { name: 'Go live at' }); await date.getByRole('spinbutton', { name: 'Day' }).click(); const y = new Date().getFullYear();
      await p.keyboard.type('01Jan'); await box.click(); await p.getByText('Fill in the whole date and time, or clear it.').waitFor(); assert.equal(await date.getByRole('spinbutton', { name: 'Day' }).textContent(), '01');
      await date.getByRole('spinbutton', { name: 'Year' }).click(); await p.keyboard.type(`${y - 1}0930AM`); await p.getByText('Choose a date and time in the future.').waitFor();
      await date.getByRole('spinbutton', { name: 'Year' }).click(); await p.keyboard.type(String(y + 1)); await p.getByText('Choose a date and time in the future.').waitFor({ state: 'detached' });
      assert.equal(await box.inputValue(), `Written in Chrome ${tag}`); await p.getByRole('button', { name: 'Schedule' }).click(); await said(p, 'Goes live on'); const at = await call('get_post', { post: id }); assert.equal(at.state, 'scheduled'); assert.equal(new Date(at.publishedAt).getFullYear(), y + 1);
      await p.getByRole('link', { name: 'Tags', exact: true }).click(); await p.waitForURL(`${admin}/tags`); clean(p); await p.close(); await call('trash_post', { post: id }); await call('delete_post_forever', { post: id });
    }],
    ['chrome: add, change and delete a category', async () => {
      const p = await visit(desk, `${admin}/categories`), add = p.locator('form').filter({ has: p.getByRole('button', { name: 'Add category' }) });
      await add.getByLabel(/^Name/).fill(`Clicks ${tag}`); await add.getByRole('button', { name: 'Add category' }).click(); await said(p, 'Category added');
      await p.getByRole('button', { name: new RegExp(`^Clicks ${tag}`) }).click(); const f = p.getByRole('form', { name: `Edit Clicks ${tag}` });
      await f.getByLabel(/^Address/).fill('Not an address!'); assert.ok(await f.locator('[aria-invalid=true]').count()); await f.getByLabel(/^Address/).fill(`clicks2-${tag}`); await f.getByRole('button', { name: 'Save' }).click(); await said(p, 'Saved');
      assert.ok((await call('list_categories')).some((x) => x.slug === `clicks2-${tag}`)); clean(p); await p.close(); await call('delete_category', { slug: `clicks2-${tag}` });
    }],
    ['chrome: upload an image, find it, delete it', async () => {
      const p = await visit(desk, `${admin}/files`); await p.locator('input[type=file]').first().setInputFiles({ name: `chrome-${tag}.png`, mimeType: 'image/png', buffer: png });
      const file = p.getByRole('listitem').filter({ hasText: `chrome-${tag}` }).or(p.getByRole('row').filter({ hasText: `chrome-${tag}` })).first(); await file.waitFor({ timeout: 15000 });
      const u = (await call('list_uploads', { search: `chrome-${tag}` })).uploads; assert.equal(u.length, 1); clean(p); await p.close(); await call('delete_media', { mediaId: u[0].id });
    }],
    ['chrome: change an email template, see it, put it back', async () => {
      const p = await visit(desk, `${admin}/settings/emails`), f = p.getByRole('form', { name: 'New post' }), subject = f.getByLabel(/^Subject/);
      await subject.fill('Hello {nobody}'); await f.locator('[aria-invalid=true]').waitFor(); await subject.fill(`Fresh from us ${tag}: {title}`);
      await p.getByText(new RegExp(`^Fresh from us ${tag}: (?!\\{)`)).waitFor(); await f.getByRole('button', { name: 'Save new post' }).click(); await said(p, 'Saved');
      assert.equal((await call('get_mail_templates')).find((t) => t.kind === 'new_post').texts.find((t) => t.key === 'subject').own, `Fresh from us ${tag}: {title}`);
      await f.getByRole('button', { name: 'Reset all' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Put them back' }).click(); await said(p, 'The standard words are back'); clean(p); await p.close();
      assert.ok((await call('get_mail_templates')).every((t) => t.texts.every((x) => x.own === null)));
    }],
    ['chrome: a visitor reports a post, the owner takes it down and brings it back', async () => {
      const x = await call('create_post', { title: `Reported ${tag}`, excerpt: 'Somebody does not like this one.', content: 'Text', category: 'News', emailSubscribers: false, publish: true }), c = await context(390, false), v = await visit(c, `${site}/blog/${x.slug}`);
      await v.locator(`a[href^="/report?"]`).first().click(); await v.waitForURL(/\/report\?/); await v.getByRole('button', { name: /^Send/ }).click(); assert.ok(await v.locator('[aria-invalid=true]').count());
      await v.locator('[name=reason]').first().selectOption('wrong').catch(() => v.locator('[name=reason][value=wrong]').check({ force: true })); await v.locator('[name=details]').fill('The second line is not true at all.'); await v.getByRole('button', { name: /^Send/ }).click(); await v.getByText('We look at every report.').first().waitFor(); clean(v); await c.close();
      assert.equal((await fetch(x.url)).status, 200);
      const p = await visit(desk, `${admin}/reports`), card = p.getByRole('listitem').filter({ hasText: `Reported ${tag}` }); await card.getByRole('button', { name: 'Take it down' }).click();
      const d = p.getByRole('dialog', { name: 'Take it down?' }); await d.getByLabel(/^Your reason/).fill('They are right'); await d.getByRole('button', { name: 'Take it down' }).click(); await said(p, 'Taken down'); assert.equal((await fetch(x.url)).status, 404);
      await p.getByRole('button', { name: 'Taken down', exact: true }).click(); await card.getByRole('button', { name: 'Bring it back' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Bring it back' }).click(); await said(p, 'Decided'); assert.equal((await fetch(x.url)).status, 200);
      clean(p); await p.close(); await call('trash_post', { post: x.id }); await call('delete_post_forever', { post: x.id });
    }],
    ['chrome: Ctrl K finds posts and settings', async () => {
      const p = await visit(desk, admin); await p.getByRole('heading', { level: 1 }).waitFor(); await p.keyboard.press('Control+k'); const q = p.getByRole('combobox', { name: 'Search everything' });
      await q.fill('email templ'); await p.getByRole('option', { name: /Email templates/ }).first().waitFor(); await q.press('Enter'); await p.waitForURL(`${admin}/settings/emails`); clean(p); await p.close();
    }],
    ['chrome: the menu groups the blog, on a phone too', async () => {
      const c = await context(390), p = await visit(c, `${admin}/tags`); await p.getByRole('button', { name: /menu/i }).first().click(); const nav = p.getByRole('navigation').last();
      for (const n of ['Posts', 'Categories', 'Tags', 'Authors', 'Comments and likes', 'Newsletter']) await nav.getByRole('link', { name: new RegExp(`^${n}`) }).waitFor();
      await nav.getByRole('link', { name: 'Authors' }).click(); await p.waitForURL(`${admin}/authors`); clean(p); await c.close();
    }],
  ];
  // Three at a time: every job has its own page and its own content.
  await Promise.all(Array.from({ length: 3 }, async () => { for (let k; (k = jobs.shift()); ) { const [what, run] = k; await ok(what, () => run().catch(async (e) => { if (process.env.SHOTS) for (const [i, p] of browser.contexts().flatMap((c) => c.pages()).entries()) await p.screenshot({ path: `${process.env.SHOTS}/fail-${what.slice(8, 24).replace(/\W+/g, '-')}-${i}.png` }).catch(() => {}); throw e; })); } }));

  const check = async (c, base, paths) => {
    const list = [...paths], bad = [];
    await Promise.all(Array.from({ length: 4 }, async () => { for (let path; (path = list.shift()) !== undefined; ) {
      const p = await visit(c, base + path); await p.waitForLoadState('networkidle'); await p.locator('h1').first().waitFor(); await p.evaluate(axe);
      await p.waitForFunction(() => document.getAnimations().every((a) => a.playState !== 'running' || a.effect?.getTiming().iterations === Infinity)); // colours that still fade would be measured half-way
      const r = await p.evaluate(async (runOnly) => ({ wide: document.documentElement.scrollWidth - innerWidth, axe: (await window.axe.run(document, { runOnly })).violations.map((v) => `${v.id} ${v.nodes[0].target} ${v.nodes[0].any[0]?.message ?? ''}`) }), RULES);
      if (r.wide > 1) bad.push(`${path || '/'}: ${r.wide}px too wide`); bad.push(...[...r.axe, ...p.errors].map((x) => `${path || '/'}: ${x}`)); await p.close();
    } }));
    if (bad.length) throw new Error(bad.join(' | '));
  };
  const inside = ['', '/posts', '/posts/new', '/categories', '/tags', '/authors', '/comments?status=any', '/newsletter', '/videos', '/files', '/reports?status=any', '/links', `/links/${code}`, '/integrations', '/slack', '/mcp-connection', '/settings', '/settings/emails', '/settings/profiles', '/redirects', '/activity', '/profile'];
  const outside = ['/', '/blog', '/reels', '/videos', '/topics', '/authors', '/about', '/privacy', '/report', '/takedown', '/search?q=test'];
  const phone = await context(390), open = await context(1360, false), small = await context(390, false);
  await ok('chrome: every admin page passes WCAG 2.2 AA, on a computer', () => check(desk, admin, inside));
  await ok('chrome: every admin page passes WCAG 2.2 AA, on a phone', () => check(phone, admin, inside));
  await ok('chrome: every public page passes WCAG 2.2 AA, on a computer', () => check(open, site, outside));
  await ok('chrome: every public page passes WCAG 2.2 AA, on a phone', () => check(small, site, outside));
  await browser.close(); await call('trash_post', { post: sample.id });
}
