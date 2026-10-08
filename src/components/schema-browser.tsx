"use client";

import { useState } from "react";

export interface TableColumn {
  name: string;
  type: string;
  nullable: boolean;
  key?: "PK" | "FK";
  references?: string;
}

export interface DatasetSchema {
  slug: string;
  name: string;
  description: string;
  tables: { name: string; rowCount: number; columns: TableColumn[] }[];
  /** table → column names, for the editor's completion. */
  completion: Record<string, string[]>;
}

export const toCompletion = (tables: { name: string; columns: TableColumn[] }[]) =>
  Object.fromEntries(tables.map((t) => [t.name, t.columns.map((c) => c.name)]));

type Table = DatasetSchema["tables"][number];

function Columns({ table }: { table: Table }) {
  return (
    <ul className="bg-surface-2 px-4 py-2 font-mono text-xs">
      {table.columns.map((c) => (
        <li key={c.name} className="flex gap-2 py-0.5">
          <span className="w-40 shrink-0">{c.name}</span>
          <span className="text-ink-faint">{c.type}</span>
          {c.key && <span className={c.key === "PK" ? "text-accent" : "text-ink-soft"}>{c.key}</span>}
          {c.references && <span className="text-ink-faint">→ {c.references}</span>}
          {!c.nullable && <span className="text-ink-faint">not null</span>}
        </li>
      ))}
    </ul>
  );
}

/**
 * The dataset's tables, columns and keys — and a one-click peek at the rows.
 * `inUse` names the tables the current exercise works with: those are listed first and
 * opened, because you should never have to hunt for the columns you are being asked about.
 */
export function SchemaBrowser({ schema, onUse, inUse = [] }: { schema: DatasetSchema; onUse?: (sql: string) => void; inUse?: string[] }) {
  const used = schema.tables.filter((t) => inUse.includes(t.name));
  const rest = schema.tables.filter((t) => !inUse.includes(t.name));
  // Toggled names flip whatever the default was, so the exercise's tables start open and the rest closed.
  const [toggled, setToggled] = useState<string[]>([]);
  const [extra, setExtra] = useState(false);

  const row = (table: Table, highlighted: boolean) => {
    const isOpen = toggled.includes(table.name) !== highlighted;
    return (
      <li key={table.name}>
        <div className="flex items-center gap-2 px-4 py-2">
          <button
            type="button"
            onClick={() => setToggled((t) => (t.includes(table.name) ? t.filter((n) => n !== table.name) : [...t, table.name]))}
            aria-expanded={isOpen}
            className="flex-1 text-left font-mono hover:text-accent"
          >
            {highlighted && <span aria-hidden="true" className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-accent align-middle" />}
            {table.name}
            <span className="ml-2 font-sans text-xs text-ink-faint">{table.rowCount.toLocaleString("en-US")} rows</span>
          </button>
          {onUse && (
            <button type="button" onClick={() => onUse(`SELECT *\nFROM ${table.name}\nLIMIT 20;`)} className="rounded border px-2 py-0.5 text-xs text-ink-soft hover:text-ink">
              Peek
            </button>
          )}
        </div>
        {isOpen && <Columns table={table} />}
      </li>
    );
  };

  return (
    <section className="rounded-card border bg-surface">
      <div className="flex items-baseline justify-between border-b px-4 py-2.5">
        <h3 className="text-sm font-semibold">{used.length ? "Tables in this exercise" : `${schema.name} schema`}</h3>
        <span className="text-xs text-ink-faint">{used.length ? schema.name : `${schema.tables.length} tables`}</span>
      </div>
      <ul className="divide-y text-sm">{used.length ? used.map((t) => row(t, true)) : schema.tables.map((t) => row(t, false))}</ul>
      {used.length > 0 && rest.length > 0 && (
        <div className="border-t">
          <button type="button" onClick={() => setExtra((e) => !e)} aria-expanded={extra} className="w-full px-4 py-2 text-left text-xs text-ink-faint hover:text-ink">
            {extra ? "Hide" : "Show"} the other {rest.length} tables in {schema.name}
          </button>
          {extra && <ul className="divide-y border-t text-sm">{rest.map((t) => row(t, false))}</ul>}
        </div>
      )}
    </section>
  );
}
