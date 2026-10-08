import { redirect } from "next/navigation";
import { currentUser, overview } from "@/lib/session";

export const metadata = { title: "Achievements · DevOps SQL Academy" };

export default async function AchievementsPage() {
  const user = await currentUser();
  if (!user) redirect("/login?next=/achievements");
  const data = await overview();
  const earned = data.achievements.filter((a) => a.earnedAt);

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Achievements</h1>
      <p className="mt-1.5 text-ink-soft">
        {earned.length} of {data.achievements.length} earned. They follow from the work; there is nothing to collect for its own sake.
      </p>

      <ul className="mt-6 divide-y rounded-card border bg-surface">
        {data.achievements.map((a) => (
          <li key={a.slug} className="flex items-start gap-3 px-4 py-3">
            <span aria-hidden="true" className={`mt-0.5 w-4 text-center ${a.earnedAt ? "text-ok" : "text-ink-faint"}`}>
              {a.earnedAt ? "✓" : "○"}
            </span>
            <div className="min-w-0 flex-1">
              <p className={a.earnedAt ? "font-medium" : "font-medium text-ink-soft"}>{a.title}</p>
              <p className="text-sm text-ink-faint">{a.description}</p>
            </div>
            {a.earnedAt && <time className="shrink-0 text-xs text-ink-faint" dateTime={a.earnedAt}>{new Date(a.earnedAt).toLocaleDateString("en-CA")}</time>}
          </li>
        ))}
      </ul>
    </div>
  );
}
