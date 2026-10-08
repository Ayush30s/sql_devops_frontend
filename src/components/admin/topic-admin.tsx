"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** The list the page is given: lesson bodies stay on the server until you open one. */
export interface AdminTopic {
  id: string;
  slug: string;
  title: string;
  summary: string;
  difficulty: string;
  position: number;
  datasetSlug: string | null;
  prerequisites: string[];
  exercises: number;
}

type Topic = AdminTopic & { content: string };

export interface AdminCourse {
  slug: string;
  title: string;
  kind: "SQL" | "LINUX";
  modules: { slug: string; title: string; topics: AdminTopic[] }[];
}

const api = async (url: string, method = "GET", payload?: unknown) => {
  const res = await fetch(url, {
    method,
    ...(method !== "GET" && { headers: { "content-type": "application/json" }, body: payload === undefined ? "{}" : JSON.stringify(payload) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "That didn't work.");
  return data;
};

/** Topic CRUD: pick a topic, edit it in place, or create one in a module. */
export function TopicAdmin({ courses, datasets }: { courses: AdminCourse[]; datasets: { slug: string; name: string }[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<Topic | null>(null);
  const [creating, setCreating] = useState<{ courseSlug: string; moduleSlug: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Lesson bodies are fetched on demand, so the page does not ship all 81 of them. */
  const open = async (topic: AdminTopic) => {
    setError(null);
    try {
      const full = await api(`/api/admin/topics/${topic.id}`);
      setEditing({ ...topic, content: full.content ?? "" });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const save = async (topic: Topic) => {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/admin/topics/${topic.id}`, "PATCH", {
        title: topic.title,
        summary: topic.summary,
        difficulty: topic.difficulty,
        content: topic.content,
        datasetSlug: topic.datasetSlug,
        position: topic.position,
        prerequisites: topic.prerequisites,
      });
      setEditing(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const create = async (form: HTMLFormElement, courseSlug: string, moduleSlug: string) => {
    const f = new FormData(form);
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/topics", "POST", {
        courseSlug,
        moduleSlug,
        slug: String(f.get("slug")),
        title: String(f.get("title")),
        summary: String(f.get("summary") ?? ""),
        difficulty: String(f.get("difficulty") ?? "BEGINNER"),
        content: String(f.get("content") ?? ""),
        datasetSlug: String(f.get("datasetSlug") ?? "") || null,
      });
      setCreating(null);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (topic: AdminTopic) => {
    if (!window.confirm(`Delete "${topic.title}" and its ${topic.exercises} exercises? This cannot be undone.`)) return;
    setBusy(true);
    try {
      await api(`/api/admin/topics/${topic.id}`, "DELETE");
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mt-6 space-y-8">
      {error && (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      {courses.map((course) => (
        <section key={course.slug}>
          <h2 className="text-lg font-semibold">{course.title}</h2>
          <div className="mt-3 space-y-4">
            {course.modules.map((module) => (
              <div key={module.slug} className="rounded-card border bg-surface">
                <div className="flex items-center justify-between border-b px-4 py-2">
                  <h3 className="font-medium">
                    {module.title} <span className="text-xs text-ink-faint">{module.slug}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setCreating({ courseSlug: course.slug, moduleSlug: module.slug })}
                    className="rounded border px-2 py-1 text-xs hover:border-border-strong"
                  >
                    Add topic
                  </button>
                </div>
                <ul className="divide-y text-sm">
                  {module.topics.map((topic) => (
                    <li key={topic.id} className="px-4 py-2">
                      {editing?.id === topic.id ? (
                        <TopicEditor topic={editing} datasets={datasets} busy={busy} onChange={setEditing} onSave={() => save(editing)} onCancel={() => setEditing(null)} />
                      ) : (
                        <div className="flex items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="font-medium">{topic.title}</p>
                            <p className="truncate text-xs text-ink-faint">
                              {topic.slug} · {topic.difficulty.toLowerCase()} · {topic.exercises} exercises
                              {topic.datasetSlug && ` · ${topic.datasetSlug}`}
                              {topic.prerequisites.length > 0 && ` · after ${topic.prerequisites.join(", ")}`}
                            </p>
                          </div>
                          <button type="button" onClick={() => void open(topic)} className="rounded border px-2 py-1 text-xs hover:border-border-strong">
                            Edit
                          </button>
                          <button type="button" onClick={() => remove(topic)} className="rounded px-2 py-1 text-xs text-bad hover:underline">
                            Delete
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
                {creating?.moduleSlug === module.slug && creating.courseSlug === course.slug && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void create(e.currentTarget, course.slug, module.slug);
                    }}
                    className="space-y-2 border-t bg-surface-2 px-4 py-3 text-sm"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input name="slug" placeholder="slug-like-this" required pattern="[a-z0-9-]+" className="rounded-md border bg-surface px-2 py-1.5" />
                      <input name="title" placeholder="Title" required className="rounded-md border bg-surface px-2 py-1.5" />
                    </div>
                    <input name="summary" placeholder="One-line summary" className="w-full rounded-md border bg-surface px-2 py-1.5" />
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select name="difficulty" className="rounded-md border bg-surface px-2 py-1.5">
                        <option value="BEGINNER">Beginner</option>
                        <option value="INTERMEDIATE">Intermediate</option>
                        <option value="ADVANCED">Advanced</option>
                      </select>
                      <select name="datasetSlug" className="rounded-md border bg-surface px-2 py-1.5">
                        <option value="">No dataset</option>
                        {datasets.map((d) => (
                          <option key={d.slug} value={d.slug}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea name="content" rows={6} placeholder="Lesson markdown" className="w-full rounded-md border bg-surface px-2 py-1.5 font-mono text-xs" />
                    <div className="flex gap-2">
                      <button type="submit" disabled={busy} className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">
                        Create topic
                      </button>
                      <button type="button" onClick={() => setCreating(null)} className="rounded-md border px-3 py-1.5 text-xs">
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function TopicEditor({
  topic,
  datasets,
  busy,
  onChange,
  onSave,
  onCancel,
}: {
  topic: Topic;
  datasets: { slug: string; name: string }[];
  busy: boolean;
  onChange: (t: Topic) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="space-y-2 py-1">
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs text-ink-faint">Title</span>
          <input value={topic.title} onChange={(e) => onChange({ ...topic, title: e.target.value })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5" />
        </label>
        <label className="block">
          <span className="text-xs text-ink-faint">Dataset</span>
          <select value={topic.datasetSlug ?? ""} onChange={(e) => onChange({ ...topic, datasetSlug: e.target.value || null })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
            <option value="">No dataset</option>
            {datasets.map((d) => (
              <option key={d.slug} value={d.slug}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-xs text-ink-faint">Summary</span>
        <input value={topic.summary} onChange={(e) => onChange({ ...topic, summary: e.target.value })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5" />
      </label>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="block">
          <span className="text-xs text-ink-faint">Difficulty</span>
          <select value={topic.difficulty} onChange={(e) => onChange({ ...topic, difficulty: e.target.value })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5">
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </label>
        <label className="block">
          <span className="text-xs text-ink-faint">Position</span>
          <input type="number" min={0} value={topic.position} onChange={(e) => onChange({ ...topic, position: Number(e.target.value) })} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5" />
        </label>
        <label className="block">
          <span className="text-xs text-ink-faint">Prerequisites (slugs, comma-separated)</span>
          <input
            value={topic.prerequisites.join(", ")}
            onChange={(e) => onChange({ ...topic, prerequisites: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
            className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5"
          />
        </label>
      </div>
      <label className="block">
        <span className="text-xs text-ink-faint">Lesson markdown</span>
        <textarea value={topic.content} onChange={(e) => onChange({ ...topic, content: e.target.value })} rows={14} className="mt-0.5 w-full rounded-md border bg-surface px-2 py-1.5 font-mono text-xs" />
      </label>
      <div className="flex gap-2">
        <button type="button" onClick={onSave} disabled={busy} className="rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">
          {busy ? "Saving…" : "Save"}
        </button>
        <button type="button" onClick={onCancel} className="rounded-md border px-3 py-1.5 text-xs">
          Cancel
        </button>
      </div>
    </div>
  );
}
