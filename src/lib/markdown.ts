import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js/lib/common';
import sanitizeHtml from 'sanitize-html';
import type { Media, TocItem } from './types';
import { escapeXml, slugify, youtubeId } from './util';

export interface Rendered { html: string; toc: TocItem[]; words: number; readingMinutes: number }

const plain = (html: string) => sanitizeHtml(html, { allowedTags: [], allowedAttributes: {} }).trim();
const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

/** Addresses of the library pictures in a text. Look them up and pass them on, so the page knows their size before they load. */
export const pictureUrls = (source: string) => [...source.matchAll(/!\[[^\]]*\]\(\s*([^)\s]+)/g)].map((m) => m[1]!);

export function renderMarkdown(source: string, library: Pick<Media, 'url' | 'width' | 'height' | 'variants'>[] = []): Rendered {
  const toc: TocItem[] = [];
  const used = new Set<string>();
  const marked = new Marked(
    markedHighlight({
      langPrefix: 'hljs language-',
      highlight: (code, lang) => (hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : escapeXml(code)),
    }),
    {
      gfm: true,
      renderer: {
        heading({ tokens, depth }) {
          const inner = this.parser.parseInline(tokens);
          const text = unescape(plain(inner));
          const level = Math.max(2, depth); // the page title is the only h1
          const base = slugify(text) || 'section';
          let id = base;
          for (let i = 2; used.has(id); i++) id = `${base}-${i}`;
          used.add(id);
          if (level <= 3) toc.push({ id, text, level });
          return `<h${level} id="${id}">${inner}</h${level}>\n`;
        },
        image({ href, title, text }) {
          const cap = title ? `<figcaption>${escapeXml(title)}</figcaption>` : '';
          if (/\.(mp4|webm|mov)(\?|$)/i.test(href)) {
            return `<figure><video src="${escapeXml(href)}" controls preload="metadata" playsinline></video>${cap}</figure>`;
          }
          const m = library.find((x) => x.url === href);
          const size = m ? ` width="${m.width}" height="${m.height}" sizes="(max-width: 700px) 92vw, 680px" srcset="${escapeXml(m.variants.map((v) => `${v.url} ${v.width}w`).join(', '))}"` : '';
          return `<figure><img src="${escapeXml(href)}" alt="${escapeXml(text)}" loading="lazy" decoding="async"${size}>${cap}</figure>`;
        },
        paragraph({ tokens, raw }) {
          const yt = /^https?:\/\/\S+$/.test(raw.trim()) ? youtubeId(raw.trim()) : null;
          if (yt) return `<p><a class="yt" href="https://www.youtube.com/watch?v=${yt}">Watch on YouTube</a></p>\n`;
          const inner = this.parser.parseInline(tokens);
          return /^<figure>[\s\S]*<\/figure>$/.test(inner.trim()) ? `${inner}\n` : `<p>${inner}</p>\n`;
        },
        table(token) {
          const cell = (t: 'th' | 'td', c: { tokens: any[]; align: string | null }) =>
            `<${t}${c.align ? ` style="text-align:${c.align}"` : ''}>${this.parser.parseInline(c.tokens)}</${t}>`;
          return `<div class="table"><table><thead><tr>${token.header.map((c) => cell('th', c)).join('')}</tr></thead><tbody>${token.rows
            .map((r) => `<tr>${r.map((c) => cell('td', c)).join('')}</tr>`).join('')}</tbody></table></div>\n`;
        },
      },
    },
  );

  const html = sanitizeHtml(marked.parse(source, { async: false }), {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, 'img', 'figure', 'figcaption', 'video', 'details', 'summary', 'del', 'input'],
    allowedAttributes: {
      a: ['href', 'title', 'rel', 'target', 'class'], img: ['src', 'alt', 'loading', 'decoding', 'width', 'height', 'srcset', 'sizes'],
      video: ['src', 'controls', 'preload', 'playsinline', 'poster'], code: ['class'], span: ['class'], div: ['class'],
      input: ['type', 'checked', 'disabled'], th: ['style'], td: ['style'], '*': ['id'],
    },
    allowedStyles: { '*': { 'text-align': [/^(left|right|center)$/] } },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: (tagName, a) => ({ tagName, attribs: /^https?:/i.test(a.href ?? '') ? { ...a, rel: 'noopener', target: '_blank' } : a }),
      input: (tagName, a) => ({ tagName, attribs: { type: 'checkbox', disabled: '', ...('checked' in a ? { checked: '' } : {}) } }),
    },
  });
  const words = plain(html).split(/\s+/).filter(Boolean).length;
  return { html, toc, words, readingMinutes: Math.max(1, Math.round(words / 220)) };
}
