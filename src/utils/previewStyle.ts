import type { CSSProperties } from 'react';
import type { LoadedPhoto, PhotoAdjust } from '../types';
import { subjectZoom } from './canvasRenderer';

/**
 * CSS mirror of the canvas crop.
 *
 * The DOM previews (upload thumbnail, reveal disc) show the same photo the
 * renderer will use, so they have to apply the same focal point, the same
 * pull-in on small subjects and the same manual framing — otherwise the reveal
 * shows a distant figure and the finished PFP shows a close-up, which reads as
 * a bug.
 */
export function focalPhotoStyle(
  photo: LoadedPhoto,
  target = 0.5,
  max = 2.2,
  adjust?: PhotoAdjust,
): CSSProperties {
  const zoom = subjectZoom(photo.focal, target, max) * (adjust?.zoom ?? 1);

  // `object-position` counts from the same 0..1 axis the canvas pans along, so
  // a pan of +0.5 window-widths lands at the same place in both.
  const x = (photo.focal.x + (adjust?.x ?? 0) * 0.25) * 100;
  const y = (photo.focal.y + (adjust?.y ?? 0) * 0.25) * 100;

  return {
    objectFit: 'cover',
    objectPosition: `${clampPct(x)}% ${clampPct(y)}%`,
    transform: zoom > 1.01 ? `scale(${zoom.toFixed(3)})` : undefined,
    transformOrigin: `${clampPct(x)}% ${clampPct(y)}%`,
  };
}

function clampPct(v: number): number {
  return Math.max(0, Math.min(100, Number(v.toFixed(2))));
}
