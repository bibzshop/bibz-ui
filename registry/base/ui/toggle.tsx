"use client";

/**
 * Toggle — a two-state button.
 * Props: `pressed`, `onPressedChange`, `variant` (default | outline), `size`.
 */
import type * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { Toggle as TogglePrimitive } from "radix-ui";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const toggleVariants = cva(
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-(--button-radius) text-sm font-medium whitespace-nowrap press transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard outline-none hover:bg-muted hover:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-control-outline shadow-(--button-shadow) hover:bg-control-outline-hover hover:text-accent-foreground",
      },
      size: {
        default: "h-9 min-w-9 px-2",
        sm: "h-8 min-w-8 px-1.5",
        lg: "h-10 min-w-10 px-2.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ToggleProps
  extends React.ComponentProps<typeof TogglePrimitive.Root>,
    VariantProps<typeof toggleVariants> {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Toggle({ className, variant, size, effect, ...props }: ToggleProps) {
  return (
    <TogglePrimitive.Root
      data-slot="toggle"
      {...effectProps(effect)}
      className={cn(toggleVariants({ variant, size }), effectClass(effect), className)}
      {...props}
    />
  );
}

export { Toggle, toggleVariants };
