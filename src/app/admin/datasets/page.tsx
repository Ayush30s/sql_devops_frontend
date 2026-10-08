import type { TableColumn } from "@/lib/types";
import { api } from "@/lib/api";

export const metadata = { title: "Datasets · Admin" };

interface AdminDataset {
  slug: string;
  name: string;
  description: string;
  sqlLength: number;
  usedByTopics: number;
  usedByExercises: number;
  tables: { name: string; rowCount: number; columns: TableColumn[] }[];
}

export default async function AdminDatasetsPage() {
  const { datasets } = await api<{ datasets: AdminDataset[] }>("/api/admin/datasets");

  return (
    <div className="mx-auto max-w-5xl px-5 py-8">
      <h1 className="text-xl font-semibold tracking-tight">Datasets</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Each run replays a dataset's SQL into a throwaway schema. New datasets are added through{" "}
        <code className="rounded bg-surface-2 px-1 text-xs">POST /api/admin/datasets</code>, which rejects SQL that doesn&apos;t run.
      </p>

      <div className="mt-6 space-y-4">
        {datasets.map((d) => (
          <section key={d.slug} className="rounded-card border bg-surface">
            <div className="flex items-baseline justify-between border-b px-4 py-2.5">
              <h2 className="font-medium">
                {d.name} <span className="font-mono text-xs text-ink-faint">{d.slug}</span>
              </h2>
              <p className="text-xs text-ink-faint">
                {d.tables.length} tables · used by {d.usedByTopics} topics, {d.usedByExercises} exercises · {(d.sqlLength / 1024).toFixed(0)} KB of SQL
              </p>
            </div>
            <p className="px-4 py-2 text-sm text-ink-soft">{d.description}</p>
            <ul className="divide-y text-sm">
              {d.tables.map((t) => (
                <li key={t.name} className="px-4 py-2">
                  <p className="font-mono">
                    {t.name} <span className="text-xs text-ink-faint">{t.rowCount.toLocaleString("en-US")} rows</span>
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-ink-faint">
                    {t.columns.map((c) => `${c.name} ${c.type}${c.key === "PK" ? " PK" : ""}`).join(", ")}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
