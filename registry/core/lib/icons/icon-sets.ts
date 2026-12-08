/**
 * Every non-Lucide set, each split into lazy chunks. Register them once:
 *
 *   import { registerIconSets } from "@/registry/core/lib/icons";
 *   import { allIconSets } from "@/registry/core/lib/icons/icon-sets";
 *   registerIconSets(allIconSets);
 *
 * Install only the sets you use: each is its own registry item
 * (`icons-tabler`, `icons-phosphor`, `icons-hugeicons`, `icons-remix`), and
 * `registerIconSets({ tabler })` with `import { tabler } from "…/sets/tabler"`.
 */
import { hugeicons } from "./sets/hugeicons";
import { phosphor } from "./sets/phosphor";
import { remix } from "./sets/remix";
import { tabler } from "./sets/tabler";
import type { IconSet, IconSetSource } from "./store";

export const allIconSets: Record<Exclude<IconSet, "lucide">, IconSetSource> = { tabler, phosphor, hugeicons, remix };
