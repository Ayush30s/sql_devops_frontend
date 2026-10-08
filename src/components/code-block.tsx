"use client";

import { useState } from "react";
import type { CodeBlock as Block } from "@/lib/types";
import type { RunResult } from "@/lib/types";
import { RunOutput } from "./results-table";

interface Props {
  block: Block;
  /** Dataset for `sql run` blocks; when absent, SQL blocks are copy-only. */
  dataset?: string | null;
  /** Called with the code when the learner wants it in the editor. */
  onUse?: (code: string) => void;
}

/** A lesson code block: readable, copyable, and runnable when the lesson marked it `run`. */
export function CodeBlockView({ block, dataset, onUse }: Props) {
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sql, setSql] = useState<{ run: RunResult; durationMs: number } | null>(null);
  const [shell, setShell] = useState<{ stdout: string; stderr: string; exitCode: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canRun = block.runnable && (block.language === "sql" ? !!dataset : block.language === "bash");

  const copy = async () => {
    await navigator.clipboard.writeText(block.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const run = async () => {
    setBusy(true);
    setError(null);
    setSql(null);
    setShell(null);
    try {
      if (block.language === "sql") {
        const res = await fetch("/api/sql/run", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ sql: block.code, dataset }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        setSql({ run: data, durationMs: data.durationMs });
      } else {
        // Shell examples run line by line in the learner's own playground machine.
        const lines = block.code.split("\n").filter((l) => l.trim() && !l.trim().startsWith("#"));
        let stdout = "";
        let stderr = "";
        let exitCode = 0;
        for (const line of lines) {
          const res = await fetch("/api/linux/command", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ command: line }) });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          stdout += `$ ${line}\n${data.stdout}`;
          stderr += data.stderr ?? "";
          exitCode = data.exitCode;
        }
        setShell({ stdout, stderr, exitCode });
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="my-4">
      <div className="code-block group relative">
        <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100">
          {onUse && (
            <button type="button" onClick={() => onUse(block.code)} className="rounded border bg-surface px-2 py-0.5 text-xs text-ink-soft hover:text-ink">
              Use
            </button>
          )}
          {canRun && (
            <button type="button" onClick={run} disabled={busy} className="rounded border bg-surface px-2 py-0.5 text-xs text-accent disabled:opacity-60">
              {busy ? "Running…" : "Run"}
            </button>
          )}
          <button type="button" onClick={copy} className="rounded border bg-surface px-2 py-0.5 text-xs text-ink-soft hover:text-ink">
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre>
          <code className={`hljs language-${block.language}`} dangerouslySetInnerHTML={{ __html: block.html }} />
        </pre>
      </div>

      {error && (
        <p role="alert" className="mt-2 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}
      {sql && (
        <div className="mt-2">
          <RunOutput run={sql.run} durationMs={sql.durationMs} />
        </div>
      )}
      {shell && (
        <pre className="terminal mt-2 max-h-80 overflow-auto rounded-md p-3">
          {shell.stdout}
          {shell.stderr && <span className="stderr">{shell.stderr}</span>}
        </pre>
      )}
    </div>
  );
}
