"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ExerciseView } from "@/lib/types";
import type { CheckResult } from "@/lib/types";
import type { RunResult } from "@/lib/types";
import { useDraft } from "@/lib/draft";
import { RunOutput } from "./results-table";
import { SchemaBrowser, type DatasetSchema } from "./schema-browser";
import { SqlEditor } from "./sql-editor";
import { Terminal, type TerminalHandle } from "./terminal";

interface SubmitResult {
  status: "CORRECT" | "INCORRECT" | "ERROR" | "TIMEOUT" | "UNSAFE";
  feedback: string;
  run?: RunResult;
  checks?: CheckResult[];
  correct: boolean;
  firstCompletion: boolean;
  xpEarned: number;
  level: number;
  leveledUp: boolean;
  streak: number;
  topicCompleted: boolean;
  newAchievements: { slug: string; title: string; description: string }[];
  explanationHtml?: string;
  solution?: string;
}

interface Props {
  exercise: ExerciseView;
  schema?: DatasetSchema | null;
  /** What "Next" does once this one is solved: another exercise here, or the next topic. */
  next?: { label: string; href?: string; onClick?: () => void } | null;
}

const DIFFICULTY_LABEL = { BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced" } as const;

/** One exercise, start to finish: prompt, workspace, verification, explanation, next step. */
export function ExercisePanel({ exercise, schema, next }: Props) {
  const router = useRouter();
  const isSql = exercise.kind === "SQL";
  // unsent code survives switching to the lesson or another exercise and back
  const [code, setCode] = useDraft(`exercise:${exercise.slug}`, exercise.progress.lastCode ?? exercise.starterCode);
  const [hints, setHints] = useState<string[]>([]);
  const [revealed, setRevealed] = useState<string | null>(exercise.solution ?? null);
  const [run, setRun] = useState<{ run: RunResult; durationMs: number } | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);
  const [busy, setBusy] = useState<"run" | "submit" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const terminal = useRef<TerminalHandle>(null);
  const openedAt = useRef(Date.now());
  // Once solved, always solved: a later wrong attempt is reported, but never takes that back.
  const [solvedHere, setSolvedHere] = useState(false);
  const solved = solvedHere || exercise.progress.status === "COMPLETED";
  /** A wrong attempt at an exercise that is already solved: said plainly, in red. */
  const wrongAgain = !!result && !result.correct && solved;

  const post = useCallback(async (url: string, payload: unknown) => {
    const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "That didn't work.");
    return data;
  }, []);

  const doRun = useCallback(async () => {
    if (!isSql || busy) return;
    setBusy("run");
    setError(null);
    setResult(null);
    try {
      const data = await post("/api/sql/run", { sql: code, exercise: exercise.slug });
      setRun({ run: data, durationMs: data.durationMs });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }, [busy, code, exercise.slug, isSql, post]);

  const doSubmit = useCallback(async () => {
    if (busy) return;
    setBusy("submit");
    setError(null);
    try {
      const timeSpentSec = Math.round((Date.now() - openedAt.current) / 1000);
      const data: SubmitResult = isSql
        ? await post("/api/sql/submit", { sql: code, exercise: exercise.slug, timeSpentSec })
        : await post("/api/linux/submit", { exercise: exercise.slug, timeSpentSec });
      setResult(data);
      if (data.run) setRun({ run: data.run, durationMs: 0 });
      if (data.correct) {
        setSolvedHere(true);
        // the solution comes with the accepted answer, free: only asking for it before solving costs XP
        if (data.solution) setRevealed(data.solution);
        router.refresh();
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(null);
    }
  }, [busy, code, exercise.slug, isSql, post, router]);

  const askHint = async () => {
    try {
      const data = await post(`/api/exercises/${exercise.slug}`, { action: "hint", index: hints.length });
      setHints((h) => [...h, data.hint]);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const reveal = async () => {
    if (!window.confirm("Show the solution? This reduces the XP for this exercise.")) return;
    try {
      const data = await post(`/api/exercises/${exercise.slug}`, { action: "reveal" });
      setRevealed(data.solution);
      if (isSql) setCode(data.solution);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // Ctrl/Cmd+Enter runs, Ctrl/Cmd+Shift+Enter submits, from anywhere in the panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key !== "Enter") return;
      e.preventDefault();
      if (e.shiftKey || !isSql) void doSubmit();
      else void doRun();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doRun, doSubmit, isSql]);

  const hintsLeft = exercise.hintCount - Math.max(hints.length, exercise.progress.hintsUsed);
  const explanation = result?.explanationHtml ?? exercise.explanationHtml;

  return (
    <div className="space-y-5">
      <header>
        <div className="flex flex-wrap items-center gap-2 text-xs text-ink-faint">
          {exercise.isChallenge && <span className="rounded bg-warn-soft px-1.5 py-0.5 font-medium text-warn">Challenge</span>}
          <span>{DIFFICULTY_LABEL[exercise.difficulty]}</span>
          <span>· {exercise.xp} XP</span>
          {exercise.progress.attempts > 0 && <span>· {exercise.progress.attempts} attempts</span>}
          {solved && <span className="text-ok">· solved</span>}
        </div>
        <h2 className="mt-1 text-lg font-semibold tracking-tight">{exercise.title}</h2>
        {exercise.mixes.length > 0 && (
          <p className="mt-1.5 text-xs text-ink-soft">
            <span className="rounded bg-accent-soft px-1.5 py-0.5 font-medium text-accent">Mixed practice</span> brings back{" "}
            {exercise.mixes.map((m) => m.title).join(", ")}
          </p>
        )}
        {exercise.story && <p className="mt-2 text-sm text-ink-soft italic" dangerouslySetInnerHTML={{ __html: exercise.storyHtml }} />}
        <div className="prose mt-2 max-w-none text-[1rem]" dangerouslySetInnerHTML={{ __html: exercise.promptHtml }} />
      </header>

      {/* The tables come before the editor: you should never scroll to find the columns. */}
      {isSql && schema && <SchemaBrowser schema={schema} onUse={setCode} inUse={exercise.tables} />}

      {isSql ? (
        <div className="space-y-3">
          <SqlEditor
            value={code}
            onChange={setCode}
            onRun={doRun}
            onSubmit={doSubmit}
            schema={schema?.completion}
            placeholder="Write your query here. Ctrl/Cmd+Enter runs it."
            ariaLabel={`SQL editor for ${exercise.title}`}
            minHeight="11rem"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={doRun} disabled={!!busy} className="rounded-md border px-3 py-1.5 text-sm font-medium hover:border-border-strong disabled:opacity-60">
              {busy === "run" ? "Running…" : "Run"}
            </button>
            <button type="button" onClick={doSubmit} disabled={!!busy} className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
              {busy === "submit" ? "Checking…" : "Submit"}
            </button>
            {hintsLeft > 0 && !solved && (
              <button type="button" onClick={askHint} className="rounded-md border px-3 py-1.5 text-sm text-ink-soft hover:text-ink">
                Hint ({hintsLeft})
              </button>
            )}
            {!revealed && !solved && (
              <button type="button" onClick={reveal} className="rounded-md px-2 py-1.5 text-sm text-ink-faint hover:text-ink">
                Show solution
              </button>
            )}
            <span className="ml-auto hidden text-xs text-ink-faint sm:block">Ctrl/Cmd+Enter to run · +Shift to submit</span>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Terminal ref={terminal} exercise={exercise.slug} />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={doSubmit} disabled={!!busy} className="rounded-md bg-accent px-3.5 py-1.5 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
              {busy === "submit" ? "Checking…" : "Check my work"}
            </button>
            <button type="button" onClick={() => terminal.current?.reset()} className="rounded-md border px-3 py-1.5 text-sm hover:border-border-strong">
              Reset lab
            </button>
            {hintsLeft > 0 && !solved && (
              <button type="button" onClick={askHint} className="rounded-md border px-3 py-1.5 text-sm text-ink-soft hover:text-ink">
                Hint ({hintsLeft})
              </button>
            )}
            {!revealed && !solved && (
              <button type="button" onClick={reveal} className="rounded-md px-2 py-1.5 text-sm text-ink-faint hover:text-ink">
                Show solution
              </button>
            )}
          </div>
        </div>
      )}

      {hints.map((hint, i) => (
        <p key={i} className="rounded-md border-l-2 border-accent bg-accent-soft px-3 py-2 text-sm">
          <span className="font-medium">Hint {i + 1}:</span> <span dangerouslySetInnerHTML={{ __html: hint }} />
        </p>
      ))}

      {/* asked for before solving; once solved it moves down beside the explanation */}
      {revealed && !solved && (
        <section>
          <h3 className="text-sm font-semibold">Solution</h3>
          <pre className="code-block mt-1.5 overflow-x-auto p-3 font-mono text-sm whitespace-pre-wrap">{revealed}</pre>
        </section>
      )}

      {error && (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      {run && isSql && <RunOutput run={run.run} durationMs={run.durationMs || undefined} />}

      {result && (
        <section
          aria-live="polite"
          className={`rounded-card border px-4 py-3 ${result.correct ? "pop-ok border-ok bg-ok-soft" : wrongAgain ? "border-bad bg-bad-soft text-bad" : "bg-surface-2"}`}
        >
          <p className={`font-medium ${result.correct ? "text-ok" : ""}`}>{result.correct ? "Correct." : wrongAgain ? "Wrong answer." : "Not yet."}</p>
          {/* a query that failed to run already shows its error just above */}
          {!result.correct && (!result.run || result.run.status === "ok") && (
            <p className={`mt-1 text-sm whitespace-pre-wrap ${wrongAgain ? "" : "text-ink-soft"}`}>{result.feedback}</p>
          )}
          {result.checks && (
            <ul className="mt-2 space-y-1 text-sm">
              {result.checks.map((c, i) => (
                <li key={i} className={c.pass ? "text-ok" : wrongAgain ? "" : "text-ink-soft"}>
                  <span aria-hidden="true">{c.pass ? "✓" : wrongAgain ? "✗" : "○"}</span> {c.label}
                  {!c.pass && c.message && <span className={wrongAgain ? "" : "text-ink-faint"}> — {c.message}</span>}
                </li>
              ))}
            </ul>
          )}
          {wrongAgain && <p className="mt-2 text-sm text-ink-soft">You already solved this one, so it stays solved.</p>}
          {result.correct && (
            <div className="mt-2 space-y-1 text-sm text-ink-soft">
              {result.xpEarned > 0 && (
                <p>
                  +{result.xpEarned} XP{result.leveledUp && ` · level ${result.level}`}
                  {result.streak > 1 && ` · ${result.streak}-day streak`}
                </p>
              )}
              {result.topicCompleted && <p className="text-ok">Topic complete.</p>}
              {result.newAchievements.map((a) => (
                <p key={a.slug}>
                  Badge earned: <span className="font-medium text-ink">{a.title}</span> — {a.description}
                </p>
              ))}
            </div>
          )}
        </section>
      )}

      {/* solved: the model answer to compare with your own, and why it works */}
      {solved && (revealed || explanation) && (
        <section className="space-y-3 rounded-card border bg-surface px-4 py-3">
          {revealed && (
            <div>
              <h3 className="text-sm font-semibold">Solution</h3>
              <pre className="code-block mt-1.5 overflow-x-auto p-3 font-mono text-sm whitespace-pre-wrap">{revealed}</pre>
            </div>
          )}
          {explanation && (
            <div>
              <h3 className="text-sm font-semibold">Why this works</h3>
              <p className="mt-1 text-sm text-ink-soft" dangerouslySetInnerHTML={{ __html: explanation }} />
            </div>
          )}
        </section>
      )}

      {solved && next && (
        <div className="flex flex-wrap items-center gap-3 border-t pt-4">
          {next.href ? (
            <Link href={next.href} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              {next.label}
            </Link>
          ) : (
            <button type="button" onClick={next.onClick} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              {next.label}
            </button>
          )}
        </div>
      )}

    </div>
  );
}
