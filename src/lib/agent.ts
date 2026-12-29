/** What a browser says about itself, and where the visitor came from. */

const BROWSERS: [RegExp, string][] = [
  [/Instagram/, 'Instagram app'], [/FBAN|FBAV|FB_IAB/, 'Facebook app'], [/LinkedInApp/, 'LinkedIn app'], [/Barcelona|Threads/, 'Threads app'], [/Snapchat/, 'Snapchat app'], [/Twitter/, 'X app'], [/GSA\//, 'Google app'],
  [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'], [/Firefox\/|FxiOS\//, 'Firefox'], [/Chrome\/|CriOS\//, 'Chrome'], [/Safari\//, 'Safari'],
];
const SYSTEMS: [RegExp, string][] = [[/Windows/, 'Windows'], [/Android/, 'Android'], [/iPhone|iPad|iPod|FBIOS/, 'iOS'], [/Mac OS X|Macintosh/, 'macOS'], [/CrOS/, 'ChromeOS'], [/Linux/, 'Linux']];
/* Apps that fetch a link to draw its preview, search engines and tools. None of them is a person who clicked. */
const BOT = /bot\b|bot[/;)]|crawler|spider|crawling|facebookexternalhit|facebookcatalog|^whatsapp\/|slack|telegrambot|preview|headless|curl\/|wget\/|python-|go-http|axios|node-fetch|^node$|skypeuripreview|embedly|pingdom|uptime/i;

export const isBot = (ua: string) => !ua.trim() || BOT.test(ua);

export function parseAgent(ua: string) {
  const pick = (list: [RegExp, string][]) => list.find(([r]) => r.test(ua))?.[1] ?? 'Unknown';
  const device = /iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? 'Tablet' : /Mobi|iPhone|Android|FBIOS/.test(ua) ? 'Phone' : 'Computer';
  // Android browsers name the phone ("; SM-A546E"). Newer Chrome hides it behind a single letter.
  const model = /Android [\d.]+; ([^;)]+?)(?: Build|\))/.exec(ua)?.[1];
  return { browser: pick(BROWSERS), os: pick(SYSTEMS), device, model: model && model.length > 1 && model !== 'wv' ? model : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : undefined };
}

/** The letter a share button adds to the link: ?s=w. Any other short word after s= is kept as written. */
export const MARKS: Record<string, string> = { w: 'WhatsApp', l: 'LinkedIn', f: 'Facebook', x: 'X', t: 'Telegram', i: 'Instagram', y: 'YouTube', e: 'Email', q: 'QR code' };

const SITES: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, 'Instagram'], [/(^|\.)(facebook\.com|fb\.me)$/, 'Facebook'], [/(^|\.)threads\.(net|com)$/, 'Threads'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'WhatsApp'], [/(^|\.)(twitter\.com|x\.com|t\.co)$/, 'X'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'LinkedIn'], [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'], [/(^|\.)(t\.me|telegram\.org)$/, 'Telegram'], [/(^|\.)reddit\.com$/, 'Reddit'], [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'],
];

export function sourceOf(mark: string, utm: string, referrerHost: string | undefined, browser: string): string {
  if (/^[a-z0-9_-]{1,30}$/.test(mark)) return MARKS[mark] ?? mark;
  if (utm) return utm;
  if (referrerHost) return SITES.find(([r]) => r.test(referrerHost))?.[1] ?? referrerHost;
  return browser.endsWith(' app') ? browser.slice(0, -4) : 'Direct or unknown';
}
