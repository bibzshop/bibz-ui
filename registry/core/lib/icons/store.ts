/**
 * Icon appearance — which icon set is showing, and how thick its stroke is.
 *
 * Adapted from Maestro (`packages/ui/src/icons/icon-set.ts`). Lucide is always
 * there; every other set is a separate chunk loaded on demand through a loader
 * the app registers (`registerIconSets`). Until the chunk arrives the previous
 * set stays on screen (no flicker), then every icon swaps at once.
 */
import type { ElementType } from "react";
import { useSyncExternalStore } from "react";

export const ICON_SETS = ["lucide", "tabler", "phosphor", "hugeicons", "remix"] as const;
export type IconSet = (typeof ICON_SETS)[number];

export const ICON_STROKES = ["light", "regular", "bold"] as const;
export type IconStroke = (typeof ICON_STROKES)[number];

/** A set's replacements, keyed by Lucide name (no `Icon` suffix). */
export type IconTable = Readonly<Record<string, ElementType>>;
export type IconSetLoader = () => Promise<IconTable>;

export interface IconAppearance {
  /** The set whose icons are ready (the one on screen). */
  readonly set: IconSet;
  readonly stroke: IconStroke;
  /** Phosphor only: draw the duotone weight. */
  readonly duotone: boolean;
  /** The set's replacements; `undefined` for Lucide. */
  readonly icons: IconTable | undefined;
}

const LUCIDE: IconAppearance = { set: "lucide", stroke: "regular", duotone: false, icons: undefined };

let snapshot: IconAppearance = LUCIDE;
let wanted: IconSet = "lucide";
const loaders = new Map<IconSet, IconSetLoader>();
const listeners = new Set<() => void>();

function publish(next: IconAppearance): void {
  snapshot = next;
  for (const listener of listeners) listener();
}

/**
 * Tell the library where each non-Lucide set lives. Call once at start-up:
 *
 *   registerIconSets({ tabler: () => import("@/lib/icons/sets/tabler").then((m) => m.icons) })
 *
 * or `registerIconSets(allIconSets)` from `icon-sets.ts` for all of them.
 */
export function registerIconSets(sets: Partial<Record<Exclude<IconSet, "lucide">, IconSetLoader>>): void {
  for (const [set, loader] of Object.entries(sets)) {
    if (loader) loaders.set(set as IconSet, loader);
  }
}

/** Switch set and stroke. Unknown or failing sets keep the current one. */
export async function setIconAppearance(
  set: IconSet,
  stroke: IconStroke = snapshot.stroke,
  duotone = false,
): Promise<void> {
  wanted = set;
  if (set === snapshot.set) {
    if (stroke !== snapshot.stroke || duotone !== snapshot.duotone) publish({ ...snapshot, stroke, duotone });
    return;
  }
  if (set === "lucide") {
    publish({ set, stroke, duotone, icons: undefined });
    return;
  }
  const loader = loaders.get(set);
  if (!loader) return;
  try {
    const icons = await loader();
    if (wanted === set) publish({ set, stroke, duotone, icons });
  } catch {
    // The chunk did not arrive: stay on the current set.
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getIconAppearance(): IconAppearance {
  return snapshot;
}

/** The icon set on screen, for icon components. */
export function useIconAppearance(): IconAppearance {
  return useSyncExternalStore(subscribe, getIconAppearance, () => LUCIDE);
}

/** For tests: back to Lucide. */
export function resetIconAppearance(): void {
  wanted = "lucide";
  publish(LUCIDE);
}
