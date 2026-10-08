import Link from "next/link";
import { notFound } from "next/navigation";
import type { CourseProgressView, ReviewItem, SessionUser } from "@/lib/types";
import { apiOrNull } from "@/lib/api";

export const metadata = { title: "Learner · Admin" };

interface LearnerDetail {
  user: SessionUser & { createdAt: string };
  profile: { timezone: string } | null;
  xp: number;
  level: number;
  streak: { current: number; longest: number };
  courses: CourseProgressView[];
  review: ReviewItem[];
  recentAttempts: { status: string; createdAt: string; exercise: { title: string; kind: string } }[];
  achievements: { slug: string; title: string; earnedAt: string }[];
}

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const data = await apiOrNull<LearnerDetail>(`/api/admin/users/${(await params).id}`);
  if (!data) notFound();
  const { user, profile, xp, level, streak, courses, review, recentAttempts, achievements } = data;

  return (
    <div className="mx-auto max-w-4xl px-5 py-8">
      <Link href="/admin/users" className="text-xs text-ink-faint hover:text-ink">
        ← Learners
      </Link>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">{user.name}</h1>
      <p className="text-sm text-ink-soft">
        {user.email} · {user.role.toLowerCase()} · joined {user.createdAt.slice(0, 10)} · {profile?.timezone ?? "UTC"}
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["Level", level],
            ["XP", xp],
            ["Streak", streak.current],
            ["Badges", achievements.length],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="rounded-card border bg-surface px-3 py-2">
            <dt className="text-xs text-ink-faint uppercase">{k}</dt>
            <dd className="text-lg font-semibold">{v}</dd>
          </div>
        ))}
      </dl>

      {courses.map((course) => (
        <section key={course.slug} className="mt-7">
          <h2 className="font-medium">{course.title}</h2>
          <p className="mt-0.5 text-sm text-ink-soft">
            {course.totals.exercisesCompleted}/{course.totals.exercises} exercises · {course.totals.topicsCompleted}/{course.totals.topics} topics ·{" "}
            {course.totals.xp} XP
          </p>
          {course.needsPractice.length > 0 && <p className="mt-1 text-sm text-ink-faint">Needs practice: {course.needsPractice.join(", ")}</p>}
        </section>
      ))}

      <section className="mt-7">
        <h2 className="font-medium">Recent attempts</h2>
        <ul className="mt-2 divide-y rounded-card border bg-surface text-sm">
          {recentAttempts.map((a, i) => (
            <li key={i} className="flex items-center gap-3 px-3 py-1.5">
              <span className={`w-20 shrink-0 text-xs ${a.status === "CORRECT" ? "text-ok" : a.status === "INCORRECT" ? "text-ink-faint" : "text-bad"}`}>
                {a.status.toLowerCase()}
              </span>
              <span className="min-w-0 flex-1 truncate">{a.exercise.title}</span>
              <span className="shrink-0 text-xs text-ink-faint">{a.createdAt.slice(0, 16).replace("T", " ")}</span>
            </li>
          ))}
          {recentAttempts.length === 0 && <li className="px-3 py-2 text-ink-faint">No attempts yet.</li>}
        </ul>
      </section>

      {review.length > 0 && (
        <section className="mt-7">
          <h2 className="font-medium">Needs review</h2>
          <ul className="mt-2 text-sm text-ink-soft">
            {review.map((r) => (
              <li key={r.exerciseSlug}>
                {r.title}{" "}
                <span className="text-xs text-ink-faint">
                  ({r.reason}, {r.attempts} attempts)
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
