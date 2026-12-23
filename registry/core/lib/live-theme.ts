"use client";
/**
 * What a component may need to know about the theme in JavaScript, because the
 * thing it draws is not CSS: a chart's curve, the render of a canvas.
 *
 *   const curve = useThemeRole("--chart-curve", "monotone");
 *   const render = useRender();           // the page's, or the one given
 *
 * One observer per themed element: <html>, and each `ThemeScope` on the page. The server and the first client
 * render use the fallbacks, so the markup matches; the live value lands right
 * after. Everything that CAN be CSS should read the role in CSS instead.
 */
import { use, useCallback, useSyncExternalStore } from "react";

import { isRender, type RenderId } from "./engine/render";
import { ThemeRootContext } from "./theme-root";

/** What is known of one themed element (<html>, or a `ThemeScope`) since its last change. */
interface Root {
  readonly listeners: Set<() => void>;
  /** One `getComputedStyle` per role and per theme, however many charts. */
  readonly roles: Map<string, string>;
  readonly observer: MutationObserver;
}

const roots = new Map<Element, Root>();

const OBSERVED = {
  attributes: true,
  attributeFilter: ["class", "style", "data-skin", "data-palette", "data-render"],
};

function watch(element: Element): Root {
  const known = roots.get(element);
  if (known) return known;
  const listeners = new Set<() => void>();
  const values = new Map<string, string>();
  const observer = new MutationObserver(() => {
    values.clear();
    for (const fn of listeners) fn();
  });
  observer.observe(element, OBSERVED);
  // A scope inherits from the page what it does not set itself.
  if (element !== document.documentElement) observer.observe(document.documentElement, OBSERVED);
  const root = { listeners, roles: values, observer };
  roots.set(element, root);
  return root;
}

function useRoot() {
  const scope = use(ThemeRootContext);
  const element = () => scope ?? document.documentElement;
  const subscribe = useCallback(
    (listener: () => void) => {
      const target = scope ?? document.documentElement;
      const root = watch(target);
      root.listeners.add(listener);
      return () => {
        root.listeners.delete(listener);
        if (root.listeners.size > 0) return;
        root.observer.disconnect();
        roots.delete(target);
      };
    },
    [scope],
  );
  return { element, subscribe };
}

/** A theme role as resolved on the page or on the nearest `ThemeScope`, or `fallback` when it is unset. */
export function useThemeRole(name: `--${string}`, fallback: string): string {
  const { element, subscribe } = useRoot();
  return useSyncExternalStore(
    subscribe,
    () => {
      const target = element();
      const known = roots.get(target)?.roles;
      let value = known?.get(name);
      if (value === undefined) {
        value = getComputedStyle(target).getPropertyValue(name).trim();
        known?.set(name, value);
      }
      return value || fallback;
    },
    () => fallback,
  );
}

/** The render to draw in: `explicit` when given, else the one of the page or of the nearest `ThemeScope`. */
export function useRender(explicit?: RenderId): RenderId {
  const { element, subscribe } = useRoot();
  const page = useSyncExternalStore(
    subscribe,
    () => {
      const raw = element().getAttribute("data-render");
      return isRender(raw) ? raw : "plain";
    },
    () => "plain" as const,
  );
  return explicit ?? page;
}
