/**
 * End-to-end visual check.
 *
 * Drives the real built app in headless Chromium with synthetic photos of
 * several shapes, then writes both viewport screenshots and the actual
 * exported PNGs so the output can be inspected byte-for-byte.
 *
 *   npm run build && node scripts/verify.mjs
 */
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import { homedir } from 'node:os';

const ROOT = resolve(import.meta.dirname, '..');
const DIST = join(ROOT, 'dist');
const OUT = join(ROOT, '.verify');
const PORT = 4317;

const CHROME_CANDIDATES = [
  join(homedir(), 'Library/Caches/ms-playwright/chromium-1187/chrome-mac/Chromium.app/Contents/MacOS/Chromium'),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

const MIME = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json',
};

function serve() {
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    let path = join(DIST, url.pathname === '/' ? 'index.html' : url.pathname);
    if (!existsSync(path)) path = join(DIST, 'index.html');
    try {
      const body = await readFile(path);
      res.writeHead(200, { 'content-type': MIME[extname(path)] ?? 'application/octet-stream' });
      res.end(body);
    } catch {
      res.writeHead(404).end('not found');
    }
  });
  return new Promise((r) => server.listen(PORT, () => r(server)));
}

/** Synthetic portrait: gradient ground, off-centre skin-tone head, shoulders. */
const MAKE_PHOTO = `(w, h, faceX, faceY, faceR) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#2b4f6b'); g.addColorStop(1, '#1d2b3a');
  x.fillStyle = g; x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < w; i += 40) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
  const cx = w * faceX, cy = h * faceY, r = Math.min(w, h) * faceR;
  x.fillStyle = '#2f3a4a';
  x.beginPath(); x.ellipse(cx, cy + r * 2.1, r * 2.2, r * 1.9, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#c98d63';
  x.beginPath(); x.ellipse(cx, cy, r * 0.78, r, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#3a2318';
  x.beginPath(); x.ellipse(cx, cy - r * 0.62, r * 0.82, r * 0.5, 0, 0, Math.PI * 2); x.fill();
  x.fillStyle = '#1a1a1a';
  x.beginPath(); x.arc(cx - r * 0.3, cy - r * 0.08, r * 0.09, 0, 7); x.fill();
  x.beginPath(); x.arc(cx + r * 0.3, cy - r * 0.08, r * 0.09, 0, 7); x.fill();
  return c;
}`;

async function injectPhoto(page, w, h, fx, fy, fr) {
  await page.evaluate(
    async ({ src, w, h, fx, fy, fr }) => {
      const make = eval(src);
      const canvas = make(w, h, fx, fy, fr);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
      const file = new File([blob], 'test.jpg', { type: 'image/jpeg' });
      const dt = new DataTransfer();
      dt.items.add(file);
      const input = document.querySelector('input[type=file]');
      input.files = dt.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    },
    { src: MAKE_PHOTO, w, h, fx, fy, fr },
  );
  await page.waitForSelector('text=Photo locked in.', { timeout: 15000 });
}

/** Pulls the rendered blob: URL back out as real PNG bytes. */
async function saveExport(page, file) {
  const b64 = await page.evaluate(async () => {
    const img = document.querySelector('main img[alt*="HH Goa 2026"]');
    if (!img) return null;
    const res = await fetch(img.src);
    const buf = new Uint8Array(await res.arrayBuffer());
    let s = '';
    for (const byte of buf) s += String.fromCharCode(byte);
    return btoa(s);
  });
  if (!b64) throw new Error('No rendered image found');
  await writeFile(join(OUT, file), Buffer.from(b64, 'base64'));
  return Buffer.from(b64, 'base64').length;
}

async function fill(page, { name, stack, role, handle, vibe }) {
  await page.getByLabel('Name', { exact: false }).first().fill(name);
  await page.getByLabel('Stack / Role').fill(stack);
  if (role) await page.getByLabel('Title on the card', { exact: false }).fill(role);
  if (handle) await page.getByLabel('X handle', { exact: false }).fill(handle);
  if (vibe) await page.getByRole('button', { name: vibe, exact: false }).first().click();
}

