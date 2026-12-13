"use client";

/**
 * Toggle — a two-state button.
 * Props: `pressed`, `onPressedChange`, `variant` (default | outline), `size`.
 *
 * UI SDK twin of `toggle.tsx` (docs/primitives.md): same props and classes, with Radix's
 * `data-state="on" | "off"` and `asChild`.
 */
import { Toggle as TogglePrimitive } from "@ui-sdk/react/toggle";
import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { renderPart } from "@/registry/core/lib/render-part";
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
  extends Omit<React.ComponentProps<"button">, "value" | "defaultValue" | "onChange">,
    VariantProps<typeof toggleVariants> {
  pressed?: boolean;
  defaultPressed?: boolean;
  onPressedChange?: (pressed: boolean) => void;
  asChild?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
  "data-slot"?: string;
}

function Toggle({
  className,
  variant,
  size,
  effect,
  onPressedChange,
  asChild,
  children,
  "data-slot": slot = "toggle",
  ...props
}: ToggleProps) {
  return (
    <TogglePrimitive
      onPressedChange={(pressed) => onPressedChange?.(pressed)}
      render={renderPart("button", { asChild, children }, (state: { pressed: boolean }) => ({
        "data-state": state.pressed ? "on" : "off",
        "data-slot": slot,
      }))}
      {...effectProps(effect)}
      className={cn(toggleVariants({ variant, size }), effectClass(effect), className)}
      {...props}
    >
      {asChild ? undefined : children}
    </TogglePrimitive>
  );
}

export { Toggle, toggleVariants };
