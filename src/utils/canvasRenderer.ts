import type { FocalPoint, PhotoAdjust } from '../types';

export type Ctx = CanvasRenderingContext2D;
export type Drawable = CanvasImageSource & { width: number; height: number };

export const FONT_DISPLAY = "'Archivo', 'Helvetica Neue', Arial, sans-serif";
/**
 * The card's editorial serif.
 *
 * Deliberately not Bodoni, which the interface uses. Bodoni is a Didone: the
 * heavier the weight, the *thinner* its horizontal strokes get, so at card
 * sizes a T's crossbar and an E's arms render below one pixel and disappear
 * entirely once the PNG is scaled down to a preview or a timeline. DM Serif
 * Display keeps the same editorial voice with hairlines that survive.
 *
 * It ships one weight, and that weight is already heavy — so everything drawn
 * in it asks for 400. Requesting bold would trigger synthetic emboldening,
 * which smears the glyphs canvas-side.
 */
export const FONT_SERIF = "'DM Serif Display', 'Bodoni Moda', Georgia, 'Times New Roman', serif";
export const SERIF_WEIGHT = 400;
export const FONT_SANS = "'Space Grotesk', 'Helvetica Neue', Arial, sans-serif";
export const FONT_MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";

/* ------------------------------------------------------------------ fonts */

let fontsReady: Promise<void> | null = null;

/**
 * Canvas silently substitutes a fallback if a webfont has not loaded yet, so
 * every render awaits this once. Capped with a timeout — a slow font CDN must
 * never be the reason a user waits for their identity.
 */
export function ensureFonts(): Promise<void> {
  if (fontsReady) return fontsReady;

  const specs = [
    '400 100px "DM Serif Display"',
    '900 100px "Bodoni Moda"',
    '800 100px "Bodoni Moda"',
    '700 100px "Bodoni Moda"',
    '900 100px Archivo',
    '800 100px Archivo',
    '700 100px Archivo',
    '700 40px "Space Grotesk"',
    '500 40px "Space Grotesk"',
    '700 30px "JetBrains Mono"',
    '400 30px "JetBrains Mono"',
  ];

  const load =
    typeof document !== 'undefined' && 'fonts' in document
      ? Promise.all(specs.map((s) => document.fonts.load(s).catch(() => undefined))).then(() => undefined)
      : Promise.resolve();

  fontsReady = Promise.race([
    load,
    new Promise<void>((resolve) => setTimeout(resolve, 2500)),
  ]);

  return fontsReady;
}

/* ------------------------------------------------------------------ paths */

