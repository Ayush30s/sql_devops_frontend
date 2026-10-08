import Link from "next/link";
import { apiOrLogin } from "@/lib/api";
import type { IncidentHistoryRow } from "@/lib/types";

export const metadata = { title: "Incident history · DevOps SQL Academy" };

/** Every finished run, newest first, each with its post-incident report. */
export default async function IncidentHistoryPage() {
  const { runs } = await apiOrLogin<{ runs: IncidentHistoryRow[] }>("/api/incidents/history", "/incidents/history");

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
      <p className="font-mono text-xs text-ink-faint">
        <Link href="/incidents" className="hover:text-ink">
          Incidents
        </Link>{" "}
        / History
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Your incident history</h1>
      <p className="mt-1.5 text-ink-soft">Every incident you finished, resolved or given up, with its score and its post-incident report.</p>

      {runs.length ? (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="text-xs text-ink-faint">
              <tr>
                <th className="py-2 pr-3 font-medium">Incident</th>
                <th className="py-2 pr-3 font-medium">Outcome</th>
                <th className="py-2 pr-3 font-medium">Score</th>
                <th className="py-2 pr-3 font-medium">Time</th>
                <th className="py-2 pr-3 font-medium">Played</th>
                <th className="py-2 font-medium">
                  <span className="sr-only">Report</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => (
                <tr key={r.runId} className="border-t">
                  <td className="py-2 pr-3">
                    <span className="font-mono text-xs text-ink-faint">{r.code}</span> {r.title}
                  </td>
                  <td className={`py-2 pr-3 ${r.outcome === "resolved" ? "text-ok" : "text-bad"}`}>{r.outcome === "resolved" ? "Resolved" : "Gave up"}</td>
                  <td className="py-2 pr-3 font-mono tabular-nums">{r.score ?? "–"}</td>
                  <td className="py-2 pr-3 tabular-nums">{r.minutes !== null ? `${r.minutes} min` : "–"}</td>
                  <td className="py-2 pr-3 whitespace-nowrap text-ink-faint">{new Date(r.startedAt).toLocaleDateString("en", { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="py-2">
                    <Link href={`/incidents/history/${r.runId}`} className="text-accent hover:underline">
                      Report
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-6 rounded-card border bg-surface p-4 text-sm text-ink-soft">
          Nothing yet. Finish an incident from the{" "}
          <Link href="/incidents" className="text-accent hover:underline">
            queue
          </Link>{" "}
          and its report appears here.
        </p>
      )}
    </div>
  );
}
