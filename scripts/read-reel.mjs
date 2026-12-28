// Reads the source of a finished reel and fills in what belongs to it in content/<folder>:
// transcript.txt, transcript.hi.txt and the chapter times of both languages in post.json (the titles stay as written there).
//
//   node scripts/read-reel.mjs <folder>        run it again when a reel was replaced
//
// It only reads the video folder: "4 Source/English + common files" (script.py, vo.json) and "4 Source/Hindi + common files" (vo.hi.json).
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const dir = path.join('content', path.basename(process.argv[2] ?? '')), postFile = path.join(dir, 'post.json');
const post = JSON.parse(readFileSync(postFile, 'utf8'));
const source = path.join(path.resolve(process.env.VIDEOS_DIR ?? '..'), post.videoFolder, '4 Source');
const read = (...names) => { const f = names.map((n) => path.join(source, n)).find(existsSync); return f && readFileSync(f, 'utf8'); };
const EN = 'English + common files', HI = 'Hindi + common files';

const script = read(`${HI}/script.py`, `${EN}/script.py`);
const list = (name) => script?.match(new RegExp(`^${name}\\s*=\\s*\\[([\\s\\S]*?)^\\]`, 'm'))?.[1] ?? '';
const text = String.raw`"((?:[^"\\]|\\.)*)"`;
/** One paragraph for each scene. `column` 2 is the first text of a line, 3 the second one (Hindi in Devanagari). */
function transcript(name, column) {
  const scenes = new Map();
  for (const m of list(name).matchAll(new RegExp(`^\\s*\\("(s\\d+)",\\s*${text}(?:,\\s*${text})?`, 'gm')))
    if (m[column]) scenes.set(m[1], [...(scenes.get(m[1]) ?? []), m[column].replace(/\\(.)/g, '$1').replaceAll('~', '')]);
  return scenes.size ? [...scenes.values()].map((l) => l.join(' ')).join('\n\n') + '\n' : null;
}
/** When each scene starts, in seconds. */
function starts(json) {
  const out = new Map();
  for (const l of json ? JSON.parse(json).lines : []) if (!out.has(l.seg)) out.set(l.seg, out.size ? Math.round(l.start * 10) / 10 : 0);
  return out;
}

const en = starts(read(`${EN}/vo.json`, 'vo.json')), hi = starts(read(`${HI}/vo.hi.json`)), scenes = [...en.keys()];
// As many chapters as scenes: they belong together in this order. Fewer: every chapter belongs to the scene that starts next to it.
const sceneOf = post.chapters.map((c, i) => (post.chapters.length === scenes.length ? scenes[i] : scenes.reduce((a, b) => (Math.abs(en.get(b) - c.at) < Math.abs(en.get(a) - c.at) ? b : a))));
post.chapters = post.chapters.map((c, i) => ({ at: en.get(sceneOf[i]), title: c.title }));
if (hi.size) post.hindi = { posterAtSeconds: post.posterAtSeconds, ...post.hindi, chapters: post.chapters.map((c, i) => ({ at: hi.get(sceneOf[i]), title: c.title })) };
writeFileSync(postFile, JSON.stringify(post, null, 2) + '\n');
for (const [file, body] of [['transcript.txt', transcript('LINES', 2)], ['transcript.hi.txt', hi.size ? transcript('HI', 3) : null]]) if (body) writeFileSync(path.join(dir, file), body);
console.log(`${scenes.length} scenes, English: ${post.chapters.map((c) => c.at).join(' ')}${hi.size ? `, Hindi: ${post.hindi.chapters.map((c) => c.at).join(' ')}` : ', no Hindi yet'}`);
