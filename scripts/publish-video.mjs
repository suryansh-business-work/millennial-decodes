// Publishes articles with their pictures and videos over MCP, the same way an AI client does. Run it as often as you like:
// it adds what is new, replaces what changed and leaves the rest alone.
//
//   MCP_URL=... MCP_TOKEN=... npm run publish:video                      every folder in content/
//   MCP_URL=... MCP_TOKEN=... npm run publish:video -- upi-payment       only this one (add "draft" to keep a new post private)
//   npm run publish:video -- ready                                       for a regular check: only what changed since the last time and has both languages
//
// Without MCP_TOKEN the key is read from .millennialdecodes/token in your home folder.
//
// content/<folder> holds post.json, article.md, images/, transcript.txt (English) and transcript.hi.txt (Hindi).
// The finished reels are read from <VIDEOS_DIR>/<videoFolder>/3 Final Video: "<theme> - English Reel ....mp4" and "<theme> - Hindi Reel ....mp4".
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const root = path.resolve(process.env.VIDEOS_DIR ?? '..'), args = process.argv.slice(2), mode = args.includes('draft') ? 'draft' : 'publish', regular = args.includes('ready');
const own = path.join(homedir(), '.millennialdecodes'), doneFile = path.join(own, 'done.json'), done = regular && existsSync(doneFile) ? JSON.parse(readFileSync(doneFile, 'utf8')) : {};
const url = process.env.MCP_URL ?? 'https://admin.millennialdecodes.com/mcp', token = process.env.MCP_TOKEN ?? readFileSync(path.join(own, 'token'), 'utf8').trim();
const folders = args.filter((a) => a !== 'draft' && a !== 'ready').map((a) => path.basename(a));
const known = readdirSync('content').filter((d) => existsSync(path.join('content', d, 'post.json')));
const settings = (d) => JSON.parse(readFileSync(path.join('content', d, 'post.json'), 'utf8'));

/** The finished reel of a language. Before both had a language in their name, there was one English file. */
function reel(videoFolder, language) {
  const dir = path.join(root, videoFolder ?? '-', '3 Final Video');
  if (!existsSync(dir)) return null;
  const files = readdirSync(dir).filter((f) => /\.mp4$/i.test(f)), hit = files.find((f) => f.includes(` - ${language} Reel`)) ?? (language === 'English' ? files.find((f) => f.includes(' - Reel ')) : undefined);
  return hit ? path.join(dir, hit) : null;
}

const c = new Client({ name: 'publish-video', version: '3.0.0' });
await c.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
const call = async (name, input = {}) => {
  const r = await c.callTool({ name, arguments: input }, undefined, { timeout: 600_000 });
  if (r.isError) throw new Error(`${name}: ${r.content[0].text}`);
  return JSON.parse(r.content[0].text);
};
/** Uploads a file once. The name says which file it was, so a new render gets a new name. */
async function upload(from, filename, meta = {}) {
  const had = (await call('list_media', { search: filename })).media.find((m) => m.filename === filename);
  if (had) return { ...had, fresh: false };
  console.log('  uploading', path.basename(from));
  const link = await call('create_upload_link', { filename, ...meta });
  const res = await fetch(link.uploadUrl, { method: 'PUT', body: Readable.toWeb(createReadStream(from)), duplex: 'half', headers: { 'content-length': String(statSync(from).size) } });
  const media = await res.json();
  if (!res.ok) throw new Error(media.error);
  return { ...media, fresh: true };
}
const stamp = (f) => { const s = statSync(f); return `${s.size.toString(36)}${Math.floor(s.mtimeMs / 1000).toString(36)}`; };

/** Changes when a text, a picture or a reel of the article changes. */
function state(folder) {
  const h = createHash('sha1'), dir = path.join('content', folder), { videoFolder } = settings(folder);
  for (const f of readdirSync(dir, { recursive: true }).sort()) if (statSync(path.join(dir, f)).isFile()) h.update(f).update(readFileSync(path.join(dir, f)));
  for (const l of ['English', 'Hindi']) { const f = reel(videoFolder, l); h.update(f ? stamp(f) : '-'); }
  return h.digest('hex');
}

