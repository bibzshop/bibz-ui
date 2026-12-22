import type { GridColor } from "../types";

/**
 * Colour name → classes. The status colours (green, amber, red, sky, grey)
 * map to theme roles so they follow every palette; blue and violet name a hue
 * no role carries, so they keep Tailwind's own.
 */
const TABLE: Record<GridColor, { badge: string; row: string; dot: string }> = {
  violet: {
    badge: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
    row: "[--row-wash:color-mix(in_oklab,var(--color-violet-500)_5%,transparent)] [--row-edge:var(--color-violet-500)]",
    dot: "bg-violet-500",
  },
  blue: {
    badge: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
    row: "[--row-wash:color-mix(in_oklab,var(--color-blue-500)_5%,transparent)] [--row-edge:var(--color-blue-500)]",
    dot: "bg-blue-500",
  },
  green: {
    badge: "bg-success/15 text-success",
    row: "[--row-wash:color-mix(in_oklab,var(--color-success)_5%,transparent)] [--row-edge:var(--color-success)]",
    dot: "bg-success",
  },
  amber: {
    badge: "bg-warning/20 text-warning-ink",
    row: "[--row-wash:color-mix(in_oklab,var(--color-warning)_8%,transparent)] [--row-edge:var(--color-warning)]",
    dot: "bg-warning",
  },
  red: {
    badge: "bg-destructive/12 text-destructive",
    row: "[--row-wash:color-mix(in_oklab,var(--color-destructive)_5%,transparent)] [--row-edge:var(--color-destructive)]",
    dot: "bg-destructive",
  },
  grey: {
    badge: "bg-muted text-muted-foreground",
    row: "[--row-wash:color-mix(in_oklab,var(--color-muted)_40%,transparent)] [--row-edge:var(--color-line-strong)]",
    dot: "bg-subtle-foreground",
  },
  sky: {
    badge: "bg-info/12 text-info",
    row: "[--row-wash:color-mix(in_oklab,var(--color-info)_5%,transparent)] [--row-edge:var(--color-info)]",
    dot: "bg-info",
  },
};

export const gridColorClasses = (color: GridColor): { badge: string; row: string } => ({
  badge: TABLE[color].badge,
  // The wash is one variable the pinned cell reads too; the edge is a shadow, so no column moves.
  row: `${TABLE[color].row} bg-(--row-wash) [&>td:first-child]:shadow-[inset_2px_0_0_var(--row-edge)]`,
});

export const gridColorDot = (color: GridColor): string => TABLE[color].dot;
