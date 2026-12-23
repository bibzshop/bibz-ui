/** Small pieces of site state shared across pages: the command palette, the package manager. */
import { useSyncExternalStore } from "react";
import type { PackageManager, PrimitivesId } from "./catalog";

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
/** The arrow keys step through the components wherever the focus is (browse-keys.ts). */
export const browseMode = store<boolean>(false, "bibz-browse-mode");
/** The component page shows the parts instead of the component; kept from one component to the next, for the visit. */
export const anatomyMode = store(false);
/** The last things opened from the palette or read as a component page, newest first. */
export const recent = store<readonly string[]>([], "bibz-recent");
export const remember = (to: string) => recent.set((list) => [to, ...list.filter((t) => t !== to)].slice(0, 6));
/** The primitive library the demos run on and the install snippets target (docs/primitives.md). */
export const primitives = store<PrimitivesId>("radix", "bibz-primitives");
