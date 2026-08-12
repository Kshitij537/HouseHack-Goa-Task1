import type { LoadedPhoto } from '../types';
import { detectFocalPoint } from './focalPoint';

/** Longest edge kept after intake. Well above what either export needs, so
 *  quality is untouched while a 48MP phone photo stops costing seconds. */
const MAX_EDGE = 1800;
const MAX_FILE_BYTES = 30 * 1024 * 1024;

export const ACCEPT_ATTR = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.jpg,.jpeg,.png,.webp,.heic,.heif';

/** Error carrying a message that is safe to show a user verbatim. */
export class PhotoError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PhotoError';
  }
}

function isHeic(file: File): boolean {
  const type = file.type.toLowerCase();
  if (type.includes('heic') || type.includes('heif')) return true;
  return /\.(heic|heif)$/i.test(file.name);
}

function looksLikeImage(file: File): boolean {
  if (file.type.startsWith('image/')) return true;
  // iOS share sheets and some Android pickers hand over an empty MIME type.
  return /\.(jpe?g|png|webp|heic|heif|gif|bmp|avif)$/i.test(file.name);
}

/** HEIC decode, lazily loaded so the 400KB decoder never ships to the 95% of
 *  users who upload JPG/PNG. Safari decodes HEIC natively, so we try that first. */
async function heicToBlob(file: File): Promise<Blob> {
  const nativelyDecodable = await canDecodeNatively(file);
  if (nativelyDecodable) return file;

  try {
    const { default: heic2any } = await import('heic2any');
    const out = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
    return Array.isArray(out) ? out[0] : (out as Blob);
  } catch {
    throw new PhotoError(
      "That iPhone photo couldn't be converted. Try sharing it as JPG, or pick another photo.",
    );
  }
}

async function canDecodeNatively(blob: Blob): Promise<boolean> {
  try {
    const bitmap = await createImageBitmap(blob);
    bitmap.close?.();
    return true;
  } catch {
    return false;
  }
}

/** Decodes to a bitmap, honouring EXIF rotation so phone portraits stay upright. */
async function decode(blob: Blob): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(blob, { imageOrientation: 'from-image' });
  } catch {
    /* Older Safari lacks the options bag — retry bare, then fall back to <img>. */
  }

  try {
    return await createImageBitmap(blob);
  } catch {
    /* fall through */
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new PhotoError("Looks like that image couldn't be processed. Try another photo."));
    };
    img.src = url;
  });
}

/** Downscales to MAX_EDGE using successive halving, which avoids the aliasing
 *  a single large-ratio drawImage produces. */
function downscale(
  source: ImageBitmap | HTMLImageElement,
  width: number,
  height: number,
): HTMLCanvasElement | null {
  const longest = Math.max(width, height);
  if (longest <= MAX_EDGE) return null;

  let cw = width;
  let ch = height;
  let current: CanvasImageSource = source;
  let canvas: HTMLCanvasElement | null = null;

  do {
    // Never shrink by more than half in one step; big single-shot ratios alias.
    const step = Math.max(MAX_EDGE / Math.max(cw, ch), 0.5);
    const nw = Math.max(1, Math.round(cw * step));
    const nh = Math.max(1, Math.round(ch * step));

    const next = document.createElement('canvas');
    next.width = nw;
    next.height = nh;
    const ctx = next.getContext('2d');
    if (!ctx) return canvas;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, nw, nh);

    current = next;
    canvas = next;
    cw = nw;
    ch = nh;
  } while (Math.max(cw, ch) > MAX_EDGE);

  return canvas;
}

export interface LoadPhotoResult extends LoadedPhoto {}

/**
 * File -> render-ready photo. Validates, converts HEIC, decodes with EXIF
 * orientation, downscales, then detects a focal point. Everything happens in
 * the browser: the photo is never uploaded during generation.
 */
export async function loadPhoto(file: File): Promise<LoadPhotoResult> {
  if (!file) throw new PhotoError('No photo selected. Pick an image to get started.');

  if (!looksLikeImage(file)) {
    throw new PhotoError('That file type is not supported. Use a JPG, PNG, WEBP or iPhone HEIC photo.');
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new PhotoError('That photo is very large. Try one under 30MB.');
  }

  if (file.size === 0) {
    throw new PhotoError("That file looks empty. Try picking the photo again.");
  }

  const blob = isHeic(file) ? await heicToBlob(file) : file;

  const bitmap = await decode(blob);
  let width = bitmap.width;
  let height = bitmap.height;

  if (!width || !height) {
    throw new PhotoError("Looks like that image couldn't be processed. Try another photo.");
  }

  const scaled = downscale(bitmap, width, height);
  let drawable: ImageBitmap | HTMLImageElement | HTMLCanvasElement = bitmap;

  if (scaled) {
    if ('close' in bitmap) bitmap.close();
    drawable = scaled;
    width = scaled.width;
    height = scaled.height;
  }

  const focal = await detectFocalPoint(drawable as ImageBitmap);

  // A canvas is a valid CanvasImageSource; the type widens to keep callers simple.
  return {
    bitmap: drawable as ImageBitmap,
    width,
    height,
    focal,
    previewUrl: URL.createObjectURL(blob),
  };
}

export function releasePhoto(photo: LoadedPhoto | null) {
  if (!photo) return;
  URL.revokeObjectURL(photo.previewUrl);
  const b = photo.bitmap as unknown as { close?: () => void };
  b.close?.();
}
