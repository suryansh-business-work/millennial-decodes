import { readFileSync } from 'node:fs';
import path from 'node:path';
import opentype, { type Font } from 'opentype.js';
import sharp from 'sharp';
import { bytesOf, ingestImage } from './media';
import { GLASSES } from './brand';
import type { Color, Media } from './types';

let font: Font | undefined;
const getFont = () => {
  if (!font) {
    const b = readFileSync(path.resolve('assets/TitanOne-Regular.ttf'));
    font = opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer);
  }
  return font;
};

const PALETTE: Record<Color, { bg: string; text: string; line: string; chip: string; chipText: string }> = {
  yellow: { bg: '#FFD400', text: '#FF3D7F', line: '#111111', chip: '#111111', chipText: '#FFD400' },
  pink: { bg: '#FF3D7F', text: '#FFD400', line: '#111111', chip: '#111111', chipText: '#FFFFFF' },
  ink: { bg: '#111111', text: '#FFD400', line: '#FF3D7F', chip: '#FF3D7F', chipText: '#111111' },
  white: { bg: '#FFFFFF', text: '#FF3D7F', line: '#111111', chip: '#FFD400', chipText: '#111111' },
};

function wrap(text: string, size: number, max: number): string[] | null {
  const f = getFont();
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    if (f.getAdvanceWidth(word, size) > max) return null;
    const next = line ? `${line} ${word}` : word;
    if (f.getAdvanceWidth(next, size) <= max) line = next;
    else { lines.push(line); line = word; }
  }
  return [...lines, line];
}

/** Draws a 1600x900 banner in the logo's style: fat outlined letters with a solid extrusion, and the pixel glasses. */
export async function renderCover(o: { title: string; label?: string; color?: Color; poster?: string }): Promise<Buffer> {
  const W = 1600, H = 900;
  const p = PALETTE[o.color ?? 'yellow'];
  const title = o.title.replace(/[\u{1F000}-\u{1FAFF}\u2600-\u27BF]/gu, '').trim();
  const boxW = o.poster ? 960 : 1400, boxH = 560;

  let size = 176, lines: string[] | null = null;
  for (; size > 44; size -= 4) {
    lines = wrap(title, size, boxW);
    if (lines && lines.length * size * 1.06 <= boxH) break;
  }
  lines ??= [title.slice(0, 40)];
  const lh = size * 1.06, depth = Math.round(size * 0.1), stroke = Math.round(size * 0.13);
  const top = 200 + (boxH - lines.length * lh) / 2 + size * 0.82;
  const d = lines.map((l, i) => getFont().getPath(l, 96, top + i * lh, size).toPathData(1)).join('');
  const extrude = Array.from({ length: Math.ceil(depth / 2) + 1 }, (_, i) => `<use href="#t" transform="translate(${i * 2} ${i * 2})"/>`).join('');

  const label = (o.label ?? '').toUpperCase().slice(0, 34);
  const labelW = label ? getFont().getAdvanceWidth(label, 34) + 52 : 0;
  // A pixel staircase, taken from the edge of the glasses, frames the bottom corner.
  const steps = Array.from({ length: 9 }, (_, i) => `<rect x="${i * 40}" y="${H - (9 - i) * 14}" width="40" height="${(9 - i) * 14}"/>`).join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><path id="t" d="${d}"/></defs>
  <rect width="${W}" height="${H}" fill="${p.bg}"/>
  <g fill="${p.line}" opacity=".95">${steps}</g>
  ${label ? `<rect x="92" y="84" width="${labelW}" height="66" rx="16" fill="${p.chip}"/><path d="${getFont().getPath(label, 118, 129, 34).toPathData(1)}" fill="${p.chipText}"/>` : ''}
  <g fill="${p.line}" stroke="${p.line}" stroke-width="${stroke}" stroke-linejoin="round">${extrude}</g>
  <use href="#t" fill="${p.text}"/>
  ${o.poster ? '' : `<g transform="translate(1180 92) rotate(-7) scale(15)">${GLASSES(o.color === 'ink' ? '#FF3D7F' : '#111111')}</g>`}
  </svg>`;
  let img = sharp(Buffer.from(svg));

  if (o.poster) {
    const w = 400, h = 711, r = 34, b = 12;
    const mask = Buffer.from(`<svg width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${r}"/></svg>`);
    const shot = await sharp(await bytesOf(o.poster)).resize(w, h, { fit: 'cover' }).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
    const fw = w + b * 2 + 30, fh = h + b * 2 + 30;
    const frame = await sharp(Buffer.from(`<svg width="${fw}" height="${fh}">${Array.from({ length: 13 }, (_, i) =>
      `<rect x="${i * 2}" y="${i * 2}" width="${w + b * 2}" height="${h + b * 2}" rx="${r + b}" fill="${p.line}"/>`).join('')}</svg>`))
      .composite([{ input: shot, left: b, top: b }]).png().toBuffer();
    const tilted = await sharp(frame).rotate(4, { background: '#00000000' }).png().toBuffer();
    const glasses = Buffer.from(`<svg width="420" height="190"><g transform="translate(8 62) rotate(-7) scale(13)">${GLASSES('#111111')}</g></svg>`);
    img = img.composite([{ input: tilted, left: 1080, top: 58 }, ...(o.color === 'ink' ? [] : [{ input: glasses, left: 1100, top: 8 }])]);
  }
  return img.png().toBuffer();
}

export async function createCover(o: { title: string; slug: string; label?: string; color?: Color; poster?: string }): Promise<Media> {
  return ingestImage(await renderCover(o), `${o.slug}-cover.png`, { alt: `Banner: ${o.title}`, generated: true });
}
