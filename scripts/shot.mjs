// Dev helper: node scripts/shot.mjs <url> <out.png> [width] [height] [full]
import { chromium } from 'playwright-core';
const [url, out, w = '1280', h = '800', full] = process.argv.slice(2);
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
p.on('pageerror', (e) => console.log('pageerror:', e.message));
await p.goto(url, { waitUntil: 'load' });
await p.waitForTimeout(900);
await p.screenshot({ path: out, fullPage: full === 'full' });
await b.close();
