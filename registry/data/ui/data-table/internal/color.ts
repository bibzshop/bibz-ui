import type { GridColor } from "../types";

/**
 * Colour name → classes. The status colours (green, amber, red, sky, grey)
 * map to theme roles so they follow every palette; blue and violet name a hue
 * no role carries, so they keep Tailwind's own.
 */
const TABLE: Record<GridColor, { badge: string; row: string; dot: string }> = {
  violet: {
    badge: "bg-violet-500/12 text-violet-700 dark:text-violet-300",
    row: "bg-violet-500/5 [--row-wash:color-mix(in_oklab,var(--color-violet-500)_5%,transparent)] border-l-violet-500",
    dot: "bg-violet-500",
  },
  blue: {
    badge: "bg-blue-500/12 text-blue-700 dark:text-blue-300",
    row: "bg-blue-500/5 [--row-wash:color-mix(in_oklab,var(--color-blue-500)_5%,transparent)] border-l-blue-500",
    dot: "bg-blue-500",
  },
  green: {
    badge: "bg-success/15 text-success",
    row: "bg-success/5 [--row-wash:color-mix(in_oklab,var(--color-success)_5%,transparent)] border-l-success",
    dot: "bg-success",
  },
  amber: {
    badge: "bg-warning/20 text-warning-ink",
    row: "bg-warning/8 [--row-wash:color-mix(in_oklab,var(--color-warning)_8%,transparent)] border-l-warning",
    dot: "bg-warning",
  },
  red: {
    badge: "bg-destructive/12 text-destructive",
    row: "bg-destructive/5 [--row-wash:color-mix(in_oklab,var(--color-destructive)_5%,transparent)] border-l-destructive",
    dot: "bg-destructive",
  },
  grey: {
    badge: "bg-muted text-muted-foreground",
    row: "bg-muted/40 [--row-wash:color-mix(in_oklab,var(--color-muted)_40%,transparent)] border-l-line-strong",
    dot: "bg-subtle-foreground",
  },
  sky: {
    badge: "bg-info/12 text-info",
    row: "bg-info/5 [--row-wash:color-mix(in_oklab,var(--color-info)_5%,transparent)] border-l-info",
    dot: "bg-info",
  },
};

export const gridColorClasses = (color: GridColor): { badge: string; row: string } => ({
  badge: TABLE[color].badge,
  row: `${TABLE[color].row} border-l-[3px]`,
});

export const gridColorDot = (color: GridColor): string => TABLE[color].dot;
