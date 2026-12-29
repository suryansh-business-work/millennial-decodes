// Integration test. Starts the built site with a throwaway database and stand-ins for OpenAI, ImageKit and a mail server.
// Usage: npm run build && npm test          (MONGO_URL can point to a running test MongoDB)
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import http from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { simpleParser } from 'mailparser';
import { MongoClient } from 'mongodb';
import sharp from 'sharp';
import { SMTPServer } from 'smtp-server';
import { clickThrough } from './panel.mjs';

const hook = randomBytes(24).toString('hex'), PORT = 4390, admin = `http://127.0.0.1:${PORT}`, site = `http://localhost:${PORT}`, email = 'admin@example.com', password = randomBytes(9).toString('hex'), dbName = `test_${randomBytes(4).toString('hex')}`, media = mkdtempSync(path.join(tmpdir(), 'md-test-'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, fn, ms = 15_000) => { for (const end = Date.now() + ms; ; await wait(150)) { const r = await fn(); if (r) return r; if (Date.now() > end) throw new Error(`waited in vain for ${what}`); } };
const listen = (s, port) => new Promise((r) => s.listen(port, '127.0.0.1', r));
const read = async (q) => { const l = []; for await (const c of q) l.push(c); return Buffer.concat(l); };

/* stand-ins */
const ai = { calls: 0, label: (text) => (/idiot/i.test(text) ? 'abuse' : /boring/i.test(text) ? 'criticism' : 'fine'), down: false };
const kit = new Map();
const fake = http.createServer(async (q, r) => {
  const body = await read(q), send = (code, o) => { r.writeHead(code, { 'content-type': 'application/json' }); r.end(JSON.stringify(o)); };
  if (q.url.startsWith('/v1/moderations')) { if (ai.down) return send(500, { error: { message: 'down' } }); ai.calls++; return send(200, { results: [{ flagged: /idiot/i.test(body), categories: {} }] }); }
  if (q.url.startsWith('/v1/responses')) { if (ai.down) return send(500, { error: { message: 'down' } }); if (q.headers.authorization !== 'Bearer sk-test-aaaaaaaaaaaaaaaaaaaaaaaa') return send(401, { error: { message: 'Incorrect API key provided' } }); return send(200, { status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ label: ai.label(JSON.parse(body).input ? JSON.stringify(JSON.parse(body).input) : ''), reason: 'Because of the test.' }) }] }] }); }
  if (q.url.startsWith('/upload')) { const id = randomBytes(5).toString('hex'), f = await new Response(body, { headers: { 'content-type': q.headers['content-type'] } }).formData(); const url = `http://127.0.0.1:4391/ik/${String(f.get('folder')).replace(/^\//, '')}/${f.get('fileName')}`; kit.set(id, { url, body: Buffer.from(await f.get('file').arrayBuffer()) }); return send(200, { url, fileId: id, size: kit.get(id).body.length }); }
  if (q.url.startsWith('/ik/')) { const hit = [...kit.values()].find((k) => k.url.endsWith(q.url.split('?')[0])); r.writeHead(hit ? 200 : 404); return r.end(hit?.body); }
  if (q.url.startsWith('/slack/')) {
    const m = q.url.slice(7), p = Object.fromEntries(new URLSearchParams(body.toString()));
    if (q.headers.authorization !== 'Bearer xoxb-test-aaaaaaaaaaaaaaaaaaaaaaaa') return send(200, { ok: false, error: 'invalid_auth' });
    if (m === 'auth.test') return send(200, { ok: true, team: 'Test team' });
    if (m === 'conversations.list') return send(200, p.cursor ? { ok: true, channels: slack.rooms.slice(1) } : { ok: true, channels: slack.rooms.slice(0, 1), response_metadata: { next_cursor: 'two' } });
    if (m === 'conversations.create') { const channel = { id: `C${slack.rooms.length}NEW`, name: p.name }; slack.rooms.push(channel); return send(200, { ok: true, channel }); }
    if (m === 'chat.postMessage') { if (slack.busy) { slack.busy = false; r.writeHead(429, { 'retry-after': '1' }); return r.end(); } slack.said.push({ to: slack.rooms.find((c) => c.id === p.channel)?.name, text: p.text, blocks: JSON.parse(p.blocks) }); return send(200, { ok: true }); }
  }
  if (q.method === 'DELETE') { const id = q.url.split('/').pop(); return send(kit.delete(id) ? 204 : 404, {}); }
  if (q.url.startsWith('/v1/files')) return send(200, []);
  send(404, {});
});
const slack = { said: [], busy: false, rooms: [{ id: 'C0GENERAL', name: 'general' }, { id: 'C1SECRET', name: 'secret', is_private: true }] };
const inbox = [];
const post25 = new SMTPServer({ authOptional: false, allowInsecureAuth: true, disabledCommands: ['STARTTLS'], onAuth: (a, _, cb) => (a.username === 'me' && a.password === 'mail-pass' ? cb(null, { user: 'me' }) : cb(new Error('Invalid login'))),
  onRcptTo: (a, _, cb) => (a.address.startsWith('gone') ? cb(Object.assign(new Error('5.1.1 user unknown'), { responseCode: 550 })) : cb()), onData: (s, _, cb) => simpleParser(s).then((m) => { inbox.push(m); cb(); }, cb) });
await Promise.all([listen(fake, 4391), listen(post25, 4392)]);

