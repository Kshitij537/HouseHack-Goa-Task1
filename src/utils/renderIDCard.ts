import type { RenderJob } from '../types';
import { getVibe } from '../data/builderVibes';
import { formatStack, hashString } from './titleGenerator';
import {
  alpha,
  Ctx,
  drawCover,
  drawFitted,
  drawGrain,
  drawGrid,
  drawPalmGlyph,
  drawScrim,
  drawSunGlyph,
  drawTracked,
  drawWaves,
  ensureFonts,
  FONT_SERIF,
  SERIF_WEIGHT,
  FONT_MONO,
  FONT_SANS,
  measureTracked,
  type Drawable,
  type TextStyle,
} from './canvasRenderer';
import { buildPalette, type Palette } from './palette';

/** 4:5 — the tallest ratio X renders in-timeline without cropping, which is
 *  the most vertical real estate the photo can get on the target platform. */
export const CARD_W = 1080;
export const CARD_H = 1350;

/**
 * One explicit vertical rhythm for the whole card. Every baseline is declared
 * here so the blocks can never drift into each other when a long name or title
 * is auto-fitted.
 */
const PAD = 60;
const LAYOUT = {
  headerBaseline: 96,
  headerRule: 128,
  photoY: 158,
  photoH: 556,
  nameBaseline: 798,
  roleBaseline: 842,
  eyebrowBaseline: 894,
  /** The title block grows upward from here, so one- and two-line titles both
   *  leave the same gap above the tagline. */
  titleBottom: 1026,
  taglineBaseline: 1074,
  chipsTop: 1100,
  chipsH: 46,
  credentialY: 1166,
  credentialH: 104,
  footerRule: 1288,
  footerBaseline: 1308,
} as const;

/**
 * The Builder ID card: a printed credential, not a poster with a photo on it.
 *
 * Reading order is fixed across every theme — person, issued identity, HH Goa
 * branding, then credential metadata — so the five plates are recognisably the
 * same document. Decoration is confined to the margins for the same reason:
 * the photo is the subject, and an ornament that covers a face has failed.
 */
export async function renderIDCard(job: RenderJob, canvas: HTMLCanvasElement): Promise<void> {
  await ensureFonts();

  const scale = job.scale ?? 1;
  canvas.width = Math.round(CARD_W * scale);
  canvas.height = Math.round(CARD_H * scale);

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  const p = buildPalette(job.identity.themeId, job.identity.vibeId);

  drawGround(ctx, p);
  drawHeader(ctx, job, p);
  drawPhotoPanel(ctx, job, p);
  drawIdentityBlock(ctx, job, p);
  drawStackRow(ctx, job, p);
  drawCredentialStrip(ctx, job, p);
  drawFooter(ctx, p);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  drawGrain(ctx, canvas.width, canvas.height, 7);
}

/* ------------------------------------------------------------- print tools */

/** Flat fill plus the heavy black keyline the whole system is built on. */
function printedRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string | null,
  outlineColor: string,
  outline = 5,
) {
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
  }
  ctx.save();
  ctx.strokeStyle = outlineColor;
  ctx.lineWidth = outline;
  ctx.strokeRect(x + outline / 2, y + outline / 2, w - outline, h - outline);
  ctx.restore();
}

function rule(ctx: Ctx, x1: number, y: number, x2: number, color: string, width = 3) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y);
  ctx.lineTo(x2, y);
  ctx.stroke();
  ctx.restore();
}

/* ----------------------------------------------------------------- layers */

function drawGround(ctx: Ctx, p: Palette) {
  ctx.fillStyle = p.bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  drawGrid(ctx, CARD_W, CARD_H, 54, p.lineSoft, 1);
  drawMarginOrnament(ctx, p);

  // Outer trim: an accent plate with a black keyline over it, so the card has
  // the printed edge of something that was cut from a larger sheet.
  ctx.save();
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 10;
  ctx.strokeRect(17, 17, CARD_W - 34, CARD_H - 34);
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, CARD_W - 48, CARD_H - 48);
  ctx.restore();
}

