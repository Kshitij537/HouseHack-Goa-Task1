import {
  CATEGORY_TAGLINES,
  COMBO_TITLES,
  FALLBACK_TITLES,
  TITLE_CATEGORIES,
} from '../data/builderTitles';
import { getVibe } from '../data/builderVibes';

export interface TitleResult {
  title: string;
  tagline: string;
  /** Category ids that drove the result, strongest first. Useful for debugging. */
  matched: string[];
}

/** FNV-1a — small, fast, and stable across runs so the same input always maps
 *  to the same title. Determinism matters: regenerating must not reshuffle. */
export function hashString(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function pick<T>(pool: T[], seed: number): T {
  return pool[seed % pool.length];
}

/**
 * Reduces free text to space-delimited alphanumeric tokens, padded with spaces
 * so ` ${kw} ` inclusion is an exact whole-token match. Keywords go through the
 * identical pass, which is what stops "go" matching "django" and lets entries
 * like "ci/cd", "node.js" and "front-end" match however the user typed them.
 */
export function normalizeStackText(input: string): string {
  const aliased = input
    .toLowerCase()
    .replace(/c\+\+/g, 'cpp')
    .replace(/\./g, ''); // node.js -> nodejs, a.i -> ai, .net -> net

  return ` ${aliased.replace(/[^a-z0-9]+/g, ' ').trim()} `;
}

/**
 * Normalised keyword tokens per category, deduped.
 *
 * The dedupe matters: several corpus entries collapse to the same token once
 * punctuation is stripped ("ai" and "a.i", "c++" and "cpp"). Counting those
 * twice inflates one category enough to suppress the combo titles, which is
 * exactly the interesting case.
 */
const CATEGORY_TOKENS: Array<{ id: string; weight: number; tokens: string[] }> = TITLE_CATEGORIES.map(
  (cat) => ({
    id: cat.id,
    weight: cat.weight,
    tokens: [...new Set(cat.keywords.map((kw) => normalizeStackText(kw).slice(1, -1)).filter(Boolean))],
  }),
);

function scoreCategories(text: string): Array<{ id: string; score: number }> {
  const scores: Array<{ id: string; score: number }> = [];

  for (const cat of CATEGORY_TOKENS) {
    let hits = 0;
    for (const token of cat.tokens) {
      if (text.includes(` ${token} `)) {
        // Longer, more specific keywords are stronger signals than 2-letter ones.
        hits += 1 + Math.min(token.length, 16) / 16;
      }
    }
    if (hits > 0) scores.push({ id: cat.id, score: hits * cat.weight });
  }

  return scores.sort((a, b) => b.score - a.score);
}

/**
 * Deterministic builder-title generator.
 *
 * Resolution order:
 *   1. Two strong disciplines -> a combo title ("THE FULL-STACK ALCHEMIST")
 *   2. One dominant discipline -> that category's pool
 *   3. Nothing recognised but a vibe was chosen -> the vibe's biased pool
 *   4. Nothing at all -> a general builder title
 *
 * The pool index is seeded from name+stack+role so two people with the same
 * stack still tend to get different titles, and the same person always gets
 * the same one back.
 */
export function generateBuilderTitle(
  name: string,
  stack: string,
  role: string,
  vibeId?: string,
  /** Bumped by "another title" to step through the pool without changing
   *  which pool was matched. Zero always returns the canonical title. */
  variant = 0,
): TitleResult {
  const text = normalizeStackText(`${stack} ${role}`);
  const seed =
    hashString(`${name.trim().toLowerCase()}::${stack.toLowerCase()}::${role.toLowerCase()}`) +
    variant;
  const scores = scoreCategories(text);

  // 1. Combo — both disciplines must be genuinely present, not a stray token.
  if (scores.length >= 2 && scores[1].score >= scores[0].score * 0.45) {
    const key = [scores[0].id, scores[1].id].sort().join('|');
    const combo = COMBO_TITLES[key];
    if (combo) {
      return {
        title: pick(combo, seed),
        tagline: CATEGORY_TAGLINES[scores[0].id] ?? CATEGORY_TAGLINES.default,
        matched: [scores[0].id, scores[1].id],
      };
    }
  }

  // 2. Single dominant discipline.
  if (scores.length > 0) {
    const top = TITLE_CATEGORIES.find((c) => c.id === scores[0].id)!;
    return {
      title: pick(top.titles, seed),
      tagline: CATEGORY_TAGLINES[top.id] ?? CATEGORY_TAGLINES.default,
      matched: scores.map((s) => s.id),
    };
  }

  // 3. Fall back to the chosen vibe's flavour.
  if (vibeId) {
    const vibe = getVibe(vibeId);
    if (vibe.titleBias.length) {
      return {
        title: pick(vibe.titleBias, seed),
        tagline: CATEGORY_TAGLINES.default,
        matched: [`vibe:${vibe.id}`],
      };
    }
  }

  // 4. General builder.
  return {
    title: pick(FALLBACK_TITLES, seed),
    tagline: CATEGORY_TAGLINES.default,
    matched: [],
  };
}

/**
 * Credential serial: `HH26-KSH729`.
 *
 * Derived from the identity itself rather than a counter, so it needs no
 * server, survives a reload, and reads as issued rather than random. The letter
 * block comes from the name so a builder recognises their own ID on sight; the
 * digits come from the hash so two people named Kshitij still differ.
 */
export function generateBuilderId(name: string, stack: string): string {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '');
  const block = (letters + 'HHG').slice(0, 3);
  const n = hashString(`hhgoa2026::${name.trim().toLowerCase()}::${stack.trim().toLowerCase()}`);
  return `HH26-${block}${String(n % 1000).padStart(3, '0')}`;
}

/**
 * Normalises "react, node,  ai" into "REACT • NODE • AI" for the card.
 *
 * A "+" only separates when it is spaced ("Full Stack + AI"), so "C++" and
 * "Node+Express" survive as written. Tokens with no letters or digits are
 * dropped — a stray separator should never become a chip.
 */
export function formatStack(stack: string, maxItems = 4): string {
  const split = (s: string) =>
    s
      .split(/[,|•·]+|\s+\+\s+|\s*\/\s*|\s{2,}/)
      .map((part) => part.trim())
      .filter((part) => /[a-z0-9]/i.test(part));

  const parts = split(stack);
  const list = parts.length > 1 ? parts : split(stack.replace(/\s+/g, '  '));

  return list.slice(0, maxItems).join(' • ').toUpperCase();
}
