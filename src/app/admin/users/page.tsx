import Link from "next/link";
import { api } from "@/lib/api";

export const metadata = { title: "Learners · Admin" };

interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  createdAt: string;
  xp: number;
  level: number;
  attempts: number;
  completedSql: number;
  completedLinux: number;
  completedTopics: number;
  streak: number;
}

export default async function AdminUsersPage() {
  const { users } = await api<{ users: AdminUser[] }>("/api/admin/users");

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Learners</h1>
      <div className="mt-6 overflow-x-auto rounded-card border bg-surface">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-surface-2 text-left">
              {["Learner", "Role", "Level", "XP", "SQL", "Linux", "Topics", "Attempts", "Streak", "Joined"].map((h) => (
                <th key={h} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              return (
                <tr key={u.id} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    <Link href={`/admin/users/${u.id}`} className="font-medium hover:text-accent">
                      {u.name}
                    </Link>
                    <span className="block text-xs text-ink-faint">{u.email}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-faint">{u.role.toLowerCase()}</td>
                  <td className="px-3 py-2">{u.level}</td>
                  <td className="px-3 py-2">{u.xp}</td>
                  <td className="px-3 py-2">{u.completedSql}</td>
                  <td className="px-3 py-2">{u.completedLinux}</td>
                  <td className="px-3 py-2">{u.completedTopics}</td>
                  <td className="px-3 py-2">{u.attempts}</td>
                  <td className="px-3 py-2">{u.streak}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-ink-faint">{u.createdAt.slice(0, 10)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
