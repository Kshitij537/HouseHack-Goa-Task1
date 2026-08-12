export type Format = 'pfp' | 'card';

export interface VibeId {
  id: string;
}

export interface BuilderVibe {
  id: string;
  emoji: string;
  label: string;
  /** Keywords that make this vibe auto-select from a typed stack. */
  keywords: string[];
  /** Drives accent colours in both renderers. */
  accent: [string, string];
  /** Titles preferred when this vibe is explicitly chosen. */
  titleBias: string[];
}

export interface FrameTheme {
  id: string;
  name: string;
  code: string;
  /** Three-stop ramp driving the ring, the accents and the ornament. */
  ramp: [string, string, string];
  /** Whether the surrounding canvas is dark or light. */
  mode: 'dark' | 'light';
  /** Ornament routine used in the PFP ring and the card corners. */
  ornament: 'grid' | 'palm' | 'wave' | 'bracket' | 'sun';
  description: string;
  /** Card ground. */
  bg: string;
  /** Primary type colour, guaranteed to carry on `bg`. */
  ink: string;
  /** Credential panels — the block the builder ID and stamps sit on. */
  panel: string;
  /** Type colour used on `panel`. */
  panelInk: string;
  /** The one loud colour: title underline, stamps, verification marks. */
  accent: string;
}

/** Everything the renderers need. Deliberately free of React/DOM state. */
export interface IdentityInput {
  name: string;
  stack: string;
  role: string;
  vibeId: string;
  themeId: string;
  title: string;
  tagline: string;
  /** Credential serial, `HH26-XXXNNN`. Derived, stable, never a counter. */
  builderId: string;
  handle: string;
  location: string;
  github: string;
  linkedin: string;
}

/**
 * User framing applied on top of the detected focal point.
 *
 * Kept separate from `FocalPoint` so automatic detection stays intact and the
 * editor can always hand control back with a reset.
 */
export interface PhotoAdjust {
  /** Multiplier on the automatic crop scale. */
  zoom: number;
  /** Pan in destination widths/heights, -1..1. Positive moves the subject right/down. */
  x: number;
  y: number;
}

export interface FocalPoint {
  /** 0..1 relative coordinates of the region the crop should keep. */
  x: number;
  y: number;
  /** 0..1 radius of the interesting region, used to bias zoom. */
  r: number;
  source: 'face-api' | 'skin-heuristic' | 'saliency' | 'default';
}

export interface LoadedPhoto {
  bitmap: ImageBitmap | HTMLImageElement;
  width: number;
  height: number;
  focal: FocalPoint;
  /** Object URL for the on-screen preview; revoked on replace. */
  previewUrl: string;
}

export interface RenderJob {
  photo: LoadedPhoto;
  identity: IdentityInput;
  /** Framing set in the editor. Omitted means "use the detection as-is". */
  adjust?: PhotoAdjust;
  /** Export scale multiplier; 1 = design size. */
  scale?: number;
}
