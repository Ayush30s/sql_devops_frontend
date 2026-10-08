"use client";

import { useRef } from "react";
import { Terminal, type TerminalHandle } from "./terminal";

const SUGGESTIONS = [
  "ls -la",
  "cat ~/README.txt",
  "systemctl status nginx",
  "df -h",
  "ps aux --sort=-%cpu | head -5",
  "journalctl -u webapp -n 10",
  "aws s3 ls",
];

/** The playground terminal: full on its own page, shorter when it sits under a lesson. */
export function TerminalPanel({ compact }: { compact?: boolean }) {
  const terminal = useRef<TerminalHandle>(null);
  return (
    <div className="space-y-3">
      <Terminal ref={terminal} height={compact ? "18rem" : "26rem"} />
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => terminal.current?.reset()} className="rounded-md border px-3 py-1.5 text-sm hover:border-border-strong">
          Reset lab
        </button>
        <span className="text-xs text-ink-faint">↑ / ↓ for history · Ctrl+L clears the screen · `help` lists the commands</span>
      </div>
      <div className={`rounded-card border bg-surface p-4 ${compact ? "hidden" : ""}`}>
        <h2 className="text-sm font-semibold">Try</h2>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => (
            <li key={s}>
              <code className="rounded border bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{s}</code>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
