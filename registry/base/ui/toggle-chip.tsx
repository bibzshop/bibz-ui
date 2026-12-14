/**
 * ToggleChip — a small filter or choice chip with tones, sizes, counter, and material effects.
 *
 * Props: `pressed` (sets `aria-pressed`; leave it out for a plain chip),
 * `tone` (`default` | `neutral` | `primary` | `accent` | `subtle` | `warning`),
 * `size` (`sm` | `md` | `lg`), `icon`, `count` (a tabular counter after the label), `effect`.
 */

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const toggleChipVariants = cva(
  [
    "inline-flex shrink-0 cursor-pointer items-center justify-center gap-1 select-none",
    "border leading-none font-medium whitespace-nowrap",
    "rounded-(--badge-radius) shadow-(--badge-shadow) press",
    "transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard",
    "outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
    "border-line bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground",
  ],
  {
    variants: {
      tone: {
        default: "aria-pressed:border-line-strong aria-pressed:bg-selected aria-pressed:text-selected-foreground",
        neutral: "aria-pressed:border-line-strong aria-pressed:bg-selected aria-pressed:text-selected-foreground",
        primary: "aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground",
        accent: "aria-pressed:border-primary/50 aria-pressed:bg-primary/15 aria-pressed:text-primary",
        subtle:
          "border-transparent bg-muted/60 hover:bg-muted aria-pressed:border-line aria-pressed:bg-selected aria-pressed:text-selected-foreground",
        warning: "aria-pressed:border-warning/50 aria-pressed:bg-warning/15 aria-pressed:text-warning-ink",
      },
      size: {
        sm: "h-6 px-2 text-xs [&_svg]:size-3",
        md: "h-7 px-2.5 text-xs [&_svg]:size-3.5",
        lg: "h-8 px-3 text-sm [&_svg]:size-4",
      },
    },
    defaultVariants: { tone: "neutral", size: "sm" },
  },
);

export interface ToggleChipProps extends React.ComponentProps<"button">, VariantProps<typeof toggleChipVariants> {
  /** Chosen? Sets `aria-pressed`; absent, the chip is not a toggle. */
  pressed?: boolean;
  /** A leading icon before the label. */
  icon?: React.ReactNode;
  /** Optional counter, in tabular figures. */
  count?: number;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function ToggleChip({
  pressed,
  icon,
  count,
  tone,
  size,
  effect,
  className,
  children,
  type = "button",
  ...props
}: ToggleChipProps) {
  return (
    <button
      data-slot="toggle-chip"
      data-tone={tone ?? "neutral"}
      data-size={size ?? "sm"}
      type={type}
      aria-pressed={pressed}
      {...effectProps(effect)}
      className={cn(toggleChipVariants({ tone, size }), effectClass(effect), className)}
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
