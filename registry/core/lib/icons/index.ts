/**
 * Bibz UI icons — the ONE place a component gets an icon from.
 *
 *   import { ChevronDown, Search } from "@/registry/core/lib/icons";
 *
 * Names are Lucide's (`ChevronDown`, or `ChevronDownIcon`). The theme picks the
 * set (Lucide, Tabler, Phosphor, Hugeicons, Remix) and the stroke; every icon
 * swaps at once. Never import an icon library directly in a component.
 *
 * Missing an icon? Add its Lucide name and its equivalents to
 * `scripts/icons/map.json`, then run `pnpm icons` (see AGENTS.md).
 */
export * from "./icons";
export {
  getIconAppearance,
  ICON_SETS,
  ICON_STROKES,
  type IconAppearance,
  type IconSet,
  type IconSetLoader,
  type IconStroke,
  type IconTable,
  registerIconSets,
  resetIconAppearance,
  setIconAppearance,
  useIconAppearance,
} from "./store";
export { type IconComponent, type IconProps, strokeWidthOf, swappable } from "./swappable";
/** Lucide's own type names, so copied shadcn code keeps compiling. */
export type { LucideIcon, LucideProps } from "lucide-react";
