"use client";

/** When the dither repaints: reduced motion (the Bibz rule) and theme changes, both watched by fx-core. */
import { type RefObject, useEffect, useState } from "react";

import { prefersReducedMotion, watchReducedMotion, watchTheme } from "@/registry/fx/lib/fx-core/liveness";

export { watchTheme };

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

/** A counter bumped on every theme change `ref` sees: colours are re-read on the next render. */
export function useThemeTick(ref?: RefObject<Element | null>): number {
  const [tick, setTick] = useState(0);
  useEffect(() => watchTheme(() => setTick((n) => n + 1), ref?.current), [ref]);
  return tick;
}
