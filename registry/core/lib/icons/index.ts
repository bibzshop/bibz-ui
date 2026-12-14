/**
 * Bibz UI icons — the ONE place a component gets an icon from.
 *
 *   import { ChevronDown, Search } from "@/registry/core/lib/icons";
 *
 * Names are Lucide's (`ChevronDown`, or `ChevronDownIcon`). The theme picks the
 * set (Lucide, Tabler, Phosphor, Hugeicons, Remix) and the stroke; every icon
 * swaps at once. Never import an icon library directly in a component.
 *
 * Every Lucide icon is here; the other sets' equivalents are generated. A wrong
 * or missing equivalent? Add it to `scripts/icons/map.json` (hand-checked
 * overrides), then run `pnpm icons` (see AGENTS.md).
 */

/** Lucide's own type names, so copied shadcn code keeps compiling. */
export type { LucideIcon, LucideProps } from "lucide-react";
export * from "./icons";
export {
  getIconAppearance,
  getIconSetStatus,
  ICON_SETS,
  ICON_STROKES,
  type IconAppearance,
  type IconSet,
  type IconSetLoader,
  type IconSetSource,
  type IconSetStatus,
  type IconStroke,
  type IconTable,
  type IconTableLoader,
  loadIconSet,
  registerIconSets,
  resetIconAppearance,
  setIconAppearance,
  useIconAppearance,
  useIconSetStatus,
} from "./store";
export { drawIcon, type IconComponent, type IconProps, lucideIcon, strokeWidthOf, swappable } from "./swappable";
