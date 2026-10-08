import Link from "next/link";
import type { Analytics, CourseCompletion, TopicCompletion } from "@/lib/types";
import { api } from "@/lib/api";
import { BarChart, Meter, StatCard } from "@/components/charts";

export const metadata = { title: "Analytics · Admin" };

/** Four questions, in order: who is here, what are they doing, how far do they get, what do they think. */
export default async function AdminAnalyticsPage() {
  const a = await api<Analytics>("/api/admin/analytics");
  const last14 = a.activity.slice(-14);

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Analytics</h1>
      <p className="mt-1 text-sm text-ink-soft">
        A learner is <em>active</em> on a day when they actually did something — an attempt, a query, a lab command or time on a
        topic. Days are UTC. Generated {new Date(a.generatedAt).toUTCString()}.
      </p>

      {/* ---- 1. who is here ------------------------------------------------------------------ */}
      <Section title="Who is here">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard label="Learners" value={a.learners.total} note={`${a.learners.admins} admin${a.learners.admins === 1 ? "" : "s"}`} />
          <StatCard label="Active today" value={a.active.today} note={`${a.active.last7} in the last 7 days`} />
          <StatCard label="Active, 30 days" value={a.active.last30} note={`${pct(a.active.last30, a.learners.total)} of all learners`} />
          <StatCard label="New this week" value={a.learners.new7} note={`${a.learners.new30} in the last 30 days`} />
        </dl>

        <div className="mt-3 rounded-card border bg-surface p-4">
          <BarChart
            days={last14.map((d) => d.day)}
            caption="Active learners, new signups and attempts over the last 14 days"
            series={[
              { label: "Active learners", colour: "bg-accent", values: last14.map((d) => d.activeUsers) },
              { label: "New signups", colour: "bg-ok", values: last14.map((d) => d.signups) },
              { label: "Attempts", colour: "bg-border-strong", values: last14.map((d) => d.attempts), ownScale: true },
            ]}
          />
        </div>
      </Section>

      {/* ---- 2. what are they doing ----------------------------------------------------------- */}
      <Section title="What they are doing">
        <div className="grid gap-6 md:grid-cols-2">
          <dl className="divide-y rounded-card border bg-surface text-sm">
            <Row label="Exercise attempts" value={a.work.attempts} note={a.work.successRate === null ? "" : `${a.work.successRate}% correct`} />
            <Row label="Exercises completed" value={a.work.exercisesCompleted} />
            <Row label="Topics completed" value={a.work.topicsCompleted} note={`${a.work.lessonsRead} lessons marked read`} />
            <Row label="XP awarded" value={a.work.xpAwarded} />
            <Row label="Hints used" value={a.work.hintsUsed} note={`${a.work.solutionsRevealed} solution${a.work.solutionsRevealed === 1 ? "" : "s"} revealed`} />
          </dl>

          <dl className="divide-y rounded-card border bg-surface text-sm">
            <Row label="SQL queries run" value={a.practice.queries} note={`${pct(a.practice.queryErrors, a.practice.queries)} errored · ${a.practice.avgQueryMs} ms average`} />
            <Row label="Lab commands run" value={a.practice.labCommands} />
            <Row label="Open lab machines" value={a.practice.openLabs} />
            <Row label="Learners on a streak" value={a.streaks.active} note={`${a.streaks.atLeast3} at 3+ days, ${a.streaks.atLeast7} at 7+`} />
            <Row label="Longest streak" value={`${a.streaks.longest} days`} />
          </dl>
        </div>
      </Section>

      {/* ---- 3. how far do they get ------------------------------------------------------------ */}
      <Section title="How far they get">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-card border bg-surface p-4">
            <h3 className="text-sm font-medium">From signup to a finished topic</h3>
            <ul className="mt-3 space-y-2.5">
              {a.funnel.map((step) => (
                <li key={step.label}>
                  <div className="flex items-baseline justify-between text-sm">
                    <span>{step.label}</span>
                    <span className="text-ink-faint">
                      {step.count} · {pct(step.count, a.funnel[0].count)}
                    </span>
                  </div>
                  <Meter value={a.funnel[0].count ? (step.count / a.funnel[0].count) * 100 : 0} label={`${step.label}: ${step.count}`} />
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            {a.courses.map((c) => (
              <CourseCard key={c.slug} course={c} />
            ))}
          </div>
        </div>

        <details className="mt-3 rounded-card border bg-surface">
          <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium">
            Completion by topic
            <span className="ml-2 font-normal text-ink-faint">
              {a.topicCompletion.filter((t) => t.completed > 0).length} of {a.topicCompletion.length} topics finished by at least one learner — open for the full list
            </span>
          </summary>
          <div className="border-t px-4 py-3">
            {a.courses.map((course) => (
              <TopicList
                key={course.slug}
                title={course.title}
                totalLearners={a.learners.total}
                topics={a.topicCompletion.filter((t) => t.courseSlug === course.slug)}
              />
            ))}
          </div>
        </details>
      </Section>

      {/* ---- 4. what do they think -------------------------------------------------------------- */}
      <Section title="What they think">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <StatCard label="Likes" value={a.feedback.likes} note="across all topics" />
          <StatCard label="Reviews" value={a.feedback.reviews} note="written by learners" />
          <StatCard
            label="Average rating"
            value={a.feedback.averageRating === null ? "—" : `${a.feedback.averageRating.toFixed(1)}★`}
            note="out of 5"
            tone={a.feedback.averageRating !== null && a.feedback.averageRating < 3 ? "warn" : undefined}
          />
        </dl>

        <div className="mt-3 grid gap-6 md:grid-cols-2">
          <TopicRanking title="Most liked" empty="No likes yet." rows={a.feedback.topLiked.map((t) => ({ ...t, right: `♥ ${t.likes}` }))} />
          <TopicRanking
            title="Lowest rated"
            empty="No ratings yet."
            rows={a.feedback.lowestRated.map((t) => ({ ...t, right: `${t.rating.toFixed(1)}★ (${t.reviews})`, warn: t.rating < 3 }))}
          />
        </div>

        <h3 className="mt-6 text-sm font-medium">Recent reviews</h3>
        <ul className="mt-2 divide-y rounded-card border bg-surface text-sm">
          {a.feedback.recent.length === 0 && <li className="px-4 py-3 text-ink-faint">Nothing yet.</li>}
          {a.feedback.recent.map((r) => (
            <li key={r.id} className="px-4 py-3">
              <div className="flex flex-wrap items-baseline gap-x-2 text-xs text-ink-faint">
                <span className="font-medium text-ink">{r.author}</span>
                <span>on</span>
                <Link href={`/learn/${r.courseSlug}/${r.topicSlug}#reviews`} className="hover:text-accent">
                  {r.topic}
                </Link>
                {r.rating !== null && <span className="text-warn">{"★".repeat(r.rating)}</span>}
                <time className="ml-auto" dateTime={r.createdAt}>
                  {r.createdAt.slice(0, 10)}
                </time>
              </div>
              <p className="mt-1 text-ink-soft">{r.body}</p>
            </li>
          ))}
        </ul>
      </Section>
    </div>
  );
}

const pct = (n: number, total: number) => (total ? `${Math.round((n / total) * 100)}%` : "—");

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 text-sm font-semibold tracking-wide text-ink-faint uppercase">{title}</h2>
      {children}
    </section>
  );
}

