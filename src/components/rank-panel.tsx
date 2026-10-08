"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { RankTier, UserRank } from "@/lib/ranks";
import { useArtStatus, useParallax, usePageVisibility } from "@/lib/rank-motion";

/**
 * The fighter-rank presentation: an angular, metal-framed panel with the tier's fighter — the real
 * character image you supply — breaking out of its upper-right corner. Everything scales with `--power` (the tier, 1–12): the fighter
 * grows and rises higher, the aura deepens, sparks multiply and the idle quickens.
 *
 * On load:  panel → energy → the image appears, rises, overshoots, settles → name → rank → flash → idle
 * Rank-up:  old fighter dissolves → energy burst → new fighter bursts out of a flash → name → rank → celebration
 *
 * Every effect — glow, rim light, aura, sweep, parallax, idle — is applied to that <img>; nothing is
 * drawn in its place. A missing file shows a neutral card naming the file to add, never a stand-in.
 *
 * Layers stay separate elements (parallax → entrance → idle), so no two animations ever fight over
 * one `transform`. Motion is transform/opacity, pauses in background tabs, and is removed entirely
 * under prefers-reduced-motion.
 */
export function RankPanel({ rank, tiers }: { rank: UserRank; tiers: RankTier[] }) {
  const root = useRef<HTMLElement>(null);
  useParallax(root);
  const visible = usePageVisibility();
  const art = useArtStatus(rank.image);
  const previous = useRankUp(rank.key, tiers);

  const sparks = 4 + rank.tier * 2;

  return (
    <section
      ref={root}
      className={`rk ${previous ? "is-rankup" : ""}`}
      data-tier={rank.key}
      data-intensity={rank.intensity}
      data-paused={visible ? undefined : ""}
      data-art={art.status}
      aria-label={`Level ${rank.level}, rank ${rank.rank}: ${rank.character}. ${rank.progress}% to the next level.`}
      style={
        {
          "--power": rank.tier,
          "--rk-a": rank.colors.a,
          "--rk-b": rank.colors.b,
          "--rk-glow": rank.colors.glow,
          // the sweep mask and the depth layer reuse the image, so only once it really loaded
          "--rk-img": art.status === "ready" ? `url("${rank.image}")` : "none",
        } as React.CSSProperties
      }
    >
      <div className="rk-tilt">
        <div className="rk-border" aria-hidden="true" />
        <div className="rk-frame">
          <div className="rk-bg" aria-hidden="true" />
          <div className="rk-smoke" aria-hidden="true" />
          <div className="rk-rays" aria-hidden="true" />
          <div className="rk-streaks" aria-hidden="true" />
          <div className="rk-ghost" aria-hidden="true" />
          <div className="rk-energy" aria-hidden="true" />
          <div className="rk-scan" aria-hidden="true" />
          <div className="rk-flash" aria-hidden="true" />

          <div className="rk-copy">
            <p className="rk-kicker">
              <span className="rk-level">LEVEL {String(rank.level).padStart(2, "0")}</span>
              <span>
                Fighter {rank.tier}/{tiers.length}
              </span>
            </p>
            <h2 className="rk-title" data-text={rank.rank}>
              {rank.rank}
            </h2>
            <p className="rk-name" data-text={rank.character}>
              {rank.character}
            </p>
            <p className="rk-epithet">{rank.epithet}</p>

            <div className="rk-meter" role="img" aria-label={`${rank.progress}% to level ${rank.level + 1}`}>
              <span className="rk-meter-fill" style={{ transform: `scaleX(${rank.progress / 100})` }} />
              <span className="rk-meter-ticks" aria-hidden="true" />
            </div>
            <p className="rk-next">
              <span>{rank.progress}% to level {rank.level + 1}</span>
              {rank.next ? (
                <span>
                  Next → <b>{rank.next.rank}</b> · {rank.next.character} at level {rank.next.level}
                </span>
              ) : (
                <span>
                  <b>Summit reached</b> — no one stands higher
                </span>
              )}
            </p>
            <Link href="/progress" className="rk-link">
              Full record
            </Link>
          </div>
        </div>

        {/* decorative to screen readers: the section's label already names the fighter */}
        <div className="rk-hero" aria-hidden="true">
          {previous && <OutgoingFighter tier={previous} />}
          {art.status === "missing" ? (
            <MissingArt rank={rank} />
          ) : (
            <div className="rk-hero-reveal">
              <div className="rk-hero-idle">
                <span className="rk-aura" />
                <img {...art.img} className="rk-character" alt={rank.character} decoding="async" />
                <span className="rk-sweep" />
              </div>
            </div>
          )}
        </div>

        <div className="rk-sparks" aria-hidden="true">
          {Array.from({ length: sparks }, (_, i) => (
            <span key={i} style={spark(i)} />
          ))}
        </div>
      </div>

      {previous && (
        <div className="rk-veil" aria-hidden="true">
          <span className="rk-veil-flash" />
          <span className="rk-veil-burst" />
        </div>
      )}
      {previous && (
        <p className="sr-only" role="status">
          Rank up: {previous.rank} to {rank.rank}. {rank.character} unlocked.
        </p>
      )}
    </section>
  );
}

/** The fighter being replaced, dissolving away at the start of a rank-up — if their image exists. */
function OutgoingFighter({ tier }: { tier: RankTier }) {
  const art = useArtStatus(tier.image);
  if (art.status === "missing") return null;
  return <img {...art.img} className="rk-outgoing" alt={tier.character} style={{ "--rk-old-glow": tier.glow } as React.CSSProperties} />;
}

/**
 * Shown where the fighter stands when their image has not been added: a plain development card that
 * names the file to supply. Deliberately not a figure of any kind.
 */
function MissingArt({ rank }: { rank: UserRank }) {
  return (
    <div className="rk-missing">
      <span className="rk-missing-tag">Image required</span>
      <span className="rk-missing-name">{rank.character}</span>
      {process.env.NODE_ENV !== "production" && (
        <code className="rk-missing-path">frontend/public{rank.image}</code>
      )}
    </div>
  );
}

/** Spread the sparks deterministically, so the server and the browser draw the same layout. */
function spark(i: number): React.CSSProperties {
  const x = (i * 37) % 100;
  const delay = ((i * 53) % 70) / 10;
  const dur = 5 + ((i * 29) % 40) / 10;
  const size = 2 + ((i * 7) % 3);
  return { "--x": `${x}%`, "--d": `-${delay}s`, "--t": `${dur}s`, "--s": `${size}px` } as React.CSSProperties;
}

/**
 * The tier the learner held when they last saw this panel, if it was lower than the one they hold
 * now — and only for the length of the ceremony. Ranks are earned on practice pages, so the
 * comparison is against the last rank *shown*, remembered per browser.
 */
function useRankUp(key: string, tiers: RankTier[]) {
  const [from, setFrom] = useState<RankTier | null>(null);
  useEffect(() => {
    let seen: string | null = null;
    try {
      seen = localStorage.getItem("dsa:rank-seen");
      localStorage.setItem("dsa:rank-seen", key);
    } catch {
      return; // storage blocked: skip the ceremony, nothing else depends on it
    }
    const before = tiers.find((t) => t.key === seen);
    const now = tiers.find((t) => t.key === key);
    if (!before || !now || before.tier >= now.tier) return;
    setFrom(before);
    const t = setTimeout(() => setFrom(null), 3800);
    return () => clearTimeout(t);
    // keyed on the rank alone: a re-fetched tier list must not cut a running ceremony short
  }, [key]);
  return from;
}
