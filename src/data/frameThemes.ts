import type { FrameTheme } from '../types';

/**
 * The card family.
 *
 * A theme changes ground, ink and ornament — never the structure. The HH GOA
 * 2026 wordmark, the builder ID block, the verification stamp and the
 * #FrameInGoa signature sit in the same place on all five, so a wall of these
 * reads as one credential issued in five plates rather than five templates.
 *
 * Every colour here comes from the poster palette: green, cream, yellow, pink,
 * black, olive. Nothing else is allowed in.
 */
export const FRAME_THEMES: FrameTheme[] = [
  {
    id: 'goa-editorial',
    code: 'PLATE 01',
    name: 'Goa Editorial',
    description: 'Cream stock, green type, yellow frame, pink marks.',
    mode: 'light',
    ornament: 'palm',
    bg: '#FFF9E8',
    ink: '#08713F',
    panel: '#FFD900',
    panelInk: '#111111',
    accent: '#FF007A',
    ramp: ['#FFD900', '#FF007A', '#08713F'],
  },
  {
    id: 'builder-passport',
    code: 'PLATE 02',
    name: 'Builder Passport',
    description: 'Dark green credential with cream identity panels.',
    mode: 'dark',
    ornament: 'bracket',
    bg: '#005C35',
    ink: '#FFF9E8',
    panel: '#FFF9E8',
    panelInk: '#005C35',
    accent: '#FFD900',
    ramp: ['#FFD900', '#A8C94A', '#FF007A'],
  },
  {
    id: 'coastal-terminal',
    code: 'PLATE 03',
    name: 'Coastal Terminal',
    description: 'Deep green, grid lines, technical metadata.',
    mode: 'dark',
    ornament: 'wave',
    bg: '#08713F',
    ink: '#FFF9E8',
    panel: '#04351F',
    panelInk: '#A8C94A',
    accent: '#A8C94A',
    ramp: ['#A8C94A', '#FFD900', '#FF007A'],
  },
  {
    id: 'tropical-archive',
    code: 'PLATE 04',
    name: 'Tropical Archive',
    description: 'Paper stock, botanical marks, vintage stamp.',
    mode: 'light',
    ornament: 'sun',
    bg: '#FFF9E8',
    ink: '#111111',
    panel: '#A8C94A',
    panelInk: '#04351F',
    accent: '#08713F',
    ramp: ['#08713F', '#A8C94A', '#FF007A'],
  },
  {
    id: 'night-builder',
    code: 'PLATE 05',
    name: 'Night Builder',
    description: 'Near-black green, yellow type, pink highlights.',
    mode: 'dark',
    ornament: 'grid',
    bg: '#04351F',
    ink: '#FFD900',
    panel: '#08713F',
    panelInk: '#FFF9E8',
    accent: '#FF007A',
    ramp: ['#FFD900', '#FF007A', '#A8C94A'],
  },
];

export const DEFAULT_THEME = 'goa-editorial';

export function getTheme(id: string): FrameTheme {
  return FRAME_THEMES.find((t) => t.id === id) ?? FRAME_THEMES[0];
}
