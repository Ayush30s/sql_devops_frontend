import Link from "next/link";
import { notFound } from "next/navigation";
import type { TopicView } from "@/lib/types";
import { Lesson } from "@/components/lesson";
import { LessonFooter } from "@/components/lesson-footer";
import { TerminalPanel } from "@/components/terminal-panel";
import { TopicLike, TopicReviews } from "@/components/topic-feedback";
import { TopicTabs } from "@/components/topic-tabs";
import { apiOrNull } from "@/lib/api";
import { currentUser } from "@/lib/session";

interface Params {
  params: Promise<{ course: string; topic: string }>;
}

/** One fetch per request: `api` is cached, so the metadata and the page share it. */
const load = async (course: string, topic: string) => apiOrNull<TopicView>(`/api/topics/${course}/${topic}`);

export async function generateMetadata({ params }: Params) {
  const { course, topic } = await params;
  const row = await load(course, topic).catch(() => null);
  return { title: row ? `${row.title} · DevOps SQL Academy` : "DevOps SQL Academy" };
}

/** The lesson: concept, explanation, real-world example, runnable examples, then one next step. */
export default async function TopicPage({ params }: Params) {
  const { course, topic: topicSlug } = await params;
  const [user, topic] = await Promise.all([currentUser(), load(course, topicSlug)]);
  if (!topic) notFound();

  const unmet = topic.prerequisites.filter((p) => !p.completed);

  return (
    <article className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="chrome text-xs text-ink-faint">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>{" "}
        · {topic.courseTitle} · {topic.moduleTitle}
      </nav>

      <h1 className="mt-2 text-2xl font-semibold tracking-tight">{topic.title}</h1>
      <p className="mt-1.5 text-ink-soft">{topic.summary}</p>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <TopicLike courseSlug={topic.courseSlug} topicSlug={topic.slug} likes={topic.likes} liked={topic.likedByMe} signedIn={!!user} />
        {topic.reviews.length > 0 && (
          <a href="#reviews" className="text-sm text-ink-faint hover:text-ink">
            {topic.reviews.length} {topic.reviews.length === 1 ? "review" : "reviews"}
            {topic.averageRating !== null && ` · ${topic.averageRating.toFixed(1)}★`}
          </a>
        )}
      </div>

      <TopicTabs courseSlug={topic.courseSlug} topicSlug={topic.slug} active="learn" exercises={topic.exercises} />

      {unmet.length > 0 && (
        <p className="mt-5 rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">
          This builds on{" "}
          {unmet.map((p, i) => (
            <span key={p.slug}>
              {i > 0 && ", "}
              <Link href={`/learn/${topic.courseSlug}/${p.slug}`} className="underline">
                {p.title}
              </Link>
            </span>
          ))}
          . You can read on, but finishing that first will make this easier.
        </p>
      )}

      <div className="mt-7">
        <Lesson html={topic.contentHtml} blocks={topic.codeBlocks} dataset={topic.datasetSlug} />
      </div>

      {/* Linux lessons say "try it below", so the lab really is below. */}
      {topic.courseKind === "LINUX" && user && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-semibold tracking-wide text-ink-faint uppercase">Your terminal</h2>
          <TerminalPanel compact />
        </section>
      )}

      <LessonFooter topic={topic} signedIn={!!user} />

      <div id="reviews" className="scroll-mt-6">
        <TopicReviews
          courseSlug={topic.courseSlug}
          topicSlug={topic.slug}
          reviews={topic.reviews}
          averageRating={topic.averageRating}
          signedIn={!!user}
        />
      </div>
    </article>
  );
}
