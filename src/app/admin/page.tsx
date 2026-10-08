import Link from "next/link";
import { api } from "@/lib/api";

export const metadata = { title: "Admin · DevOps SQL Academy" };

type Counts = Record<"users" | "topics" | "exercises" | "datasets" | "attempts" | "labs" | "likes" | "reviews", number>;

export default async function AdminPage() {
  const counts = await api<Counts>("/api/admin/overview");

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Admin</h1>
      <p className="mt-1.5 text-sm text-ink-soft">Content, learners and exercise statistics.</p>

      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {(
          [
            ["Learners", counts.users],
            ["Topics", counts.topics],
            ["Exercises", counts.exercises],
            ["Datasets", counts.datasets],
            ["Attempts", counts.attempts],
            ["Active labs", counts.labs],
            ["Likes", counts.likes],
            ["Reviews", counts.reviews],
          ] as const
        ).map(([label, value]) => (
          <div key={label} className="rounded-card border bg-surface px-4 py-3">
            <dt className="text-xs tracking-wide text-ink-faint uppercase">{label}</dt>
            <dd className="mt-0.5 text-xl font-semibold">{value.toLocaleString("en-US")}</dd>
          </div>
        ))}
      </dl>

      <nav className="mt-8 grid gap-3 sm:grid-cols-2">
        <AdminCard href="/admin/analytics" title="Analytics" body="Who is using the app, how much, and what they think of it." />
        <AdminCard href="/admin/content" title="Courses and content" body="Modules, topics and lesson markdown." />
        <AdminCard href="/admin/exercises" title="Exercises" body="Create, edit and delete exercises, with their verification." />
        <AdminCard href="/admin/datasets" title="Datasets" body="Practice datasets and their schema." />
        <AdminCard href="/admin/users" title="Learners" body="Progress per learner." />
        <AdminCard href="/admin/stats" title="Statistics" body="Where learners get stuck." />
      </nav>

      <p className="mt-8 text-xs text-ink-faint">
        Courses, exercises, datasets, badges and ranks live only in the database: what you change here is the content.
      </p>
    </div>
  );
}

function AdminCard({ href, title, body }: { href: string; title: string; body: string }) {
  return (
    <Link href={href} className="rounded-card border bg-surface p-4 hover:border-border-strong">
      <h2 className="font-medium">{title}</h2>
      <p className="mt-1 text-sm text-ink-faint">{body}</p>
    </Link>
  );
}
