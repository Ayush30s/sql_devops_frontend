import Link from "next/link";
import type { LearnerAnalytics, Overview, ReviewItem } from "@/lib/types";
import { BarChart, DayGrid, Meter, StatCard } from "@/components/charts";
import { apiOrLogin } from "@/lib/api";
import { RankPanel } from "@/components/rank-panel";
import { xpForLevel } from "@/lib/levels";
import { userRankFor } from "@/lib/ranks";
import { rankTiers } from "@/lib/session";

interface ProgressPayload extends Overview {
  review: ReviewItem[];
  me: LearnerAnalytics;
  standing: { rank: number; of: number } | null;
}

export const metadata = { title: "Progress · DevOps SQL Academy" };

/** The learner's own analytics: how much, how well, where it's going, and what to do next. */
export default async function ProgressPage() {
  const [data, tiers] = await Promise.all([apiOrLogin<ProgressPayload>("/api/progress", "/progress"), rankTiers()]);
  const { me, standing } = data;
  const review = data.review.slice(0, 8);

  const last14 = me.days.slice(-14);
  const started = me.totals.attempts > 0;
  const trend = me.pace.last7 - (me.pace.last28 - me.pace.last7) / 3;

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Your progress</h1>
      <p className="mt-1.5 text-ink-soft">
        {started
          ? `${me.totals.completed} exercises solved over ${me.totals.activeDays} day${me.totals.activeDays === 1 ? "" : "s"} of practice.`
          : "Nothing here yet — solve an exercise and this page fills itself in."}
      </p>

      {tiers.length > 0 && <RankPanel rank={userRankFor(tiers, data.level, data.xpInto, data.xpForNext)} tiers={tiers} />}

      {/* ---- where you stand ---------------------------------------------------------------- */}
      <section className="mt-6">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Level" value={data.level} note={`${data.xpInto}/${data.xpForNext} XP to level ${data.level + 1}`} />
          <StatCard label="Total XP" value={data.xp} note={`level ${data.level} starts at ${xpForLevel(data.level)}`} />
          <StatCard
            label="Streak"
            value={data.streak.current === 0 ? "—" : `${data.streak.current}d`}
            note={`longest ${data.streak.longest} day${data.streak.longest === 1 ? "" : "s"}`}
            tone={data.streak.current >= 3 ? "ok" : undefined}
          />
          <StatCard
            label="Accuracy"
            value={me.totals.accuracy === null ? "—" : `${me.totals.accuracy}%`}
            note={`${me.totals.correct} of ${me.totals.attempts} attempts`}
            tone={me.totals.accuracy !== null && me.totals.accuracy >= 70 ? "ok" : me.totals.accuracy !== null && me.totals.accuracy < 40 ? "warn" : undefined}
          />
        </dl>
      </section>

      {/* ---- courses ------------------------------------------------------------------------ */}
      <section className="mt-8">
        <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Courses</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {me.courses.map((c) => {
            const course = data.courses.find((x) => x.slug === c.slug);
            const next = course?.topics.find((t) => t.slug === course.next?.topicSlug);
            return (
              <article key={c.slug} className="rounded-card border bg-surface p-4">
                <div className="flex items-baseline justify-between">
                  <h3 className="font-medium">{c.title}</h3>
                  <span className="text-sm text-ink-faint">{c.pct}%</span>
                </div>
                <Meter value={c.pct} label={`${c.pct}% of ${c.title} complete`} />
                <p className="mt-2 text-sm text-ink-soft">
                  {c.completed} of {c.exercises} exercises · {c.topicsCompleted} of {c.topics} topics
                </p>
                <p className="mt-1 text-xs text-ink-faint">
                  {c.accuracy !== null && `${c.accuracy}% of your ${c.title} attempts were right`}
                  {c.weeksLeft !== null && ` · about ${c.weeksLeft} week${c.weeksLeft === 1 ? "" : "s"} left at your pace`}
                </p>
                {next && (
                  <p className="mt-3 text-sm">
                    <Link href={`/learn/${c.slug}/${next.slug}`} className="text-accent underline">
                      {course?.next?.reason === "continue" ? "Continue" : "Start"}: {next.title}
                    </Link>
                  </p>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* ---- activity ----------------------------------------------------------------------- */}
      {started && (
        <section className="mt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Your practice</h2>
            <p className="text-xs text-ink-faint">
              {me.pace.last7} solved this week · {me.pace.perWeek}/week over the last month
              {me.pace.last28 > 0 && (trend > 0.5 ? " · picking up" : trend < -0.5 ? " · slowing down" : " · steady")}
            </p>
          </div>

          <div className="mt-3 rounded-card border bg-surface p-4">
            <BarChart
              days={last14.map((d) => d.day)}
              caption="Exercises solved and attempts made, last 14 days"
              series={[
                { label: "Solved", colour: "bg-ok", values: last14.map((d) => d.solved) },
                { label: "Attempts", colour: "bg-accent/50", values: last14.map((d) => d.attempts) },
              ]}
            />
          </div>

          <div className="mt-3 rounded-card border bg-surface p-4">
            <h3 className="text-xs tracking-wide text-ink-faint uppercase">Last 8 weeks</h3>
            <div className="mt-2 overflow-x-auto">
              <DayGrid days={me.days.map((d) => ({ day: d.day, count: d.solved }))} caption="Exercises solved per day over the last 8 weeks" />
            </div>
            <p className="mt-2 text-xs text-ink-faint">
              {me.totals.activeDays} active day{me.totals.activeDays === 1 ? "" : "s"}
              {me.pace.bestDay && me.pace.bestDay.solved > 0 && ` · best day ${me.pace.bestDay.day} with ${me.pace.bestDay.solved} solved`}
            </p>
          </div>
        </section>
      )}

      {/* ---- how you solve ------------------------------------------------------------------ */}
      {started && (
        <section className="mt-8">
          <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">How you solve</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              label="First try"
              value={me.totals.firstTryRate === null ? "—" : `${me.totals.firstTryRate}%`}
              note={`${me.totals.firstTry} solved with no hints`}
              tone={me.totals.firstTryRate !== null && me.totals.firstTryRate >= 50 ? "ok" : undefined}
            />
            <StatCard label="Hints used" value={me.totals.hintsUsed} note={`${me.totals.solutionsRevealed} solutions revealed`} />
            <StatCard label="Time spent" value={me.totals.minutes < 60 ? `${me.totals.minutes}m` : `${Math.floor(me.totals.minutes / 60)}h ${me.totals.minutes % 60}m`} note="on exercises" />
            <StatCard label="Per exercise" value={me.totals.minutesPerExercise === null ? "—" : `${me.totals.minutesPerExercise}m`} note="average" />
          </dl>
        </section>
      )}

      {/* ---- strong / weak ------------------------------------------------------------------ */}
      {data.courses.some((c) => c.strong.length || c.needsPractice.length) && (
        <section className="mt-8 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Strong topics</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {data.courses.flatMap((c) => c.topics.filter((t) => c.strong.includes(t.slug)).map((t) => ({ c, t }))).slice(0, 6).map(({ c, t }) => (
                <li key={t.slug}>
                  <Link href={`/learn/${c.slug}/${t.slug}`} className="hover:text-accent">
                    {t.title}
                  </Link>
                  {t.accuracy !== null && <span className="ml-1.5 text-xs text-ok">{t.accuracy}%</span>}
                </li>
              ))}
              {data.courses.every((c) => c.strong.length === 0) && <li className="text-ink-faint">Finish a topic cleanly and it shows up here.</li>}
            </ul>
          </div>
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Needs practice</h2>
            <ul className="mt-2 space-y-1 text-sm">
              {data.courses.flatMap((c) => c.topics.filter((t) => c.needsPractice.includes(t.slug)).map((t) => ({ c, t }))).slice(0, 6).map(({ c, t }) => (
                <li key={t.slug}>
                  <Link href={`/learn/${c.slug}/${t.slug}/practice`} className="hover:text-accent">
                    {t.title}
                  </Link>
                  {t.accuracy !== null && <span className="ml-1.5 text-xs text-warn">{t.accuracy}%</span>}
                </li>
              ))}
              {data.courses.every((c) => c.needsPractice.length === 0) && <li className="text-ink-faint">Nothing is dragging right now.</li>}
            </ul>
          </div>
        </section>
      )}

      {/* ---- review ------------------------------------------------------------------------- */}
      {review.length > 0 && (
        <section className="mt-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Worth another look</h2>
            <Link href="/review" className="text-sm text-accent underline">
              Open review
            </Link>
          </div>
          <ul className="mt-3 divide-y rounded-card border bg-surface text-sm">
            {review.map((item) => (
              <li key={item.exerciseSlug} className="flex items-center gap-3 px-4 py-2.5">
                <Link href={item.href} className="min-w-0 flex-1 hover:text-accent">
                  {item.title}
                  <span className="ml-2 text-xs text-ink-faint">{item.topicTitle}</span>
                </Link>
                <span className="shrink-0 text-xs text-ink-faint">
                  {item.reason === "unsolved" ? "unfinished" : item.reason === "struggled" ? `${item.attempts} attempts` : "solution shown"}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {standing && (
        <p className="mt-8 text-sm text-ink-soft">
          You are <strong className="text-ink">#{standing.rank}</strong> of {standing.of} by XP ·{" "}
          <Link href="/leaderboard" className="text-accent underline">
            see the leaderboard
          </Link>
        </p>
      )}

      {data.achievements.some((a) => a.earnedAt) && (
        <p className="mt-8 text-sm text-ink-soft">
          {data.achievements.filter((a) => a.earnedAt).length} of {data.achievements.length} badges earned ·{" "}
          <Link href="/achievements" className="text-accent underline">
            see them
          </Link>
        </p>
      )}
    </div>
  );
}
