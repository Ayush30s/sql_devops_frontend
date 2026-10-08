import Link from "next/link";
import { apiOrLogin } from "@/lib/api";
import type { IncidentSummary } from "@/lib/types";

export const metadata = { title: "Incidents · DevOps SQL Academy" };

const minutes = (from: string, to: string) => Math.max(1, Math.round((Date.parse(to) - Date.parse(from)) / 60_000));

function Status({ run }: { run: IncidentSummary["run"] }) {
  if (!run) return <>Not started</>;
  if (run.status === "INVESTIGATING") return <span className="text-warn">Investigating</span>;
  const took = run.resolvedAt ? ` in ${minutes(run.startedAt, run.resolvedAt)} min` : "";
  return run.status === "RESOLVED" ? (
    <span className="text-ok">
      Resolved{took} · {run.score} points
    </span>
  ) : (
    <span className="text-bad">Gave up · {run.score} points</span>
  );
}

/** The on-call queue: production incidents, easiest first. */
export default async function IncidentsPage() {
  const { incidents } = await apiOrLogin<{ incidents: IncidentSummary[] }>("/api/incidents", "/incidents");

  return (
    <div className="mx-auto max-w-4xl px-5 py-8 md:py-12">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">Incidents</h1>
        <Link href="/incidents/history" className="text-sm text-accent hover:underline">
          Your history and reports
        </Link>
      </div>
      <p className="mt-1.5 max-w-2xl text-ink-soft">
        You are on call. Each incident starts with an alert and a production system that is failing: a server to investigate and a database to
        query. Nobody tells you what is wrong. Collect the evidence, find the root cause, fix it safely, prove it is fixed, and say what
        happened. Each run is scored out of 100.
      </p>

      <ol className="mt-8 space-y-3">
        {incidents.map((i) => (
          <li key={i.code}>
            <Link href={`/incidents/${i.code}`} className="group block rounded-card border bg-surface p-4 hover:border-border-strong">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-ink-faint">
                <span>{i.code}</span>
                <span className="rounded bg-bad-soft px-1.5 py-0.5 font-semibold text-bad">{i.severity}</span>
                <span>Level {i.level}</span>
                <span>{i.usersAffected.toLocaleString("en")} users affected</span>
                <span className="ml-auto font-sans">
                  <Status run={i.run} />
                </span>
              </div>
              <h2 className="mt-1.5 font-medium group-hover:text-accent">{i.title}</h2>
              <p className="mt-0.5 text-xs text-ink-faint">
                Alert fired at {i.startsAt.slice(11, 16)} UTC
                {i.attempts > 0 && (
                  <>
                    {" "}
                    · {i.attempts} {i.attempts === 1 ? "attempt" : "attempts"}
                    {i.bestScore !== null && <> · best score {i.bestScore}</>}
                  </>
                )}
              </p>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
