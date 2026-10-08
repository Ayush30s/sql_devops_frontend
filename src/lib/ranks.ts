import type { RankTier } from "@/lib/types";

/**
 * The rank system's presentation: which tier a level reaches, and everything the badge renders.
 *
 * The ladder itself — ranks, fighters, images, colours — lives in the database (`rank_tiers`) and
 * arrives through GET /api/ranks, lowest tier first. These helpers take it as an argument, so the UI
 * renders whatever the table says.
 */

export type { RankTier };

/** The whole backend contract. Everything else — rank, fighter, image, colour — is derived here. */
export interface RankPayload {
  level: number;
  /** 0–100 towards the next level. */
  progress: number;
  /** Accepted for convenience but not trusted: the rank always follows from `level`. */
  rank?: string;
}

/** Everything the badge renders. */
export interface UserRank {
  tier: number;
  key: string;
  rank: string;
  character: string;
  epithet: string;
  level: number;
  progress: number;
  next: { rank: string; character: string; level: number } | null;
  image: string;
  colors: { a: string; b: string; glow: string };
  /** 0–3, a coarse bucket of `tier` for the effects that are simply on or off. */
  intensity: 0 | 1 | 2 | 3;
}

export function tierForLevel(tiers: RankTier[], level: number): RankTier {
  let current = tiers[0];
  for (const t of tiers) if (t.minLevel <= level) current = t;
  return current;
}

export function presentRank(tiers: RankTier[], { level, progress }: RankPayload): UserRank {
  const t = tierForLevel(tiers, level);
  const n = tiers[tiers.indexOf(t) + 1] ?? null;
  return {
    tier: t.tier,
    key: t.key,
    rank: t.rank,
    character: t.character,
    epithet: t.epithet,
    level,
    progress: Math.max(0, Math.min(100, Math.round(progress))),
    next: n && { rank: n.rank, character: n.character, level: n.minLevel },
    image: t.image,
    colors: { a: t.colorA, b: t.colorB, glow: t.glow },
    intensity: Math.min(3, Math.floor(((t.tier - 1) * 4) / tiers.length)) as UserRank["intensity"],
  };
}

/** This app knows XP rather than a percentage; the conversion is the only extra step. */
export function userRankFor(tiers: RankTier[], level: number, xpInto: number, xpForNext: number): UserRank {
  return presentRank(tiers, { level, progress: xpForNext > 0 ? (xpInto / xpForNext) * 100 : 100 });
}