export function roundRectPath(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function linearGradient(
  ctx: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: Array<[number, string]>,
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

/** #RRGGBB + alpha -> rgba(). Keeps theme colours declarative as plain hex. */
export function alpha(hex: string, a: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

export function mix(a: string, b: string, t: number): string {
  const parse = (hex: string) => {
    const h = hex.replace('#', '');
    const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const n = parseInt(full, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [r1, g1, b1] = parse(a);
  const [r2, g2, b2] = parse(b);
  const c = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${c(r1, r2)}, ${c(g1, g2)}, ${c(b1, b2)})`;
}

/** WCAG relative luminance — used to keep gradient text off the background. */
export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/* ------------------------------------------------------------------ photo */

export interface CoverOptions {
  /** Where the focal point should land inside the destination box (0..1). */
  anchorX?: number;
  anchorY?: number;
  /** >1 pushes in past `cover` for a tighter crop. */
  zoom?: number;
  /**
   * Pull in on small subjects so a full-length shot still reads as a portrait.
   * `target` is the share of the destination's short edge the subject should
   * fill; `max` caps how far we will push before resolution suffers.
   */
  fitSubject?: { target: number; max: number };
  /** Framing the user set by hand in the editor, applied on top of the above. */
  adjust?: PhotoAdjust;
}

/**
 * Extra zoom needed for the detected subject to fill `target` of the frame.
 * Returns 1 when the subject is already large enough, or when the focal point
 * came from a guess rather than a measurement.
 */
export function subjectZoom(focal: FocalPoint, target: number, max: number): number {
  if (focal.source === 'default' || focal.r <= 0) return 1;
  return clamp(target / focal.r, 1, max);
}

/**
 * `object-fit: cover` with a focal point.
 *
 * The scale is the usual cover scale, then the source window is slid so the
 * detected focal point lands at (anchorX, anchorY) of the destination — clamped
 * to the image bounds so an off-centre face is pulled into frame without ever
 * exposing an empty edge.
 */
export function drawCover(
  ctx: Ctx,
  img: Drawable,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  focal: FocalPoint,
  opts: CoverOptions = {},
) {
  const { anchorX = 0.5, anchorY = 0.5, zoom = 1, fitSubject, adjust } = opts;
  const sw = img.width;
  const sh = img.height;

  const extra = fitSubject ? subjectZoom(focal, fitSubject.target, fitSubject.max) : 1;
  const scale = Math.max(dw / sw, dh / sh) * Math.max(zoom * extra * (adjust?.zoom ?? 1), 1);
  const winW = Math.min(dw / scale, sw);
  const winH = Math.min(dh / scale, sh);

  // Manual pan slides the source window against the framing. Half a window per
  // unit keeps the full -1..1 slider range useful without ever running the crop
  // off the image — the clamp below still guarantees no empty edge.
  const panX = (adjust?.x ?? 0) * winW * 0.5;
  const panY = (adjust?.y ?? 0) * winH * 0.5;

  const sx = clamp(focal.x * sw - anchorX * winW - panX, 0, sw - winW);
  const sy = clamp(focal.y * sh - anchorY * winH - panY, 0, sh - winH);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, winW, winH, dx, dy, dw, dh);
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

/* ------------------------------------------------------------------- text */

export interface TextStyle {
  font: string;
  weight: number | string;
  size: number;
  /** Letter spacing in px. Applied manually so it works in every browser. */
  tracking?: number;
  color?: string | CanvasGradient;
  align?: 'left' | 'center' | 'right';
  baseline?: CanvasTextBaseline;
}

function setFont(ctx: Ctx, s: TextStyle) {
  ctx.font = `${s.weight} ${s.size}px ${s.font}`;
  ctx.textBaseline = s.baseline ?? 'alphabetic';
}

/** Width including manual tracking. */
export function measureTracked(ctx: Ctx, text: string, s: TextStyle): number {
  setFont(ctx, s);
  const t = s.tracking ?? 0;
  let w = 0;
  for (const ch of text) w += ctx.measureText(ch).width + t;
  return Math.max(0, w - t);
}

/**
 * Draws text with manual letter spacing. `ctx.letterSpacing` exists in newer
 * engines but is inconsistent across Safari versions and OffscreenCanvas, and
 * exports must look identical everywhere.
 */
export function drawTracked(ctx: Ctx, text: string, x: number, y: number, s: TextStyle): number {
  setFont(ctx, s);
  if (s.color) ctx.fillStyle = s.color;

  const t = s.tracking ?? 0;
  const total = measureTracked(ctx, text, s);
  let cx = x;
  if (s.align === 'center') cx = x - total / 2;
  else if (s.align === 'right') cx = x - total;

  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + t;
  }
  return total;
}

/** Largest size at or below `s.size` that fits `maxWidth`. */
export function fitSize(ctx: Ctx, text: string, s: TextStyle, maxWidth: number, minSize = 12): number {
  let size = s.size;
  while (size > minSize) {
    const w = measureTracked(ctx, text, { ...s, size, tracking: (s.tracking ?? 0) * (size / s.size) });
    if (w <= maxWidth) break;
    size -= Math.max(1, Math.round(size * 0.04));
  }
  return Math.max(size, minSize);
}

/** Draws text sized down to fit, returning the size actually used. */
export function drawFitted(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  s: TextStyle,
  maxWidth: number,
  minSize = 12,
): number {
  const size = fitSize(ctx, text, s, maxWidth, minSize);
  const scaled: TextStyle = { ...s, size, tracking: (s.tracking ?? 0) * (size / s.size) };
  drawTracked(ctx, text, x, y, scaled);
  return size;
}

/**
 * Text along a circular arc — the ring lockup on the PFP frame.
 * `sweepDir` of 1 runs clockwise (used along the top), -1 anticlockwise
 * (used along the bottom so letters stay upright).
 */
export function drawArcText(
  ctx: Ctx,
  text: string,
  cx: number,
  cy: number,
  radius: number,
  centerAngle: number,
  s: TextStyle,
  sweepDir: 1 | -1 = 1,
) {
  setFont(ctx, s);
  if (s.color) ctx.fillStyle = s.color;
  const t = s.tracking ?? 0;

  const widths = [...text].map((ch) => ctx.measureText(ch).width);
  const totalArc = widths.reduce((sum, w) => sum + (w + t) / radius, 0) - t / radius;

  let angle = centerAngle - (sweepDir * totalArc) / 2;

  [...text].forEach((ch, i) => {
    const step = (widths[i] + t) / radius;
    const a = angle + (sweepDir * step) / 2;

    ctx.save();
    ctx.translate(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.rotate(sweepDir === 1 ? a + Math.PI / 2 : a - Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch, 0, 0);
    ctx.restore();

    angle += sweepDir * step;
  });
}

/* --------------------------------------------------------------- textures */

/** Fine grid — the "digital" half of the Goa/tech pairing. */
export function drawGrid(ctx: Ctx, w: number, h: number, step: number, color: string, lineWidth = 1) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let x = 0; x <= w; x += step) {
    ctx.moveTo(Math.round(x) + 0.5, 0);
    ctx.lineTo(Math.round(x) + 0.5, h);
  }
  for (let y = 0; y <= h; y += step) {
    ctx.moveTo(0, Math.round(y) + 0.5);
    ctx.lineTo(w, Math.round(y) + 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

/** Halftone dot field with a soft falloff — print-inspired, not skeuomorphic. */
export function drawHalftone(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  step: number,
  color: string,
  maxR: number,
  falloff: (u: number, v: number) => number,
) {
  ctx.save();
  ctx.fillStyle = color;
  for (let py = y; py < y + h; py += step) {
    for (let px = x; px < x + w; px += step) {
      const u = (px - x) / w;
      const v = (py - y) / h;
      const r = maxR * clamp(falloff(u, v), 0, 1);
      if (r <= 0.15) continue;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Layered coastal wave bands. Abstract enough to stay "tech in Goa". */
export function drawWaves(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  bands: number,
  color: string,
  amplitude: number,
  seed = 0,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  for (let b = 0; b < bands; b++) {
    const t = b / Math.max(1, bands - 1);
    ctx.lineWidth = 1 + (1 - t) * 2;
    ctx.globalAlpha = 0.25 + (1 - t) * 0.5;
    ctx.beginPath();
    const baseY = y + t * h;
    for (let px = 0; px <= w; px += 6) {
      const phase = (px / w) * Math.PI * 3 + b * 0.7 + seed;
      const py = baseY + Math.sin(phase) * amplitude * (0.4 + t * 0.8);
      if (px === 0) ctx.moveTo(x + px, py);
      else ctx.lineTo(x + px, py);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Abstract palm: a stem with radiating fronds reduced to straight strokes.
 * Reads as tropical geometry rather than a tourism clip-art palm.
 */
export function drawPalmGlyph(
  ctx: Ctx,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth = 2,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(cx, cy + size * 0.5);
  ctx.quadraticCurveTo(cx + size * 0.06, cy, cx, cy - size * 0.32);
  ctx.stroke();

  const fronds = 7;
  for (let i = 0; i < fronds; i++) {
    const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.42;
    const len = size * (0.42 + 0.1 * Math.cos(i - (fronds - 1) / 2));
    ctx.beginPath();
    ctx.moveTo(cx, cy - size * 0.32);
    ctx.quadraticCurveTo(
      cx + Math.cos(a) * len * 0.6,
      cy - size * 0.32 + Math.sin(a) * len * 0.6 - size * 0.08,
      cx + Math.cos(a) * len,
      cy - size * 0.32 + Math.sin(a) * len + size * 0.05,
    );
    ctx.stroke();
  }
  ctx.restore();
}

/** Sun / horizon mark: half disc over stacked rules. */
export function drawSunGlyph(ctx: Ctx, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI, 0);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const y = cy + r * 0.28 + i * r * 0.26;
    const half = r * (0.92 - i * 0.24);
    ctx.fillRect(cx - half, y, half * 2, r * 0.1);
  }
  ctx.restore();
}

/** Film-grain style noise. Subtle: enough to kill banding in gradients. */
export function drawGrain(ctx: Ctx, w: number, h: number, intensity = 10) {
  const tile = 128;
  const data = ctx.createImageData(tile, tile);
  for (let i = 0; i < data.data.length; i += 4) {
    const v = (Math.random() - 0.5) * intensity * 2;
    data.data[i] = data.data[i + 1] = data.data[i + 2] = 128 + v;
    data.data[i + 3] = 255;
  }
  const off = document.createElement('canvas');
  off.width = off.height = tile;
  off.getContext('2d')!.putImageData(data, 0, 0);

  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  ctx.globalAlpha = 0.09;
  const pattern = ctx.createPattern(off, 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

/** Vertical scrim so text stays legible over any photo. */
export function drawScrim(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  from = 0,
  to = 0.92,
) {
  ctx.save();
  ctx.fillStyle = linearGradient(ctx, x, y, x, y + h, [
    [0, alpha(color, from)],
    [0.55, alpha(color, from + (to - from) * 0.45)],
    [1, alpha(color, to)],
  ]);
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

/* -------------------------------------------------------------- utilities */

export function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas export produced no data'))),
      type,
      quality,
    );
  });
}
