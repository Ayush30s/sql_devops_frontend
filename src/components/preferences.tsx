"use client";

import { useCallback, useEffect, useState } from "react";

type Theme = "SYSTEM" | "LIGHT" | "DARK";

const applyTheme = (theme: Theme) => {
  const dark = theme === "DARK" || (theme === "SYSTEM" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
};

/** Sets the theme before paint, so there is no flash of the wrong one. */
const themeScript = `(function(){try{var t=localStorage.getItem("theme")||"SYSTEM";var d=t==="DARK"||(t!=="LIGHT"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);if(localStorage.getItem("focusMode")==="1")document.documentElement.dataset.focus="1"}catch(e){}})()`;

/**
 * The pre-paint script, in the server HTML only: the browser runs it while parsing the page. React never
 * creates it in the browser, where a script would not run anyway and React warns about it whenever it
 * re-renders the whole page after an error. Hydration skips the extra node, as it does any in <head>.
 */
export const ThemeScript = () => (typeof window === "undefined" ? <script dangerouslySetInnerHTML={{ __html: themeScript }} /> : null);

/** Persists the preference server-side; localStorage only pre-paints the next load. */
const save = (patch: Record<string, unknown>) =>
  fetch("/api/profile", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(patch) }).catch(() => {});

/**
 * Applies theme, focus mode and editor size, and owns the two global shortcuts.
 * Other components ask for a change by dispatching `dsa:toggle-theme` / `dsa:toggle-focus`.
 */
export function Preferences({ theme: initialTheme, focusMode: initialFocus, editorFontSize }: { theme: Theme; focusMode: boolean; editorFontSize: number }) {
  const [theme, setTheme] = useState<Theme>(initialTheme);
  const [focusMode, setFocusMode] = useState(initialFocus);

  useEffect(() => {
    applyTheme(theme);
    localStorage.setItem("theme", theme);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const listener = () => theme === "SYSTEM" && applyTheme(theme);
    media.addEventListener("change", listener);
    return () => media.removeEventListener("change", listener);
  }, [theme]);

  useEffect(() => {
    document.body.classList.toggle("focus-mode", focusMode);
    localStorage.setItem("focusMode", focusMode ? "1" : "0");
  }, [focusMode]);

  useEffect(() => {
    document.documentElement.style.setProperty("--editor-font-size", `${editorFontSize}px`);
  }, [editorFontSize]);

  const toggleFocus = useCallback(() => {
    setFocusMode((on) => {
      void save({ focusMode: !on });
      return !on;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    const next: Theme = document.documentElement.classList.contains("dark") ? "LIGHT" : "DARK";
    setTheme(next);
    void save({ theme: next });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFocus();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("dsa:toggle-theme", toggleTheme);
    window.addEventListener("dsa:toggle-focus", toggleFocus);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("dsa:toggle-theme", toggleTheme);
      window.removeEventListener("dsa:toggle-focus", toggleFocus);
    };
  }, [toggleFocus, toggleTheme]);

  // Focus mode hides every control, including the button that turned it on — so it keeps
  // one quiet way out, which is the only way out on a phone (no keyboard shortcut there).
  if (!focusMode) return null;
  return (
    <button
      type="button"
      onClick={toggleFocus}
      title="Leave focus mode (Ctrl/Cmd+Shift+F)"
      className="fixed top-3 right-3 z-50 rounded-full border bg-surface px-3 py-1.5 text-xs text-ink-faint opacity-40 transition-opacity hover:opacity-100 focus-visible:opacity-100"
    >
      Exit focus
    </button>
  );
}
