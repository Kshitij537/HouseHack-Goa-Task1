import type { RenderJob } from '../types';
import {
  alpha,
  Ctx,
  drawArcText,
  drawCover,
  drawGrain,
  drawGrid,
  drawHalftone,
  drawPalmGlyph,
  drawSunGlyph,
  drawTracked,
  drawWaves,
  ensureFonts,
  FONT_DISPLAY,
  FONT_MONO,
  type Drawable,
} from './canvasRenderer';
import { buildPalette, type Palette } from './palette';

/** Design size. X displays a PFP at 400px, so 1024 leaves headroom for retina
 *  without producing a file anyone has to wait on. */
export const PFP_SIZE = 1024;

const R_PHOTO = 0.368; // photo disc radius, as a fraction of the canvas
const R_RING_IN = 0.372;
const R_RING_OUT = 0.472; // stays inside the circle X crops to

/**
 * Square profile-picture frame.
 *
 * Everything that carries branding lives inside the inscribed circle, because
 * X masks profile pictures to a circle — a frame whose wordmark sits in the
 * square's corners would simply disappear on the platform it is made for.
 */
export async function renderPFP(job: RenderJob, canvas: HTMLCanvasElement): Promise<void> {
  await ensureFonts();

  const scale = job.scale ?? 1;
  const S = PFP_SIZE * scale;
  canvas.width = S;
  canvas.height = S;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const p = buildPalette(job.identity.themeId, job.identity.vibeId);
  const c = S / 2;
  const rPhoto = S * R_PHOTO;
  const rIn = S * R_RING_IN;
  const rOut = S * R_RING_OUT;

  ctx.clearRect(0, 0, S, S);

  drawBackdrop(ctx, S, p);
  drawRing(ctx, c, rIn, rOut, S, p);
  drawPhotoDisc(ctx, job, c, rPhoto, p);
  drawRingLockup(ctx, c, rIn, rOut, S, p);
  drawGrain(ctx, S, S, 8);
}

/* ----------------------------------------------------------------- layers */

function drawBackdrop(ctx: Ctx, S: number, p: Palette) {
  // Flat ground. The square corners are cropped away by X, so they carry
  // printed texture rather than anything anyone needs to read.
  ctx.fillStyle = p.bgDeep;
  ctx.fillRect(0, 0, S, S);

  ctx.save();
  ctx.globalAlpha = 0.7;
  drawGrid(ctx, S, S, S / 20, p.lineSoft, Math.max(1, S / 1024));
  ctx.restore();

  drawHalftone(
    ctx,
    0,
    0,
    S,
    S,
    S / 30,
    alpha(p.accent, 0.34),
    S / 190,
    (u, v) => Math.min(1, Math.hypot(u - 0.5, v - 0.5) * 1.6 - 0.25),
  );
}

