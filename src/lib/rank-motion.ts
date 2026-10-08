"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Where a character image stands: still loading, shown, or not added yet. */
export type ArtStatus = "loading" | "ready" | "missing";

/**
 * Tracks one real character image. Spread `img` onto the <img>; read `status` to decide what to show.
 * An image can finish — or fail — before React attaches its handlers, so the first effect checks the
 * element directly instead of waiting for an event that already fired.
 */
export function useArtStatus(src: string) {
  const ref = useRef<HTMLImageElement>(null);
  const [status, setStatus] = useState<ArtStatus>("loading");
  useEffect(() => {
    const el = ref.current;
    if (el?.complete) setStatus(el.naturalWidth > 0 ? "ready" : "missing");
    else setStatus("loading");
  }, [src]);
  return {
    status,
    img: { ref, src, onLoad: () => setStatus("ready"), onError: () => setStatus("missing") },
  };
}

/**
 * Mouse parallax for the rank panel: writes `--mx` / `--my` (−1…1) on the element and lets CSS move
 * each layer by its own amount. At most one rAF per pointer move, nothing at all while the pointer is
 * elsewhere, and no listener on touch screens or under reduced motion.
 */
export function useParallax(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--mx", x.toFixed(3));
      el.style.setProperty("--my", y.toFixed(3));
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x = ((e.clientX - r.left) / r.width) * 2 - 1;
      y = ((e.clientY - r.top) / r.height) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const leave = () => {
      x = 0;
      y = 0;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref]);
}

/** False while the tab is in the background, so continuous animations can pause there. */
export function usePageVisibility() {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}