async function run() {
  await mkdir(OUT, { recursive: true });
  const server = await serve();
  const exe = CHROME_CANDIDATES.find((p) => existsSync(p));
  if (!exe) throw new Error('No Chromium found');

  const browser = await chromium.launch({ executablePath: exe });
  const results = [];
  const errors = [];

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));

  const base = `http://localhost:${PORT}`;
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.screenshot({ path: join(OUT, '01-home-desktop.png') });

  await page.getByRole('button', { name: 'Create My Identity' }).click();
  await injectPhoto(page, 900, 1400, 0.5, 0.28, 0.13); // tall portrait
  await fill(page, {
    name: 'Kshitij Deshmukh',
    stack: 'React • Node • AI',
    role: 'Builder / Developer',
    handle: '@kshitij',
    vibe: 'Hacker',
  });
  await page.screenshot({ path: join(OUT, '02-generator-desktop.png'), fullPage: true });

  await page.getByRole('button', { name: 'Generate My Identity' }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, '03-reveal.png') });
  await page.waitForTimeout(2000);
  await page.screenshot({ path: join(OUT, '04-result-card.png') });
  results.push(['card export bytes', await saveExport(page, 'export-card.png')]);

  await page.getByRole('tab', { name: /PFP Frame/ }).click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(OUT, '05-result-pfp.png') });
  results.push(['pfp export bytes', await saveExport(page, 'export-pfp.png')]);

  // Every frame variation, in both formats.
  const frames = await page.getByRole('radio').all();
  for (let i = 0; i < frames.length; i++) {
    await frames[i].click({ force: true });
    await page.waitForTimeout(500);
    await saveExport(page, `frame-${i + 1}-pfp.png`);
  }
  await page.getByRole('tab', { name: /Builder ID/ }).click();
  for (let i = 0; i < frames.length; i++) {
    await frames[i].click({ force: true });
    await page.waitForTimeout(500);
    await saveExport(page, `frame-${i + 1}-card.png`);
  }

  /* --- awkward photo shapes, reusing the same flow --- */
  const shapes = [
    ['landscape', 1600, 900, 0.22, 0.42, 0.16],
    ['wide', 2400, 600, 0.78, 0.5, 0.3],
    ['square', 800, 800, 0.5, 0.35, 0.2],
    ['tiny', 220, 300, 0.5, 0.34, 0.22],
  ];
  for (const [label, w, h, fx, fy, fr] of shapes) {
    await page.getByRole('button', { name: 'Create another' }).click();
    await injectPhoto(page, w, h, fx, fy, fr);
    await fill(page, { name: 'Ana Fernandes', stack: 'Kubernetes, Terraform, Go', role: 'SRE' });
    await page.getByRole('button', { name: 'Generate My Identity' }).click();
    await page.waitForTimeout(2600);
    await saveExport(page, `shape-${label}-card.png`);
    await page.getByRole('tab', { name: /PFP Frame/ }).click();
    await page.waitForTimeout(600);
    await saveExport(page, `shape-${label}-pfp.png`);
    await page.getByRole('tab', { name: /Builder ID/ }).click();
    await page.waitForTimeout(400);
  }

  /* --- mobile --- */
  const mctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
    isMobile: true,
    hasTouch: true,
  });
  const mp = await mctx.newPage();
  mp.on('pageerror', (e) => errors.push(`mobile pageerror: ${e.message}`));
  await mp.goto(base, { waitUntil: 'networkidle' });
  await mp.screenshot({ path: join(OUT, '10-home-mobile.png') });
  await mp.getByRole('button', { name: 'Create My Identity' }).click();
  await injectPhoto(mp, 1170, 2532, 0.5, 0.3, 0.11);
  await fill(mp, { name: 'Meera Naik', stack: 'Solidity • zk', role: 'Protocol Eng' });
  await mp.screenshot({ path: join(OUT, '11-generator-mobile.png'), fullPage: true });
  await mp.getByRole('button', { name: 'Generate My Identity' }).click();
  await mp.waitForTimeout(2700);
  await mp.screenshot({ path: join(OUT, '12-result-mobile.png'), fullPage: true });

  /* --- error handling: unsupported file --- */
  await mp.getByRole('button', { name: 'Create another' }).click();
  await mp.evaluate(() => {
    const file = new File(['not an image'], 'notes.txt', { type: 'text/plain' });
    const dt = new DataTransfer();
    dt.items.add(file);
    const input = document.querySelector('input[type=file]');
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  });
  await mp.waitForTimeout(800);
  await mp.screenshot({ path: join(OUT, '13-error-mobile.png') });
  const errText = await mp.locator('[role=alert]').first().innerText().catch(() => '(none)');
  results.push(['unsupported file message', errText.replace(/\n/g, ' ')]);

  await browser.close();
  server.close();

  console.log('\n--- results ---');
  for (const [k, v] of results) console.log(`${k}: ${v}`);
  console.log('\n--- page errors ---');
  console.log(errors.length ? errors.join('\n') : '(none)');
}

run().catch((e) => {
  console.error('VERIFY FAILED:', e);
  process.exit(1);
});
