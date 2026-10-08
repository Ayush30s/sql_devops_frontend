import Link from "next/link";
import type { ReviewItem } from "@/lib/types";
import { apiOrLogin } from "@/lib/api";

export const metadata = { title: "Review · DevOps SQL Academy" };

const REASON = {
  unsolved: "You started this but haven't solved it yet.",
  struggled: "This took several attempts or hints.",
  revealed: "You looked at the solution — try it from memory.",
} as const;

/** The review queue: unfinished first, then the ones that were hard. */
export default async function ReviewPage() {
  const { review: items } = await apiOrLogin<{ review: ReviewItem[] }>("/api/progress", "/review");

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Review</h1>
      <p className="mt-1.5 text-ink-soft">Exercises worth a second pass, hardest first.</p>

      {items.length === 0 ? (
        <p className="mt-8 rounded-card border bg-surface px-4 py-6 text-center text-ink-soft">
          Nothing to review. Keep going from{" "}
          <Link href="/" className="text-accent underline">
            where you left off
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-6 divide-y rounded-card border bg-surface">
          {items.map((item) => (
            <li key={item.exerciseSlug} className="px-4 py-3">
              <div className="flex items-start gap-3">
                <div className="min-w-0 flex-1">
                  <Link
                    href={item.href}
                    className="font-medium hover:text-accent"
                  >
                    {item.title}
                  </Link>
                  <p className="text-sm text-ink-faint">
                    {item.kind === "SQL" ? "SQL" : "Linux"} · {item.topicTitle}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">{REASON[item.reason]}</p>
                </div>
                <span className="shrink-0 text-xs text-ink-faint">
                  {item.attempts} {item.attempts === 1 ? "attempt" : "attempts"}
                  {item.hintsUsed > 0 && ` · ${item.hintsUsed} hints`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
