"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDraft } from "@/lib/draft";
import type { IncidentResolution, IncidentRunView, IncidentView, RunResult } from "@/lib/types";
import { IncidentReport } from "./incident-report";
import { RunOutput } from "./results-table";
import { SqlEditor } from "./sql-editor";
import { Terminal } from "./terminal";

async function post<T>(url: string, payload: unknown = {}): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "That didn't work.");
  return data as T;
}

/** "02:17:43": the incident's own clock, the one the server and the database live by (UTC). */
const storyTime = (realMs: number, clock: number) => new Date(realMs + clock).toISOString().slice(11, 19);

const TONE = { ok: "", warn: "text-warn", bad: "text-bad" } as const;
const STATUS = {
  INVESTIGATING: ["Investigating", "bg-warn-soft text-warn"],
  RESOLVED: ["Resolved", "bg-ok-soft text-ok"],
  GAVE_UP: ["Gave up", "bg-bad-soft text-bad"],
} as const;
const HINT_KIND = { concept: "The idea", direction: "Where to look", command: "The commands" } as const;

const label = "text-xs font-semibold tracking-wide text-ink-faint uppercase";

/**
 * One production incident: the page that interrupts you, then the investigation (the server's
 * terminal, the monitoring, the production database), then, once it is finished, the report.
 */
export function IncidentRoom({ initial }: { initial: IncidentView }) {
  const [view, setView] = useState(initial);
  return view.run ? <Investigation view={view} run={view.run} setView={setView} /> : <Page view={view} onStart={setView} />;
}