async function publish(folder) {
  const dir = path.join('content', folder), text = (f) => (existsSync(path.join(dir, f)) ? readFileSync(path.join(dir, f), 'utf8').trim() : undefined);
  const { videoFolder, videoTitle, videoDescription, videoLanguage = 'en', chapters, posterAtSeconds, hindi = {}, ...post } = settings(folder);
  console.log(post.title);
  let content = text('article.md');
  for (const [, alt, src, caption] of content.matchAll(/!\[([^\]]*)\]\((images\/[^)\s]+)(?: "([^"]*)")?\)/g)) {
    const { url } = await upload(path.join(dir, src), `${post.slug}-${stamp(path.join(dir, src)).slice(0, 5)}-${path.basename(src)}`, { alt, caption });
    content = content.replace(`(${src}`, () => `(${url}`);
  }
  const file = async (language) => { const f = reel(videoFolder, language); return f && upload(f, `${post.slug}-${language.toLowerCase()}-${stamp(f)}.mp4`, { alt: `${videoTitle}, in ${language}` }); };
  const en = await file('English'), hi = await file('Hindi');
  const other = hi && { language: 'hi', mediaId: hi.id, transcript: text('transcript.hi.txt'), chapters: hindi.chapters, social: hindi.social, ...(hi.fresh ? { posterAtSeconds: hindi.posterAtSeconds } : {}) };

  const old = await call('get_post', { post: post.slug }).catch(() => null);
  if (!old) {
    if (!en) throw new Error('This post is new, and the finished English reel is not there yet.');
    const out = await call('publish_video_post', { ...post, content, transcript: text('transcript.txt'), chapters, videoTitle, videoDescription, videoLanguage, posterAtSeconds, videoMediaId: en.id, ...(other ? { otherLanguages: [other] } : {}), mode });
    return report(out.post, out.video, out.audit);
  }
  await call('update_post', { post: old.id, ...post, content });
  let video = null;
  if (old.videos[0]) {
    const id = old.videos[0].id, was = await call('get_video', { video: id });
    await call('update_video', { video: id, title: videoTitle, description: videoDescription, transcript: text('transcript.txt'), chapters, social: post.social, ...(en ? { mediaId: en.id } : {}) });
    if (en?.fresh && posterAtSeconds !== undefined) await call('set_video_poster', { video: id, atSeconds: posterAtSeconds });
    if (other) await call('set_video_version', { video: id, ...other });
    video = await call('get_video', { video: id });
    // An older render that nothing uses any more only takes space. The originals stay on this computer.
    const now = new Set([video.media?.mediaId, ...video.otherLanguages.map((x) => x.mediaId)]);
    for (const m of [was.media?.mediaId, ...was.otherLanguages.map((x) => x.mediaId)]) if (m && !now.has(m) && !(await call('get_media', { mediaId: m })).usedBy.length) await call('delete_media', { mediaId: m });
  }
  report(await call('get_post', { post: old.id }), video, await call('seo_audit', { post: old.id }));
}
const report = (p, v, audit) => console.log(`  ${p.state} ${p.url}\n  video in ${v ? ['en', ...v.otherLanguages.map((x) => x.language)].join(' + ') : 'none'}, SEO ${audit.score}${audit.fix.length ? `: ${audit.fix.map((f) => f.how).join(' ')}` : ''}`);

let failed = 0;
for (const f of folders.length ? folders : known) {
  const now = state(f);
  if (regular && done[f] === now) continue;
  if (regular && !reel(settings(f).videoFolder, 'Hindi')) { console.log(`${settings(f).title}\n  waits for its Hindi reel`); continue; }
  await publish(f).then(() => { if (regular) writeFileSync(doneFile, JSON.stringify(Object.assign(done, { [f]: now }), null, 2)); }, (e) => { failed = 1; console.log('  FAILED', e.message); });
}
const covered = new Set(known.map((d) => settings(d).videoFolder));
const todo = existsSync(root) ? readdirSync(root).filter((d) => / - Video \d+ - /.test(d) && !covered.has(d) && reel(d, 'English')) : [];
if (todo.length) console.log(`\nFinished videos without an article:\n${todo.map((d) => `  ${d}${reel(d, 'Hindi') ? '' : ' (no Hindi yet)'}`).join('\n')}`);
await c.close();
process.exit(failed);