function Row({ label, value, note }: { label: string; value: number | string; note?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 px-4 py-2">
      <dt className="min-w-0">
        {label}
        {note && <span className="block text-xs text-ink-faint">{note}</span>}
      </dt>
      <dd className="shrink-0 font-medium">{typeof value === "number" ? value.toLocaleString("en-US") : value}</dd>
    </div>
  );
}

/** Average completion plus the spread of learners across one course. */
function CourseCard({ course }: { course: CourseCompletion }) {
  // A sequential ramp: further along the course is a stronger colour, not a better one.
  const shades = ["bg-border-strong", "bg-accent/35", "bg-accent/65", "bg-accent", "bg-ok"];
  const inBuckets = course.buckets.reduce((n, b) => n + b.count, 0);

  return (
    <article className="rounded-card border bg-surface p-4">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-medium">{course.title}</h3>
        <span className="text-xs text-ink-faint">
          {course.learners} learner{course.learners === 1 ? "" : "s"} · {course.exercises} exercises
        </span>
      </div>

      <p className="mt-2 flex items-baseline gap-2">
        <span className="text-xl font-semibold">{course.avgExercisePct.toFixed(1)}%</span>
        <span className="text-sm text-ink-soft">of the course, on average</span>
      </p>
      <Meter value={course.avgExercisePct} label={`${course.avgExercisePct.toFixed(1)}% of ${course.title} completed on average`} />
      <p className="mt-1 text-xs text-ink-faint">
        {course.avgTopicPct.toFixed(1)}% of topics · {course.exercisesCompleted.toLocaleString("en-US")} exercises and {course.topicsCompleted} topic
        {course.topicsCompleted === 1 ? "" : "s"} completed in total
        {course.finished > 0 && ` · ${course.finished} finished it all`}
      </p>

      {inBuckets > 0 && (
        <>
          <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={course.buckets.map((b) => `${b.label}: ${b.count}`).join(", ")}>
            {course.buckets.map((b, i) => (
              <div key={b.label} className={shades[i]} style={{ width: `${(b.count / inBuckets) * 100}%` }} title={`${b.label}: ${b.count}`} />
            ))}
          </div>
          <ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-ink-faint">
            {course.buckets.map((b, i) => (
              <li key={b.label}>
                <span className={`mr-1 inline-block h-2 w-2 rounded-sm align-middle ${shades[i]}`} aria-hidden="true" />
                {b.label}: {b.count}
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  );
}

function TopicRanking({ title, rows, empty }: { title: string; empty: string; rows: { slug: string; courseSlug: string; title: string; right: string; warn?: boolean }[] }) {
  return (
    <div>
      <h3 className="text-sm font-medium">{title}</h3>
      <ul className="mt-2 divide-y rounded-card border bg-surface text-sm">
        {rows.length === 0 && <li className="px-3 py-2 text-ink-faint">{empty}</li>}
        {rows.map((t) => (
          <li key={t.slug} className="flex items-center justify-between px-3 py-2">
            <Link href={`/learn/${t.courseSlug}/${t.slug}`} className="min-w-0 flex-1 truncate hover:text-accent">
              {t.title}
            </Link>
            <span className={`ml-2 shrink-0 ${t.warn ? "text-bad" : "text-ink-faint"}`}>{t.right}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Every topic of one course as a bar: how many learners have finished it. */
function TopicList({ title, topics, totalLearners }: { title: string; topics: TopicCompletion[]; totalLearners: number }) {
  const modules = topics.reduce<Map<string, TopicCompletion[]>>((map, t) => {
    (map.get(t.moduleTitle) ?? map.set(t.moduleTitle, []).get(t.moduleTitle)!).push(t);
    return map;
  }, new Map());

  return (
    <div className="mt-4 first:mt-0">
      <h4 className="text-sm font-medium">
        {title}
        <span className="ml-2 text-xs font-normal text-ink-faint">
          {topics.filter((t) => t.completed > 0).length}/{topics.length} topics
        </span>
      </h4>
      <div className="mt-2 space-y-1.5">
        {[...modules].map(([moduleTitle, list]) => (
          <details key={moduleTitle} open={list.some((t) => t.started > 0)} className="rounded-md border bg-surface-2/40">
            <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-1.5 text-sm">
              <span>{moduleTitle}</span>
              <span className="text-xs text-ink-faint">
                {list.filter((t) => t.completed > 0).length}/{list.length}
              </span>
            </summary>
            <table className="w-full border-t text-sm">
              <caption className="sr-only">Completion per topic in {moduleTitle}</caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Topic</th>
                  <th scope="col">Completion</th>
                  <th scope="col">Learners who completed it</th>
                  <th scope="col">Learners who started it</th>
                </tr>
              </thead>
              <tbody>
                {list.map((t) => (
                  <tr key={t.slug} className="border-b last:border-0">
                    <th scope="row" className="w-2/5 px-3 py-1.5 text-left font-normal">
                      <Link href={`/learn/${t.courseSlug}/${t.slug}`} className="hover:text-accent">
                        {t.title}
                      </Link>
                      <span className="ml-1.5 text-xs text-ink-faint">{t.exercises} ex</span>
                    </th>
                    <td className="px-2 py-1.5">
                      <Meter
                        value={totalLearners ? (t.completed / totalLearners) * 100 : 0}
                        tone={t.completed ? "ok" : "accent"}
                        label={`${t.title}: ${t.completed} of ${totalLearners} learners`}
                      />
                    </td>
                    <td className="w-24 px-3 py-1.5 text-right whitespace-nowrap text-xs text-ink-faint">
                      {t.completed} done ({t.shareOfAll}%)
                    </td>
                    <td className="w-24 px-2 py-1.5 text-right whitespace-nowrap text-xs text-ink-faint">
                      {t.started} started{t.started > 0 ? ` · ${t.rate}%` : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        ))}
      </div>
    </div>
  );
}
