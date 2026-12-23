/**
 * Badge — a compact status or metadata label with semantic tones, sizes, live dot, and material effects.
 * Props: `variant` (default | secondary | destructive | danger | outline | ghost | link | soft | success | warning | info),
 * `size` (sm | md | lg), `dot`, `effect`, `asChild`.
 */

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center justify-center overflow-hidden rounded-(--badge-radius) border border-(--badge-line) shadow-(--badge-shadow) [font-weight:var(--badge-weight)] tracking-(--badge-tracking) whitespace-nowrap [text-transform:var(--badge-case)] transition-[color,background-color,border-color,box-shadow] duration-fast ease-standard focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90",
        destructive:
          "bg-destructive-fill text-destructive-foreground focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 [a&]:hover:bg-destructive-fill/90",
        outline: "border-border text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        ghost: "[a&]:hover:bg-accent [a&]:hover:text-accent-foreground",
        // `destructive` is a solid alarm; `danger` is the quiet member of the status family.
        danger: "border-destructive/25 bg-destructive/10 text-destructive [a&]:hover:bg-destructive/16",
        link: "text-primary underline-offset-4 [a&]:hover:underline",
        soft: "border-primary/15 bg-primary/10 text-primary [a&]:hover:bg-primary/15",
        success: "border-success/25 bg-success/12 text-success [a&]:hover:bg-success/18",
        warning: "border-warning/30 bg-warning/15 text-warning [a&]:hover:bg-warning/22",
        info: "border-info/25 bg-info/12 text-info [a&]:hover:bg-info/18",
      },
      size: {
        sm: "gap-1 px-1.5 py-0 text-2xs leading-4 [&>svg]:size-2.5",
        md: "gap-1 px-2 py-0.5 text-xs [&>svg]:size-3 [&>svg:first-child]:-ml-0.5",
        lg: "gap-1.5 px-2.5 py-1 text-xs [&>svg]:size-3.5 [&>svg:first-child]:-ml-0.5",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export interface BadgeProps extends React.ComponentProps<"span">, VariantProps<typeof badgeVariants> {
  asChild?: boolean;
  /** Shows a subtle inline status dot before the label. */
  dot?: boolean;
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Badge({
  className,
  variant = "default",
  size = "md",
  dot = false,
  effect,
  asChild = false,
  children,
  ...props
}: BadgeProps) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-size={size}
      {...effectProps(effect)}
      className={cn(
        badgeVariants({ variant, size }),
        effect === "glass" && "text-foreground",
        effectClass(effect),
        className,
      )}
      {...props}
    >
      {/* A slot takes one child: beside it, even a `null` is one too many. */}
      {asChild ? (
        children
      ) : (
        <>
          {dot ? (
            <span aria-hidden="true" data-slot="badge-dot" className="size-1.5 shrink-0 rounded-full bg-current" />
          ) : null}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Badge, badgeVariants };
