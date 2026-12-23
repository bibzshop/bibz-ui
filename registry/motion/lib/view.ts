"use client";
/**
 * What every animation asks before it runs, without an animation library: is the
 * element on screen, and does the reader want stillness?
 *
 *   `watchView(el, amount, cb)`   one IntersectionObserver per threshold, page-wide
 *   `useOnScreen(ref, enabled)`   the same as a hook, for loops
 *   `isReducedMotion(el)`         the OS setting, or `data-motion="reduced"` above `el`
 *   `useReducedMotion(ref)`       the same as a hook
 */
import * as React from "react";

import { useMotionPreset } from "@/registry/core/lib/motion";

type Visible = (visible: boolean) => void;
const observers = new Map<number, { io: IntersectionObserver; subs: Map<Element, Set<Visible>> }>();

/** Calls `cb` when `el` enters or leaves the viewport, `amount` (0–1) of it visible. Returns the stop. */
export function watchView(el: Element, amount: number, cb: Visible): () => void {
  if (typeof IntersectionObserver === "undefined") {
    cb(true);
    return () => {};
  }
  let entry = observers.get(amount);
  if (!entry) {
    const subs = new Map<Element, Set<Visible>>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) for (const sub of [...(subs.get(e.target) ?? [])]) sub(e.isIntersecting);
      },
      { threshold: amount },
    );
    entry = { io, subs };
    observers.set(amount, entry);
  }
  const { io, subs } = entry;
  const set = subs.get(el) ?? new Set();
  set.add(cb);
  subs.set(el, set);
  // Observing again an element already watched delivers a fresh first entry.
  io.unobserve(el);
  io.observe(el);
  return () => {
    set.delete(cb);
    if (set.size > 0 || subs.get(el) !== set) return;
    subs.delete(el);
    io.unobserve(el);
    if (subs.size === 0) {
      io.disconnect();
      observers.delete(amount);
    }
  };
}

/** Is the element on screen? Always true while `enabled` is false: nothing is observed. */
export function useOnScreen(ref: React.RefObject<Element | null>, enabled = true): boolean {
  const [visible, setVisible] = React.useState(true);
  React.useEffect(() => {
    if (!enabled || !ref.current) return setVisible(true);
    return watchView(ref.current, 0, setVisible);
  }, [ref, enabled]);
  return visible;
}

/** Reduced motion for one element: the OS setting, or `data-motion="reduced"`
 *  on its nearest ancestor that sets it (a preview tile, or <html>). */
export function isReducedMotion(el?: Element | null): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
    return true;
  const host = el?.closest("[data-motion]") ?? document.documentElement;
  return host.getAttribute("data-motion") === "reduced";
}

/** `isReducedMotion` for a component: follows the page's setting, and reads its ancestors on mount. */
export function useReducedMotion(ref: React.RefObject<Element | null>): boolean {
  const page = useMotionPreset().reduced;
  const [here, setHere] = React.useState(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: read again when the page's setting changes.
  React.useLayoutEffect(() => setHere(isReducedMotion(ref.current)), [ref, page]);
  return page || here;
}
