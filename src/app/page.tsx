import Link from "next/link";
import { currentUser, overview, rankTiers } from "@/lib/session";
import { RankPanel } from "@/components/rank-panel";
import { TopicStatus } from "@/components/topic-status";
import { userRankFor } from "@/lib/ranks";

export default async function HomePage() {
  const user = await currentUser();
  if (!user) return <Landing />;

  const [data, tiers] = await Promise.all([overview(), rankTiers()]);
  const continueWith = data.courses
    .map((c) => ({ course: c, topic: c.topics.find((t) => t.slug === c.next?.topicSlug), reason: c.next?.reason }))
    .filter((x) => x.topic !== undefined);
  const primary = continueWith.find((x) => x.reason === "continue") ?? continueWith[0];
  const firstName = user.name.split(" ")[0];

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-10 md:py-14">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">
          {data.xp === 0 ? `Welcome, ${firstName}.` : `Welcome back, ${firstName}.`}
        </h1>
        <p className="mt-1.5 text-ink-soft">
          {data.xp === 0 ? "Start with SQL fundamentals or Linux basics — both begin from zero." : `Level ${data.level} · ${data.xp} XP${data.streak.current > 1 ? ` · ${data.streak.current}-day streak` : ""}`}
        </p>
      </header>

      {/* the one obvious next action, sitting a little higher off the page than the rest */}
      {primary?.topic && (
        <section className="mt-8 rounded-card border border-accent/30 bg-surface p-5 shadow-[var(--shadow-lift)]">
          <p className="text-xs font-semibold tracking-wide text-ink-faint uppercase">
            {primary.reason === "continue" ? "Continue learning" : primary.reason === "review" ? "Worth another look" : "Start here"}
          </p>
          <h2 className="mt-1.5 text-lg font-semibold">{primary.topic.title}</h2>
          <p className="mt-1 text-sm text-ink-soft">{primary.topic.summary}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {/* Straight to the work once the lesson has been read; otherwise the lesson first. */}
            <Link
              href={`/learn/${primary.course.slug}/${primary.topic.slug}${primary.topic.lessonRead && primary.topic.exercises > 0 ? "/practice" : ""}`}
              className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              {primary.topic.lessonRead && primary.topic.attempted > 0 ? "Keep practising" : primary.topic.lessonRead ? "Practise this" : "Read the lesson"}
            </Link>
            <span className="text-sm text-ink-faint">
              {primary.course.title} · {primary.topic.moduleTitle} · {primary.topic.completed}/{primary.topic.exercises} exercises
            </span>
          </div>
        </section>
      )}

      {/* the learner's fighter rank, after the next action so learning still comes first */}
      {tiers.length > 0 && <RankPanel rank={userRankFor(tiers, data.level, data.xpInto, data.xpForNext)} tiers={tiers} />}

      {data.courses.map((course) => (
        <section key={course.slug} className="mt-10">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold tracking-tight">{course.title}</h2>
            <p className="text-sm text-ink-faint">
              {course.totals.topicsCompleted}/{course.totals.topics} topics · {course.totals.exercisesCompleted}/{course.totals.exercises} exercises
            </p>
          </div>
          <p className="mt-1 text-sm text-ink-soft">{course.description}</p>

          <ul className="mt-4 divide-y rounded-card border bg-surface">
            {course.modules.map((module) => {
              const topics = module.topics.map((slug) => course.topics.find((t) => t.slug === slug)).filter((t) => t !== undefined);
              const done = topics.filter((t) => t.completedAt).length;
              const open = topics.find((t) => !t.completedAt && t.locked.length === 0) ?? topics[0];
              return (
                <li key={module.slug} className="flex items-center gap-4 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <Link href={`/learn/${course.slug}/${open.slug}`} className="font-medium hover:text-accent">
                      {module.title}
                    </Link>
                    <p className="truncate text-sm text-ink-faint">{module.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1" aria-label={`${done} of ${topics.length} topics complete`}>
                    {topics.map((t) => (
                      <TopicStatus key={t.slug} topic={t} />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <section className="mt-10 grid gap-3 sm:grid-cols-3">
        <Card href="/playground" title="SQL playground" body={`Run any query against ${data.datasets} datasets.`} />
        <Card href="/terminal" title="Linux terminal" body="A safe simulated Ubuntu server." />
        <Card href="/review" title={`Review${data.waiting ? ` (${data.waiting} waiting)` : ""}`} body="Exercises you haven't finished yet." />
      </section>
    </div>
  );
}

function Card({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link href={href} className="rounded-card border bg-surface p-4 hover:border-border-strong">
      <h3 className="font-medium">{title}</h3>
      <p className="mt-1 text-sm text-ink-faint">{body}</p>
    </Link>
  );
}

async function Landing() {
  // the courses and their sizes come from the database; with the API down, the list just stays short
  const courses = (await overview().catch(() => null))?.courses ?? [];
  return (
    <div className="mx-auto max-w-2xl px-5 py-20">
      <h1 className="text-3xl font-semibold tracking-tight">Learn SQL and Linux by doing the work.</h1>
      <p className="mt-4 text-lg text-ink-soft">
        Short lessons, then real practice: write PostgreSQL against seeded datasets, run commands on a simulated Ubuntu server, and have every
        answer checked automatically — by results and machine state, never by comparing text.
      </p>
      <ul className="mt-7 space-y-2 text-ink-soft">
        {courses.map((c) => (
          <li key={c.slug}>
            • <span className="font-medium text-ink">{c.totals.exercises} {c.title} exercises.</span> {c.description}
          </li>
        ))}
        <li>• Story challenges: a full disk, a 502 at 03:00, a failing backup.</li>
      </ul>
      <div className="mt-8 flex gap-3">
        <Link href="/register" className="rounded-md bg-accent px-4 py-2 font-medium text-white hover:opacity-90">
          Create an account
        </Link>
        <Link href="/login" className="rounded-md border px-4 py-2 font-medium hover:border-border-strong">
          Sign in
        </Link>
      </div>
    </div>
  );
}
