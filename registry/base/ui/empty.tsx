/**
 * Empty — an empty state: media, title, description and actions, with size, surface variants, and effects.
 * Parts: Empty (`size` sm | md | lg, `variant` default | card | dashed, `effect`),
 * EmptyHeader, EmptyMedia (`variant` default | icon), EmptyTitle, EmptyDescription, EmptyContent.
 */

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

const emptyVariants = cva(
  "flex min-w-0 flex-1 flex-col items-center justify-center rounded-(--card-radius) text-center text-balance transition-[border-color,box-shadow,background-color] duration-base ease-standard",
  {
    variants: {
      variant: {
        default: "border-dashed",
        card: "border border-line bg-card shadow-(--card-shadow) surface-card",
        dashed: "border border-dashed border-line-strong bg-surface-sunken/40 surface-sunken",
      },
      size: {
        sm: "gap-4 p-4 md:p-6",
        md: "gap-6 p-6 md:p-12",
        lg: "gap-8 p-8 md:p-16",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "md",
    },
  },
);

export interface EmptyProps extends React.ComponentProps<"div">, VariantProps<typeof emptyVariants> {
  /** Material surface effect modifier. */
  effect?: EffectProp;
}

function Empty({ className, variant = "default", size = "md", effect, ...props }: EmptyProps) {
  return (
    <div
      data-slot="empty"
      data-variant={variant}
      data-size={size}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(emptyVariants({ variant, size }), effectClass(effect), className)}
      {...props}
    />
  );
}

function EmptyHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-header"
      className={cn("flex max-w-sm flex-col items-center gap-2 text-center", className)}
      {...props}
    />
  );
}

const emptyMediaVariants = cva(
  "mb-2 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: "flex size-10 shrink-0 items-center justify-center rounded-lg border border-line bg-muted text-muted-foreground [&_svg:not([class*='size-'])]:size-5",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function EmptyMedia({
  className,
  variant = "default",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) {
  return (
    <div
      data-slot="empty-media"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    />
  );
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-title"
      className={cn("type-display text-lg font-medium tracking-tight text-balance", className)}
      {...props}
    />
  );
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        "text-sm/relaxed text-pretty text-muted-foreground [&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className,
      )}
      {...props}
    />
  );
}

function EmptyContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-content"
      className={cn("flex w-full max-w-sm min-w-0 flex-col items-center gap-4 text-sm text-balance", className)}
      {...props}
    />
  );
}

export { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, emptyVariants };
