/**
 * ToggleChip — a small filter or choice chip.
 *
 * Props: `pressed` (sets `aria-pressed`; leave it out for a plain chip), `tone`
 * (`neutral` | `accent` | `warning`, the colour when pressed), `icon`, `count`
 * (a tabular counter after the label).
 */
import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/registry/core/lib/utils";

const toggleChipVariants = cva(
  [
    "inline-flex h-6 shrink-0 cursor-pointer items-center justify-center gap-1 select-none",
    "border px-2 text-xs leading-none font-medium whitespace-nowrap",
    "rounded-(--badge-radius) shadow-(--badge-shadow) press",
    "transition-colors duration-fast ease-standard",
    "outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:size-3 [&_svg]:shrink-0",
    "border-line bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground",
  ],
  {
    variants: {
      tone: {
        neutral: "aria-pressed:border-line-strong aria-pressed:bg-selected aria-pressed:text-selected-foreground",
        accent: "aria-pressed:border-primary/50 aria-pressed:bg-primary/15 aria-pressed:text-primary",
        warning: "aria-pressed:border-warning/50 aria-pressed:bg-warning/15 aria-pressed:text-warning-ink",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface ToggleChipProps extends React.ComponentProps<"button">, VariantProps<typeof toggleChipVariants> {
  /** Chosen? Sets `aria-pressed`; absent, the chip is not a toggle. */
  pressed?: boolean;
  /** A 12 px icon before the label. */
  icon?: React.ReactNode;
  /** Optional counter, in tabular figures. */
  count?: number;
}

function ToggleChip({ pressed, icon, count, tone, className, children, type = "button", ...props }: ToggleChipProps) {
  return (
    <button
      data-slot="toggle-chip"
      type={type}
      aria-pressed={pressed}
      className={cn(toggleChipVariants({ tone }), className)}
      {...props}
    >
      {icon}
      {children}
      {count === undefined ? null : (
        <span className="text-[0.6875rem] font-normal tabular-nums opacity-70">{count}</span>
      )}
    </button>
  );
}

export { ToggleChip, toggleChipVariants };