function drawRing(ctx: Ctx, c: number, rIn: number, rOut: number, S: number, p: Palette) {
  const band = rOut - rIn;
  const key = Math.max(3, S * 0.007);

  // Flat printed band: one colour, two black keylines. No sweep, no glow — the
  // frame has to survive being scaled to a 48px avatar, and at that size a
  // gradient is just mud.
  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, rOut, 0, Math.PI * 2);
  ctx.arc(c, c, rIn, 0, Math.PI * 2, true);
  ctx.clip();

  ctx.fillStyle = p.panel;
  ctx.fillRect(c - rOut, c - rOut, rOut * 2, rOut * 2);

  // Accent quadrant, so the ring reads as printed in two passes.
  ctx.fillStyle = alpha(p.accent, 0.9);
  ctx.beginPath();
  ctx.moveTo(c, c);
  ctx.arc(c, c, rOut, Math.PI * 0.08, Math.PI * 0.92);
  ctx.closePath();
  ctx.fill();

  drawBandOrnament(ctx, c, rIn, rOut, band, p);
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = p.outline;
  ctx.lineWidth = key;
  ctx.beginPath();
  ctx.arc(c, c, rOut - key / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c, c, rIn + key / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** Per-theme texture inside the ring band. Clipped by the caller. */
function drawBandOrnament(ctx: Ctx, c: number, rIn: number, rOut: number, band: number, p: Palette) {
  const accent = alpha(p.outline, 0.55);

  switch (p.theme.ornament) {
    case 'grid': {
      ctx.save();
      ctx.globalAlpha = 0.55;
      // Radial ticks read as a grid wrapped around the circle.
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1, band * 0.035);
      for (let i = 0; i < 72; i++) {
        const a = (i / 72) * Math.PI * 2;
        const long = i % 6 === 0;
        const r0 = rOut - band * (long ? 0.34 : 0.16);
        ctx.beginPath();
        ctx.moveTo(c + Math.cos(a) * r0, c + Math.sin(a) * r0);
        ctx.lineTo(c + Math.cos(a) * rOut, c + Math.sin(a) * rOut);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'wave': {
      ctx.save();
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1, band * 0.05);
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        const steps = 240;
        for (let i = 0; i <= steps; i++) {
          const a = (i / steps) * Math.PI * 2;
          const r = rIn + band * (0.28 + k * 0.34) + Math.sin(a * 9 + k * 1.6) * band * 0.1;
          const x = c + Math.cos(a) * r;
          const y = c + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'bracket': {
      ctx.save();
      ctx.globalAlpha = 0.8;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(2, band * 0.09);
      // Four corner arcs — a terminal-style focus reticle.
      for (let i = 0; i < 4; i++) {
        const mid = -Math.PI / 4 + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(c, c, rIn + band * 0.5, mid - 0.26, mid + 0.26);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case 'palm':
    case 'sun':
    default:
      break;
  }
}

function drawPhotoDisc(ctx: Ctx, job: RenderJob, c: number, rPhoto: number, p: Palette) {
  const { photo } = job;

  ctx.save();
  ctx.beginPath();
  ctx.arc(c, c, rPhoto, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = p.light ? '#FFFFFF' : '#04351F';
  ctx.fillRect(c - rPhoto, c - rPhoto, rPhoto * 2, rPhoto * 2);

  drawCover(
    ctx,
    photo.bitmap as Drawable,
    c - rPhoto,
    c - rPhoto,
    rPhoto * 2,
    rPhoto * 2,
    photo.focal,
    {
      anchorX: 0.5,
      // Faces sit above centre in a disc; a hair of zoom hides soft edges.
      anchorY: 0.46,
      zoom: 1.04,
      // A profile picture is a headshot: if the subject only fills a small part
      // of a full-length photo, push in until the face actually reads at 48px.
      fitSubject: { target: 0.5, max: 2.2 },
      adjust: job.adjust,
    },
  );
  ctx.restore();
}

/** The constant part: wordmark, hashtag and side marks. */
function drawRingLockup(ctx: Ctx, c: number, rIn: number, rOut: number, S: number, p: Palette) {
  const band = rOut - rIn;
  const mid = rIn + band / 2;
  const ink = p.outline;

  // Bottom: the wordmark. Largest element in the ring, and the thing that must
  // survive being scaled to a 48px avatar.
  drawArcText(
    ctx,
    'HH GOA 2026',
    c,
    c,
    mid,
    Math.PI / 2,
    {
      font: FONT_DISPLAY,
      weight: 900,
      size: band * 0.52,
      tracking: band * 0.06,
      color: ink,
      align: 'center',
    },
    -1,
  );

  // Top: campaign hashtag, lighter weight so it never fights the wordmark.
  drawArcText(
    ctx,
    '#FRAMEINGOA',
    c,
    c,
    mid,
    -Math.PI / 2,
    {
      font: FONT_MONO,
      weight: 700,
      size: band * 0.3,
      tracking: band * 0.11,
      color: alpha(ink, 0.85),
      align: 'center',
    },
    1,
  );

  // Left and right: theme ornament marks separating the two arcs.
  const markR = band * 0.3;
  for (const angle of [0, Math.PI]) {
    const x = c + Math.cos(angle) * mid;
    const y = c + Math.sin(angle) * mid;

    switch (p.theme.ornament) {
      case 'palm':
        drawPalmGlyph(ctx, x, y, markR * 2.1, alpha(ink, 0.92), Math.max(1.6, S * 0.0035));
        break;
      case 'sun':
        drawSunGlyph(ctx, x, y + markR * 0.35, markR * 1.1, alpha(ink, 0.92));
        break;
      case 'wave':
        drawWaves(ctx, x - markR * 1.4, y - markR * 0.6, markR * 2.8, markR * 1.2, 3, alpha(ink, 0.9), markR * 0.32);
        break;
      default: {
        // Diamond cluster — neutral mark for grid/bracket themes.
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = alpha(ink, 0.92);
        ctx.fillRect(-markR * 0.42, -markR * 0.42, markR * 0.84, markR * 0.84);
        ctx.fillStyle = alpha(ink, 0.45);
        ctx.fillRect(-markR * 0.95, -markR * 0.14, markR * 0.28, markR * 0.28);
        ctx.fillRect(markR * 0.67, -markR * 0.14, markR * 0.28, markR * 0.28);
        ctx.restore();
      }
    }
  }

  // Frame code, tucked into the square corner. Cropped away on X, a nice
  // detail in the downloaded file.
  drawTracked(ctx, p.theme.code, S * 0.038, S * 0.062, {
    font: FONT_MONO,
    weight: 700,
    size: S * 0.019,
    tracking: S * 0.006,
    color: alpha(p.ink, 0.4),
  });
}
