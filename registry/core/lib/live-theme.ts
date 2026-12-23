"use client";
/**
 * What a component may need to know about the theme in JavaScript, because the
 * thing it draws is not CSS: a chart's curve, the render of a canvas.
 *
 *   const curve = useThemeRole("--chart-curve", "monotone");
 *   const render = useRender();           // the page's, or the one given
 *
 * One observer on <html> for the whole page. The server and the first client
 * render use the fallbacks, so the markup matches; the live value lands right
 * after. Everything that CAN be CSS should read the role in CSS instead.
 */
import { useSyncExternalStore } from "react";

import { isRender, type RenderId } from "./engine/render";

const listeners = new Set<() => void>();
let observer: MutationObserver | undefined;
/** Role values read since the last change: one `getComputedStyle` per role and per theme, however many charts. */
const roles = new Map<string, string>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!observer && typeof MutationObserver !== "undefined") {
    roles.clear();
    observer = new MutationObserver(() => {
      roles.clear();
      for (const fn of listeners) fn();
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "style", "data-skin", "data-palette", "data-render"],
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    observer?.disconnect();
    observer = undefined;
  };
}

/** A theme role as resolved on <html>, or `fallback` when it is unset. */
export function useThemeRole(name: `--${string}`, fallback: string): string {
  return useSyncExternalStore(
    subscribe,
    () => {
      let value = observer ? roles.get(name) : undefined;
      if (value === undefined) {
        value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
        roles.set(name, value);
      }
      return value || fallback;
    },
    () => fallback,
  );
}

/** The render to draw in: `explicit` when given, else the page's (`data-render`). */
export function useRender(explicit?: RenderId): RenderId {
  const page = useSyncExternalStore(
    subscribe,
    () => {
      const raw = document.documentElement.getAttribute("data-render");
      return isRender(raw) ? raw : "plain";
    },
    () => "plain" as const,
  );
  return explicit ?? page;
}
