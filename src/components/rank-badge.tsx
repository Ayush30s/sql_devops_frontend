"use client";

import Link from "next/link";
import { userRankFor, type RankTier } from "@/lib/ranks";
import { useArtStatus } from "@/lib/rank-motion";

/**
 * The rank in miniature, pinned to the top right of every page: the fighter's real image cropped to
 * the face, the tier and the level. Until the image file exists, the fighter's initials stand in —
 * text, not a drawn figure.
 */
export function RankBadge({ tiers, level, xpInto, xpForNext }: { tiers: RankTier[]; level: number; xpInto: number; xpForNext: number }) {
  const rank = userRankFor(tiers, level, xpInto, xpForNext);
  const art = useArtStatus(rank.image);
  const initials = rank.character
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2);

  return (
    <Link
      href="/progress"
      // below the mobile header bar, beside the page on desktop
      className="chrome rk-chip fixed top-14 right-3 z-40 md:top-4 md:right-4"
      data-tier={rank.key}
      data-art={art.status}
      aria-label={`Level ${level}, rank ${rank.rank}: ${rank.character}. Open your progress.`}
      style={{ "--power": rank.tier, "--rk-a": rank.colors.a, "--rk-b": rank.colors.b, "--rk-glow": rank.colors.glow } as React.CSSProperties}
    >
      <span className="rk-chip-face" aria-hidden="true">
        {art.status === "missing" ? <span className="rk-chip-initials">{initials}</span> : <img {...art.img} alt={rank.character} />}
      </span>
      <span className="hidden sm:block">
        <span className="rk-chip-title block">{rank.rank}</span>
        <span className="rk-chip-sub block">
          {rank.character} · LV {level}
        </span>
      </span>
      <span className="rk-chip-sub sm:hidden">LV {level}</span>
    </Link>
  );
}