let mem, mongo = process.env.MONGO_URL;
if (!mongo) { mem = await (await import('mongodb-memory-server')).MongoMemoryServer.create(); mongo = mem.getUri(); }
const web = spawn(process.execPath, ['dist/server/entry.mjs'], { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, HOST: '0.0.0.0', PORT: String(PORT), SITE_URL: site, ADMIN_URL: admin, MONGO_URL: mongo, MONGO_DB: dbName, MEDIA_DIR: media, MIN_FREE_DISK_GB: '1', ADMIN_EMAIL: email, ADMIN_PASSWORD: password, OPENAI_BASE_URL: 'http://127.0.0.1:4391/v1', IMAGEKIT_UPLOAD_URL: 'http://127.0.0.1:4391/upload', IMAGEKIT_API_URL: 'http://127.0.0.1:4391', SLACK_API_URL: 'http://127.0.0.1:4391/slack', SLACK_GATHER_MS: '400', DEPLOY_HOOK_SECRET: hook } });
const finish = async (code) => { web.kill(); const m = await MongoClient.connect(mongo); await m.db(dbName).dropDatabase(); await m.close(); await mem?.stop(); rmSync(media, { recursive: true, force: true }); process.exit(code); };
await until('the site', () => fetch(admin + '/healthz').then((r) => r.ok, () => false), 30_000);

