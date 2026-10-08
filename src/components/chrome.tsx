import Link from "next/link";
import type { SessionUser } from "@/lib/types";
import { overview, rankTiers } from "@/lib/session";
import { Shell } from "./shell";

/** Builds the sidebar's topic tree from the API, so the first paint already knows your progress. */
export async function Chrome({ user, children }: { user: SessionUser | null; children: React.ReactNode }) {
  if (!user)
    return (
      <div className="min-h-screen">
        <header className="border-b bg-surface">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
            <Link href="/" className="font-semibold tracking-tight">
              DevOps SQL Academy
            </Link>
            <nav className="flex items-center gap-4 text-sm">
              <Link href="/login" className="text-ink-soft hover:text-ink">
                Sign in
              </Link>
              <Link href="/register" className="rounded-md bg-accent px-3 py-1.5 text-white hover:opacity-90">
                Create account
              </Link>
            </nav>
          </div>
        </header>
        <main id="main">{children}</main>
      </div>
    );

  const [{ courses }, tiers] = await Promise.all([overview(), rankTiers()]);
  return (
    <Shell user={user} courses={courses} tiers={tiers}>
      {children}
    </Shell>
  );
}
