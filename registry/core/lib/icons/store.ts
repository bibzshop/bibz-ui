/**
 * Icon appearance — which icon set is showing, and how thick its stroke is.
 *
 * Adapted from Maestro (`packages/ui/src/icons/icon-set.ts`). Lucide is always
 * there; every other set is loaded on demand through a source the app
 * registers (`registerIconSets`): its core (the icons the library's own
 * components use) when the set is chosen, then the chunk holding any other
 * name the first time that name renders. Until the core arrives the previous
 * set stays on screen (no flicker), then every icon swaps at once. A load that
 * fails is retried, then reported through `useIconSetStatus()`.
 */
import type { ElementType } from "react";
import { useSyncExternalStore } from "react";

export const ICON_SETS = ["lucide", "tabler", "phosphor", "hugeicons", "remix"] as const;
export type IconSet = (typeof ICON_SETS)[number];

export const ICON_STROKES = ["light", "regular", "bold"] as const;
export type IconStroke = (typeof ICON_STROKES)[number];

/** A set's replacements, keyed by Lucide name (no `Icon` suffix). */
export type IconTable = Readonly<Record<string, ElementType>>;
export type IconTableLoader = () => Promise<IconTable>;

/** Where a set lives: its core, and the rest in chunks keyed by letter range (`"a-b"`, `"s"`). */
export interface IconSetSource {
  /** How many names have a drawing in this set. */
  readonly size?: number;
  readonly core: IconTableLoader;
  readonly chunks?: Readonly<Record<string, IconTableLoader>>;
}

/** A set's source, or a plain loader for one table. */
export type IconSetLoader = IconSetSource | IconTableLoader;

export interface IconAppearance {
  /** The set whose icons are ready (the one on screen). */
  readonly set: IconSet;
  readonly stroke: IconStroke;
  /** Phosphor only: draw the duotone weight. */
  readonly duotone: boolean;
  /** The set's replacements loaded so far; `undefined` for Lucide. */
  readonly icons: IconTable | undefined;
}

export interface IconSetStatus {
  /** The set last asked for (it may not be on screen yet). */
  readonly requested: IconSet;
  readonly status: "loading" | "ready" | "error";
}

const LUCIDE: IconAppearance = { set: "lucide", stroke: "regular", duotone: false, icons: undefined };
const READY: IconSetStatus = { requested: "lucide", status: "ready" };
/** Waits before each new attempt of a failed load. */
export const ICON_RETRY_DELAYS = [300, 1000];

let snapshot: IconAppearance = LUCIDE;
let status: IconSetStatus = READY;
const sources = new Map<IconSet, IconSetSource>();
const tables = new Map<IconSet, IconTable>();
const pending = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}
function publish(next: IconAppearance): void {
  snapshot = next;
  notify();
}
function setStatus(next: IconSetStatus): void {
  status = next;
  notify();
}

/**
 * Tell the library where each non-Lucide set lives. Call once at start-up:
 *
 *   registerIconSets(allIconSets)                       // from lib/icons/icon-sets
 *   registerIconSets({ tabler })                        // from lib/icons/sets/tabler
 *   registerIconSets({ tabler: () => loadMyTable() })   // a plain loader: one table, no chunks
 */
export function registerIconSets(sets: Partial<Record<Exclude<IconSet, "lucide">, IconSetLoader>>): void {
  for (const [set, source] of Object.entries(sets)) {
    if (source) sources.set(set as IconSet, typeof source === "function" ? { core: source } : source);
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function withRetry(loader: IconTableLoader): Promise<IconTable> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await loader();
    } catch (error) {
      if (attempt >= ICON_RETRY_DELAYS.length) throw error;
      await sleep(ICON_RETRY_DELAYS[attempt] ?? 0);
    }
  }
}

/** The chunk holding a name: the one whose letter range has its first letter. */
function chunkOf(source: IconSetSource, name: string): string | undefined {
  const c = name[0]?.toLowerCase() ?? "";
  return Object.keys(source.chunks ?? {}).find((id) => c >= (id.at(0) ?? "") && c <= (id.at(-1) ?? ""));
}

