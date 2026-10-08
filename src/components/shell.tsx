"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SessionUser } from "@/lib/types";
import type { CourseProgressView, RankTier } from "@/lib/types";
import { BackButton } from "./back-button";
import { Meter } from "./charts";
import { clearDrafts } from "@/lib/draft";
import { levelFor } from "@/lib/levels";
import { LiveUsers } from "./live-users";
import { RankBadge } from "./rank-badge";
import { TopicStatus } from "./topic-status";

/**
 * Topic-centred navigation: the courses and their modules, Practice, and the
 * learner's own pages. Collapses behind a button on narrow screens.
 */
export function Shell({ user, courses, tiers, children }: { user: SessionUser; courses: CourseProgressView[]; tiers: RankTier[]; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const { level, xpInto, xpForNext } = levelFor(courses.reduce((n, c) => n + c.totals.xp, 0));

  const signOut = async () => {
    await fetch("/api/auth/logout", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
    clearDrafts();
    router.push("/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen md:flex">
      {/* an unseeded rank_tiers table hides the chip instead of breaking every page */}
      {tiers.length > 0 && <RankBadge tiers={tiers} level={level} xpInto={xpInto} xpForNext={xpForNext} />}
      <header className="chrome sticky top-0 z-30 flex items-center justify-between border-b bg-surface px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="sidebar"
          className="shrink-0 rounded-md border px-2.5 py-1.5 text-sm"
        >
          {open ? "Close" : "Menu"}
        </button>
        <Link href="/" className="mx-2 min-w-0 flex-1 truncate text-sm font-semibold">
          DevOps SQL Academy
        </Link>
        <LiveUsers compact />
        <HeaderTools onSignOut={signOut} />
      </header>

      <nav
        id="sidebar"
        aria-label="Course navigation"
        className={`chrome sidebar ${open ? "flex" : "hidden"} flex-col border-b px-4 py-4 md:sticky md:top-0 md:flex md:h-screen md:w-72 md:shrink-0 md:border-r md:border-b-0 md:p-0`}
      >
        {/* outside the scrolling list, so the way home is always in view */}
        <div className="hidden shrink-0 items-center gap-2 px-5 py-4 md:flex">
          <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
            <span aria-hidden="true" className="grid h-6 w-6 place-items-center rounded-md bg-accent font-mono text-xs font-bold text-surface">
              {">_"}
            </span>
            DevOps SQL Academy
          </Link>
        </div>

        {/* The long part, the two courses and the practice links, scrolls on its own. `relative` keeps the
            screen-reader-only labels inside (they are absolutely positioned): without it they escape the
            scroll box and stretch the whole page to the list's full length. */}
        <div className="sidebar-scroll relative min-h-0 flex-1 space-y-6 text-sm md:overflow-y-auto md:px-5 md:pt-1 md:pb-5">
          {courses.map((course) => (
            <CourseNav key={course.slug} course={course} pathname={pathname} />
          ))}

          <section>
            <h2 className="mb-1.5 text-xs font-semibold tracking-wide text-ink-faint uppercase">Practice</h2>
            <ul className="space-y-0.5">
              <NavLink href="/playground" pathname={pathname} label="SQL playground" />
              <NavLink href="/terminal" pathname={pathname} label="Linux terminal" />
              <NavLink href="/challenges" pathname={pathname} label="Challenges" />
              <NavLink href="/incidents" pathname={pathname} label="Incidents" />
              <NavLink href="/review" pathname={pathname} label="Review" />
            </ul>
          </section>
        </div>

        {/* pinned under the list: your own pages and account are never a scroll away */}
        <div className="mt-6 shrink-0 space-y-4 text-sm md:mt-0 md:border-t md:px-5 md:py-4">
          <section>
            <h2 className="mb-1.5 text-xs font-semibold tracking-wide text-ink-faint uppercase">You</h2>
            <ul className="space-y-0.5">
              <NavLink href="/progress" pathname={pathname} label="Progress" />
              <NavLink href="/ranks" pathname={pathname} label="Ranks" />
              <NavLink href="/leaderboard" pathname={pathname} label="Leaderboard" />
              <NavLink href="/achievements" pathname={pathname} label="Achievements" />
              <NavLink href="/profile" pathname={pathname} label="Profile" />
              {user.role === "ADMIN" && <NavLink href="/admin" pathname={pathname} label="Admin" />}
            </ul>
          </section>

          <div className="hidden rounded-card border bg-surface-2 px-3 py-2.5 md:block">
            {/* XP is already loaded for the nav counts; showing the climb costs nothing. */}
            <Link href="/progress" className="block rounded-md hover:text-accent">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-semibold">Level {level}</span>
                <span className="text-[0.65rem] tabular-nums text-ink-faint">
                  {xpInto}/{xpForNext} XP
                </span>
              </div>
              <div className="mt-1">
                <Meter height="h-1" value={(xpInto / xpForNext) * 100} label={`Level ${level}: ${xpInto} of ${xpForNext} XP to the next level`} />
              </div>
            </Link>
            <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2">
              <p className="truncate text-xs text-ink-faint">{user.email}</p>
              <LiveUsers />
            </div>
            <div className="mt-2 flex items-center gap-1.5">
              <HeaderTools onSignOut={signOut} />
            </div>
          </div>
        </div>
      </nav>

      {/* keyed by route so each page fades up on arrival instead of snapping in */}
      <main id="main" key={pathname} className="rise min-w-0 flex-1">
        <div className="chrome mx-auto flex max-w-5xl items-center gap-3 px-5 pt-4 empty:hidden">
          <BackButton />
        </div>
        {children}
      </main>
    </div>
  );
}

function CourseNav({ course, pathname }: { course: CourseProgressView; pathname: string }) {
  const bySlug = new Map(course.topics.map((t) => [t.slug, t]));
  const coursePct = course.totals.topics ? (course.totals.topicsCompleted / course.totals.topics) * 100 : 0;
  return (
    // the whole course folds away; folded, its header still shows how far along it is
    <details open>
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-1.5 rounded-md px-1 py-1 hover:bg-surface-2">
        <span aria-hidden="true" className="chev text-[0.7rem] text-ink-faint">
          ▸
        </span>
        <h2 className="min-w-0 flex-1 text-xs font-semibold tracking-wide text-ink-faint uppercase">{course.title}</h2>
        <span className="text-xs tabular-nums text-ink-faint">
          {course.totals.topicsCompleted}/{course.totals.topics}
        </span>
        {/* the course at a glance, before any of the module names are read */}
        <div className="mt-1.5 w-full">
          <Meter
            height="h-1"
            tone={coursePct === 100 ? "ok" : "accent"}
            value={coursePct}
            label={`${course.title}: ${course.totals.topicsCompleted} of ${course.totals.topics} topics done`}
          />
        </div>
      </summary>
      <ul className="mt-2.5 space-y-2.5">
        {course.modules.map((module) => {
          const topics = module.topics.map((slug) => bySlug.get(slug)).filter((t) => t !== undefined);
          const done = topics.filter((t) => t.completedAt).length;
          const active = topics.some((t) => pathname.includes(`/${t.slug}`));
          return (
            <li key={module.slug}>
              <details open={active || done < topics.length} className="group">
                <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-md px-1 py-1 hover:bg-surface-2">
                  <span aria-hidden="true" className="chev text-[0.7rem] text-ink-faint">
                    ▸
                  </span>
                  <span className="min-w-0 flex-1 font-medium">{module.title}</span>
                  <span
                    className={`rounded-full px-1.5 text-[0.65rem] tabular-nums ${done === topics.length ? "bg-ok-soft text-ok" : "text-ink-faint"}`}
                  >
                    {done}/{topics.length}
                  </span>
                </summary>
                <ul className="mt-1 ml-1 space-y-0.5 border-l pl-2.5">
                  {topics.map((topic) => {
                    const href = `/learn/${course.slug}/${topic.slug}`;
                    const current = pathname === href || pathname.startsWith(`${href}/`);
                    return (
                      <li key={topic.slug}>
                        <Link
                          href={href}
                          aria-current={current ? "page" : undefined}
                          className={`nav-item flex items-start gap-1.5 rounded-md px-1.5 py-1 ${current ? "is-current bg-accent-soft font-medium text-accent" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
                        >
                          <TopicStatus topic={topic} />
                          <span className="min-w-0 flex-1">{topic.title}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </details>
  );
}

function NavLink({ href, pathname, label }: { href: string; pathname: string; label: string }) {
  const current = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <li>
      <Link
        href={href}
        aria-current={current ? "page" : undefined}
        className={`nav-item block rounded-md px-1.5 py-1 ${current ? "is-current bg-accent-soft font-medium text-accent" : "text-ink-soft hover:bg-surface-2 hover:text-ink"}`}
      >
        {label}
      </Link>
    </li>
  );
}

const chip = "rounded-md border border-border bg-surface px-2 py-1 text-ink-soft hover:border-border-strong hover:text-ink";

function HeaderTools({ onSignOut }: { onSignOut: () => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5 text-xs">
      <button type="button" className={chip} onClick={() => window.dispatchEvent(new Event("dsa:toggle-theme"))}>
        Theme
      </button>
      <button type="button" className={chip} title="Focus mode (Ctrl/Cmd+Shift+F)" onClick={() => window.dispatchEvent(new Event("dsa:toggle-focus"))}>
        Focus
      </button>
      <button type="button" className={chip} onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );
}