/** Theme ornament, always in the margin and always behind the type. */
function drawMarginOrnament(ctx: Ctx, p: Palette) {
  const soft = alpha(p.ink, 0.14);

  switch (p.theme.ornament) {
    case 'palm':
      drawPalmGlyph(ctx, CARD_W - 118, 1216, 260, soft, 4);
      drawPalmGlyph(ctx, 92, 1250, 150, alpha(p.ink, 0.09), 3);
      break;
    case 'wave':
      drawWaves(ctx, -30, 1130, CARD_W + 60, 190, 6, alpha(p.accent, 0.3), 20, 0.6);
      break;
    case 'sun':
      drawSunGlyph(ctx, CARD_W - 148, 1136, 92, alpha(p.accent, 0.28));
      break;
    case 'bracket': {
      ctx.save();
      ctx.strokeStyle = alpha(p.accent, 0.55);
      ctx.lineWidth = 5;
      const s = 52;
      ctx.beginPath();
      ctx.moveTo(46, 46 + s);
      ctx.lineTo(46, 46);
      ctx.lineTo(46 + s, 46);
      ctx.moveTo(CARD_W - 46 - s, CARD_H - 46);
      ctx.lineTo(CARD_W - 46, CARD_H - 46);
      ctx.lineTo(CARD_W - 46, CARD_H - 46 - s);
      ctx.stroke();
      ctx.restore();
      break;
    }
    default: {
      // Registration circles echoing the printer's marks on the page.
      ctx.save();
      ctx.strokeStyle = alpha(p.accent, 0.32);
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(CARD_W - 60, CARD_H - 60, 120 + i * 46, Math.PI, Math.PI * 1.5);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}

function drawHeader(ctx: Ctx, job: RenderJob, p: Palette) {
  const y = LAYOUT.headerBaseline;

  drawTracked(ctx, 'HACKER HOUSE', PAD, y - 32, {
    font: FONT_SERIF,
    weight: SERIF_WEIGHT,
    size: 42,
    tracking: 0.5,
    color: p.ink,
  });
  drawTracked(ctx, 'GOA · 2026', PAD, y + 8, {
    font: FONT_MONO,
    weight: 700,
    size: 22,
    tracking: 5,
    color: alpha(p.ink, 0.7),
  });

  // Issue block, right aligned — the small print that makes it a document.
  drawTracked(ctx, 'OCT 28—31', CARD_W - PAD, y - 30, {
    font: FONT_MONO,
    weight: 700,
    size: 22,
    tracking: 3.5,
    color: p.ink,
    align: 'right',
  });
  drawTracked(ctx, job.identity.location || 'GOA, INDIA', CARD_W - PAD, y + 8, {
    font: FONT_MONO,
    weight: 500,
    size: 20,
    tracking: 3,
    color: alpha(p.ink, 0.7),
    align: 'right',
  });

  rule(ctx, PAD, LAYOUT.headerRule, CARD_W - PAD, alpha(p.ink, 0.55), 3);
}

function drawPhotoPanel(ctx: Ctx, job: RenderJob, p: Palette) {
  const x = PAD;
  const w = CARD_W - PAD * 2;
  const y = LAYOUT.photoY;
  const h = LAYOUT.photoH;

  // Hard offset plate behind the photo — the printed drop shadow.
  ctx.fillStyle = p.accent;
  ctx.fillRect(x + 16, y + 16, w, h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.fillStyle = p.light ? '#FFFFFF' : '#04351F';
  ctx.fillRect(x, y, w, h);

  drawCover(ctx, job.photo.bitmap as Drawable, x, y, w, h, job.photo.focal, {
    anchorX: 0.5,
    anchorY: 0.42,
    zoom: 1.02,
    // Gentler than the PFP: the card panel is a scene, not a headshot, so a
    // full-length photo should stay recognisable as one.
    fitSubject: { target: 0.34, max: 1.7 },
    adjust: job.adjust,
  });

  // Just enough scrim under the vibe stamp to keep it legible on any photo.
  drawScrim(ctx, x, y + h * 0.62, w, h * 0.38, '#04351F', 0, 0.72);

  drawVibeStamp(ctx, job, x + 26, y + h - 26, p);
  ctx.restore();

  printedRect(ctx, x, y, w, h, null, p.outline, 5);
  drawVerifiedStamp(ctx, x + w - 118, y + 104, p);
}

/** Vibe badge, drawn as a printed tag rather than an emoji so it rasterises
 *  identically on every platform. */
function drawVibeStamp(ctx: Ctx, job: RenderJob, x: number, bottomY: number, p: Palette) {
  const vibe = getVibe(job.identity.vibeId);
  const label = vibe.label.toUpperCase();
  const style: TextStyle = {
    font: FONT_MONO,
    weight: 700,
    size: 21,
    tracking: 3,
    color: p.outline,
  };
  const h = 46;
  const dot = 30;
  const w = measureTracked(ctx, label, style) + dot + 40;
  const y = bottomY - h;

  printedRect(ctx, x, y, w, h, p.panel === p.bg ? '#FFF9E8' : p.panel, p.outline, 4);

  ctx.save();
  ctx.fillStyle = vibe.accent[0];
  ctx.beginPath();
  ctx.arc(x + 24, y + h / 2, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  drawTracked(ctx, label, x + dot + 14, y + h / 2 + 8, style);
}

/** The verification mark: a rotated rubber stamp over the photo's corner. */
function drawVerifiedStamp(ctx: Ctx, cx: number, cy: number, p: Palette) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.14);

  const w = 168;
  const h = 74;
  ctx.globalAlpha = 0.95;
  ctx.strokeStyle = p.accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.strokeRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);

  drawTracked(ctx, 'VERIFIED', 0, -2, {
    font: FONT_SERIF,
    weight: SERIF_WEIGHT,
    size: 27,
    tracking: 1.5,
    color: p.accent,
    align: 'center',
  });
  drawTracked(ctx, 'BUILDER', 0, 22, {
    font: FONT_MONO,
    weight: 700,
    size: 15,
    tracking: 6,
    color: p.accent,
    align: 'center',
  });
  ctx.restore();
}

/** Layer 2: name -> role -> issued title -> tagline. */
function drawIdentityBlock(ctx: Ctx, job: RenderJob, p: Palette) {
  const { identity } = job;
  const maxW = CARD_W - PAD * 2;

  drawFitted(
    ctx,
    (identity.name || 'BUILDER').toUpperCase(),
    PAD,
    LAYOUT.nameBaseline,
    { font: FONT_SERIF, weight: SERIF_WEIGHT, size: 62, tracking: -0.5, color: p.ink },
    maxW,
    28,
  );

  const roleLine = [identity.role, identity.handle && `@${identity.handle.replace(/^@/, '')}`]
    .filter(Boolean)
    .join('   ·   ')
    .toUpperCase();

  if (roleLine) {
    drawFitted(
      ctx,
      roleLine,
      PAD,
      LAYOUT.roleBaseline,
      { font: FONT_SANS, weight: 500, size: 23, tracking: 2.4, color: p.sub },
      maxW,
      13,
    );
  }

  // Eyebrow + rule, so the title reads as an issued designation rather than a
  // caption the user typed.
  const ebW = drawTracked(ctx, 'BUILDER TITLE', PAD, LAYOUT.eyebrowBaseline, {
    font: FONT_MONO,
    weight: 700,
    size: 18,
    tracking: 5,
    color: alpha(p.ink, 0.65),
  });
  rule(ctx, PAD + ebW + 18, LAYOUT.eyebrowBaseline - 6, CARD_W - PAD, alpha(p.ink, 0.35), 2);

  drawTitle(ctx, identity.title, p, maxW);

  if (identity.tagline) {
    drawFitted(
      ctx,
      identity.tagline,
      PAD,
      LAYOUT.taglineBaseline,
      { font: FONT_MONO, weight: 500, size: 19, tracking: 3, color: alpha(p.ink, 0.8) },
      maxW,
      11,
    );
  }
}

/**
 * The title is the loudest thing on the card, so it gets to wrap.
 *
 * Sizes down until it fits in at most two lines, then sits bottom-aligned to a
 * fixed baseline — a one-line title and a two-line title leave the rest of the
 * card in exactly the same place, which is what keeps the family coherent when
 * someone types their own.
 */
function drawTitle(ctx: Ctx, text: string, p: Palette, maxW: number) {
  const base: TextStyle = { font: FONT_SERIF, weight: SERIF_WEIGHT, size: 72, tracking: -0.5 };
  const MIN = 34;

  let size = base.size;
  let lines: string[] = [text];

  for (; size >= MIN; size -= 2) {
    const style: TextStyle = { ...base, size, tracking: base.tracking! * (size / base.size) };
    lines = wrapText(ctx, text, style, maxW);
    if (lines.length <= 2) break;
  }
  if (lines.length > 2) lines = [lines[0], lines.slice(1).join(' ')];

  const style: TextStyle = {
    ...base,
    size: Math.max(size, MIN),
    tracking: base.tracking! * (Math.max(size, MIN) / base.size),
    color: p.accent,
  };

  const lineH = style.size * 0.94;
  const firstBaseline = LAYOUT.titleBottom - (lines.length - 1) * lineH;

  lines.forEach((line, i) => {
    const y = firstBaseline + i * lineH;
    // A hand-set underline on the last line, in the ink colour, so the accent
    // title always has something to sit on whatever the ground.
    drawFitted(ctx, line, PAD, y, style, maxW, MIN);
  });

  const lastW = Math.min(measureTracked(ctx, lines[lines.length - 1], style), maxW);
  rule(ctx, PAD, LAYOUT.titleBottom + 14, PAD + lastW, alpha(p.ink, 0.5), 4);
}

/** Greedy word wrap using the tracked measurement the renderer actually draws. */
function wrapText(ctx: Ctx, text: string, style: TextStyle, maxW: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (!words.length) return [''];

  const lines: string[] = [];
  let line = words[0];

  for (const word of words.slice(1)) {
    const next = `${line} ${word}`;
    if (measureTracked(ctx, next, style) <= maxW) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  lines.push(line);
  return lines;
}

function drawStackRow(ctx: Ctx, job: RenderJob, p: Palette) {
  const stack = formatStack(job.identity.stack, 4);
  if (!stack) return;

  const style: TextStyle = {
    font: FONT_MONO,
    weight: 700,
    size: 21,
    tracking: 2.6,
    color: p.outline,
  };

  const { chipsTop: top, chipsH: h } = LAYOUT;
  let x = PAD;

  for (const item of stack.split(' • ')) {
    const w = measureTracked(ctx, item, style) + 34;
    if (x + w > CARD_W - PAD) break;

    printedRect(ctx, x, top, w, h, p.panel, p.outline, 3);
    drawTracked(ctx, item, x + 17, top + h / 2 + 8, { ...style, color: p.panelInk });
    x += w + 12;
  }
}

/**
 * The credential strip: builder ID, contact metadata and a machine-readable
 * bar block. Small, dense and quiet — it should feel like the back of a pass,
 * not like another headline.
 */
function drawCredentialStrip(ctx: Ctx, job: RenderJob, p: Palette) {
  const { identity } = job;
  const x = PAD;
  const w = CARD_W - PAD * 2;
  const y = LAYOUT.credentialY;
  const h = LAYOUT.credentialH;

  printedRect(ctx, x, y, w, h, p.panel, p.outline, 4);

  drawTracked(ctx, 'BUILDER ID', x + 24, y + 34, {
    font: FONT_MONO,
    weight: 500,
    size: 16,
    tracking: 4.5,
    color: alpha(p.panelInk, 0.75),
  });
  drawTracked(ctx, identity.builderId, x + 24, y + 72, {
    font: FONT_SERIF,
    weight: SERIF_WEIGHT,
    size: 38,
    tracking: 1,
    color: p.panelInk,
  });

  // Contact line: only what the builder actually filled in.
  const links = [
    identity.handle && `X/${identity.handle.replace(/^@/, '')}`,
    identity.github && `GH/${identity.github.replace(/^@/, '')}`,
    identity.linkedin && `IN/${identity.linkedin.replace(/^@/, '')}`,
  ]
    .filter(Boolean)
    .join('   ·   ')
    .toUpperCase();

  if (links) {
    drawFitted(
      ctx,
      links,
      x + 24,
      y + h - 14,
      { font: FONT_MONO, weight: 500, size: 16, tracking: 2.4, color: alpha(p.panelInk, 0.8) },
      w * 0.52,
      10,
    );
  }

  drawBarcode(ctx, identity.builderId, x + w - 250, y + 22, 226, 44, p.panelInk);
  drawTracked(ctx, '✓ VERIFIED BUILDER', x + w - 24, y + h - 22, {
    font: FONT_MONO,
    weight: 700,
    size: 17,
    tracking: 3,
    color: p.panelInk,
    align: 'right',
  });
}

/** Deterministic bar block derived from the builder ID — the same credential
 *  always prints the same bars. */
function drawBarcode(ctx: Ctx, seedText: string, x: number, y: number, w: number, h: number, color: string) {
  let seed = hashString(seedText);
  const next = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };

  ctx.save();
  ctx.fillStyle = color;
  let cx = x;
  while (cx < x + w) {
    const bar = 2 + Math.floor(next() * 5);
    const gap = 2 + Math.floor(next() * 4);
    if (cx + bar > x + w) break;
    ctx.fillRect(cx, y, bar, h);
    cx += bar + gap;
  }
  ctx.restore();
}

function drawFooter(ctx: Ctx, p: Palette) {
  const y = LAYOUT.footerBaseline;

  rule(ctx, PAD, LAYOUT.footerRule, CARD_W - PAD, alpha(p.ink, 0.35), 2);

  drawTracked(ctx, '#FrameInGoa', PAD, y, {
    font: FONT_SERIF,
    weight: SERIF_WEIGHT,
    size: 30,
    tracking: 0.5,
    color: p.accent,
  });

  drawTracked(ctx, 'BUILD · SHIP · CONNECT', CARD_W - PAD, y - 2, {
    font: FONT_MONO,
    weight: 700,
    size: 19,
    tracking: 3,
    color: alpha(p.ink, 0.7),
    align: 'right',
  });
}
