"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "sql-formatter";
import type { RunResult } from "@/lib/types";
import { useDraft } from "@/lib/draft";
import { RunOutput } from "./results-table";
import { SchemaBrowser, type DatasetSchema } from "./schema-browser";
import { SqlEditor } from "./sql-editor";

interface HistoryRow {
  id: string;
  sql: string;
  status: string;
  rowCount: number | null;
  durationMs: number;
  dataset: string | null;
  createdAt: string;
}

const STARTER = "SELECT *\nFROM customers\nLIMIT 10;";

/** A real SQL console: pick a dataset, run anything the sandbox allows, inspect the schema. */
export function Playground({ datasets }: { datasets: DatasetSchema[] }) {
  const [dataset, setDataset] = useState(datasets[0]?.slug ?? "");
  const [sql, setSql] = useDraft("playground", STARTER);
  const [result, setResult] = useState<{ run: RunResult; durationMs: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryRow[]>([]);
  const [tab, setTab] = useState<"schema" | "history">("schema");
  const schema = datasets.find((d) => d.slug === dataset);

  const loadHistory = useCallback(async () => {
    const res = await fetch("/api/sql/history?limit=40");
    if (res.ok) setHistory((await res.json()).history);
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const run = useCallback(
    async (explain = false) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/sql/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sql: explain ? `EXPLAIN ANALYZE ${sql.replace(/;\s*$/, "")}` : sql, dataset }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setResult({ run: data, durationMs: data.durationMs });
        void loadHistory();
      } catch (err) {
        setError((err as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [dataset, loadHistory, sql],
  );

  const prettify = () => {
    try {
      setSql(format(sql, { language: "postgresql", keywordCase: "upper" }));
    } catch {
      /* unparseable SQL is left exactly as typed */
    }
  };

  return (
    <div className="gap-8 lg:flex">
      <div className="min-w-0 flex-1 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="dataset" className="text-sm text-ink-soft">
            Dataset
          </label>
          <select id="dataset" value={dataset} onChange={(e) => setDataset(e.target.value)} className="rounded-md border bg-surface px-2 py-1.5 text-sm">
            {datasets.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
          {schema && <span className="text-xs text-ink-faint">{schema.description}</span>}
        </div>

        <SqlEditor
          value={sql}
          onChange={setSql}
          onRun={() => run(false)}
          schema={schema?.completion}
          minHeight="13rem"
          ariaLabel="SQL playground editor"
          placeholder="SELECT … — Ctrl/Cmd+Enter runs"
        />

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => run(false)} disabled={busy} className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
            {busy ? "Running…" : "Run"}
          </button>
          <button type="button" onClick={() => run(true)} disabled={busy} className="rounded-md border px-3 py-1.5 text-sm hover:border-border-strong disabled:opacity-60">
            Explain
          </button>
          <button type="button" onClick={prettify} className="rounded-md border px-3 py-1.5 text-sm hover:border-border-strong">
            Format
          </button>
          <span className="ml-auto text-xs text-ink-faint">Nothing you run here is saved to the database.</span>
        </div>

        {error && (
          <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
            {error}
          </p>
        )}
        {result && <RunOutput run={result.run} durationMs={result.durationMs} />}
      </div>

      <aside className="mt-8 shrink-0 lg:mt-0 lg:w-80">
        <div className="mb-2 flex gap-1 border-b text-sm">
          {(["schema", "history"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-current={tab === t ? "true" : undefined}
              className={`-mb-px border-b-2 px-2.5 py-1.5 capitalize ${tab === t ? "border-accent font-medium text-accent" : "border-transparent text-ink-soft hover:text-ink"}`}
            >
              {t}
            </button>
          ))}
        </div>
        {tab === "schema" && schema && <SchemaBrowser schema={schema} onUse={setSql} />}
        {tab === "history" && (
          <ul className="divide-y rounded-card border bg-surface text-sm">
            {history.length === 0 && <li className="px-3 py-3 text-ink-faint">Nothing yet.</li>}
            {history.map((h) => (
              <li key={h.id}>
                <button type="button" onClick={() => setSql(h.sql)} className="block w-full px-3 py-2 text-left hover:bg-surface-2">
                  <code className="line-clamp-2 block font-mono text-xs">{h.sql}</code>
                  <span className={`text-xs ${h.status === "ok" || h.status === "correct" ? "text-ink-faint" : "text-bad"}`}>
                    {h.dataset} · {h.rowCount ?? 0} rows · {h.durationMs} ms
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </aside>
    </div>
  );
}
