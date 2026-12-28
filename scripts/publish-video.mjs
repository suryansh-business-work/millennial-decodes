// Publish a video with its article and pictures over MCP, the same way an AI client does. Run it again to update the post.
// Usage: MCP_URL=... MCP_TOKEN=... node scripts/publish-video.mjs content/<folder> ["path/to/video.mp4"] [draft]
// The video file is needed only the first time. content/<folder> holds post.json, article.md, transcript.txt and images/.
import { createReadStream, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const args = process.argv.slice(2), mode = args.at(-1) === 'draft' ? args.pop() : 'publish', [dir, file] = args;
const c = new Client({ name: 'publish-video', version: '2.0.0' });
await c.connect(new StreamableHTTPClientTransport(new URL(process.env.MCP_URL), { requestInit: { headers: { authorization: `Bearer ${process.env.MCP_TOKEN}` } } }));
const call = async (name, input = {}) => {
  const r = await c.callTool({ name, arguments: input }, undefined, { timeout: 600_000 });
  if (r.isError) throw new Error(`${name}: ${r.content[0].text}`);
  return JSON.parse(r.content[0].text);
};
/** Uploads a file once. A file with the same name that is already in the library is used again. */
const upload = async (from, filename, meta) => {
  const known = (await call('list_media', { search: filename })).media.find((m) => m.filename === filename);
  if (known) return known;
  console.log('uploading', filename);
  const link = await call('create_upload_link', { filename, ...meta });
  const res = await fetch(link.uploadUrl, { method: 'PUT', body: Readable.toWeb(createReadStream(from)), duplex: 'half', headers: { 'content-length': String(statSync(from).size) } });
  const media = await res.json();
  if (!res.ok) throw new Error(media.error);
  return media;
};

const { videoTitle, videoDescription, videoLanguage, chapters, posterAtSeconds, ...post } = JSON.parse(readFileSync(path.join(dir, 'post.json'), 'utf8'));
const transcript = readFileSync(path.join(dir, 'transcript.txt'), 'utf8').trim();
let content = readFileSync(path.join(dir, 'article.md'), 'utf8');
for (const [, alt, src, caption] of content.matchAll(/!\[([^\]]*)\]\((images\/[^)\s]+)(?: "([^"]*)")?\)/g)) {
  const { url } = await upload(path.join(dir, src), `${post.slug}-${path.basename(src)}`, { alt, caption });
  content = content.replace(`(${src}`, () => `(${url}`);
}

const old = await call('get_post', { post: post.slug }).catch(() => null);
let out;
if (old) {
  await call('update_post', { post: old.id, ...post, content });
  const [v] = old.videos;
  if (v) {
    await call('update_video', { video: v.id, title: videoTitle ?? post.title, description: videoDescription ?? post.excerpt, transcript, chapters, language: videoLanguage ?? post.language, social: post.social });
    if (posterAtSeconds !== undefined) await call('set_video_poster', { video: v.id, atSeconds: posterAtSeconds });
  }
  out = { post: await call('get_post', { post: old.id }), video: v, audit: await call('seo_audit', { post: old.id }) };
} else {
  if (!file) throw new Error('This post is new, so the video file is needed.');
  const media = await upload(file, `${post.slug}${path.extname(file)}`, { alt: videoTitle ?? post.title });
  out = await call('publish_video_post', { ...post, content, transcript, chapters, videoTitle, videoDescription, videoLanguage, posterAtSeconds, videoMediaId: media.id, mode });
}
console.log(JSON.stringify({ post: out.post.url, state: out.post.state, video: out.video?.url, seo: out.audit }, null, 2));
await c.close();
