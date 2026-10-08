"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface Props {
  name: string;
  bio: string;
  timezone: string;
  theme: "SYSTEM" | "LIGHT" | "DARK";
  editorFontSize: number;
  focusMode: boolean;
  onLeaderboard: boolean;
}

/** Name, bio, time zone (streaks use it) and the reading preferences. */
export function ProfileForm(props: Props) {
  const router = useRouter();
  const [form, setForm] = useState(props);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const zones = ["UTC", ...(Intl.supportedValuesOf?.("timeZone") ?? ["Europe/London", "America/New_York", "Asia/Kolkata"])];

  return (
    <form onSubmit={save} className="mt-7 space-y-5">
      <div>
        <label htmlFor="name" className="block text-sm font-medium">
          Name
        </label>
        <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-md border bg-surface px-3 py-2" required maxLength={80} />
      </div>

      <div>
        <label htmlFor="bio" className="block text-sm font-medium">
          Bio
        </label>
        <textarea id="bio" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} rows={3} maxLength={500} className="mt-1 w-full rounded-md border bg-surface px-3 py-2" />
      </div>

      <div>
        <label htmlFor="timezone" className="block text-sm font-medium">
          Time zone
        </label>
        <select id="timezone" value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} className="mt-1 w-full rounded-md border bg-surface px-3 py-2">
          {[...new Set(zones)].map((z) => (
            <option key={z} value={z}>
              {z}
            </option>
          ))}
        </select>
        <p className="mt-1 text-xs text-ink-faint">Your streak uses this to decide where a day ends.</p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium">Theme</legend>
        <div className="mt-1.5 flex gap-4 text-sm">
          {(["SYSTEM", "LIGHT", "DARK"] as const).map((t) => (
            <label key={t} className="flex items-center gap-1.5">
              <input type="radio" name="theme" value={t} checked={form.theme === t} onChange={() => setForm({ ...form, theme: t })} />
              {t === "SYSTEM" ? "System" : t === "LIGHT" ? "Light" : "Dark"}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="font" className="block text-sm font-medium">
          Editor font size: {form.editorFontSize}px
        </label>
        <input
          id="font"
          type="range"
          min={11}
          max={24}
          value={form.editorFontSize}
          onChange={(e) => setForm({ ...form, editorFontSize: Number(e.target.value) })}
          className="mt-1 w-full"
        />
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.focusMode} onChange={(e) => setForm({ ...form, focusMode: e.target.checked })} />
        Start in focus mode <span className="text-ink-faint">(Ctrl/Cmd+Shift+F toggles it anywhere)</span>
      </label>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.onLeaderboard} onChange={(e) => setForm({ ...form, onLeaderboard: e.target.checked })} />
        Show me on the leaderboard <span className="text-ink-faint">(your name, XP, exercises solved and streak)</span>
      </label>

      {error && (
        <p role="alert" className="rounded-md bg-bad-soft px-3 py-2 text-sm text-bad">
          {error}
        </p>
      )}

      <div className="flex items-center gap-3">
        <button type="submit" disabled={busy} className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:opacity-60">
          {busy ? "Saving…" : "Save"}
        </button>
        {saved && (
          <span aria-live="polite" className="text-sm text-ok">
            Saved.
          </span>
        )}
      </div>
    </form>
  );
}
