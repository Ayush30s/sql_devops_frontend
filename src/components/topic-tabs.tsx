import Link from "next/link";
import type { ExerciseView } from "@/lib/types";

/** Learn / Practice / Challenge for one topic. Challenge only appears when there is one. */
export function TopicTabs({
  courseSlug,
  topicSlug,
  active,
  exercises,
}: {
  courseSlug: string;
  topicSlug: string;
  active: "learn" | "practice" | "challenge";
  exercises: Pick<ExerciseView, "isChallenge" | "progress">[];
}) {
  const practice = exercises.filter((e) => !e.isChallenge);
  const challenges = exercises.filter((e) => e.isChallenge);
  const done = (list: typeof practice) => list.filter((e) => e.progress.status === "COMPLETED").length;

  const tabs = [
    { key: "learn", label: "Learn", href: `/learn/${courseSlug}/${topicSlug}`, note: "" },
    ...(practice.length ? [{ key: "practice", label: "Practice", href: `/learn/${courseSlug}/${topicSlug}/practice`, note: `${done(practice)}/${practice.length}` }] : []),
    ...(challenges.length ? [{ key: "challenge", label: "Challenge", href: `/learn/${courseSlug}/${topicSlug}/challenge`, note: `${done(challenges)}/${challenges.length}` }] : []),
  ];

  return (
    <nav aria-label="Topic sections" className="mt-5 flex gap-1 border-b text-sm">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          aria-current={active === tab.key ? "page" : undefined}
          className={`-mb-px border-b-2 px-3 py-1.5 ${active === tab.key ? "border-accent font-medium text-accent" : "border-transparent text-ink-soft hover:text-ink"}`}
        >
          {tab.label}
          {tab.note && <span className="ml-1.5 text-xs text-ink-faint">{tab.note}</span>}
        </Link>
      ))}
    </nav>
  );
}