/** Load one part of a set, once; after a failure, asking again tries again. */
function loadPart(set: IconSet, part: string): Promise<void> {
  const key = `${set}:${part}`;
  const known = pending.get(key);
  if (known) return known;
  const source = sources.get(set);
  const loader = part === "core" ? source?.core : source?.chunks?.[part];
  if (!loader) return Promise.reject(new Error(`no loader registered for the ${set} icons (${part})`));
  const promise = withRetry(loader).then(
    (table) => {
      tables.set(set, { ...tables.get(set), ...table });
      if (snapshot.set === set) publish({ ...snapshot, icons: tables.get(set) });
    },
    (error: unknown) => {
      pending.delete(key);
      throw error;
    },
  );
  pending.set(key, promise);
  return promise;
}

/**
 * Load a set without showing it, e.g. to draw a comparison: its core, plus the
 * chunks holding `names` (or every chunk with `"all"`). Resolves to the set's
 * replacements loaded so far.
 */
export async function loadIconSet(set: IconSet, names: readonly string[] | "all" = []): Promise<IconTable> {
  const source = sources.get(set);
  if (set === "lucide" || !source) return {};
  const chunks = names === "all" ? Object.keys(source.chunks ?? {}) : names.map((n) => chunkOf(source, n));
  const parts = new Set(["core", ...chunks.filter((c): c is string => c !== undefined)]);
  await Promise.all([...parts].map((part) => loadPart(set, part)));
  return tables.get(set) ?? {};
}

/** Called by an icon the set on screen has no drawing for yet: load the chunk that may hold it. */
export function requestIcon(name: string): void {
  const set = snapshot.set;
  const source = sources.get(set);
  if (!source || tables.get(set)?.[name]) return;
  const part = chunkOf(source, name);
  if (!part || pending.has(`${set}:${part}`)) return;
  loadPart(set, part).catch((error: unknown) => {
    // Mark it tried: the icon keeps its Lucide drawing instead of retrying on every render.
    pending.set(`${set}:${part}`, Promise.resolve());
    console.warn(`[icons] could not load the ${set} icons for "${name}"`, error);
  });
}

/** Switch set and stroke. A set that cannot load leaves the current one on screen. */
export async function setIconAppearance(
  set: IconSet,
  stroke: IconStroke = snapshot.stroke,
  duotone = false,
): Promise<void> {
  if (set === snapshot.set || set === "lucide") {
    setStatus({ requested: set, status: "ready" });
    if (set !== snapshot.set) publish({ set, stroke, duotone, icons: undefined });
    else if (stroke !== snapshot.stroke || duotone !== snapshot.duotone) publish({ ...snapshot, stroke, duotone });
    return;
  }
  setStatus({ requested: set, status: "loading" });
  try {
    await loadPart(set, "core");
    if (status.requested !== set) return;
    publish({ set, stroke, duotone, icons: tables.get(set) });
    setStatus({ requested: set, status: "ready" });
  } catch (error) {
    if (status.requested !== set) return;
    setStatus({ requested: set, status: "error" });
    console.warn(`[icons] could not load the ${set} icon set; keeping ${snapshot.set}`, error);
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getIconAppearance(): IconAppearance {
  return snapshot;
}

export function getIconSetStatus(): IconSetStatus {
  return status;
}

/** The icon set on screen, for icon components. */
export function useIconAppearance(): IconAppearance {
  return useSyncExternalStore(subscribe, getIconAppearance, () => LUCIDE);
}

/** The set last asked for, and whether it is loading, ready or could not load. */
export function useIconSetStatus(): IconSetStatus {
  return useSyncExternalStore(subscribe, getIconSetStatus, () => READY);
}

/** For tests: back to Lucide with nothing loaded (registered sets stay). */
export function resetIconAppearance(): void {
  tables.clear();
  pending.clear();
  status = READY;
  publish(LUCIDE);
}
