"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { TopicView } from "@/lib/types";

/** One obvious next action at the end of a lesson: practise it. */
export function LessonFooter({ topic, signedIn }: { topic: TopicView; signedIn: boolean }) {
  const router = useRouter();
  const [read, setRead] = useState(topic.lessonRead);
  const practice = topic.exercises.filter((e) => !e.isChallenge);
  const remaining = practice.filter((e) => e.progress.status !== "COMPLETED").length;

  const markRead = async () => {
    setRead(true);
    await fetch(`/api/topics/${topic.courseSlug}/${topic.slug}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "lesson-read" }),
    }).catch(() => {});
    router.refresh();
  };

  if (!signedIn)
    return (
      <footer className="mt-12 border-t pt-6">
        <p className="text-ink-soft">
          <Link href="/register" className="text-accent underline">
            Create an account
          </Link>{" "}
          to practise this topic and keep your progress.
        </p>
      </footer>
    );

  return (
    <footer className="mt-12 border-t pt-6">
      <h2 className="text-sm font-semibold tracking-wide text-ink-faint uppercase">Next step</h2>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        {practice.length > 0 ? (
          <Link
            href={`/learn/${topic.courseSlug}/${topic.slug}/practice`}
            onClick={() => !read && void markRead()}
            className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            {remaining === 0 ? "Practise again" : remaining === practice.length ? `Practise this (${practice.length} exercises)` : `Continue practising (${remaining} left)`}
          </Link>
        ) : (
          topic.next && (
            <Link href={`/learn/${topic.next.courseSlug}/${topic.next.topicSlug}`} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              Next: {topic.next.title}
            </Link>
          )
        )}
        {!read && (
          <button type="button" onClick={markRead} className="rounded-md border px-3 py-2 text-sm hover:border-border-strong">
            I&apos;ve read this
          </button>
        )}
        {read && <span className="text-sm text-ink-faint">Lesson marked as read.</span>}
      </div>

      <div className="mt-6 flex justify-between gap-4 text-sm">
        {topic.previous ? (
          <Link href={`/learn/${topic.previous.courseSlug}/${topic.previous.topicSlug}`} className="text-ink-soft hover:text-ink">
            ← {topic.previous.title}
          </Link>
        ) : (
          <span />
        )}
        {topic.next && (
          <Link href={`/learn/${topic.next.courseSlug}/${topic.next.topicSlug}`} className="text-right text-ink-soft hover:text-ink">
            {topic.next.title} →
          </Link>
        )}
      </div>
    </footer>
  );
}
