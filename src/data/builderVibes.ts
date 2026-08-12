import type { BuilderVibe } from '../types';

/**
 * Optional personality layer. A vibe is never required — it is inferred from
 * the stack text when the user skips it, and it only biases colour + title.
 */
export const BUILDER_VIBES: BuilderVibe[] = [
  {
    id: 'hacker',
    emoji: '⚡',
    label: 'Hacker',
    keywords: ['hack', 'c++', 'rust', 'low level', 'systems', 'kernel', 'cli', 'terminal', 'linux'],
    accent: ['#FFB020', '#FF5A3C'],
    titleBias: ['THE MIDNIGHT HACKER', 'THE SHIP-FAST OPERATOR', 'THE TERMINAL NATIVE'],
  },
  {
    id: 'ai',
    emoji: '🧠',
    label: 'AI Builder',
    keywords: ['ai', 'ml', 'llm', 'gpt', 'model', 'pytorch', 'tensorflow', 'agents', 'rag', 'nlp', 'diffusion'],
    accent: ['#7B5CFF', '#2AD4FF'],
    titleBias: ['THE MODEL WHISPERER', 'THE AI ALCHEMIST', 'THE AGENT ARCHITECT'],
  },
  {
    id: 'creative',
    emoji: '🎨',
    label: 'Creative Builder',
    keywords: ['design', 'ui', 'ux', 'figma', 'motion', 'brand', 'creative', '3d', 'webgl', 'shader'],
    accent: ['#FF2E7E', '#FFB020'],
    titleBias: ['THE INTERFACE ALCHEMIST', 'THE PIXEL ARCHITECT', 'THE MOTION CRAFTSMAN'],
  },
  {
    id: 'product',
    emoji: '🚀',
    label: 'Product Builder',
    keywords: ['product', 'pm', 'founder', 'growth', 'startup', 'strategy', 'gtm'],
    accent: ['#FF5A3C', '#FF2E7E'],
    titleBias: ['THE PRODUCT HACKER', 'THE ZERO-TO-ONE OPERATOR', 'THE VISION SHIPPER'],
  },
  {
    id: 'security',
    emoji: '🔐',
    label: 'Security Builder',
    keywords: ['security', 'cyber', 'infosec', 'pentest', 'appsec', 'crypto', 'redteam', 'blue team'],
    accent: ['#00E5C0', '#2AD4FF'],
    titleBias: ['THE DIGITAL GUARDIAN', 'THE THREAT HUNTER', 'THE ZERO-TRUST ARCHITECT'],
  },
  {
    id: 'web',
    emoji: '🌐',
    label: 'Web Builder',
    keywords: ['web', 'react', 'next', 'vue', 'svelte', 'node', 'full stack', 'fullstack', 'typescript', 'javascript'],
    accent: ['#2AD4FF', '#00E5C0'],
    titleBias: ['THE FULL-STACK ARCHITECT', 'THE INTERFACE BUILDER', 'THE SYSTEM BUILDER'],
  },
];

export const DEFAULT_VIBE = 'web';

export function getVibe(id: string): BuilderVibe {
  return BUILDER_VIBES.find((v) => v.id === id) ?? BUILDER_VIBES[5];
}

/** Guesses a vibe from free-text stack input so the field can stay optional. */
export function inferVibe(stack: string, role: string): string {
  const haystack = `${stack} ${role}`.toLowerCase();
  let best = DEFAULT_VIBE;
  let bestScore = 0;

  for (const vibe of BUILDER_VIBES) {
    let score = 0;
    for (const kw of vibe.keywords) {
      if (haystack.includes(kw)) score += kw.length;
    }
    if (score > bestScore) {
      bestScore = score;
      best = vibe.id;
    }
  }
  return bestScore > 0 ? best : DEFAULT_VIBE;
}