/** The alert, and nothing else: no hint of what is wrong. */
function Page({ view, onStart }: { view: IncidentView; onStart: (v: IncidentView) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const start = async () => {
    setBusy(true);
    setError(null);
    try {
      onStart(await post<IncidentView>(`/api/incidents/${view.code}/start`));
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };
  return (
    <div className="mx-auto max-w-2xl px-5 py-10 md:py-16">
      <div className="rounded-card border-2 border-bad bg-surface p-6 shadow-sm md:p-8" role="alert">
        <p className="flex flex-wrap items-center gap-2 font-mono text-xs text-ink-faint">
          <span>{view.code}</span>
          <span className="rounded bg-bad px-1.5 py-0.5 font-semibold text-white">{view.severity}</span>
          <span>Level {view.level}</span>
        </p>
        <pre className="mt-5 font-mono text-[0.95rem] leading-relaxed whitespace-pre-wrap">{view.alert}</pre>
        <button
          type="button"
          onClick={start}
          disabled={busy}
          className="mt-6 rounded-md bg-bad px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60"
        >
          {busy ? "Connecting to prod-api-01…" : "Investigate"}
        </button>
        {error && (
          <p role="alert" className="mt-3 text-sm text-bad">
            {error}
          </p>
        )}
      </div>
      <p className="mt-4 text-center text-xs text-ink-faint">Nobody will tell you what is wrong. The clock starts when you investigate.</p>
    </div>
  );
}

function Investigation({ view, run, setView }: { view: IncidentView; run: IncidentRunView; setView: React.Dispatch<React.SetStateAction<IncidentView>> }) {
  const code = view.code;
  const finished = run.status !== "INVESTIGATING";
  const [now, setNow] = useState(() => Date.now());
  const [justFinished, setJustFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (finished) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [finished]);

  // every command and query answers with the monitoring as it is now
  const update = useCallback((next: unknown) => next && setView((v) => ({ ...v, run: next as IncidentRunView })), [setView]);

  const act = async (url: string, question?: string) => {
    if (question && !window.confirm(question)) return;
    setError(null);
    try {
      const next = await post<IncidentView>(url);
      setJustFinished(next.run?.status !== "INVESTIGATING");
      setView(next);
    } catch (err) {
      setError((err as Error).message);
    }
  };
  const alertTime = view.startsAt.slice(11, 16);
  const startOver = () =>
    act(`/api/incidents/${code}/start`, `Start the incident over? The server and the database go back to ${alertTime}, and every change you made is undone.`);
  const giveUp = () =>
    act(
      `/api/incidents/${code}/give-up`,
      "Give up and see the answer? The run ends with the report; root cause, fix, verification and prevention score nothing, and giving up costs 20 points.",
    );

  const clock = storyTime(finished && run.resolvedAt ? Date.parse(run.resolvedAt) : now, run.clock);
  const [status, tone] = STATUS[run.status];

  return (
    <div className="mx-auto max-w-7xl px-5 py-6 md:py-8">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-ink-faint">
            <Link href="/incidents" className="hover:text-ink">
              Incidents
            </Link>
            <span>/</span>
            <span>{code}</span>
            <span className="rounded bg-bad-soft px-1.5 py-0.5 font-semibold text-bad">{view.severity}</span>
            <span>Level {view.level}</span>
            <span>{view.usersAffected.toLocaleString("en")} users affected</span>
          </p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight">{view.title}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-mono text-lg tabular-nums" title="The server's clock (UTC)">
            <span className="sr-only">Incident time: </span>
            {clock} <span className="text-xs text-ink-faint">UTC</span>
          </p>
          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tone}`}>{status}</span>
          {!finished && (
            <>
              <button type="button" onClick={startOver} className="rounded-md border px-3 py-1.5 text-xs hover:border-border-strong">
                Start over
              </button>
              <button type="button" onClick={giveUp} className="rounded-md border px-3 py-1.5 text-xs text-bad hover:border-bad">
                Give up
              </button>
            </>
          )}
        </div>
      </header>
      {error && (
        <p role="alert" className="mt-3 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      <div aria-live="polite" className="mt-4 space-y-2">
        {run.alerts.length ? (
          run.alerts.map((a) => (
            <p key={a} className="rounded-card border border-bad bg-bad-soft px-3 py-2 text-sm font-medium text-bad">
              <span className="mr-2 font-mono text-xs tracking-wide">FIRING</span>
              {a}
            </p>
          ))
        ) : (
          <p className="rounded-card border border-ok bg-ok-soft px-3 py-2 text-sm font-medium text-ok">No alerts firing.</p>
        )}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <section className="min-w-0 lg:col-span-3" aria-labelledby="server">
          <h2 id="server" className="mb-2 text-sm font-semibold">
            prod-api-01 <span className="font-normal text-ink-faint">· the order API&apos;s server</span>
          </h2>
          {/* a restarted incident is a new server: the terminal starts over with it */}
          <Terminal
            key={run.startedAt}
            base={`/api/incidents/${code}/terminal`}
            height="28rem"
            greeting="prod-api-01 · Ubuntu 24.04 · you are on call. Runbooks are in ~/runbooks."
            onCommand={(data) => update(data.incident)}
          />
        </section>
        <aside className="min-w-0 space-y-4 lg:col-span-2">
          <section className="rounded-card border bg-surface p-3">
            <h2 className={label}>Monitoring</h2>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2">
              {run.metrics.map((m) => (
                <div key={m.label} className="min-w-0">
                  <dt className="truncate text-xs text-ink-faint">{m.label}</dt>
                  <dd className={`font-mono text-sm font-medium tabular-nums ${TONE[m.status]}`}>{m.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <Hints code={code} run={run} onView={setView} />
          <Briefing view={view} />
          <section className="rounded-card border bg-surface p-3 text-sm">
            <h2 className={label}>
              Changes to production <span className="tabular-nums">({run.changes.length})</span>
            </h2>
            {run.changes.length ? (
              <ol className="mt-2 max-h-56 space-y-2 overflow-y-auto">
                {run.changes.map((c, i) => (
                  <li key={i}>
                    <pre className="code-block overflow-x-auto p-2 font-mono text-xs whitespace-pre-wrap">{c}</pre>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="mt-1.5 text-ink-faint">None yet. Every statement that changes {view.briefing.database} is recorded here.</p>
            )}
          </section>
        </aside>
      </div>

      <SqlConsole key={run.startedAt} code={code} database={view.briefing.database} onRun={update} />

      {finished && view.report ? (
        <Finished scroll={justFinished}>
          <IncidentReport report={view.report} />
          <div className="mt-8 flex flex-wrap items-center gap-4 text-sm">
            <button type="button" onClick={() => act(`/api/incidents/${code}/start`)} className="rounded-md bg-accent px-4 py-2 font-medium text-white hover:opacity-90">
              Run it again
            </button>
            <Link href="/incidents/history" className="text-accent hover:underline">
              Your incident history
            </Link>
            <Link href="/incidents" className="text-accent hover:underline">
              Back to the incidents
            </Link>
          </div>
        </Finished>
      ) : (
        <Resolve
          view={view}
          onResolved={(v) => {
            setJustFinished(true);
            setView(v);
          }}
        />
      )}
    </div>
  );
}

function Briefing({ view }: { view: IncidentView }) {
  const b = view.briefing;
  return (
    <section className="rounded-card border bg-surface p-3 text-sm">
      <h2 className={label}>Briefing</h2>
      <p className="mt-1.5 text-ink-soft">{b.impact}</p>
      <h3 className="mt-3 text-xs font-semibold">Symptoms</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink-soft">
        {b.symptoms.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      <h3 className="mt-3 text-xs font-semibold">Hosts</h3>
      <ul className="mt-1 space-y-0.5 text-ink-soft">
        {b.hosts.map((h) => (
          <li key={h.name}>
            <span className="font-mono text-ink">{h.name}</span>: {h.role}
          </li>
        ))}
      </ul>
      <h3 className="mt-3 text-xs font-semibold">You have</h3>
      <ul className="mt-1 list-disc space-y-0.5 pl-5 text-ink-soft">
        {b.tools.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      {view.architecture && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs font-semibold">Architecture</summary>
          <pre className="mt-1.5 overflow-x-auto font-mono text-xs leading-snug">{view.architecture}</pre>
        </details>
      )}
    </section>
  );
}

/** Hints on request, cheapest first: the idea, where to look, then the commands. Each one costs 5 points. */
function Hints({ code, run, onView }: { code: string; run: IncidentRunView; onView: (v: IncidentView) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ask = async () => {
    setBusy(true);
    setError(null);
    try {
      onView(await post<IncidentView>(`/api/incidents/${code}/hint`));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="rounded-card border bg-surface p-3 text-sm" aria-labelledby="hints">
      <h2 id="hints" className={label}>
        Hints <span className="tabular-nums">({run.hints.length} used)</span>
      </h2>
      {run.hints.length ? (
        <ol className="mt-2 space-y-2.5">
          {run.hints.map((h) => (
            <li key={h.level}>
              <p className="text-xs font-semibold">{HINT_KIND[h.kind] ?? h.kind}</p>
              {h.kind === "command" ? (
                <pre className="code-block mt-1 overflow-x-auto p-2 font-mono text-xs whitespace-pre-wrap">{h.text}</pre>
              ) : (
                <p className="mt-0.5 text-ink-soft">{h.text}</p>
              )}
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-1.5 text-ink-faint">Stuck? Each hint costs 5 points: first the idea, then where to look, then the commands.</p>
      )}
      {run.status === "INVESTIGATING" && run.hintsLeft > 0 && (
        <button type="button" onClick={ask} disabled={busy} className="mt-3 rounded-md border px-3 py-1.5 text-xs font-medium hover:border-border-strong disabled:opacity-60">
          {busy ? "…" : `Show a hint (−5 points, ${run.hintsLeft} left)`}
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 text-xs text-bad">
          {error}
        </p>
      )}
    </section>
  );
}

type SqlAnswer = (RunResult & { incident: IncidentRunView }) | { confirm: { reason: string } };

/** The production database. What changes data stays changed for this incident (and is listed above). */
function SqlConsole({ code, database, onRun }: { code: string; database: string; onRun: (run: unknown) => void }) {
  const [sql, setSql] = useDraft(`incident:${code}:sql`, "");
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    if (busy || !sql.trim()) return;
    setBusy(true);
    setError(null);
    try {
      let data = await post<SqlAnswer>(`/api/incidents/${code}/sql`, { sql });
      if ("confirm" in data) {
        if (!window.confirm(`This is production. ${data.confirm.reason}\n\nRun it anyway?`)) return;
        data = await post<SqlAnswer>(`/api/incidents/${code}/sql`, { sql, confirmed: true });
        if ("confirm" in data) return;
      }
      setResult(data);
      onRun(data.incident);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }, [busy, code, onRun, sql]);

  return (
    <section className="mt-6" aria-labelledby="sql-console">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="sql-console" className="text-sm font-semibold">
          SQL console <span className="font-mono font-normal text-ink-faint">{database}=&gt;</span>
        </h2>
        <p className="text-xs text-bad">Production, read-write: what you change stays changed, and is recorded.</p>
      </div>
      <SqlEditor value={sql} onChange={setSql} onRun={run} placeholder="Ctrl/Cmd+Enter runs your SQL." ariaLabel={`SQL console for ${database}`} minHeight="7rem" />
      <div className="mt-2 flex items-center gap-3">
        <button type="button" onClick={run} disabled={busy} className="rounded-md border px-3 py-1.5 text-sm font-medium hover:border-border-strong disabled:opacity-60">
          {busy ? "Running…" : "Run"}
        </button>
        <span className="text-xs text-ink-faint">Ctrl/Cmd+Enter</span>
      </div>
      {error && (
        <p role="alert" className="mt-3 rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}
      {result && (
        <div className="mt-3">
          <RunOutput run={result} />
        </div>
      )}
    </section>
  );
}

/** Closing the incident: the system must have recovered, and you must say what caused it and what stops it recurring. */
function Resolve({ view, onResolved }: { view: IncidentView; onResolved: (v: IncidentView) => void }) {
  const [answer, setAnswer] = useState<string | null>(null);
  const [prevention, setPrevention] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; tone: "bad" | "warn" } | null>(null);
  const [busy, setBusy] = useState(false);
  const asksPrevention = !!view.diagnosis.prevention;
  const ready = !!answer && (!asksPrevention || !!prevention);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setBusy(true);
    setMessage(null);
    try {
      const r = await post<IncidentResolution>(`/api/incidents/${view.code}/resolve`, { answer, prevention });
      if (r.resolved) onResolved(r.incident);
      else setMessage({ text: `${r.message} (−5 points)`, tone: r.reason === "not-recovered" ? "bad" : "warn" });
    } catch (err) {
      setMessage({ text: (err as Error).message, tone: "bad" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-8 rounded-card border bg-surface p-4 md:p-5" aria-labelledby="resolve">
      <h2 id="resolve" className="text-base font-semibold">
        Resolve the incident
      </h2>
      <p className="mt-1 text-sm text-ink-soft">
        Close it once the system has recovered and you can say what caused it. The answer is checked against the system, not just against the question, and a
        wrong conclusion costs 5 points.
      </p>
      <form onSubmit={submit} className="mt-4 space-y-5">
        <Choice name="answer" question={view.diagnosis} value={answer} onChange={setAnswer} />
        {view.diagnosis.prevention && <Choice name="prevention" question={view.diagnosis.prevention} value={prevention} onChange={setPrevention} />}
        <button type="submit" disabled={!ready || busy} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
          {busy ? "Checking…" : "Resolve incident"}
        </button>
        {message && (
          <p role="alert" className={`rounded-md px-3 py-2 text-sm ${message.tone === "bad" ? "bg-bad-soft text-bad" : "bg-warn-soft text-warn"}`}>
            {message.text}
          </p>
        )}
      </form>
    </section>
  );
}

function Choice({
  name,
  question,
  value,
  onChange,
}: {
  name: string;
  question: { question: string; options: { id: string; text: string }[] };
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-medium">{question.question}</legend>
      <div className="mt-2 space-y-1.5">
        {question.options.map((o) => (
          <label key={o.id} className="flex cursor-pointer items-start gap-2.5 rounded-md border px-3 py-2 text-sm has-[:checked]:border-accent has-[:checked]:bg-accent-soft">
            <input type="radio" name={name} value={o.id} checked={value === o.id} onChange={() => onChange(o.id)} className="mt-1" />
            <span>{o.text}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** The finished run's report, scrolled into view the moment the run ends. */
function Finished({ scroll, children }: { scroll: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    if (scroll) ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [scroll]);
  return (
    <section ref={ref} className="pop-ok mt-8 scroll-mt-4 rounded-card border bg-surface p-5 md:p-6">
      {children}
    </section>
  );
}