let n = 0, failed = 0;
const only = process.env.ONLY; // ONLY=chrome npm test: only the tests with that word, and the sign-in they need
const ok = async (name, fn) => { if (only && !name.includes(only) && !name.startsWith('oauth: register')) return; try { await fn(); n++; console.log('ok  ', name); } catch (e) { failed++; console.log('FAIL', name, '-', e.message.split('\n').slice(0, 6).join(' ').slice(0, 1800)); } };
const j = (url, body, h = {}) => fetch(admin + url, { method: 'POST', headers: { 'content-type': 'application/json', origin: admin, ...h }, body: JSON.stringify(body), redirect: 'manual' });
const page = async (p, o = {}) => { const r = await fetch(site + p, { redirect: 'manual', ...o }); return { status: r.status, loc: r.headers.get('location'), html: await r.text(), h: r.headers }; };
const open = async (op, body, h = {}) => { const r = await fetch(`${site}/community/${op}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: site, ...h }, body: JSON.stringify(body) }); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) }; };

const login = await j('/api/auth/login', { login: email, password });
const cookie = login.headers.get('set-cookie').split(';')[0];

/* OAuth, as claude.ai does it */
let access, refresh, clientId;
await ok('oauth: discovery', async () => {
  const pr = await (await fetch(admin + '/.well-known/oauth-protected-resource/mcp')).json();
  const as = await (await fetch(pr.authorization_servers[0] + '/.well-known/oauth-authorization-server')).json();
  assert.equal(pr.resource, admin + '/mcp'); assert.deepEqual(as.code_challenge_methods_supported, ['S256']);
});
const verifier = randomBytes(32).toString('base64url'), redirect_uri = 'https://claude.ai/api/mcp/auth_callback';
const form = (o) => fetch(admin + '/oauth/token', { method: 'POST', body: new URLSearchParams(o) });
await ok('oauth: register, consent, token', async () => {
  const c = await (await j('/oauth/register', { client_name: 'Test app', redirect_uris: [redirect_uri] })).json(); clientId = c.client_id;
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri, state: 's1', code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' }).toString();
  const out = await fetch(`${admin}/oauth/authorize?${q}`, { redirect: 'manual' }); assert.equal(out.status, 302); assert.match(out.headers.get('location'), /login\?next=/);
  assert.match(await (await fetch(`${admin}/oauth/authorize?${q}`, { headers: { cookie } })).text(), /"app":"Test app"/);
  assert.equal((await j('/api/auth/consent', { query: q, allow: true })).status, 401);
  assert.equal((await j('/api/auth/consent', { query: q, allow: true }, { cookie, origin: 'https://evil.test' })).status, 403);
  const { result } = await (await j('/api/auth/consent', { query: q, allow: true }, { cookie })).json();
  const u = new URL(result.redirect); assert.equal(u.searchParams.get('state'), 's1'); assert.equal(u.origin, 'https://claude.ai');
  const code = u.searchParams.get('code'), base = { grant_type: 'authorization_code', client_id: clientId, redirect_uri, code };
  const t = await (await form({ ...base, code_verifier: verifier })).json(); access = t.access_token; refresh = t.refresh_token; assert.ok(access);
  assert.equal((await form({ ...base, code_verifier: verifier })).status, 400); // a code works once
});
await ok('oauth: wrong redirect_uri is refused', async () => {
  const q = new URLSearchParams({ response_type: 'code', client_id: clientId, redirect_uri: 'https://evil.test/cb', code_challenge: 'a'.repeat(43), code_challenge_method: 'S256' });
  assert.equal((await j('/api/auth/consent', { query: q.toString(), allow: true }, { cookie })).status, 400);
});
await ok('oauth: refresh rotates', async () => {
  const t = await (await form({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refresh })).json(); assert.ok(t.access_token);
  assert.equal((await form({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refresh })).status, 400); access = t.access_token;
});

const c = new Client({ name: 'test', version: '1' });
await c.connect(new StreamableHTTPClientTransport(new URL(admin + '/mcp'), { requestInit: { headers: { authorization: `Bearer ${access}` } } }));
const raw = (name, args = {}) => c.callTool({ name, arguments: args });
const call = async (name, args) => { const r = await raw(name, args); if (r.isError) throw new Error(`${name}: ${r.content[0].text}`); return JSON.parse(r.content[0].text); };
const refuses = async (name, args, re) => { const r = await raw(name, args); assert.ok(r.isError, `${name} should refuse`); assert.match(r.content[0].text, re); };

await ok('mcp: tools and prompts', async () => {
  const { tools } = await c.listTools(); console.log(`     ${tools.length} tools`); assert.ok(tools.length > 40);
  assert.ok(tools.every((t) => t.description && t.inputSchema.type === 'object')); assert.ok(tools.find((t) => t.name === 'publish_video_post').inputSchema.properties.title);
  assert.equal((await c.listPrompts()).prompts.length, 3);
});
const tag = randomBytes(3).toString('hex'), title = `Test post ${tag}`;
let post, img;
await ok('media: base64 image, variants, og image', async () => {
  const data = (await sharp({ create: { width: 1800, height: 1000, channels: 3, background: '#2b5bff' } }).png().toBuffer()).toString('base64');
  img = await call('upload_image_base64', { filename: 'Blue square.png', data, alt: 'Blue' }); assert.deepEqual(img.variants.map((v) => v.width), [480, 960, 1600, 1800]);
  assert.equal((await fetch(site + img.ogUrl)).headers.get('content-type'), 'image/jpeg');
});
await ok('media: private addresses are refused', async () => {
  for (const url of ['http://127.0.0.1:4330/healthz', 'http://localhost:4330/logo.png', 'http://169.254.169.254/latest/meta-data', 'http://[::1]/x.png', 'http://10.0.0.1/a.png', 'http://[::ffff:127.0.0.1]/a.png']) await refuses('import_media_from_url', { url }, /not public/);
});
await ok('media: fake video and html are refused', async () => {
  const l = await call('create_upload_link', { filename: 'x.mp4' });
  assert.equal((await fetch(l.uploadUrl, { method: 'PUT', body: '#EXTM3U\nfile:///etc/passwd' })).status, 400);
  const h = await call('create_upload_link', { filename: 'x.html' }); assert.equal((await fetch(h.uploadUrl, { method: 'PUT', body: '<script>' })).status, 415);
  assert.equal((await fetch(admin + '/api/upload/up_nope', { method: 'PUT', body: 'x' })).status, 403);
});
await ok('post: create draft, not public', async () => {
  post = await call('create_post', { title, content: `## One\n\n<script>alert(1)</script><img src=x onerror=alert(1)> [x](javascript:alert(1))\n\n## Two\n\n![Blue](${site}${img.url})\n\nhttps://youtu.be/dQw4w9WgXcQ`, tags: [`T ${tag}`, 'Redis'], category: `Cat ${tag}` });
  assert.equal(post.state, 'draft'); assert.equal((await page(`/blog/${post.slug}`)).status, 404);
  await refuses('publish_post', { post: post.id }, /excerpt/);
});
await ok('post: publish, html is clean, headers are set', async () => {
  await call('update_post', { post: post.id, excerpt: 'A test excerpt that is long enough to be shown.', social: { instagram: 'https://www.instagram.com/reel/abc/', youtube: 'https://youtube.com/shorts/dQw4w9WgXcQ' }, faq: [{ question: 'Why test?', answer: 'To be sure.' }] });
  await call('publish_post', { post: post.id });
  const r = await page(`/blog/${post.slug}`); assert.equal(r.status, 200);
  const body = r.html.slice(r.html.indexOf('class="prose"')); assert.ok(!/<script>alert|onerror|href="javascript/i.test(body)); assert.match(body, /<img src="\/media[^>]+ width="1800" height="\d+"[^>]+srcset=/);
  assert.match(r.html, /instagram\.com\/reel\/abc/); assert.match(r.html, /"@type":"FAQPage"/); assert.match(r.html, new RegExp(`<link rel="canonical" href="${site}/blog/${post.slug}"`)); assert.match(r.h.get('content-security-policy'), /script-src 'self';/);
  for (const m of r.html.matchAll(/ld\+json">(.*?)<\/script>/g)) JSON.parse(m[1]);
});
await ok('post: wrong social host and unknown fields are refused', async () => {
  await refuses('set_social_links', { post: post.id, instagram: 'https://evil.test/x' }, /instagram/i); await refuses('update_post', { post: post.id, nope: 1 }, /nope|unrecognized/i);
});
await ok('post: new slug redirects', async () => { await call('update_post', { post: post.id, slug: `moved-${tag}` }); const r = await page(`/blog/${post.slug}`); assert.equal(r.status, 301); assert.equal(r.loc, `/blog/moved-${tag}`); });
await ok('video: English and Hindi in one player', async () => {
  const film = async (name, seconds) => {
    const f = path.join(media, `${name}.mp4`), { status } = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `testsrc=size=180x320:rate=10:duration=${seconds}`, '-pix_fmt', 'yuv420p', f]); assert.equal(status, 0);
    const l = await call('create_upload_link', { filename: `${name}.mp4` }), r = await fetch(l.uploadUrl, { method: 'PUT', body: readFileSync(f) }); assert.equal(r.status, 200); return r.json();
  };
  const [en, hi] = await Promise.all([film(`film-en-${tag}`, 4), film(`film-hi-${tag}`, 6)]), at = (n) => [{ at: 0, title: 'Start' }, { at: n, title: 'Later' }];
  const out = await call('publish_video_post', { title: `Two languages ${tag}`, excerpt: 'A video that exists in two languages.', content: 'Some words about a video in two languages.', category: `Cat ${tag}`, tags: ['Redis'], videoMediaId: en.id, transcript: 'Hello', chapters: at(2), otherLanguages: [{ language: 'hi', mediaId: hi.id, transcript: 'नमस्ते', chapters: at(3) }] });
  assert.deepEqual(out.video.otherLanguages.map((x) => [x.language, x.mediaId]), [['hi', hi.id]]);
  const { slug, id } = out.video, r = await page(`/videos/${slug}`); assert.match(r.html, /data-lang="hi"/); assert.match(r.html, /नमस्ते/); assert.match(r.html, /in English and Hindi/);
  assert.match((await page(`/blog/${out.post.slug}`)).html, /data-langs/); assert.match((await page(`/reels?v=${slug}`)).html, /data-tracks/);
  await refuses('set_video_version', { video: id, language: 'en', mediaId: hi.id }, /already in English/); await refuses('update_video', { video: id, language: 'hi' }, /already has a version/); await refuses('delete_media', { mediaId: hi.id }, /Still used/);
  const swapped = await call('set_main_language', { video: id, language: 'hi' }); assert.equal(swapped.language, 'hi'); assert.equal(swapped.media.mediaId, hi.id); assert.equal(swapped.otherLanguages[0].transcript, 'Hello');
  assert.equal((await call('remove_video_version', { video: id, language: 'en' })).otherLanguages.length, 0); assert.ok(!(await page(`/videos/${slug}`)).html.includes('data-langs'));
  assert.ok((await call('get_overview')).videosInOneLanguage.some((v) => v.id === id));
  await call('trash_post', { post: out.post.id }); await call('delete_video', { video: id });
});
await ok('post: schedule hides it until then', async () => { const s = await call('publish_post', { post: post.id, publishAt: new Date(Date.now() + 864e5).toISOString() }); assert.equal(s.state, 'scheduled'); assert.equal((await page(`/blog/moved-${tag}`)).status, 404); await call('publish_post', { post: post.id }); assert.equal((await page(`/blog/moved-${tag}`)).status, 200); });
await ok('post: revisions', async () => { await call('update_post', { post: post.id, content: 'Changed' }); const [r] = await call('list_revisions', { post: post.id }); const back = await call('restore_revision', { revisionId: r.id }); assert.match(back.content, /## One/); });
await ok('taxonomy: rename, merge, author move', async () => {
  await call('save_category', { slug: `cat-${tag}`, newSlug: `cat2-${tag}`, color: 'pink' }); assert.equal((await page(`/category/cat-${tag}`)).status, 301); assert.equal((await page(`/category/cat2-${tag}`)).status, 200);
  await call('merge_tags', { from: [`t-${tag}`], into: `Merged ${tag}` }); assert.equal((await page(`/tag/t-${tag}`)).loc, `/tag/merged-${tag}`);
  await call('save_author', { name: `Au ${tag}`, bio: 'Bio' }); await call('update_post', { post: post.id, author: `au-${tag}` }); assert.equal((await page(`/author/au-${tag}`)).status, 200);
  await call('delete_author', { slug: `au-${tag}`, moveTo: 'millennial-decodes' }); assert.equal((await call('get_post', { post: post.id })).author, 'millennial-decodes');
  await refuses('delete_category', { slug: `cat2-${tag}` }, /moveTo/);
});
await ok('video: YouTube only entry', async () => { const v = await call('create_video', { title: `YT ${tag}`, social: { youtube: 'https://youtu.be/dQw4w9WgXcQ' }, publish: true }); assert.match((await page(`/videos/${v.slug}`)).html, /data-yt="dQw4w9WgXcQ"/); await call('delete_video', { video: v.id }); });
await ok('media: a used file cannot be deleted', async () => { await refuses('delete_media', { mediaId: img.id }, /Still used/); });
await ok('read tools all answer', async () => { for (const [t, a] of [['get_overview'], ['list_posts', { search: tag }], ['get_related_posts', { post: post.id }], ['seo_audit', { post: post.id }], ['list_videos'], ['list_media'], ['get_media', { mediaId: img.id }], ['list_categories'], ['list_tags'], ['list_authors'], ['get_settings'], ['list_redirects'], ['list_activity'], ['list_links'], ['get_link_stats', { post: post.id, days: 0 }]]) await call(t, a ?? {}); });
await ok('search, feeds and sitemap show it', async () => { assert.match((await page(`/search?q=${tag}`)).html, new RegExp(title)); assert.match((await page('/rss.xml')).html, new RegExp(title)); assert.match((await page('/sitemap.xml')).html, new RegExp(`moved-${tag}`)); });
const panel = async (name, args = {}) => { const r = await (await j(`/api/${name}`, args, { cookie })).json(); if (r.error) throw new Error(r.error); return r.result; };
await ok('panel: keys and addresses are never offered over MCP', async () => {
  const names = new Set((await c.listTools()).tools.map((t) => t.name));
  for (const x of ['save_integration', 'test_integration', 'disconnect_integration', 'test_comment_check', 'add_subscriber', 'remove_subscriber', 'send_test_mail']) { assert.ok(!names.has(x), x); assert.ok((await raw(x).catch(() => ({ isError: true }))).isError); }
  assert.equal((await j('/api/save_integration', { service: 'openai' })).status, 401);
});
await ok('language: shown on the page and given to search engines', async () => {
  await call('update_post', { post: post.id, language: 'hi-Latn' }); const { html } = await page(`/blog/moved-${tag}`); assert.match(html, /In Hinglish/); assert.match(html, /class="prose" lang="hi-Latn"/); assert.match(html, /"inLanguage":"hi-Latn"/);
  await refuses('update_post', { post: post.id, language: 'xx' }, /language/); await call('update_post', { post: post.id, language: 'en' });
});
await ok('integrations: a wrong OpenAI key is refused, a good one is saved and never shown', async () => {
  await assert.rejects(panel('save_integration', { service: 'openai', values: { openaiKey: 'sk-wrong-bbbbbbbbbbbbbbbbbbbbbbbb' } }), /Nothing was saved/);
  assert.equal((await panel('save_integration', { service: 'openai', values: { openaiKey: 'sk-test-aaaaaaaaaaaaaaaaaaaaaaaa' } })).ok, true);
  const known = JSON.stringify(await panel('get_integrations')); assert.match(known, /aaaa/); assert.ok(!known.includes('sk-test-aaaa'));
});
const heard = (room, re) => until(`#${room} to hear ${re}`, () => slack.said.find((m) => m.to === room && re.test(JSON.stringify(m))));
await ok('slack: connect, create channels, choose one per event', async () => {
  await refuses('set_slack_alerts', { channels: { like: 'general' } }, /Connect Slack/);
  await assert.rejects(panel('save_integration', { service: 'slack', values: { slackToken: 'xoxb-wrong-bbbbbbbbbbbbbbbbbbbbbb' } }), /Nothing was saved/);
  assert.match((await panel('save_integration', { service: 'slack', values: { slackToken: 'xoxb-test-aaaaaaaaaaaaaaaaaaaaaaaa' } })).message, /Test team/);
  assert.deepEqual((await call('list_slack_channels')).map((x) => x.name), ['general', 'secret']);
  await call('set_slack_alerts', { channels: { share: '#general' } }); await refuses('set_slack_alerts', { channels: { like: 'nope' } }, /No channel/);
  const r = await call('create_slack_channels'); assert.equal(r.created.length, 7); assert.equal(r.alerts.find((x) => x.event === 'share').channel.name, 'general'); assert.ok(r.alerts.every((x) => x.channel));
  assert.ok(!JSON.stringify(await call('get_slack_alerts')).includes('xoxb')); assert.match((await call('send_slack_example', { event: 'like' })).message, /blog-likes/);
});
await ok('slack: deployments come in with a secret only', async () => {
  const say = (body, key = hook) => fetch(admin + '/api/hooks/deploy', { method: 'POST', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }).then((r) => r.status);
  const news = { state: 'finished', run: 'https://github.com/a/b/actions/runs/1', commitUrl: 'https://github.com/a/b/commit/abcdef1234', commit: 'abcdef1234', title: 'Fix <!channel> & more\n\nbody', seconds: 75 };
  assert.equal(await say(news, 'wrong'), 401); assert.equal(await say({ ...news, run: 'https://evil.test/' }), 422); assert.equal(await say(news), 200);
  slack.busy = true; const m = await heard('blog-deployments', /1 min 15 s/); assert.match(JSON.stringify(m), /Fix &lt;!channel&gt; &amp; more/); assert.ok(!JSON.stringify(m).includes('body'));
});
let visitor;
await ok('likes, shares and comments', async () => {
  const l = await open('like', { thread: post.id, on: true }); assert.equal(l.likes, 1); visitor = l.cookie; assert.equal((await open('like', { thread: post.id, on: true }, { cookie: visitor })).likes, 1);
  assert.equal((await open('share', { thread: post.id })).shares, 1);
  const good = await open('comment', { thread: post.id, name: 'Asha', body: 'Loved this one <b>very</b> much' }, { cookie: visitor }); assert.equal(good.status, 'published'); assert.equal(good.comment.body, 'Loved this one <b>very</b> much');
  assert.equal((await open('comment', { thread: post.id, name: 'Bo', body: 'You idiot' }, { cookie: visitor })).status, 'rejected');
  assert.equal((await open('comment', { thread: post.id, name: 'Cy', body: 'Quite boring to be honest' }, { cookie: visitor })).status, 'held');
  assert.equal((await open('comment', { thread: post.id, name: 'Di', body: 'See http://spam.example now' }, { cookie: visitor })).status, 'held');
  ai.down = true; assert.equal((await open('comment', { thread: post.id, name: 'Ed', body: 'Nice, thank you' }, { cookie: visitor })).status, 'held'); ai.down = false;
  const seen = await (await fetch(`${site}/community/comments?thread=${post.id}`)).json(); assert.deepEqual(seen.comments.map((x) => x.name), ['Asha']);
  assert.equal((await open('delete', { id: good.comment.id })).status, 403); assert.equal((await open('delete', { id: good.comment.id }, { cookie: visitor })).deleted, good.comment.id);
});
await ok('slack: likes, shares and comments arrive with a link, and strangers cannot call anybody', async () => {
  const link = new RegExp(`<${site}/blog/moved-${tag}\\|`); assert.match((await heard('blog-likes', /1 new like on/)).text, link); assert.match((await heard('general', /1 new share/)).text, link);
  const m = await heard('blog-comments', /Asha/); assert.match(m.text, link); assert.equal(m.blocks[1].text.type, 'plain_text'); await heard('blog-comments', /Cy.*waits for you/); assert.ok(!slack.said.some((x) => /You idiot/.test(JSON.stringify(x)))); await heard('blog-alerts', /AI comment check/);
});
await ok('comments: another website cannot post', async () => { assert.equal((await open('like', { thread: post.id, on: true }, { origin: 'https://evil.test' })).status, 403); });

const token = (m, at) => new URL(m.text.match(new RegExp(`http://localhost:\\d+/newsletter/${at}\\?t=[\\w-]+`))[0]);
const press = (u, fields = {}) => page(u.pathname + u.search, { method: 'POST', body: new URLSearchParams(fields), headers: { origin: site } });
const who = `reader-${tag}@gmail.com`, mailTo = (to, re) => until(`a mail to ${to}`, () => inbox.find((m) => m.to.text === to && re.test(m.subject)));
await ok('newsletter: wrong addresses are refused', async () => {
  for (const [e, re] of [['', /Write your email/], ['nope', /Check the address/], ['a@b', /Check the address/], [`x@example.com`, /does not take mail/]]) { const r = await open('subscribe', { email: e }); assert.equal(r.status, 422, e); assert.match(r.error, re); }
});
await ok('newsletter: sign up, confirm, welcome', async () => {
  await assert.rejects(panel('save_integration', { service: 'smtp', values: { smtpHost: '127.0.0.1', smtpPort: '4392', smtpUser: 'me', smtpPassword: 'wrong-pass', smtpFromName: 'MD', smtpFromEmail: 'hello@example.com' } }), /Nothing was saved/);
  assert.equal((await panel('save_integration', { service: 'smtp', values: { smtpHost: '127.0.0.1', smtpPort: '4392', smtpUser: 'me', smtpPassword: 'mail-pass', smtpFromName: 'MD', smtpFromEmail: 'hello@example.com' } })).ok, true);
  await call('update_settings', { newsletter: { delayMinutes: 0, perMinute: 120 } });
  assert.match((await open('subscribe', { email: ` ${who.toUpperCase()} `, source: 'footer' })).message, /Open the mail/);
  const m = await mailTo(who, /confirm/i), u = token(m, 'confirm');
  assert.match((await page(u.pathname + u.search)).html, /Yes, sign me up/); assert.equal((await call('get_newsletter_stats')).active, 0); // opening the link alone changes nothing
  assert.match((await press(u)).html, /You are in/); const w = await mailTo(who, /welcome/i); assert.match(w.headers.get('list-unsubscribe') ? 'yes' : JSON.stringify([...w.headers.keys()]), /yes|list/); assert.match(w.html, /newsletter\/preferences\?t=/);
  assert.ok(!JSON.stringify(await call('get_newsletter_stats')).includes(who)); assert.ok(!JSON.stringify(await call('search_everything', { q: 'reader-' })).includes(who)); assert.equal((await panel('search_everything', { q: 'reader-' })).subscribers[0].title, who);
});
await ok('slack: a new subscriber is announced without the full address', async () => { await heard('blog-subscribers', /re\*\*\*@gmail\.com/); assert.ok(!JSON.stringify(slack.said).includes(who)); });
let second;
await ok('newsletter: a new post goes out once, by itself', async () => {
  second = await call('create_post', { title: `Fresh news ${tag}`, excerpt: 'Something <b>new</b> & shiny for readers.', content: '## One\n\nText', category: 'News', takeaways: ['First point & more'], publish: true });
  const m = await mailTo(who, /Fresh news/); assert.match(m.html, /Something &lt;b&gt;new&lt;\/b&gt; &amp; shiny/); assert.match(m.text, /First point & more/); assert.ok(!/\{\{/.test(m.html + m.text));
  await call('unpublish_post', { post: second.id }); await call('publish_post', { post: second.id }); await wait(1500); assert.equal(inbox.filter((x) => /Fresh news/.test(x.subject)).length, 1);
  assert.equal((await call('get_post', { post: second.id })).newsletter, 'sent');
  await heard('blog-posts', /New post is live.*Fresh news/); await heard('blog-posts', /1 person.*Fresh news/); assert.equal(slack.said.filter((x) => /is live.*Fresh news/.test(x.text)).length, 1);
});
await ok('newsletter: a post can stay out of the mail', async () => { const p = await call('create_post', { title: `Silent ${tag}`, excerpt: 'Nobody hears of it.', content: 'x', category: 'News', emailSubscribers: false, publish: true }); await wait(1500); assert.ok(!inbox.some((m) => /Silent/.test(m.subject))); assert.equal(p.newsletter, 'off'); });
await ok('newsletter: weekly mail with random posts, only for those who want it', async () => {
  const w = await call('send_weekly_now'); assert.equal(w.people, 1); const m = await mailTo(who, /weekly pick/i); assert.ok(w.posts.every((t) => m.text.includes(t)));
  assert.match((await press(token(m, 'preferences'), { newPosts: 'on' })).html, /Saved/); await refuses('send_weekly_now', {}, /Nobody/);
});
await ok('newsletter: a dead address is taken off the list', async () => {
  await open('subscribe', { email: `gone-${tag}@gmail.com` }); await until('the bounce', async () => (await call('get_newsletter_stats')).bounced === 1);
});
await ok('newsletter: unsubscribe with a reason, and with one click', async () => {
  const u = token(await mailTo(who, /welcome/i), 'unsubscribe'); assert.match((await page(u.pathname + u.search)).html, /Why are you leaving/);
  assert.match((await press(u, { reason: 'too_many', note: 'Bye' })).html, /gets no more mails/); assert.deepEqual((await call('get_newsletter_stats')).reasons, [{ reason: 'too_many', people: 1 }]);
  assert.match((await press(new URL(u.href.replace('unsubscribe', 'confirm')))).html, /You are in/); assert.equal((await call('get_newsletter_stats')).active, 1);
  assert.equal((await page(u.pathname.replace('unsubscribe', 'one-click') + u.search, { method: 'POST', body: 'List-Unsubscribe=One-Click', headers: { 'content-type': 'application/x-www-form-urlencoded' } })).status, 200); assert.equal((await call('get_newsletter_stats')).active, 0);
  assert.equal((await page('/newsletter/unsubscribe?t=wrong')).status, 404); await heard('blog-subscribers', /left the newsletter.*Bye/);
});
await ok('newsletter: the list for a spreadsheet needs a login', async () => { const url = '/subscribers.csv', no = await fetch(admin + url, { redirect: 'manual' }); assert.equal(no.status, 302); const r = await fetch(admin + url, { headers: { cookie } }); assert.match(await r.text(), new RegExp(who)); });
await ok('newsletter: every mail can be previewed', async () => { for (const k of ['confirm', 'welcome', 'new_post', 'weekly']) { const r = await fetch(`${admin}/mail-preview/${k}`, { headers: { cookie } }); assert.equal(r.status, 200, k); assert.match(await r.text(), /<html/); } });

await ok('imagekit: upload, serve, count and delete', async () => {
  await refuses('upload_image_base64', { filename: 'a.png', data: 'a'.repeat(30), storage: 'imagekit' }, /Connect ImageKit/);
  await panel('save_integration', { service: 'imagekit', values: { imagekitPrivateKey: 'private_testtesttest' } });
  const data = (await sharp({ create: { width: 900, height: 600, channels: 3, background: '#ff3d7f' } }).png().toBuffer()).toString('base64'), m = await call('upload_image_base64', { filename: 'Far away.png', data, storage: 'imagekit' });
  assert.match(m.url, /4391\/ik\//); assert.equal(m.store, 'imagekit'); assert.ok(kit.size >= 3);
  const up = (await call('list_uploads', { sort: 'largest' })).uploads.find((u) => u.id === m.id); assert.ok(up.bytes.total > up.bytes.main && up.bytes.main > 0); assert.deepEqual(up.usedBy, []);
  await call('delete_media', { mediaId: m.id }); assert.equal(kit.size, 0); assert.ok((await call('get_storage')).server.free > 0);
});
await ok('email templates: own words, wrong ones refused, and back again', async () => {
  await refuses('update_mail_template', { kind: 'new_post', texts: { subject: 'Hi {password}' } }, /password/); await refuses('update_mail_template', { kind: 'new_post', texts: { subject: '' } }, /empty/);
  await call('update_mail_template', { kind: 'new_post', texts: { subject: 'Look: {title}' } }); const seen = await call('preview_mail_template', { kind: 'new_post' }); assert.match(seen.subject, /^Look: [^{]/);
  assert.equal((await call('preview_mail_template', { kind: 'new_post', texts: { button: 'Go <b>now</b>' } })).subject, seen.subject); assert.match((await panel('preview_mail_template', { kind: 'new_post', texts: { button: 'Go <b>now</b>' } })).html, /Go &lt;b&gt;now&lt;\/b&gt;/);
  await call('update_mail_template', { kind: 'new_post', texts: { subject: null } }); assert.ok(!/^Look/.test((await call('preview_mail_template', { kind: 'new_post' })).subject));
});
await ok('reports: logged, announced, and nothing goes offline by itself', async () => {
  const x = await call('create_post', { title: `Contested ${tag}`, excerpt: 'Somebody will report this.', content: 'Text', category: 'News', emailSubscribers: false, publish: true }), url = x.url, bad = { reason: 'wrong', details: 'This is not how it works.' };
  assert.equal((await open('report', { ...bad, url }, { origin: 'https://evil.test' })).status, 403); assert.equal((await open('report', { url, reason: 'wrong', details: 'no' })).status, 422); assert.equal((await open('takedown', { url, role: 'owner', work: 'My photo', details: 'Take my photo away please.' })).status, 422);
  assert.equal((await open('report', { ...bad, url, website: 'http://bot.example' })).status, 200); assert.equal((await call('list_reports')).total, 0); // the bot field
  assert.equal((await open('report', { ...bad, url: 'https://example.com/x' })).status, 422);
  assert.equal((await open('report', { ...bad, url, name: 'Nosy', email: 'nosy@gmail.com' })).status, 200); assert.equal((await open('takedown', { url, role: 'owner', work: 'My photo at example.com', details: 'Take my photo away please.', name: 'Real Owner', email: 'owner@gmail.com', sure: true })).status, 200);
  const list = await call('list_reports'); assert.equal(list.total, 2); assert.ok(!/nosy@|Nosy|owner@gmail|Real Owner/.test(JSON.stringify(list))); assert.match(JSON.stringify(await panel('list_reports')), /nosy@gmail\.com/); assert.equal((await page(`/blog/${x.slug}`)).status, 200);
  await heard('blog-reports', /Contested/); await until('a mail to the owner', () => inbox.find((m) => m.to.text === email && /Contested/.test(m.subject + m.text)));
  const [r] = list.reports; await call('decide_report', { id: r.id, decision: 'take_down', note: 'Fair' }); assert.equal((await page(`/blog/${x.slug}`)).status, 404); await call('decide_report', { id: r.id, decision: 'keep' }); assert.equal((await page(`/blog/${x.slug}`)).status, 200);
  for (const q of list.reports) await call('delete_report', { id: q.id }); assert.equal((await call('list_reports', { status: 'any' })).total, 0); await call('trash_post', { post: x.id });
});
const PHONE = 'Mozilla/5.0 (Linux; Android 14; SM-A546E) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0 Mobile Safari/537.36';
const follow = (path, h = {}, method = 'GET') => page(path, { method, headers: { 'user-agent': PHONE, 'x-real-ip': '8.8.8.8', 'accept-language': 'hi-IN,hi;q=0.9', ...h } });
let tide, main;
await ok('short links: an article gets a readable one, and its share buttons hand it out', async () => {
  tide = await call('create_post', { title: `How does the tide work ${tag}`, excerpt: 'Water that comes and goes.', content: 'Text', category: 'News', emailSubscribers: false, publish: true });
  assert.equal(tide.shortLink, `${site}/post/tide-work-${tag}`); main = `tide-work-${tag}`;
  const { html } = await page(`/blog/${tide.slug}`); assert.match(html, new RegExp(`data-short="/post/${main}"`)); assert.ok(html.includes(encodeURIComponent(`${site}/post/${main}?s=w`))); assert.match(html, new RegExp(`data-copy-link="${site}/post/${main}"`));
  assert.equal((await call('list_links')).filter((l) => l.postId === tide.id).length, 1);
});
await ok('short links: a click goes to the article and tells where it came from', async () => {
  const r = await follow(`/post/${main.toUpperCase()}?s=w&utm_campaign=launch`, { referer: 'https://l.instagram.com/' }); assert.equal(r.status, 302); assert.equal(r.h.get('cache-control'), 'no-store');
  const [, id] = r.loc.match(new RegExp(`^/blog/${tide.slug}#c=([a-f0-9]{24})$`));
  assert.equal((await follow(`/post/${main}`, { 'user-agent': 'WhatsApp/2.23.20' })).status, 302); // a preview, not a person
  assert.equal((await follow(`/post/${main}`, {}, 'HEAD')).status, 302); assert.equal((await follow('/post/no-such-link')).status, 404);
  const s = await until('the click', async () => { const x = await call('get_link_stats', { link: main }); return x.clicks === 1 && x.previews === 1 && (!existsSync('geo/city.mmdb') || x.breakdowns.country[0].name !== 'Unknown') && x; });
  assert.equal(s.visitors, 1); assert.equal(s.daily.at(-1).clicks, 1); assert.equal(s.breakdowns.source[0].name, 'WhatsApp'); assert.equal(s.breakdowns.device[0].name, 'Phone'); assert.equal(s.breakdowns.os[0].name, 'Android'); assert.equal(s.breakdowns.referrer[0].name, 'l.instagram.com'); assert.equal(s.breakdowns.language[0].name, 'hi-IN');
  if (existsSync('geo/city.mmdb')) assert.equal(s.breakdowns.country[0].name, 'United States');
  const say = (ip, more) => open('click', { id, ...more }, { 'x-real-ip': ip });
  await say('9.9.9.9', { screen: '1x1' }); assert.equal((await say('8.8.8.8', { screen: '412x915', timezone: 'Asia/Kolkata', seconds: 42.4, scrolled: 250 })).status, 200);
  const [one] = (await panel('list_link_clicks', { link: main })).clicks.filter((c) => !c.bot);
  assert.equal(one.ip, '8.8.8.8'); assert.equal(one.model, 'SM-A546E'); assert.equal(one.screen, '412x915'); assert.equal(one.seconds, 42); assert.equal(one.scrolled, 100); assert.equal(one.utm.campaign, 'launch');
  assert.ok(!JSON.stringify([await call('get_link_stats', { link: main }), await call('list_links')]).includes('8.8.8.8')); assert.ok((await raw('list_link_clicks').catch(() => ({ isError: true }))).isError); // addresses stay in the panel
});
await ok('short links: renaming keeps old ones alive, extra ones can be made and deleted', async () => {
  const renamed = await call('update_link', { link: main, code: `sea-${tag}` }); assert.deepEqual(renamed.oldCodes, [main]); assert.equal((await follow(`/post/${main}`)).status, 302); assert.equal((await follow(`/post/sea-${tag}`)).status, 302);
  await refuses('create_link', { post: tide.id, label: 'Bio', code: main }, /already used/); await refuses('update_link', { link: renamed.id, code: 'Not a code' }, /small letters/); await refuses('delete_link', { link: renamed.id }, /share buttons/);
  const bio = await call('create_link', { post: tide.id, label: 'Instagram bio' }); assert.equal(bio.code, `${main}-2`); assert.equal((await follow(`/post/${bio.code}?s=bio`)).status, 302);
  await until('the click on the second link', async () => (await call('get_link_stats', { link: bio.id })).breakdowns.source[0]?.name === 'bio');
  await call('delete_link', { link: bio.id }); assert.equal((await follow(`/post/${bio.code}`)).status, 404);
  await call('update_post', { post: tide.id, slug: `tides-${tag}` }); assert.match((await follow(`/post/sea-${tag}`)).loc, new RegExp(`^/blog/tides-${tag}#`));
  await call('trash_post', { post: tide.id }); await call('delete_post_forever', { post: tide.id }); assert.equal((await follow(`/post/sea-${tag}`)).status, 404);
});
await ok('google analytics: on public pages only, and never on pages with a personal link', async () => {
  await (async () => { const m = await MongoClient.connect(mongo); await m.db(dbName).collection('secrets').updateOne({ _id: 'keys' }, { $set: { analyticsId: 'G-TEST123456' } }); await m.close(); })();
  await panel('disconnect_integration', { service: 'imagekit' }); // also empties the key cache
  const r = await page('/'); assert.match(r.html, /ga\.js" data-id="G-TEST123456"/); assert.match(r.h.get('content-security-policy'), /googletagmanager/); assert.match(r.html, /data-measured/);
  assert.ok(!(await page('/newsletter/unsubscribe?t=x')).html.includes('googletagmanager.com/gtag'));
});
await ok('profile: username, then sign in with it', async () => {
  const r = await j('/api/auth/profile', { name: 'Admin', username: 'boss', email, current: password }, { cookie }); assert.equal(r.status, 200, await r.clone().text());
  assert.equal((await j('/api/auth/login', { login: 'boss', password })).status, 200); assert.equal((await j('/api/auth/login', { login: 'boss', password: 'nope' })).status, 401);
});
await ok('pages all open', async () => { for (const p of ['/', '/blog', '/reels', '/videos', '/topics', '/authors', '/about', '/privacy', '/report', '/takedown', '/search?q=x', '/llms.txt', '/robots.txt', '/early.js', '/og.jpg', '/logos/smtp.svg']) assert.equal((await page(p)).status, 200, p); });
await ok('admin pages all open', async () => { for (const p of ['', '/posts', '/posts/new', `/posts/${post.id}`, '/videos', '/files', '/uploads', '/comments', '/comments?status=any', '/newsletter', '/newsletter?tab=mails', '/newsletter?tab=settings', '/topics', '/categories', '/tags', '/authors', '/reports', '/integrations', '/slack', '/mcp-connection', '/activity', '/links', '/redirects', '/settings', '/settings/emails', '/profile']) { const r = await fetch(`${admin}${p}`, { headers: { cookie } }); assert.equal(r.status, 200, p); } });
await clickThrough({ ok, admin, site, cookie, call, panel, tag, login: { login: email, password }, png: await sharp({ create: { width: 640, height: 400, channels: 3, background: '#ffd400' } }).png().toBuffer() });
await ok('trash and delete', async () => { await refuses('delete_post_forever', { post: post.id }, /trash first/); await call('trash_post', { post: post.id }); assert.equal((await page(`/blog/moved-${tag}`)).status, 404); await call('delete_post_forever', { post: post.id }); await call('delete_media', { mediaId: img.id }); assert.equal((await fetch(site + img.url)).status, 404); });
await ok('disconnecting an app cuts access', async () => { await form({}); await fetch(admin + '/oauth/revoke', { method: 'POST', body: new URLSearchParams({ token: access }) }); await assert.rejects(call('get_overview')); });
console.log(`${n} passed, ${failed} failed`);
await finish(failed ? 1 : 0);
