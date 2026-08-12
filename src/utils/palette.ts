import { getTheme } from '../data/frameThemes';
import { getVibe } from '../data/builderVibes';
import type { FrameTheme } from '../types';
import { alpha } from './canvasRenderer';

/** The one black every outline on the card is drawn in. */
export const OUTLINE = '#111111';

export interface Palette {
  theme: FrameTheme;
  /** Card ground and the deeper ground behind the PFP square. */
  bg: string;
  bgDeep: string;
  /** Primary and secondary type colours, both carried by `bg`. */
  ink: string;
  sub: string;
  /** Credential panel ground and the type colour that sits on it. */
  panel: string;
  panelInk: string;
  /** Hairlines and panel borders. */
  line: string;
  lineSoft: string;
  /** Heavy printed outline — the black keyline the whole system is built on. */
  outline: string;
  /** Theme ramp plus the chosen vibe's two accents. */
  ramp: [string, string, string];
  accent: string;
  accentA: string;
  accentB: string;
  light: boolean;
}

/**
 * Resolves theme + vibe into one colour set both renderers consume, so a new
 * theme or vibe never requires touching drawing code.
 */
export function buildPalette(themeId: string, vibeId: string): Palette {
  const theme = getTheme(themeId);
  const vibe = getVibe(vibeId);
  const light = theme.mode === 'light';

  return {
    theme,
    bg: theme.bg,
    // Slightly deeper than the ground so the PFP square reads behind the ring.
    bgDeep: light ? '#F2E7C8' : '#04351F',
    ink: theme.ink,
    sub: alpha(theme.ink, 0.72),
    panel: theme.panel,
    panelInk: theme.panelInk,
    line: alpha(theme.ink, 0.28),
    lineSoft: alpha(theme.ink, 0.12),
    outline: OUTLINE,
    ramp: theme.ramp,
    accent: theme.accent,
    // The vibe accents stay unblended: the vibe owns small marks outright and
    // the theme owns everything large, so the two can never muddy each other.
    accentA: vibe.accent[0],
    accentB: vibe.accent[1],
    light,
  };
}
