"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { ExerciseView, TopicView } from "@/lib/types";
import type { DatasetSchema } from "./schema-browser";
import { ExercisePanel } from "./exercise-panel";

/**
 * The practice workspace: a list of this topic's exercises on the left, the active
 * one on the right. The selection lives in the URL (`?e=slug`) so it can be shared.
 */
export function PracticeView({ topic, schemas, challenge, initial }: { topic: TopicView; schemas: DatasetSchema[]; challenge: boolean; initial?: string }) {
  const router = useRouter();
  const list = useMemo(() => topic.exercises.filter((e) => e.isChallenge === challenge), [topic.exercises, challenge]);
  // The first render picks up where you left off; after that the choice is yours, so solving
  // one exercise doesn't yank the result off the screen.
  const [picked, setPicked] = useState(() => initial ?? list.find((e) => e.progress.status !== "COMPLETED")?.slug ?? list[0]?.slug);
  const active = list.find((e) => e.slug === picked) ?? list[0];

  const select = (slug: string) => {
    setPicked(slug);
    router.replace(`?e=${slug}`, { scroll: false });
  };

  if (!active) return <p className="mt-8 text-ink-soft">No {challenge ? "challenges" : "exercises"} here yet.</p>;

  const index = list.indexOf(active);
  const firstMixed = list.findIndex((e) => e.mixes.length > 0);
  const nextExercise = list.slice(index + 1).find((e) => e.progress.status !== "COMPLETED") ?? list[index + 1];
  const next = nextExercise
    ? { label: `Next: ${nextExercise.title}`, onClick: () => select(nextExercise.slug) }
    : topic.next
      ? { href: `/learn/${topic.next.courseSlug}/${topic.next.topicSlug}`, label: `Next topic: ${topic.next.title}` }
      : null;

  return (
    <div className="mt-6 gap-8 lg:flex">
      <ol className="chrome mb-6 shrink-0 space-y-0.5 text-sm lg:order-2 lg:mb-0 lg:w-60">
        {list.map((e, i) => (
          <li key={e.slug}>
            {/* The set is in two halves: this lesson alone, then this lesson mixed with earlier ones. */}
            {!challenge && i === firstMixed && (
              <p className="mt-4 mb-1.5 text-xs font-semibold tracking-wide text-ink-faint uppercase" title="Questions that need this topic and an earlier one together">
                Mixed practice
              </p>
            )}
            {!challenge && i === 0 && <p className="mb-1.5 text-xs font-semibold tracking-wide text-ink-faint uppercase">This lesson</p>}
            {challenge && i === 0 && <p className="mb-1.5 text-xs font-semibold tracking-wide text-ink-faint uppercase">Challenges</p>}
            <button
              type="button"
              onClick={() => select(e.slug)}
              aria-current={e.slug === active.slug ? "true" : undefined}
              className={`nav-item flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left ${e.slug === active.slug ? "is-current bg-accent-soft font-medium text-accent" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
            >
              <span className={`w-4 shrink-0 text-center text-xs leading-5 ${e.progress.status === "COMPLETED" ? "text-ok" : "text-ink-faint"}`}>
                <span aria-hidden="true">{e.progress.status === "COMPLETED" ? "✓" : e.progress.attempts > 0 ? "→" : i + 1}</span>
                <span className="sr-only">{e.progress.status === "COMPLETED" ? "completed" : e.progress.attempts > 0 ? "in progress" : "not started"}</span>
              </span>
              <span className="min-w-0 flex-1">{e.title}</span>
            </button>
          </li>
        ))}
        <li className="pt-2">
          <Link href={`/learn/${topic.courseSlug}/${topic.slug}`} className="px-2 text-xs text-ink-faint hover:text-ink">
            ← Back to the lesson
          </Link>
        </li>
      </ol>

      <div className="min-w-0 flex-1 lg:order-1">
        {/* the active exercise's own dataset, which is not always its lesson's */}
        <ExercisePanel key={active.slug} exercise={active as ExerciseView} schema={schemas.find((s) => s.slug === active.datasetSlug) ?? null} next={next} />
      </div>
    </div>
  );
}
