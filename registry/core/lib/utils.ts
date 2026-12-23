import { type ClassValue, clsx } from "clsx";
import * as React from "react";
import { twMerge } from "tailwind-merge";

/** clsx + tailwind-merge — the shadcn class combiner (FRONTEND_SPEC §3). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Material & visual effect modifiers that genuinely transform a component's
 * surface, border, lighting, animations and nested media (e.g. `glass` frosts
 * controls with a specular rim; `dither` applies Bayer halftone texture and
 * dithers nested images; `afterglow` illuminates borders and hover auras;
 * `dot` switches charts and surfaces into dot-matrix mode).
 */
export const COMPONENT_EFFECTS = ["none", "glass", "dither", "afterglow", "grainient", "shimmer", "dot"] as const;
export type ComponentEffect = (typeof COMPONENT_EFFECTS)[number];
export type EffectProp = ComponentEffect | "inherit";

const EFFECT_SET = new Set<string>(COMPONENT_EFFECTS);

const EFFECT_CLASS_MAP: Record<ComponentEffect, string> = {
  none: "",
  glass: "fx-glass",
  dither: "fx-dither",
  afterglow: "fx-afterglow",
  grainient: "fx-grainient",
  shimmer: "fx-shimmer",
  dot: "fx-dot",
};

/** Tailwind/CSS material class for a component's `effect` prop. */
export function effectClass(effect?: EffectProp): string {
  if (!effect || effect === "inherit") return "";
  return EFFECT_CLASS_MAP[effect] ?? "";
}

/** Data attribute hook so CSS rules and nested media respond to the active effect. */
export function effectProps(effect?: EffectProp): { "data-fx-effect"?: ComponentEffect; "data-fx-aware"?: "" } {
  if (!effect || effect === "inherit") return { "data-fx-aware": "" };
  return { "data-fx-effect": effect };
}

/**
 * The element whose theme the components below wear: `null` for the page, the box
 * of a `ThemeScope` inside one. CSS follows by itself; this is for what JavaScript draws.
 */
export const ThemeRootContext = React.createContext<HTMLElement | null>(null);

/* ── live global effect observer (`<html data-effect="...">`) ────────────── */

let activeEffectSnapshot: ComponentEffect = "none";
const effectListeners = new Set<() => void>();
let stopEffectObserver: (() => void) | undefined;

function readEffect(root: Element): ComponentEffect {
  const raw = root.getAttribute("data-effect");
  if (raw && EFFECT_SET.has(raw)) return raw as ComponentEffect;
  // A page rendered in dots or in dither renders its pictures the same way.
  const render = root.getAttribute("data-render");
  return render === "dot" || render === "dither" ? render : "none";
}

const readDocumentEffect = (): ComponentEffect =>
  typeof document === "undefined" ? "none" : readEffect(document.documentElement);

function subscribeEffect(listener: () => void): () => void {
  effectListeners.add(listener);
  if (!stopEffectObserver && typeof document !== "undefined") {
    activeEffectSnapshot = readDocumentEffect();
    const observer = new MutationObserver(() => {
      const next = readDocumentEffect();
      if (next !== activeEffectSnapshot) {
        activeEffectSnapshot = next;
        for (const fn of effectListeners) fn();
      }
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-effect", "data-render"] });
    stopEffectObserver = () => observer.disconnect();
  }
  return () => {
    effectListeners.delete(listener);
    if (effectListeners.size === 0) {
      stopEffectObserver?.();
      stopEffectObserver = undefined;
    }
  };
}

const getEffectSnapshot = (): ComponentEffect => {
  if (typeof document === "undefined") return "none";
  activeEffectSnapshot = readDocumentEffect();
  return activeEffectSnapshot;
};
const getServerEffectSnapshot = (): ComponentEffect => "none";

/**
 * Resolves a component's effective style-linked effect: returns `explicit`
 * when set (e.g. `effect="glass"` or `effect="none"`), or inherits the live
 * theme's global `data-effect` axis when omitted / `"inherit"`.
 */
export function useActiveEffect(explicit?: EffectProp): ComponentEffect {
  const globalEffect = React.useSyncExternalStore(subscribeEffect, getEffectSnapshot, getServerEffectSnapshot);
  const scope = React.use(ThemeRootContext);
  if (explicit && explicit !== "inherit") return explicit;
  return scope ? readEffect(scope) : globalEffect;
}
