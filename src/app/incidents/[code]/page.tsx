import { notFound } from "next/navigation";
import { IncidentRoom } from "@/components/incident-room";
import { ApiError, apiOrLogin } from "@/lib/api";
import type { IncidentView } from "@/lib/types";

interface Params {
  params: Promise<{ code: string }>;
}

export async function generateMetadata({ params }: Params) {
  return { title: `${(await params).code} · Incidents · DevOps SQL Academy` };
}

/** One incident: its alert until you investigate, then the investigation itself. */
export default async function IncidentPage({ params }: Params) {
  const { code } = await params;
  const view = await apiOrLogin<IncidentView>(`/api/incidents/${encodeURIComponent(code)}`, `/incidents/${code}`).catch((err) => {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  });
  if (!view) notFound();
  return <IncidentRoom initial={view} />;
}
