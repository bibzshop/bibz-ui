/** Small pieces of site state shared across pages: the command palette, the package manager. */
import { useSyncExternalStore } from "react";
import { DEFAULT_PRIMITIVES, type PackageManager, type PrimitivesId } from "./catalog";

function store<T>(initial: T, persist?: string) {
  let value = initial;
  if (persist) {
    try {
      const raw = localStorage.getItem(persist);
      if (raw !== null) value = JSON.parse(raw) as T;
    } catch {
      // Unreadable storage: the default stands.
    }
  }
  const listeners = new Set<() => void>();
  const set = (next: T | ((current: T) => T)) => {
    value = typeof next === "function" ? (next as (current: T) => T)(value) : next;
    if (persist) {
      try {
        localStorage.setItem(persist, JSON.stringify(value));
      } catch {
        // Full or blocked storage: the choice lasts for the visit.
      }
    }
    for (const l of listeners) l();
  };
  const subscribe = (l: () => void) => {
    listeners.add(l);
    return () => listeners.delete(l);
  };
  const use = () => useSyncExternalStore(subscribe, () => value);
  return { use, set, get: () => value };
}

export const palette = store(false);
export const packageManager = store<PackageManager>("pnpm", "bibz-pm");
/** The shelves the visitor has opened in the components sidebar. */
export const openShelves = store<readonly string[]>([], "bibz-shelves");
/** Keyboard browse mode on `/components/:name` (arrows step through components directly). */
export const browseMode = store<boolean>(false, "bibz-browse-mode");
/** The primitive library the demos run on and the install snippets target (docs/primitives.md). */
export const primitives = store<PrimitivesId>(DEFAULT_PRIMITIVES, "bibz-primitives");
