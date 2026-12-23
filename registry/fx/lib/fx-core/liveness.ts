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

/** What a theme change writes on its root: mode, style, palette, trame, render, custom properties (texture, custom hue). */
const THEME_ATTRIBUTES = ["class", "data-theme", "data-skin", "data-palette", "data-pattern", "data-render"];

/** The theme as one string. Only custom properties count in `style`: a scroll lock is not a theme change. */
function themeSignature(root: HTMLElement): string {
  const vars: string[] = [];
  for (const name of Array.from(root.style))
    if (name.startsWith("--")) vars.push(`${name}:${root.style.getPropertyValue(name)}`);
  return `${THEME_ATTRIBUTES.map((name) => root.getAttribute(name)).join("|")}|${vars.join(";")}`;
}

const themeWatchers = new WeakMap<HTMLElement, (listener: () => void) => () => void>();

/** The one watcher of a themed root (<html>, or a `ThemeScope`). */
function themeWatcher(root: HTMLElement) {
  const known = themeWatchers.get(root);
  if (known) return known;
  const watcher = shared((fire) => {
    let before = themeSignature(root);
    const observer = new MutationObserver(() => {
      const now = themeSignature(root);
      if (now === before) return;
      before = now;
      fire();
    });
    observer.observe(root, { attributes: true, attributeFilter: [...THEME_ATTRIBUTES, "style"] });
    return () => observer.disconnect();
  });
  themeWatchers.set(root, watcher);
  return watcher;
}

/** A style, a palette or a trame set on part of a page. */
const THEMED = "[data-skin], [data-palette], [data-pattern]";

/** The themed roots `el` inherits from: its `ThemeScope`s, then <html>. */
function themeRoots(el?: Element | null): HTMLElement[] {
  const roots: HTMLElement[] = [];
  for (let at = el?.closest<HTMLElement>(THEMED); at; at = at.parentElement?.closest<HTMLElement>(THEMED))
    if (at !== document.documentElement) roots.push(at);
  return [...roots, document.documentElement];
}

/** Calls `onChange` when the theme `el` wears changes (<html>'s without `el`). Returns the cleanup. */
export function watchTheme(onChange: () => void, el?: Element | null): () => void {
  const cleanups = themeRoots(el).map((root) => themeWatcher(root)(onChange));
  return () => {
    for (const fn of cleanups) fn();
  };
}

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
