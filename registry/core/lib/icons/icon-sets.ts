/**
 * Loaders for every non-Lucide set, each its own chunk. Register them once:
 *
 *   import { registerIconSets } from "@/registry/core/lib/icons";
 *   import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
 *   registerIconSets(allIconSets);
 *
 * Install only the sets you use: each is its own registry item
 * (`icons-tabler`, `icons-phosphor`, `icons-hugeicons`, `icons-remix`).
 */
import type { IconSet, IconSetLoader } from "./store";

export const allIconSets: Record<Exclude<IconSet, "lucide">, IconSetLoader> = {
  tabler: () => import("./sets/tabler").then((m) => m.icons),
  phosphor: () => import("./sets/phosphor").then((m) => m.icons),
  hugeicons: () => import("./sets/hugeicons").then((m) => m.icons),
  remix: () => import("./sets/remix").then((m) => m.icons),
};
