import type { FocalPoint } from '../types';
import { clamp } from './canvasRenderer';

/**
 * Where should the crop keep? Users upload landscape group shots, tall phone
 * portraits and off-centre selfies, and the brief says they must never be
 * asked to crop first — so the renderers get a focal point instead.
 *
 * Four tiers, most reliable first, each falling through when it has no
 * confident answer:
 *   1. Native FaceDetector, where the platform ships one
 *   2. Skin-tone centroid on a 64px thumbnail (offline, ~1ms)
 *   3. Detail-density centroid, for backlit/monochrome/obscured faces
 *   4. Aspect-aware rule of thirds — where a head sits in almost every photo
 */

/**
 * Where a head sits when we have no other evidence, by frame shape.
 *
 * This is not a rounding detail: a tall phone photo cropped to a wide panel
 * only shows ~a third of the source height, so being 8% off vertically puts
 * the face against the top edge. Tall frames get a higher anchor because
 * phone portraits are mostly torso and floor below the subject.
 */
function defaultFocal(width: number, height: number): FocalPoint {
  const ratio = height / Math.max(1, width);
  const y = ratio > 1.5 ? 0.28 : ratio > 1.15 ? 0.33 : ratio < 0.8 ? 0.42 : 0.38;
  return { x: 0.5, y, r: 0.3, source: 'default' };
}

interface FaceDetectorLike {
  detect(source: CanvasImageSource): Promise<Array<{ boundingBox: DOMRectReadOnly }>>;
}

export async function detectFocalPoint(
  source: CanvasImageSource & { width: number; height: number },
): Promise<FocalPoint> {
  const face = await tryFaceDetector(source);
  if (face) return face;

  try {
    const thumb = sample(source);
    if (thumb) {
      const skin = detectBySkinTone(thumb);
      if (skin) return skin;

      const salient = detectBySaliency(thumb);
      if (salient) return salient;
    }
  } catch {
    /* canvas may be tainted or unavailable — fall through */
  }

  return defaultFocal(source.width, source.height);
}

const N = 64;

/** One shared 64×64 read of the image; both heuristics work off it. */
function sample(source: CanvasImageSource & { width: number; height: number }): ImageData | null {
  const canvas = document.createElement('canvas');
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(source, 0, 0, N, N);
  return ctx.getImageData(0, 0, N, N);
}

async function tryFaceDetector(
  source: CanvasImageSource & { width: number; height: number },
): Promise<FocalPoint | null> {
  const Detector = (window as unknown as { FaceDetector?: new (o?: object) => FaceDetectorLike })
    .FaceDetector;
  if (!Detector) return null;

  try {
    const detector = new Detector({ fastMode: true, maxDetectedFaces: 5 });
    const faces = await detector.detect(source);
    if (!faces.length) return null;

    // Largest face wins — in a group shot that is almost always the uploader.
    const best = faces.reduce((a, b) =>
      a.boundingBox.width * a.boundingBox.height >= b.boundingBox.width * b.boundingBox.height ? a : b,
    );
    const box = best.boundingBox;

    return {
      x: clamp((box.x + box.width / 2) / source.width, 0, 1),
      // Bias slightly above centre so the chin/shoulders are not cropped tight.
      y: clamp((box.y + box.height * 0.45) / source.height, 0, 1),
      r: clamp(Math.max(box.width / source.width, box.height / source.height), 0.08, 1),
      source: 'face-api',
    };
  } catch {
    return null;
  }
}

/**
 * Skin-likelihood centroid. Uses the classic YCbCr skin range plus an RGB
 * sanity rule, which together cover a wide range of skin tones and reject most
 * wood/sand/orange backgrounds. Weighted toward the upper half of the frame
 * because faces sit above hands and arms.
 */
function detectBySkinTone(image: ImageData): FocalPoint | null {
  const { data } = image;

  let sumX = 0;
  let sumY = 0;
  let sumW = 0;
  let count = 0;
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
    const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;

    // Widened from the textbook window so deep skin tones in low light still
    // register; the RGB rule keeps sand, wood and orange walls out.
    const inYCbCr = cb >= 74 && cb <= 138 && cr >= 130 && cr <= 184 && y > 28;
    const inRGB = r > 45 && g > 22 && b > 10 && r > g && r > b && r - g > 9;
    if (!(inYCbCr && inRGB)) continue;

    const px = (i / 4) % N;
    const py = Math.floor(i / 4 / N);
    const u = px / (N - 1);
    const v = py / (N - 1);

    // Upper-middle pixels count for more; edges count for less.
    const weight = (1 - v * 0.55) * (1 - Math.abs(u - 0.5) * 0.5);

    sumX += u * weight;
    sumY += v * weight;
    sumW += weight;
    count++;

    if (u < minX) minX = u;
    if (u > maxX) maxX = u;
    if (v < minY) minY = v;
    if (v > maxY) maxY = v;
  }

  const coverage = count / (N * N);
  // Too little is noise; too much means the whole frame is skin-coloured
  // (a beach, a wall) and the centroid means nothing. The floor is low because
  // a head in a full-length shot is genuinely only ~1% of the pixels.
  if (coverage < 0.005 || coverage > 0.6 || sumW === 0) return null;

  const cx = sumX / sumW;
  const cy = sumY / sumW;
  const spread = Math.max(maxX - minX, maxY - minY);

  return {
    x: clamp(cx, 0.08, 0.92),
    // Pull up toward the head: the centroid includes neck and shoulders.
    y: clamp(cy - spread * 0.12, 0.08, 0.92),
    r: clamp(spread, 0.1, 1),
    source: 'skin-heuristic',
  };
}

/**
 * Detail-density centroid — the last evidence-based tier.
 *
 * Catches the cases skin tone cannot: heavy backlighting, sunglasses and
 * masks, monochrome photos, subjects in profile. A person against a plain
 * wall or a blurred background is by far the highest-contrast region, so the
 * gradient-magnitude centroid lands on them. Deliberately weak on busy
 * backgrounds, which is why it only runs after skin detection declines.
 */
function detectBySaliency(image: ImageData): FocalPoint | null {
  const { data } = image;
  const lum = new Float32Array(N * N);
  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  }

  let sumX = 0;
  let sumY = 0;
  let sumW = 0;

  for (let y = 1; y < N - 1; y++) {
    for (let x = 1; x < N - 1; x++) {
      const i = y * N + x;
      const gx = Math.abs(lum[i + 1] - lum[i - 1]);
      const gy = Math.abs(lum[i + N] - lum[i - N]);
      let e = gx + gy;
      if (e < 18) continue; // ignore sensor noise and gentle gradients

      const u = x / (N - 1);
      const v = y / (N - 1);
      // Subjects are centred horizontally and sit above the midline.
      e *= (1 - Math.abs(u - 0.5) * 0.8) * (1 - v * 0.4);

      sumX += u * e;
      sumY += v * e;
      sumW += e;
    }
  }

  if (sumW < 400) return null;

  return {
    x: clamp(sumX / sumW, 0.12, 0.88),
    y: clamp(sumY / sumW - 0.06, 0.1, 0.9),
    r: 0.34,
    source: 'saliency',
  };
}
