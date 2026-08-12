/**
 * Renders public/og-default.png — the link preview for the landing page.
 *
 * Run once when the branding changes:  node scripts/make-og.mjs
 * (Per-identity share pages get their own og:image from the stored graphic;
 *  this is only the fallback for the site itself.)
 */
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { homedir } from 'node:os';

const OUT = join(resolve(import.meta.dirname, '..'), 'public', 'og-default.png');

const CHROME_CANDIDATES = [
  join(homedir(), 'Library/Caches/ms-playwright/chromium-1187/chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const HTML = `<!doctype html><html><head><meta charset="utf-8">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:ital,opsz,wght@0,6..96,700..900;1,6..96,700..900&family=IBM+Plex+Mono:wght@500;700&display=swap" rel="stylesheet">
<style>
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;background:#08713F;color:#FFF9E8;overflow:hidden;position:relative;
  font-family:'IBM Plex Mono',monospace}
.grid{position:absolute;inset:0;background-image:
  linear-gradient(to right,rgba(255,249,232,.07) 1px,transparent 1px),
  linear-gradient(to bottom,rgba(255,249,232,.07) 1px,transparent 1px);
  background-size:54px 54px}
.band{position:absolute;left:0;right:0;height:38px;background-repeat:repeat-x;background-position:center;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='28'%3E%3Cg stroke='%23FFF9E8' stroke-width='2.4' stroke-linecap='round'%3E%3Cpath d='M9 9l10 10M19 9L9 19'/%3E%3C/g%3E%3C/svg%3E")}
.band.top{top:0}.band.bottom{bottom:0}
main{position:relative;padding:86px 80px;height:100%;display:flex;flex-direction:column;justify-content:space-between}
.eyebrow{font-size:19px;font-weight:700;letter-spacing:.26em;color:#FFD900;display:flex;align-items:center;gap:16px}
.pin{width:14px;height:14px;background:#FF007A;border:2px solid #111}
h1{font-family:'Bodoni Moda',Georgia,serif;font-weight:700;font-size:132px;line-height:.84;letter-spacing:-.015em}
.accent{font-style:italic;color:#FFD900}
p{font-size:25px;color:#A8C94A;max-width:620px;margin-top:30px;line-height:1.5;letter-spacing:.02em}
footer{display:flex;justify-content:space-between;align-items:flex-end;font-size:19px;
  font-weight:700;letter-spacing:.18em;color:#FFF9E8}
.tag{background:#FFD900;color:#08713F;border:2px solid #111;box-shadow:6px 6px 0 #111;
  padding:14px 20px;font-size:20px;letter-spacing:.14em}
.card{position:absolute;right:74px;top:120px;width:270px;height:338px;background:#FFF9E8;
  border:3px solid #111;box-shadow:12px 12px 0 #111;transform:rotate(3deg);padding:16px}
.card .photo{height:150px;background:#FF007A;border:3px solid #111}
.card .l1{height:14px;width:80%;background:#08713F;margin-top:16px}
.card .l2{height:11px;width:60%;background:#FF007A;margin-top:10px}
.card .panel{height:52px;background:#FFD900;border:3px solid #111;margin-top:18px}
</style></head><body>
<div class="grid"></div><div class="band top"></div><div class="band bottom"></div>
<div class="card"><div class="photo"></div><div class="l1"></div><div class="l2"></div><div class="panel"></div></div>
<main>
  <div class="eyebrow"><span class="pin"></span>GOA, INDIA · 28—31 OCT 2026</div>
  <div>
    <h1>Build your<br><span class="accent">identity.</span></h1>
    <p>Your official Hacker House Goa 2026 builder credential. Issued, editable, shareable.</p>
  </div>
  <footer><span class="tag">#FrameInGoa</span><span>NO LOGIN · 5 SECONDS</span></footer>
</main>
</body></html>`;

const exe = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!exe) throw new Error('No Chromium available to render the OG image');

const browser = await chromium.launch({ executablePath: exe });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(HTML, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: OUT });
await browser.close();

console.log(`wrote ${OUT}`);
