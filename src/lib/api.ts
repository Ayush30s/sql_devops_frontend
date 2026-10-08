import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";

/**
 * The frontend's only way to reach data: HTTP calls to the backend service. Server components
 * call it directly (server to server, forwarding the session cookie); the browser goes through
 * the `/api` rewrite in next.config.ts, so it only ever talks to this origin.
 */

const BASE = process.env.BACKEND_URL ?? "http://localhost:4000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Server-side GET. Deduplicated per request, so two components asking for the same thing cost one call. */
export const api = cache(async <T>(path: string): Promise<T> => {
  const jar = await cookies();
  const cookie = jar
    .getAll()
    .map((c) => `${c.name}=${encodeURIComponent(c.value)}`)
    .join("; ");

  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, { headers: cookie ? { cookie } : {}, cache: "no-store" });
  } catch (err) {
    throw new ApiError(503, `The API at ${BASE} is not reachable: ${(err as Error).message}`);
  }

  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new ApiError(res.status, data.error ?? `Request failed (${res.status}).`);
  return data;
});

/** Like `api`, but a missing thing is a `null` rather than an error. */
export async function apiOrNull<T>(path: string): Promise<T | null> {
  try {
    return await api<T>(path);
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}

/** For pages that require a session: fetches, or sends an anonymous visitor to sign in. */
export async function apiOrLogin<T>(path: string, next: string): Promise<T> {
  try {
    return await api<T>(path);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) redirect(`/login?next=${encodeURIComponent(next)}`);
    throw err;
  }
}
