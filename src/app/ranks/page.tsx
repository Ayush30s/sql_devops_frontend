import Link from "next/link";
import { levelFor, xpForLevel } from "@/lib/levels";
import { overview, rankLadder } from "@/lib/session";

export const metadata = { title: "Ranks · DevOps SQL Academy" };

/** "6%" rather than "6.0%", "0.6%" rather than "1%": precise where it matters, short where it doesn't. */
const percent = (part: number, whole: number) => `${whole ? Math.round((part / whole) * 1000) / 10 : 0}%`;
const number = (n: number) => n.toLocaleString("en");

/** Every rank on the ladder, lowest first: the fighter, what reaching them takes, and why they stand there. */
export default async function RanksPage() {
  const [{ tiers, totalXp }, { xp }] = await Promise.all([rankLadder(), overview()]);
  const { level } = levelFor(xp);
  const current = tiers.findLast((t) => t.minLevel <= level) ?? tiers[0];
  const next = tiers.find((t) => t.minLevel > level);

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Ranks</h1>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        Twelve fighters from Baki, weakest to strongest. Every exercise you solve earns XP, XP raises your level, and each fighter
        joins you at the level shown. The percentage is the share of all the XP in both courses ({number(totalXp)}) that the rank
        takes, with full XP per exercise: hints and revealed solutions earn less.
      </p>

      {current && (
        <p className="mt-4 rounded-card border bg-surface px-4 py-3 text-sm">
          You are <b>level {level}</b>, {current.rank.toLowerCase()}, with {number(xp)} XP ({percent(xp, totalXp)} of the course).{" "}
          {next ? (
            <>
              Next: <b>{next.character}</b> at level {next.minLevel}, {number(xpForLevel(next.minLevel) - xp)} XP to go.
            </>
          ) : (
            <b>No one stands higher.</b>
          )}{" "}
          <Link href="/progress" className="text-accent hover:underline">
            Your progress
          </Link>
        </p>
      )}

      <ol className="mt-8 space-y-6">
        {tiers.map((t) => {
          const need = xpForLevel(t.minLevel);
          const reached = xp >= need;
          const isCurrent = t.key === current?.key;
          return (
            <li key={t.key}>
              <article
                className="rk-poster"
                aria-labelledby={`rank-${t.key}`}
                data-current={isCurrent ? "" : undefined}
                style={{ "--rk-a": t.colorA, "--rk-b": t.colorB, "--rk-glow": t.glow } as React.CSSProperties}
              >
                <div className="rk-poster-copy">
                  <p className="rk-poster-kicker">
                    Rank {t.tier} of {tiers.length} · Level {t.minLevel}
                  </p>
                  <h2 id={`rank-${t.key}`} className="rk-poster-rank">
                    {t.rank}
                  </h2>
                  <p className="rk-poster-name">{t.character}</p>
                  <p className="rk-poster-epithet">{t.epithet}</p>
                  {t.about && (
                    <p className="rk-poster-about">
                      <span className="sr-only">Why this fighter: </span>
                      {t.about}
                    </p>
                  )}

                  <div className="rk-poster-need">
                    <p className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                      <span>{need === 0 ? "Where everyone starts" : `${number(need)} XP · ${percent(need, totalXp)} of the course`}</span>
                      <span className="rk-poster-status">{isCurrent ? "Your rank" : reached ? "Reached ✓" : `${number(need - xp)} XP to go`}</span>
                    </p>
                    <div className="rk-poster-bar" role="img" aria-label={reached ? `${t.rank} reached` : `${percent(xp, need)} of the way to ${t.rank}`}>
                      <span style={{ width: reached ? "100%" : `${(xp / need) * 100}%` }} />
                    </div>
                  </div>
                </div>
                {/* decorative: the fighter is named in the text beside it */}
                <img src={t.image} alt="" className="rk-poster-img" loading="lazy" decoding="async" />
              </article>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
