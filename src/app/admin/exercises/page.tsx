import { ExerciseAdmin } from "@/components/admin/exercise-admin";
import { api } from "@/lib/api";
import type { AdminCourse } from "@/components/admin/topic-admin";

export const metadata = { title: "Exercises · Admin" };

export default async function AdminExercisesPage() {
  const { courses, datasets } = await api<{ courses: AdminCourse[]; datasets: { slug: string; name: string }[] }>("/api/admin/content");

  const topics = courses.flatMap((course) =>
    course.modules.flatMap((module) =>
      module.topics.map((topic) => ({
        id: topic.id,
        slug: topic.slug,
        title: topic.title,
        moduleTitle: module.title,
        courseSlug: course.slug,
        kind: course.kind,
      })),
    ),
  );

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Exercises</h1>
      <p className="mt-1 text-sm text-ink-soft">Pick a topic to list its exercises, then edit, delete or add one.</p>
      <ExerciseAdmin topics={topics} datasets={datasets} />
    </div>
  );
}
