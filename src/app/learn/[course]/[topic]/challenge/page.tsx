import Link from "next/link";
import { notFound } from "next/navigation";
import type { DatasetSchema, TopicView } from "@/lib/types";
import { PracticeView } from "@/components/practice-view";
import { TopicTabs } from "@/components/topic-tabs";
import { apiOrLogin } from "@/lib/api";

interface Params {
  params: Promise<{ course: string; topic: string }>;
  searchParams: Promise<{ e?: string }>;
}

export default async function ChallengePage({ params, searchParams }: Params) {
  const { course, topic: topicSlug } = await params;
  const { e: initial } = await searchParams;
  const topic = await apiOrLogin<TopicView>(`/api/topics/${course}/${topicSlug}`, `/learn/${course}/${topicSlug}/challenge`).catch(() => null);
  if (!topic) notFound();
  // Every dataset the set uses (some exercises query a different one from their lesson). Unlike the
  // lesson, datasets need a session, so this is what sends an anonymous visitor to sign in.
  const slugs = [...new Set(topic.exercises.map((e) => e.datasetSlug).filter((s) => s !== null))];
  const schemas = await Promise.all(slugs.map((s) => apiOrLogin<DatasetSchema>(`/api/datasets/${s}`, `/learn/${course}/${topicSlug}/challenge`)));

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:py-10">
      <nav aria-label="Breadcrumb" className="chrome text-xs text-ink-faint">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>{" "}
        ·{" "}
        <Link href={`/learn/${topic.courseSlug}/${topic.slug}`} className="hover:text-ink">
          {topic.title}
        </Link>
      </nav>
      <h1 className="mt-2 text-xl font-semibold tracking-tight">Challenge: {topic.title}</h1>
      <TopicTabs courseSlug={topic.courseSlug} topicSlug={topic.slug} active="challenge" exercises={topic.exercises} />
      <PracticeView topic={topic} schemas={schemas} challenge={true} initial={initial} />
    </div>
  );
}
