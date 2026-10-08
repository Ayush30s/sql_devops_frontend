/**
 * Small, dependency-free charts shared by the admin analytics and the learner's progress page.
 * Every one of them is a plain CSS drawing plus a screen-reader table of the same numbers.
 */

export function StatCard({ label, value, note, tone }: { label: string; value: string | number; note?: string; tone?: "ok" | "warn" | "bad" }) {
  const colour = tone === "ok" ? "text-ok" : tone === "warn" ? "text-warn" : tone === "bad" ? "text-bad" : "";
  return (
    <div className="rounded-card border bg-surface px-4 py-3">
      <dt className="text-xs tracking-wide text-ink-faint uppercase">{label}</dt>
      <dd className={`mt-0.5 text-xl font-semibold ${colour}`}>{typeof value === "number" ? value.toLocaleString("en-US") : value}</dd>
      {note && <dd className="mt-0.5 text-xs text-ink-faint">{note}</dd>}
    </div>
  );
}

export function Meter({ value, label, tone = "accent", height = "h-2" }: { value: number; label: string; tone?: "accent" | "ok" | "warn"; height?: string }) {
  const bar = tone === "ok" ? "bg-ok" : tone === "warn" ? "bg-warn" : "bg-accent";
  return (
    <div className={`${height} overflow-hidden rounded-full bg-surface-2`} role="img" aria-label={label}>
      <div className={`meter-fill h-full ${bar}`} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export interface Series {
  label: string;
  colour: string;
  values: number[];
  /** Scale this series on its own axis (used when counts differ by an order of magnitude). */
  ownScale?: boolean;
}

/** Grouped vertical bars over a list of days. */
export function BarChart({ days, series, height = "h-28", caption }: { days: string[]; series: Series[]; height?: string; caption: string }) {
  const peakOf = (s: Series) => Math.max(1, ...s.values);
  const sharedPeak = Math.max(1, ...series.filter((s) => !s.ownScale).flatMap((s) => s.values));

  return (
    <figure>
      <div className={`flex ${height} items-end gap-1`} role="img" aria-label={caption}>
        {days.map((day, i) => (
          <div key={day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <div
              className="flex h-full w-full items-end justify-center gap-[2px]"
              title={`${day}: ${series.map((s) => `${s.values[i]} ${s.label.toLowerCase()}`).join(", ")}`}
            >
              {series.map((s) => (
                <span
                  key={s.label}
                  className={`bar-grow ${s.colour} w-full max-w-2 rounded-t-sm`}
                  style={{ height: `${(s.values[i] / (s.ownScale ? peakOf(s) : sharedPeak)) * 100}%`, minHeight: s.values[i] > 0 ? "2px" : "0" }}
                />
              ))}
            </div>
            <span className="text-[0.6rem] text-ink-faint">{day.slice(8)}</span>
          </div>
        ))}
      </div>
      <Legend series={series} />
      <figcaption className="sr-only">
        <table>
          <caption>{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Day</th>
              {series.map((s) => (
                <th key={s.label} scope="col">
                  {s.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {days.map((day, i) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                {series.map((s) => (
                  <td key={s.label}>{s.values[i]}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}

export function Legend({ series }: { series: { label: string; colour: string; ownScale?: boolean }[] }) {
  return (
    <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-faint">
      {series.map((s) => (
        <li key={s.label}>
          <span className={`mr-1.5 inline-block h-2 w-2 rounded-sm align-middle ${s.colour}`} aria-hidden="true" />
          {s.label}
          {s.ownScale && " (own scale)"}
        </li>
      ))}
    </ul>
  );
}

/** A calendar of practice days, newest column last — one square per day, like a contribution graph. */
export function DayGrid({ days, caption }: { days: { day: string; count: number }[]; caption: string }) {
  const peak = Math.max(1, ...days.map((d) => d.count));
  const shade = (n: number) => (n === 0 ? "bg-surface-2" : n / peak > 0.66 ? "bg-ok" : n / peak > 0.33 ? "bg-ok/70" : "bg-ok/40");
  // Start on a Monday so the rows read as weekdays.
  const pad = (new Date(`${days[0]?.day ?? "2026-01-05"}T00:00:00Z`).getUTCDay() + 6) % 7;

  return (
    <figure>
      {/* inline-grid keeps the columns as narrow as the squares instead of stretching to the card */}
      <div className="inline-grid grid-flow-col grid-rows-7 gap-[3px]" role="img" aria-label={caption}>
        {Array.from({ length: pad }, (_, i) => (
          <span key={`pad-${i}`} className="h-3 w-3" />
        ))}
        {days.map((d) => (
          <span key={d.day} className={`cell h-3 w-3 rounded-[3px] ${shade(d.count)}`} title={`${d.day}: ${d.count === 0 ? "nothing" : `${d.count} solved`}`} />
        ))}
      </div>
      <figcaption className="sr-only">
        <table>
          <caption>{caption}</caption>
          <tbody>
            {days.map((d) => (
              <tr key={d.day}>
                <th scope="row">{d.day}</th>
                <td>{d.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </figcaption>
    </figure>
  );
}
