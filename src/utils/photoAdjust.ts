import type { PhotoAdjust } from '../types';
import { clamp } from './canvasRenderer';

/** Neutral framing: whatever the focal-point detection decided. */
export const NO_ADJUST: PhotoAdjust = { zoom: 1, x: 0, y: 0 };

/** Ranges the editor exposes. Tight on purpose — this is a framing control,
 *  not an image editor, and a crop that can be pushed to 6× is just a way to
 *  make your own card look broken. */
export const ADJUST_LIMITS = {
  zoom: { min: 1, max: 2.4, step: 0.02 },
  pan: { min: -1, max: 1, step: 0.02 },
} as const;

export function clampAdjust(a: PhotoAdjust): PhotoAdjust {
  return {
    zoom: clamp(a.zoom, ADJUST_LIMITS.zoom.min, ADJUST_LIMITS.zoom.max),
    x: clamp(a.x, ADJUST_LIMITS.pan.min, ADJUST_LIMITS.pan.max),
    y: clamp(a.y, ADJUST_LIMITS.pan.min, ADJUST_LIMITS.pan.max),
  };
}

export function isDefaultAdjust(a: PhotoAdjust): boolean {
  return a.zoom === NO_ADJUST.zoom && a.x === NO_ADJUST.x && a.y === NO_ADJUST.y;
}
