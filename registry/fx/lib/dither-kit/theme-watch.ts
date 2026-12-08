"use client";

/**
 * When the dither repaints: reduced motion (the Bibz rule, from fx-core) and
 * theme changes. Replaces Maestro's settings context and `maestro:themechange`
 * event (`effects/context.tsx`): Bibz writes the theme as attributes and
 * inline variables on <html>, so a MutationObserver is the event.
 */
import { type RefObject, useEffect, useState } from "react";

import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";

/** What a theme change touches on <html>: mode, style, palette, inline variables (texture, custom hue). */
const THEME_ATTRIBUTES = ["class", "style", "data-theme", "data-skin", "data-palette", "data-pattern"];

/** Calls `onChange` when the theme on <html> changes. Returns the cleanup. */
export function watchTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: THEME_ATTRIBUTES });
  return () => observer.disconnect();
}

/** Whether motion is allowed for `el`: not the OS reduced setting, not `data-motion="reduced"`. */
export function motionAllowed(el: Element | null): boolean {
  return !prefersReducedMotion(el);
}

/** Follows `motionAllowed`. */
export function useMotionAllowed(ref?: RefObject<Element | null>): boolean {
  const [allowed, setAllowed] = useState(true);
  useEffect(() => {
    const update = () => setAllowed(motionAllowed(ref?.current ?? null));
    update();
    return watchReducedMotion(update);
  }, [ref]);
  return allowed;
}

/** A counter bumped on every theme change: colours are re-read on the next render. */
export function useThemeTick(): number {
  const [tick, setTick] = useState(0);
  useEffect(() => watchTheme(() => setTick((n) => n + 1)), []);
  return tick;
}
