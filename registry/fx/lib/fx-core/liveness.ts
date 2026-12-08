"use client";

import * as React from "react";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Reduced motion, the Bibz rule: the OS setting, or `data-motion="reduced"` on
 * the element's nearest themed ancestor (the theme writes it on <html>).
 */
export function prefersReducedMotion(el?: Element | null): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia === "function" && window.matchMedia(REDUCED_QUERY).matches) return true;
  const host = el?.closest("[data-motion]") ?? document.documentElement;
  return host.getAttribute("data-motion") === "reduced";
}

/**
 * Calls `onChange` when reduced motion may have flipped: the media query, or
 * `data-motion` on <html>. Returns the cleanup.
 */
export function watchReducedMotion(onChange: () => void): () => void {
  const mq = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_QUERY) : null;
  mq?.addEventListener("change", onChange);
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => {
    mq?.removeEventListener("change", onChange);
    observer.disconnect();
  };
}

export interface Liveness {
  /** On screen and the tab is visible — worth spending frames on. */
  readonly live: boolean;
  /** Reduced motion (OS or `data-motion="reduced"`) — paint once, never animate. */
  readonly reduced: boolean;
}

/**
 * Whether an animated engine should be running, for the engines that own their
 * loop (`DitherCanvas` does this internally and does not use it).
 *
 * Starts `live: false` so nothing animates before the first intersection
 * report, and so the server render — where none of the observers exist — has a
 * stable answer.
 */
export function useLiveness(ref: React.RefObject<Element | null>): Liveness {
  const [visible, setVisible] = React.useState(false);
  const [hidden, setHidden] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    const cleanups: (() => void)[] = [];

    if (el && typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver((entries) => {
        setVisible(entries.some((e) => e.isIntersecting));
      });
      io.observe(el);
      cleanups.push(() => io.disconnect());
    } else setVisible(true);

    const onVisibility = () => setHidden(document.hidden);
    onVisibility();
    document.addEventListener("visibilitychange", onVisibility);
    cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    const onMotion = () => setReduced(prefersReducedMotion(el));
    onMotion();
    cleanups.push(watchReducedMotion(onMotion));

    return () => {
      for (const fn of cleanups) fn();
    };
  }, [ref]);

  return { live: visible && !hidden, reduced };
}
