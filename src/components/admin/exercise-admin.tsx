"use client";

import { useCallback, useEffect, useState } from "react";

interface TopicOption {
  id: string;
  slug: string;
  title: string;
  moduleTitle: string;
  courseSlug: string;
  kind: "SQL" | "LINUX";
}

interface Row {
  id: string;
  slug: string;
  title: string;
  kind: "SQL" | "LINUX";
  difficulty: string;
  xp: number;
  isChallenge: boolean;
  position: number;
  attempts: number;
  datasetSlug: string | null;
}

interface Detail {
  id: string;
  slug: string;
  kind: "SQL" | "LINUX";
  title: string;
  story: string;
  prompt: string;
  difficulty: string;
  xp: number;
  isChallenge: boolean;
  hints: string[];
  explanation: string;
  starterCode: string;
  solution: string;
  position: number;
  datasetSlug: string | null;
  verification: string | null;
  checkSql: string | null;
  setupScript: string | null;
  checks: unknown;
  stats?: { learners: number; completed: number; attempts: number; correct: number; hintsUsed: number; avgAttempts: number; avgTimeSec: number };
}

const api = async (url: string, method = "GET", payload?: unknown) => {
  const res = await fetch(url, {
    method,
    ...(method !== "GET" && { headers: { "content-type": "application/json" }, body: JSON.stringify(payload ?? {}) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "That didn't work.");
  return data;
};

const EMPTY: Omit<Detail, "id"> = {
  slug: "",
  kind: "SQL",
  title: "",
  story: "",
  prompt: "",
  difficulty: "BEGINNER",
  xp: 10,
  isChallenge: false,
  hints: [],
  explanation: "",
  starterCode: "",
  solution: "",
  position: 0,
  datasetSlug: null,
  verification: "UNORDERED_RESULT",
  checkSql: null,
  setupScript: null,
  checks: null,
};

/** Full exercise CRUD, including the verification settings that decide correctness. */
export function ExerciseAdmin({ topics, datasets }: { topics: TopicOption[]; datasets: { slug: string; name: string }[] }) {
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [rows, setRows] = useState<Row[]>([]);
  const [draft, setDraft] = useState<(Omit<Detail, "id"> & { id?: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const topic = topics.find((t) => t.id === topicId);

  const load = useCallback(async () => {
    if (!topicId) return;
    try {
      setRows((await api(`/api/admin/exercises?topic=${topicId}`)).exercises);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [topicId]);

  useEffect(() => {
    void load();
  }, [load]);

  const edit = async (id: string) => {
    setError(null);
    try {
      const data = await api(`/api/admin/exercises/${id}`);
      setDraft({ ...data, checks: data.checks });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const save = async () => {
    if (!draft) return;
    setBusy(true);
    setError(null);
    const payload = {
      ...draft,
      hints: draft.hints.filter((h) => h.trim()),
      checks: draft.kind === "LINUX" ? draft.checks : undefined,
      verification: draft.kind === "SQL" ? draft.verification : undefined,
      checkSql: draft.checkSql || null,
      setupScript: draft.setupScript || null,
    };
    try {
      if (draft.id) await api(`/api/admin/exercises/${draft.id}`, "PATCH", { ...payload, id: undefined, slug: undefined, kind: undefined });
      else await api("/api/admin/exercises", "POST", { ...payload, topicId });
      setDraft(null);
      await load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (row: Row) => {
    if (!window.confirm(`Delete "${row.title}"? Learner attempts for it are deleted too.`)) return;
    try {
      await api(`/api/admin/exercises/${row.id}`, "DELETE");
      await load();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <div className="mt-6 space-y-5">
      <label className="block text-sm">
        <span className="text-xs text-ink-faint">Topic</span>
        <select value={topicId} onChange={(e) => setTopicId(e.target.value)} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
          {topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.courseSlug} · {t.moduleTitle} · {t.title}
            </option>
          ))}
        </select>
      </label>

      {error && (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      <div className="rounded-card border bg-surface">
        <div className="flex items-center justify-between border-b px-4 py-2">
          <h2 className="text-sm font-medium">{rows.length} exercises</h2>
          <button
            type="button"
            onClick={() => setDraft({ ...EMPTY, kind: topic?.kind ?? "SQL", position: rows.length, verification: topic?.kind === "LINUX" ? null : "UNORDERED_RESULT" })}
            className="rounded border px-2 py-1 text-xs hover:border-border-strong"
          >
            New exercise
          </button>
        </div>
        <ul className="divide-y text-sm">
          {rows.map((row) => (
            <li key={row.id} className="flex items-center gap-3 px-4 py-2">
              <div className="min-w-0 flex-1">
                <p className="font-medium">
                  {row.title} {row.isChallenge && <span className="text-xs text-warn">challenge</span>}
                </p>
                <p className="truncate text-xs text-ink-faint">
                  {row.slug} · {row.kind} · {row.difficulty.toLowerCase()} · {row.xp} XP · {row.attempts} attempts
                </p>
              </div>
              <button type="button" onClick={() => edit(row.id)} className="rounded border px-2 py-1 text-xs hover:border-border-strong">
                Edit
              </button>
              <button type="button" onClick={() => remove(row)} className="rounded px-2 py-1 text-xs text-bad hover:underline">
                Delete
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="px-4 py-3 text-ink-faint">No exercises in this topic yet.</li>}
        </ul>
      </div>

      {draft && (
        <section className="rounded-card border bg-surface p-4">
          <h2 className="font-medium">{draft.id ? `Edit ${draft.slug}` : "New exercise"}</h2>
          {draft.stats && (
            <p className="mt-1 text-xs text-ink-faint">
              {draft.stats.learners} learners · {draft.stats.completed} completed · {draft.stats.attempts} attempts · {draft.stats.avgAttempts} avg attempts ·{" "}
              {draft.stats.hintsUsed} hints used · {draft.stats.avgTimeSec}s average
            </p>
          )}

          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {!draft.id && (
              <Text label="Slug" value={draft.slug} onChange={(v) => setDraft({ ...draft, slug: v })} mono />
            )}
            <Text label="Title" value={draft.title} onChange={(v) => setDraft({ ...draft, title: v })} />
            <label className="block">
              <span className="text-xs text-ink-faint">Difficulty</span>
              <select value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: e.target.value })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </label>
            <label className="block">
              <span className="text-xs text-ink-faint">XP</span>
              <input type="number" min={0} max={500} value={draft.xp} onChange={(e) => setDraft({ ...draft, xp: Number(e.target.value) })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5" />
            </label>
            <label className="flex items-center gap-2 pt-5">
              <input type="checkbox" checked={draft.isChallenge} onChange={(e) => setDraft({ ...draft, isChallenge: e.target.checked })} />
              Challenge
            </label>
            {draft.kind === "SQL" && (
              <>
                <label className="block">
                  <span className="text-xs text-ink-faint">Dataset (blank = the topic's)</span>
                  <select value={draft.datasetSlug ?? ""} onChange={(e) => setDraft({ ...draft, datasetSlug: e.target.value || null })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
                    <option value="">Topic default</option>
                    {datasets.map((d) => (
                      <option key={d.slug} value={d.slug}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-ink-faint">Verification</span>
                  <select value={draft.verification ?? "UNORDERED_RESULT"} onChange={(e) => setDraft({ ...draft, verification: e.target.value })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
                    {["UNORDERED_RESULT", "ORDERED_RESULT", "EXACT_RESULT", "ROW_COUNT", "SCHEMA", "CUSTOM"].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>

          <Area label="Story (optional)" value={draft.story} onChange={(v) => setDraft({ ...draft, story: v })} rows={2} />
          <Area label="Prompt" value={draft.prompt} onChange={(v) => setDraft({ ...draft, prompt: v })} rows={3} />
          <Area label="Solution" value={draft.solution} onChange={(v) => setDraft({ ...draft, solution: v })} rows={5} mono />
          <Area label="Hints (one per line)" value={draft.hints.join("\n")} onChange={(v) => setDraft({ ...draft, hints: v.split("\n") })} rows={3} />
          <Area label="Explanation" value={draft.explanation} onChange={(v) => setDraft({ ...draft, explanation: v })} rows={3} />
          <Area label="Starter code" value={draft.starterCode} onChange={(v) => setDraft({ ...draft, starterCode: v })} rows={2} mono />

          {draft.kind === "SQL" ? (
            <Area label="Check SQL (for SCHEMA / CUSTOM verification)" value={draft.checkSql ?? ""} onChange={(v) => setDraft({ ...draft, checkSql: v })} rows={3} mono />
          ) : (
            <>
              <Area label="Setup script (bash, runs as root in a fresh lab)" value={draft.setupScript ?? ""} onChange={(v) => setDraft({ ...draft, setupScript: v })} rows={3} mono />
              <Area
                label="Checks (JSON array)"
                value={JSON.stringify(draft.checks ?? [], null, 2)}
                onChange={(v) => {
                  try {
                    setDraft({ ...draft, checks: JSON.parse(v) });
                    setError(null);
                  } catch {
                    setError("The checks must be valid JSON.");
                  }
                }}
                rows={8}
                mono
              />
            </>
          )}

          <div className="mt-3 flex gap-2">
            <button type="button" onClick={save} disabled={busy} className="rounded-md bg-accent px-3 py-1.5 text-sm font-medium text-white disabled:opacity-60">
              {busy ? "Saving…" : "Save"}
            </button>
            <button type="button" onClick={() => setDraft(null)} className="rounded-md border px-3 py-1.5 text-sm">
              Cancel
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function Text({ label, value, onChange, mono }: { label: string; value: string; onChange: (v: string) => void; mono?: boolean }) {
  return (
    <label className="block">
      <span className="text-xs text-ink-faint">{label}</span>
      <input value={value} onChange={(e) => onChange(e.target.value)} className={`mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5 ${mono ? "font-mono text-xs" : ""}`} />
    </label>
  );
}

function Area({ label, value, onChange, rows, mono }: { label: string; value: string; onChange: (v: string) => void; rows: number; mono?: boolean }) {
  return (
    <label className="mt-3 block text-sm">
      <span className="text-xs text-ink-faint">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} className={`mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5 ${mono ? "font-mono text-xs" : ""}`} />
    </label>
  );
}
