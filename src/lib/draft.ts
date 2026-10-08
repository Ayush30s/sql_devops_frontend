"use client";

import { useEffect, useState } from "react";

const PREFIX = "dsa:draft:";

/**
 * What the learner is typing (an editor's code, an unsaved file) kept in this browser, so leaving the
 * page (another tab of the topic, another exercise, another page) and coming back finds it as it was.
 * Read after mount, so the server render and the first client render agree. Setting `null` clears the
 * draft; blocked or full storage just means nothing is kept.
 */
export function useDraft<T>(key: string, initial: T) {
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const saved = localStorage.getItem(PREFIX + key);
      if (saved !== null) setValue(JSON.parse(saved) as T);
    } catch {}
  }, [key]);
  const update = (next: T) => {
    setValue(next);
    try {
      if (next === null) localStorage.removeItem(PREFIX + key);
      else localStorage.setItem(PREFIX + key, JSON.stringify(next));
    } catch {}
  };
  return [value, update] as const;
}

/** Drafts belong to whoever typed them: signing out forgets them all. */
export function clearDrafts() {
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(PREFIX)) localStorage.removeItem(k);
  } catch {}
}
