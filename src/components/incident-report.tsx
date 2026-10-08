import type { IncidentReport as Report } from "@/lib/types";

const h3 = "mt-6 text-sm font-semibold";
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const prose = "mt-1.5 max-w-3xl text-sm leading-relaxed text-ink-soft";

/**
 * The post-incident report of a finished run: the score and how it was earned, then the postmortem
 * (summary, impact, timeline, root cause, contributing factors, detection, resolution, verification,
 * prevention, monitoring, what to notice earlier), with the learner's own actions in it.
 */
export function IncidentReport({ report: r }: { report: Report }) {
  const [how, ...code] = r.resolution.fix.split("\n\n");
  const story = r.timeline.filter((t) => t.kind === "story");
  const yours = r.timeline.filter((t) => t.kind !== "story");
  const resolved = r.outcome === "resolved";

  return (
    <article aria-labelledby={`report-${r.runId}`}>
      <p className={`text-xs font-semibold tracking-wide uppercase ${resolved ? "text-ok" : "text-warn"}`}>
        {resolved ? "Resolved" : "Gave up"}
        {r.minutes !== null && ` after ${r.minutes} min`} · {count(r.stats.commands, "command")} · {count(r.stats.queries, "query", "queries")} ·{" "}
        {count(r.stats.hints, "hint")} · {count(r.stats.changes, "change")} to the database
      </p>
      <h2 id={`report-${r.runId}`} className="mt-1 text-lg font-semibold">
        Post-incident report
      </h2>

      <Score report={r} />

      <h3 className={h3}>Summary</h3>
      <p className={prose}>{r.summary}</p>
      <h3 className={h3}>Impact</h3>
      <p className={prose}>{r.impact}</p>

      <h3 className={h3}>Timeline</h3>
      <div className="mt-1.5 grid gap-4 md:grid-cols-2">
        <Timeline title="Before you were paged" items={story} />
        <Timeline title="Your investigation (server time, UTC)" items={yours} />
      </div>

      <h3 className={h3}>Root cause</h3>
      <p className={prose}>{r.rootCause}</p>
      <Points title="Contributing factors" items={r.contributingFactors} />
      <h3 className={h3}>Detection</h3>
      <p className={prose}>{r.detection}</p>
      <Points title="The evidence" items={r.evidence} />
      <Points title="False leads" items={r.falseLeads} />

      <h3 className={h3}>Resolution</h3>
      <p className={prose}>
        <span className="font-medium text-ink">Your diagnosis: </span>
        {r.resolution.yourDiagnosis ?? "none: you gave up before naming a cause."}
      </p>
      <p className={`${prose} font-medium text-ink`}>Your changes to production:</p>
      {r.resolution.yourChanges.length ? (
        <ol className="mt-1 max-w-3xl space-y-1.5">
          {r.resolution.yourChanges.map((c, i) => (
            <li key={i}>
              <pre className="code-block overflow-x-auto p-2 font-mono text-xs whitespace-pre-wrap">{c.text}</pre>
            </li>
          ))}
        </ol>
      ) : (
        <p className={prose}>None.</p>
      )}
      <p className={`${prose} font-medium text-ink`}>The fix:</p>
      <p className={prose}>{how}</p>
      {code.length > 0 && <pre className="code-block mt-2 max-w-3xl overflow-x-auto p-3 font-mono text-sm">{code.join("\n\n")}</pre>}
      <Points title="Fixes that look right but are not" items={r.resolution.wrongFixes} />

      <Points title="Verification: how you know it is fixed" items={r.verification} />
      <h3 className={h3}>Prevention</h3>
      {r.yourPrevention && (
        <p className={prose}>
          <span className="font-medium text-ink">You chose: </span>
          {r.yourPrevention}
        </p>
      )}
      <ul className="mt-1.5 max-w-3xl list-disc space-y-1 pl-5 text-sm text-ink-soft">
        {r.prevention.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <Points title="Monitoring to add" items={r.monitoring} />
      <Points title="What should have been noticed earlier" items={r.noticeEarlier} />

      {(r.commands.length > 0 || r.queries.length > 0) && (
        <details className="mt-6">
          <summary className="cursor-pointer text-sm font-semibold">Everything you ran</summary>
          <pre className="code-block mt-2 max-h-80 overflow-auto p-3 font-mono text-xs">
            {[...r.commands.map((c) => `$ ${c}`), ...r.queries.map((q) => `=> ${q}`)].join("\n")}
          </pre>
        </details>
      )}
    </article>
  );
}

function Score({ report: r }: { report: Report }) {
  const d = r.scoreDetail;
  return (
    <section className="mt-4 rounded-card border p-4" aria-label="Score">
      <p className="flex items-baseline gap-2">
        <span className="text-3xl font-semibold tabular-nums">{r.score}</span>
        <span className="text-sm text-ink-faint">/ 100</span>
      </p>
      {d && (
        <table className="mt-3 w-full text-left text-sm">
          <tbody>
            {d.parts.map((p) => (
              <tr key={p.label} className="border-t align-top">
                <th scope="row" className="py-1.5 pr-3 font-medium whitespace-nowrap">
                  {p.label}
                </th>
                <td className={`py-1.5 pr-3 font-mono whitespace-nowrap tabular-nums ${p.points === p.max ? "text-ok" : p.points ? "text-warn" : "text-bad"}`}>
                  {p.points} / {p.max}
                </td>
                <td className="py-1.5 text-ink-soft">{p.note}</td>
              </tr>
            ))}
            {d.penalties.map((p) => (
              <tr key={p.label} className="border-t align-top">
                <th scope="row" className="py-1.5 pr-3 font-medium whitespace-nowrap">
                  {p.label}
                </th>
                <td className="py-1.5 pr-3 font-mono whitespace-nowrap text-bad tabular-nums">{p.points}</td>
                <td className="py-1.5 text-ink-soft">{p.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

// red only for what made the system worse; risky actions that ran are amber, the expected fix included
const TONE: Record<string, string> = { resolved: "text-ok", harmful: "text-bad", wrong: "text-warn", error: "text-ink-faint", restart: "text-warn", dangerous: "text-warn" };

function Timeline({ title, items }: { title: string; items: Report["timeline"] }) {
  return (
    <div className="min-w-0">
      <h4 className="text-xs font-semibold text-ink-faint">{title}</h4>
      <ol className="mt-1.5 max-h-96 space-y-1 overflow-y-auto text-sm">
        {items.map((t, i) => {
          const tone = t.tags?.map((tag) => TONE[tag]).find(Boolean) ?? "";
          const code = t.kind === "command" || t.kind === "sql";
          return (
            <li key={i} className="grid grid-cols-[4.5rem_1fr] gap-2">
              <span className="font-mono text-xs text-ink-faint tabular-nums">{t.at}</span>
              <span className={`min-w-0 ${tone} ${code ? "truncate font-mono text-xs leading-5" : t.kind === "state" ? "font-medium" : ""}`} title={code ? t.text : undefined}>
                {t.kind === "sql" ? `=> ${t.text}` : t.kind === "command" ? `$ ${t.text}` : t.text}
                {t.tags?.includes("harmful") && " (made it worse)"}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Points({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <>
      <h3 className={h3}>{title}</h3>
      <ul className="mt-1.5 max-w-3xl list-disc space-y-1 pl-5 text-sm text-ink-soft">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </>
  );
}
