"use client";

/**
 * When an effect may spend frames: on screen, tab visible, motion allowed. Every
 * watcher is one browser observer for the whole page, however many effects
 * listen, and is released with its last listener.
 */
import * as React from "react";

const REDUCED_QUERY = "(prefers-reduced-motion: reduce)";

/** One source, many listeners: `connect` runs for the first one, its cleanup after the last. */
function shared(connect: (fire: () => void) => () => void): (listener: () => void) => () => void {
  const listeners = new Set<() => void>();
  let disconnect: (() => void) | undefined;
  return (listener) => {
    const entry = () => listener();
    listeners.add(entry);
    disconnect ??= connect(() => {
      for (const fn of [...listeners]) fn();
    });
    return () => {
      if (!listeners.delete(entry) || listeners.size > 0) return;
      disconnect?.();
      disconnect = undefined;
    };
  };
}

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
 * `data-motion` on <html> or any ancestor. Returns the cleanup.
 */
export const watchReducedMotion = shared((fire) => {
  const mq = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_QUERY) : null;
  mq?.addEventListener("change", fire);
  const observer = new MutationObserver(fire);
  observer.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-motion"] });
  return () => {
    mq?.removeEventListener("change", fire);
    observer.disconnect();
  };
});

/** Calls `onChange` when the tab is hidden or shown (read `document.hidden`). Returns the cleanup. */
export const watchPageVisibility = shared((fire) => {
  document.addEventListener("visibilitychange", fire);
  return () => document.removeEventListener("visibilitychange", fire);
});

/** What a theme change touches on <html>: mode, style, palette, trame, custom properties (texture, custom hue). */
const THEME_ATTRIBUTES = ["class", "data-theme", "data-skin", "data-palette", "data-pattern"];

/** The theme as one string. Only custom properties count in `style`: a scroll lock is not a theme change. */
function themeSignature(): string {
  const root = document.documentElement;
  const vars: string[] = [];
  for (const name of Array.from(root.style))
    if (name.startsWith("--")) vars.push(`${name}:${root.style.getPropertyValue(name)}`);
  return `${THEME_ATTRIBUTES.map((name) => root.getAttribute(name)).join("|")}|${vars.join(";")}`;
}

/** Calls `onChange` when the theme on <html> changes. Returns the cleanup. */
export const watchTheme = shared((fire) => {
  let before = themeSignature();
  const observer = new MutationObserver(() => {
    const now = themeSignature();
    if (now === before) return;
    before = now;
    fire();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [...THEME_ATTRIBUTES, "style"] });
  return () => observer.disconnect();
});

const seen = new Map<Element, Set<(visible: boolean) => void>>();
let intersections: IntersectionObserver | undefined;

/** Calls `onChange` as `el` enters or leaves the viewport (once at first). Returns the cleanup. */
export function watchVisible(el: Element, onChange: (visible: boolean) => void): () => void {
  if (typeof IntersectionObserver === "undefined") {
    onChange(true);
    return () => {};
  }
  intersections ??= new IntersectionObserver((entries) => {
    // The last entry of a batch is the current state.
    const last = new Map(entries.map((entry) => [entry.target, entry.isIntersecting]));
    for (const [target, visible] of last) for (const fn of [...(seen.get(target) ?? [])]) fn(visible);
  });
  const entry = (visible: boolean) => onChange(visible);
  const listeners = seen.get(el) ?? new Set();
  listeners.add(entry);
  seen.set(el, listeners);
  // A second listener on an element already observed needs its own first report.
  intersections.unobserve(el);
  intersections.observe(el);
  return () => {
    listeners.delete(entry);
    if (listeners.size > 0 || seen.get(el) !== listeners) return;
    seen.delete(el);
    intersections?.unobserve(el);
    if (seen.size > 0) return;
    intersections?.disconnect();
    intersections = undefined;
  };
}

export interface Liveness {
  /** On screen and the tab is visible — worth spending frames on. */
  readonly live: boolean;
  /** Reduced motion (OS or `data-motion="reduced"`) — paint once, never animate. */
  readonly reduced: boolean;
}

/**
 * Whether an animated engine should be running, as React state: for the engines
 * the browser animates (CSS). A canvas uses `createFrameLoop` (`frames.ts`).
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
    const onVisibility = () => setHidden(document.hidden);
    const onMotion = () => setReduced(prefersReducedMotion(el));
    onVisibility();
    onMotion();
    const cleanups = [watchPageVisibility(onVisibility), watchReducedMotion(onMotion)];
    if (el) cleanups.push(watchVisible(el, setVisible));
    return () => {
      for (const fn of cleanups) fn();
    };
  }, [ref]);

  return { live: visible && !hidden, reduced };
}
