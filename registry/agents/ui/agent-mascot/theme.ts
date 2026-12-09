// Theme changes: one shared MutationObserver on `<html>` (the theme engine sets `class`,
// `data-skin`, `data-palette`, `style` and `data-motion` there). On a change the badge cache is
// cleared and every mounted mascot re-reads its colours. Nothing is watched while no mascot is
// mounted. Replaces the theme-change event of Maestro, Leo's own code.
import { clearBotBadgeCache } from "./badge";

const listeners = new Set<() => void>();
let observer: MutationObserver | null = null;

function notify(): void {
  clearBotBadgeCache();
  for (const fn of [...listeners]) fn();
}

/** Calls `fn` after each theme change; returns the unsubscribe function. */
export function watchTheme(fn: () => void): () => void {
  listeners.add(fn);
  if (!observer && typeof MutationObserver !== "undefined" && typeof document !== "undefined") {
    observer = new MutationObserver(notify);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-skin", "data-palette", "style", "data-motion"],
    });
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      observer?.disconnect();
      observer = null;
    }
  };
}
