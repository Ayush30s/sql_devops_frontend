"use client";

import { useEffect, useState } from "react";

/**
 * "3 online" — a heartbeat every minute while the tab is visible, which doubles as the
 * presence signal everyone else is counted by. A hidden tab stops pinging and drops out
 * of the count on its own.
 */
export function LiveUsers({ compact }: { compact?: boolean }) {
  const [live, setLive] = useState<number | null>(null);

  useEffect(() => {
    let stopped = false;

    const ping = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/presence", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" });
        if (!res.ok) return;
        const data = await res.json();
        if (!stopped) setLive(data.live);
      } catch {
        /* offline or signed out: keep the last number rather than flashing an error */
      }
    };

    void ping();
    const timer = setInterval(ping, 60_000);
    document.addEventListener("visibilitychange", ping);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", ping);
    };
  }, []);

  if (live === null) return null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs text-ink-faint ${compact ? "" : "font-medium"}`}
      title={`${live} learner${live === 1 ? "" : "s"} active in the last couple of minutes`}
    >
      <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-ok" />
      {live} online
    </span>
  );
}
