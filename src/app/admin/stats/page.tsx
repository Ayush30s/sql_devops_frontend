import { api } from "@/lib/api";

export const metadata = { title: "Statistics · Admin" };

interface Row {
  slug: string;
  title: string;
  kind: string;
  difficulty: string;
  topicTitle: string;
  learners: number;
  attempts: number;
  successRate: number | null;
  hintsUsed: number;
  avgTimeSec: number;
}

interface Stats {
  totals: { users: number; attempts: number; correct: number; successRate: number | null };
  hardest: Row[];
}

/** Where learners get stuck: lowest success rate first. */
export default async function AdminStatsPage() {
  const { totals, hardest } = await api<Stats>("/api/admin/stats");

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Statistics</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {totals.users} learners · {totals.attempts} attempts · {totals.successRate ?? 0}% of attempts correct.
      </p>

      {hardest.length === 0 ? (
        <p className="mt-6 rounded-card border bg-surface px-4 py-6 text-center text-ink-soft">No attempts recorded yet.</p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-card border bg-surface">
          <table className="w-full text-sm">
            <caption className="px-3 py-2 text-left text-xs text-ink-faint">Hardest exercises first, by share of correct attempts.</caption>
            <thead>
              <tr className="border-b bg-surface-2 text-left">
                {["Exercise", "Topic", "Kind", "Learners", "Attempts", "Success", "Hints", "Avg time"].map((h) => (
                  <th key={h} scope="col" className="px-3 py-2 font-medium whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {hardest.map((r) => (
                <tr key={r.slug} className="border-b last:border-0">
                  <td className="px-3 py-2">
                    {r.title}
                    <span className="block font-mono text-xs text-ink-faint">{r.slug}</span>
                  </td>
                  <td className="px-3 py-2 text-ink-faint">{r.topicTitle}</td>
                  <td className="px-3 py-2 text-ink-faint">{r.kind}</td>
                  <td className="px-3 py-2">{r.learners}</td>
                  <td className="px-3 py-2">{r.attempts}</td>
                  <td className={`px-3 py-2 ${(r.successRate ?? 100) < 40 ? "text-bad" : ""}`}>{r.successRate === null ? "—" : `${r.successRate}%`}</td>
                  <td className="px-3 py-2">{r.hintsUsed}</td>
                  <td className="px-3 py-2">{r.avgTimeSec}s</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
