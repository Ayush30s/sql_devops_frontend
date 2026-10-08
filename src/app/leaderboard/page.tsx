import Link from "next/link";
import type { Leaderboard, LeaderboardRow as Row, LeaderboardSort as Sort } from "@/lib/types";
import { api, apiOrLogin } from "@/lib/api";

const SORTS = ["xp", "solved", "streak"] as const;

export const metadata = { title: "Leaderboard · DevOps SQL Academy" };

const LABEL: Record<Sort, string> = { xp: "XP", solved: "Exercises solved", streak: "Current streak" };
const SENTENCE: Record<Sort, string> = { xp: "XP", solved: "exercises solved", streak: "current streak" };

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ sort?: string }> }) {
  const asked = (await searchParams).sort;
  const sort: Sort = SORTS.includes(asked as Sort) ? (asked as Sort) : "xp";
  const board = await apiOrLogin<Leaderboard>(`/api/leaderboard?sort=${sort}`, "/leaderboard");
  const { profile } = await api<{ profile: { onLeaderboard: boolean } }>("/api/profile");
  const listed = board.rows.some((r) => r.me);

  return (
    <div className="reading-column mx-auto max-w-3xl px-5 py-8 md:py-12">
      <h1 className="text-2xl font-semibold tracking-tight">Leaderboard</h1>
      <p className="mt-1.5 text-ink-soft">
        {board.total} learner{board.total === 1 ? "" : "s"} have started. Ranked by {SENTENCE[sort]}; equal scores share a rank.
      </p>

      <nav aria-label="Sort by" className="mt-5 flex gap-1 border-b text-sm">
        {SORTS.map((s) => (
          <Link
            key={s}
            href={`/leaderboard?sort=${s}`}
            aria-current={s === sort ? "page" : undefined}
            className={`-mb-px border-b-2 px-3 py-1.5 ${s === sort ? "border-accent font-medium text-accent" : "border-transparent text-ink-soft hover:text-ink"}`}
          >
            {LABEL[s]}
          </Link>
        ))}
      </nav>

      {board.total === 0 ? (
        <p className="mt-8 rounded-card border bg-surface px-4 py-6 text-center text-ink-soft">
          Nobody has solved anything yet.{" "}
          <Link href="/" className="text-accent underline">
            Be the first
          </Link>
          .
        </p>
      ) : (
        <div className="mt-5 overflow-x-auto rounded-card border bg-surface">
          <table className="w-full text-sm">
            <caption className="sr-only">Learners ranked by {SENTENCE[sort]}</caption>
            <thead>
              <tr className="border-b bg-surface-2 text-left">
                <th scope="col" className="px-3 py-2 font-medium">
                  #
                </th>
                <th scope="col" className="px-3 py-2 font-medium">
                  Learner
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  XP
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Solved
                </th>
                <th scope="col" className="hidden px-3 py-2 text-right font-medium sm:table-cell">
                  SQL / Linux
                </th>
                <th scope="col" className="px-3 py-2 text-right font-medium">
                  Streak
                </th>
              </tr>
            </thead>
            <tbody>
              {board.rows.map((row) => (
                <Line key={row.userId} row={row} sort={sort} />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Your own standing, pinned when you are not in the visible top. */}
      {board.you && !listed && (
        <div className="mt-3 overflow-x-auto rounded-card border border-accent bg-surface">
          <table className="w-full text-sm">
            <caption className="px-3 py-1.5 text-left text-xs text-ink-faint">Your position</caption>
            <tbody>
              <Line row={board.you} sort={sort} />
            </tbody>
          </table>
        </div>
      )}

      {profile && !profile.onLeaderboard && (
        <p className="mt-5 rounded-md bg-surface-2 px-3 py-2 text-sm text-ink-soft">
          You are hidden from this list.{" "}
          <Link href="/profile" className="text-accent underline">
            Change that in your profile
          </Link>
          .
        </p>
      )}

      {profile?.onLeaderboard && !board.you && (
        <p className="mt-5 text-sm text-ink-faint">
          Solve an exercise and you&apos;ll appear here.{" "}
          <Link href="/profile" className="underline">
            Prefer not to be listed?
          </Link>
        </p>
      )}

      <p className="mt-6 text-xs text-ink-faint">
        XP comes from solving exercises, reduced when you use hints or reveal a solution — so this ranks practice, not clicking.
      </p>
    </div>
  );
}

function Line({ row, sort }: { row: Row; sort: Sort }) {
  const strong = (s: Sort) => (s === sort ? "font-semibold text-ink" : "text-ink-soft");
  return (
    <tr className={row.me ? "bg-accent-soft" : ""}>
      <td className="px-3 py-2 tabular-nums">
        {row.rank <= 3 && !row.me ? <span className="font-semibold">{row.rank}</span> : row.rank}
      </td>
      <td className="px-3 py-2">
        {row.name}
        {row.me && <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-xs text-white">you</span>}
        <span className="block text-xs text-ink-faint">
          Level {row.level}
          {row.badges > 0 && ` · ${row.badges} badge${row.badges === 1 ? "" : "s"}`}
        </span>
      </td>
      <td className={`px-3 py-2 text-right tabular-nums ${strong("xp")}`}>{row.xp.toLocaleString("en-US")}</td>
      <td className={`px-3 py-2 text-right tabular-nums ${strong("solved")}`}>{row.solved}</td>
      <td className="hidden px-3 py-2 text-right tabular-nums text-ink-faint sm:table-cell">
        {row.sqlSolved} / {row.linuxSolved}
      </td>
      <td className={`px-3 py-2 text-right tabular-nums ${strong("streak")}`}>{row.streak === 0 ? "—" : `${row.streak}d`}</td>
    </tr>
  );
}
