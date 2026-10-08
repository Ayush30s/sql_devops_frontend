import { TopicAdmin, type AdminCourse } from "@/components/admin/topic-admin";
import { api } from "@/lib/api";

export const metadata = { title: "Content · Admin" };

export default async function AdminContentPage() {
  const { courses, datasets } = await api<{ courses: AdminCourse[]; datasets: { slug: string; name: string }[] }>("/api/admin/content");

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Courses and content</h1>
      <p className="mt-1 text-sm text-ink-soft">Edit a topic&apos;s metadata and lesson markdown, or add a topic to a module.</p>
      <TopicAdmin courses={courses} datasets={datasets} />
    </div>
  );
}
