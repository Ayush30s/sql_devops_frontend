import type { TopicProgressView } from "@/lib/types";

/**
 * ✓ done, → in progress, ○ not started, 🔒 only when prerequisites really are unmet.
 * The label is for screen readers; the glyph is small and quiet by design.
 */
export function TopicStatus({ topic }: { topic: Pick<TopicProgressView, "completedAt" | "completed" | "attempted" | "lessonRead" | "locked"> }) {
  const [glyph, label] = topic.completedAt
    ? ["✓", "completed"]
    : topic.locked.length
      ? ["🔒", `locked until you finish ${topic.locked.join(", ")}`]
      : topic.completed > 0 || topic.attempted > 0 || topic.lessonRead
        ? ["→", "in progress"]
        : ["○", "not started"];
  return (
    <span className={`mt-0.5 w-3.5 shrink-0 text-center text-[0.7rem] leading-5 ${topic.completedAt ? "text-ok" : "text-ink-faint"}`} aria-hidden={false}>
      <span aria-hidden="true">{glyph}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}
