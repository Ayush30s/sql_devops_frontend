import Link from "next/link";
import { notFound } from "next/navigation";
import { IncidentReport } from "@/components/incident-report";
import { ApiError, apiOrLogin } from "@/lib/api";
import type { IncidentReport as Report } from "@/lib/types";

interface Params {
  params: Promise<{ runId: string }>;
}

export const metadata = { title: "Post-incident report · DevOps SQL Academy" };

/** One finished run's post-incident report (only its owner's: anyone else gets a 404). */
export default async function IncidentReportPage({ params }: Params) {
  const { runId } = await params;
  const report = await apiOrLogin<Report>(`/api/incidents/reports/${encodeURIComponent(runId)}`, `/incidents/history/${runId}`).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  });
  if (!report) notFound();

  return (
    <div className="mx-auto max-w-5xl px-5 py-8 md:py-12">
      <p className="font-mono text-xs text-ink-faint">
        <Link href="/incidents" className="hover:text-ink">
          Incidents
        </Link>{" "}
        /{" "}
        <Link href="/incidents/history" className="hover:text-ink">
          History
        </Link>{" "}
        / {report.code}
      </p>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">
        {report.code}: {report.title}
      </h1>
      <div className="mt-6 rounded-card border bg-surface p-5 md:p-6">
        <IncidentReport report={report} />
      </div>
      <p className="mt-6 text-sm">
        <Link href={`/incidents/${report.code}`} className="text-accent hover:underline">
          Play {report.code} again
        </Link>
      </p>
    </div>
  );
}
