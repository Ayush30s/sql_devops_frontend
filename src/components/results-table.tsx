"use client";

import type { ResultSet, RunResult } from "@/lib/types";

/** One result set as a table, with the row count and a truncation note. */
export function ResultsTable({ result, compact }: { result: ResultSet; compact?: boolean }) {
  if (!result.columns.length)
    return (
      <p className="px-3 py-2 font-mono text-sm text-ink-soft">
        {result.command} {result.rowCount > 0 ? `${result.rowCount}` : ""}
      </p>
    );
  return (
    <div>
      {/* a long result scrolls inside a fixed-height box, with the header row staying in view */}
      <div className="max-h-80 overflow-auto">
        <table className="w-full border-collapse font-mono text-sm">
          <thead>
            <tr>
              {result.columns.map((c, i) => (
                // an inset shadow, not a border: a collapsed border scrolls away from a sticky header
                <th key={`${c.name}-${i}`} scope="col" className="sticky top-0 bg-surface-2 px-3 py-1.5 text-left font-semibold whitespace-nowrap shadow-[inset_0_-1px_0_var(--color-border)]">
                  {c.name}
                  <span className="ml-1.5 font-normal text-ink-faint">{c.type}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.rows.map((row, r) => (
              <tr key={r} className="even:bg-surface-2/40">
                {row.map((cell, c) => (
                  <td key={c} className={`border-b px-3 py-1 align-top whitespace-pre ${result.columns[c]?.type === "number" ? "text-right" : ""}`}>
                    {cell === null ? <span className="text-ink-faint italic">NULL</span> : cell}
                  </td>
                ))}
              </tr>
            ))}
            {!result.rows.length && (
              <tr>
                <td colSpan={result.columns.length} className="px-3 py-3 text-ink-faint">
                  No rows.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {!compact && (
        <p className="px-3 py-1.5 text-xs text-ink-faint">
          {result.rows.length} {result.rows.length === 1 ? "row" : "rows"}
          {result.truncated && " shown (truncated)"}
        </p>
      )}
    </div>
  );
}

/** Everything one run produced: errors, notices and each result set. */
export function RunOutput({ run, durationMs }: { run: RunResult; durationMs?: number }) {
  const sets = run.results.filter((r) => r.columns.length || r.command);
  return (
    <div className="space-y-2">
      {run.status !== "ok" && (
        <div role="alert" className={`rounded-md px-3 py-2 text-sm ${run.status === "unsafe" ? "bg-warn-soft text-warn" : "bg-bad-soft text-bad"}`}>
          <p className="font-medium">{run.message}</p>
          {run.position && (
            <p className="mt-0.5 text-xs opacity-80">
              Line {run.position.line}, column {run.position.col}
            </p>
          )}
          {run.hint && <p className="mt-1 text-xs opacity-90">{run.hint}</p>}
        </div>
      )}
      {run.notices.map((n, i) => (
        <p key={i} className="rounded-md bg-surface-2 px-3 py-1.5 font-mono text-xs text-ink-soft">
          {n}
        </p>
      ))}
      {sets.map((r, i) => (
        <div key={i} className="overflow-hidden rounded-md border bg-surface">
          <ResultsTable result={r} />
        </div>
      ))}
      {durationMs !== undefined && run.status === "ok" && <p className="text-xs text-ink-faint">Ran in {durationMs} ms.</p>}
    </div>
  );
}
