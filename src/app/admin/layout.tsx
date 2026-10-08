import Link from "next/link";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/analytics", "Analytics"],
  ["/admin/content", "Content"],
  ["/admin/exercises", "Exercises"],
  ["/admin/datasets", "Datasets"],
  ["/admin/users", "Learners"],
  ["/admin/stats", "Statistics"],
] as const;

/** Admin pages are gated here as well as in every API route, so a stray page can't leak. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/admin");
  if (user.role !== "ADMIN") redirect("/");

  return (
    <div>
      <nav aria-label="Admin sections" className="chrome border-b bg-surface-2">
        <ul className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-5 py-2 text-sm">
          {LINKS.map(([href, label]) => (
            <li key={href}>
              <Link href={href} className="rounded px-2.5 py-1 text-ink-soft hover:bg-surface hover:text-ink">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {children}
    </div>
  );
}
