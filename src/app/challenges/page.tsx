import Link from "next/link";
import { apiOrLogin } from "@/lib/api";

export const metadata = { title: "Challenges · DevOps SQL Academy" };

interface Challenge {
  slug: string;
  title: string;
  story: string;
  kind: "SQL" | "LINUX";
  xp: number;
  topicSlug: string;
  moduleTitle: string;
  courseSlug: string;
  completed: boolean;
}

/** Every story challenge in one place: harder, longer, closer to real work. */
export default async function ChallengesPage() {
  const { challenges, solved } = await apiOrLogin<{ challenges: Challenge[]; solved: number }>("/api/challenges", "/challenges");

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Challenges</h1>
      <p className="mt-1.5 text-ink-soft">
        {solved} of {challenges.length} solved. Each one is a situation, not an exercise: diagnose it, fix it, and the checks look at the result.
      </p>

      <ul className="mt-6 space-y-3">
        {challenges.map((c) => (
          <li key={c.slug} className="rounded-card border bg-surface p-4">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-medium">
                <Link href={`/learn/${c.courseSlug}/${c.topicSlug}/challenge?e=${c.slug}`} className="hover:text-accent">
                  {c.title}
                </Link>
              </h2>
              <span className="shrink-0 text-xs text-ink-faint">{c.completed ? <span className="text-ok">solved</span> : `${c.xp} XP`}</span>
            </div>
            {c.story && <p className="mt-1.5 text-sm text-ink-soft italic">{c.story}</p>}
            <p className="mt-1.5 text-xs text-ink-faint">
              {c.kind === "SQL" ? "SQL" : "Linux"} · {c.moduleTitle}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
