"use client";

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { useDraft } from "@/lib/draft";

export interface TerminalHandle {
  reset: () => Promise<void>;
  focus: () => void;
}

interface Line {
  kind: "command" | "stdout" | "stderr" | "note";
  text: string;
  prompt?: string;
}

interface Editor {
  path: string;
  content: string;
  sudo: boolean;
}

/**
 * The simulated machine's terminal: a transcript plus an input line. Commands go
 * to the server, which runs them inside a worker-thread sandbox.
 * `nano FILE` opens a small editor panel, because the simulation has no TTY.
 * `base` points it at another machine's endpoints (an incident's server); `onCommand` sees each answer.
 * A server that answers `confirm` (a production action) gets the command again only after a "y".
 */
const ASK = "Run it anyway? [y/N]";

export function Terminal({
  exercise,
  ref,
  height = "22rem",
  base,
  greeting = "Ubuntu 24.04.1 LTS (simulated). Type a command, or `help`.",
  onCommand,
}: {
  exercise?: string;
  ref?: React.Ref<TerminalHandle>;
  height?: string;
  base?: string;
  greeting?: string;
  onCommand?: (result: Record<string, unknown>) => void;
}) {
  const api = base ?? "/api/linux";
  const [lines, setLines] = useState<Line[]>([]);
  const [prompt, setPrompt] = useState("student@ip-10-0-1-23:~$");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  // an unsaved nano buffer reopens as it was when you come back to this lab
  const [editor, setEditor] = useDraft<Editor | null>(`nano:${exercise ?? base ?? "lab"}`, null);
  const [history, setHistory] = useState<string[]>([]);
  /** A command waiting for the learner's "y". */
  const [pending, setPending] = useState<string | null>(null);
  const historyIndex = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  const post = useCallback(
    async (url: string, payload: Record<string, unknown> = {}) => {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...payload, exercise }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "That didn't work.");
      return data;
    },
    [exercise],
  );

  const open = useCallback(async () => {
    try {
      const data = await post(`${api}/session`);
      setPrompt(data.prompt);
      setHistory(data.history?.map((h: { command: string }) => h.command) ?? []);
      setLines([
        { kind: "note", text: data.history?.length ? "Session restored. Your files are where you left them." : greeting },
        ...(data.setupError ? [{ kind: "stderr" as const, text: `Lab setup problem: ${data.setupError}` }] : []),
        ...(data.history ?? []).flatMap((h: { command: string; output: string }) => [
          { kind: "command" as const, text: h.command, prompt: data.prompt },
          ...(h.output ? [{ kind: "stdout" as const, text: h.output.replace(/\n$/, "") }] : []),
        ]),
      ]);
      setReady(true);
    } catch (err) {
      setLines([{ kind: "stderr", text: (err as Error).message }]);
    }
  }, [post, api, greeting]);

  useEffect(() => {
    void open();
  }, [open]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
  }, [lines, editor]);

  const reset = useCallback(async () => {
    setBusy(true);
    try {
      const data = await post(`${api}/reset`);
      setPrompt(data.prompt);
      setLines([{ kind: "note", text: "Fresh machine. Everything you changed is gone." }]);
      setEditor(null);
    } catch (err) {
      setLines((l) => [...l, { kind: "stderr", text: (err as Error).message }]);
    } finally {
      setBusy(false);
    }
  }, [post, api]);

  useImperativeHandle(ref, () => ({ reset, focus: () => field.current?.focus() }), [reset]);

  const send = async (line: string) => {
    if (pending !== null) {
      setLines((l) => [...l, { kind: "command", text: line, prompt: ASK }]);
      setPending(null);
      if (/^\s*y(es)?\s*$/i.test(line)) await execute(pending, true);
      else setLines((l) => [...l, { kind: "note", text: "Not run." }]);
      return;
    }
    setLines((l) => [...l, { kind: "command", text: line, prompt }]);
    setHistory((h) => [...h, line]);
    historyIndex.current = null;
    if (!line.trim()) return;
    if (line.trim() === "clear") {
      setLines([]);
      return;
    }
    await execute(line);
  };

  const execute = async (line: string, confirmed = false) => {
    setBusy(true);
    try {
      const data = await post(`${api}/command`, { command: line, ...(confirmed && { confirmed }) });
      if (data.confirm) {
        setLines((l) => [...l, { kind: "stderr", text: `⚠ This is production. ${data.confirm.reason}` }]);
        setPending(line);
        return;
      }
      onCommand?.(data);
      if (data.clear) setLines([]);
      else
        setLines((l) => [
          ...l,
          ...(data.stdout ? [{ kind: "stdout" as const, text: String(data.stdout).replace(/\n$/, "") }] : []),
          ...(data.stderr ? [{ kind: "stderr" as const, text: String(data.stderr).replace(/\n$/, "") }] : []),
        ]);
      if (data.prompt) setPrompt(data.prompt);
      if (data.editor) setEditor({ path: data.editor.path, content: data.editor.content ?? "", sudo: !!data.editor.sudo });
    } catch (err) {
      setLines((l) => [...l, { kind: "stderr", text: (err as Error).message }]);
    } finally {
      setBusy(false);
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (busy) return; // one command at a time: what you typed waits in the prompt
      const line = input;
      setInput("");
      void send(line);
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      if (!history.length) return;
      e.preventDefault();
      const at = historyIndex.current ?? history.length;
      const nextIndex = e.key === "ArrowUp" ? Math.max(0, at - 1) : Math.min(history.length, at + 1);
      historyIndex.current = nextIndex;
      setInput(nextIndex >= history.length ? "" : history[nextIndex]);
      return;
    }
    if (e.key === "l" && e.ctrlKey) {
      e.preventDefault();
      setLines([]);
    }
  };

  const saveFile = async () => {
    if (!editor) return;
    setBusy(true);
    try {
      const data = await post(`${api}/file`, { path: editor.path, content: editor.content, sudo: editor.sudo });
      setLines((l) => [...l, { kind: data.error ? "stderr" : "note", text: data.error ?? `Saved ${editor.path}` }]);
      if (!data.error) setEditor(null);
    } catch (err) {
      setLines((l) => [...l, { kind: "stderr", text: (err as Error).message }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <div
        ref={scroller}
        onClick={() => field.current?.focus()}
        className="terminal overflow-y-auto rounded-card p-3"
        style={{ height }}
        role="log"
        aria-label="Linux terminal"
        aria-live="polite"
      >
        {lines.map((line, i) =>
          line.kind === "command" ? (
            <div key={i}>
              <span className="prompt">{line.prompt ?? prompt}</span> {line.text}
            </div>
          ) : (
            <pre key={i} className={`whitespace-pre-wrap ${line.kind === "stderr" ? "stderr" : line.kind === "note" ? "opacity-60" : ""}`}>
              {line.text}
            </pre>
          ),
        )}
        <div className="flex gap-2">
          <span className={`shrink-0 ${pending === null ? "prompt" : "stderr"}`}>{pending === null ? prompt : ASK}</span>
          <label className="sr-only" htmlFor="terminal-input">
            Command
          </label>
          <input
            id="terminal-input"
            ref={field}
            value={input}
            // never disabled while a command runs: a disabled input drops the cursor out of the terminal
            disabled={!ready}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            aria-busy={busy}
          />
        </div>
      </div>

      {editor && (
        <div className="rounded-card border bg-surface">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <p className="font-mono text-sm">{editor.path}</p>
            <div className="flex gap-2">
              <button type="button" onClick={saveFile} disabled={busy} className="rounded-md bg-accent px-3 py-1 text-xs font-medium text-white disabled:opacity-60">
                Save
              </button>
              <button type="button" onClick={() => setEditor(null)} className="rounded-md border px-3 py-1 text-xs">
                Cancel
              </button>
            </div>
          </div>
          <label className="sr-only" htmlFor="file-editor">
            Contents of {editor.path}
          </label>
          <textarea
            id="file-editor"
            value={editor.content}
            onChange={(e) => setEditor({ ...editor, content: e.target.value })}
            spellCheck={false}
            rows={12}
            className="w-full resize-y bg-surface p-3 font-mono text-sm outline-none"
          />
        </div>
      )}
    </div>
  );
}
