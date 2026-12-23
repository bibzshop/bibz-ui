/**
 * Empty — a place with nothing in it yet: what will be here, and how to start.
 * On `Empty`: `size` (sm | md | lg), `variant` (`default` no ground, `card` a card, `dashed` a slot to fill), `effect`.
 * Parts: EmptyHeader, EmptyMedia (`variant` default | icon: the icon on a small stack of blank cards), EmptyTitle,
 * EmptyDescription, EmptyContent.
 *
 *         ╱▭╲        the stack opens as it arrives, a little more under the pointer
 *      No projects
 *   what they are for
 *   [New]  [Import]
 */

import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

/** A drawn page (`data-render`) gathers its marks along the bottom edge, in the padding: text is never read through them. */
const GROUND =
  "before:pointer-events-none before:absolute before:inset-x-0 before:bottom-0 before:-z-1 before:hidden before:rounded-b-[inherit] before:bg-foreground before:opacity-30 before:[mask:var(--render-rise)_left_bottom/auto_repeat-x,linear-gradient(transparent,#000)] before:[mask-composite:intersect] [[data-render]:not([data-render=plain])_&]:before:block data-[size=sm]:before:h-6 data-[size=md]:before:h-10 data-[size=lg]:before:h-16";

const emptyVariants = cva(
  "group/empty relative isolate flex min-w-0 flex-1 flex-col items-center justify-center rounded-(--card-radius) text-center text-balance",
  {
    variants: {
      variant: {
        default: "border-dashed",
        card: cn("border bg-card shadow-(--card-shadow) surface-card", GROUND),
        dashed: cn("border border-dashed border-line-strong bg-surface-sunken/50", GROUND),
      },
      size: {
        sm: "gap-4 px-4 py-6 md:px-6",
        md: "gap-6 px-6 py-10 md:px-12 md:py-12",
        lg: "gap-8 px-6 py-14 md:px-16 md:py-20",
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
      className={cn("flex max-w-sm flex-col items-center gap-1.5 text-center", className)}
      {...props}
    />
  );
}

/** Two blank cards behind the tile. They fan out from under it: rotation and offset only, at the style's own release. */
const STACK =
  "before:absolute before:inset-0.5 before:-z-1 before:rounded-[inherit] before:border before:border-line before:bg-card before:[rotate:-9deg] before:[translate:-9px_1px] before:transition-[rotate,translate] before:duration-(--nerve-release) before:ease-(--nerve-ease-release) after:absolute after:inset-0.5 after:-z-1 after:rounded-[inherit] after:border after:border-line after:bg-card after:[rotate:9deg] after:[translate:9px_1px] after:transition-[rotate,translate] after:duration-(--nerve-release) after:ease-(--nerve-ease-release) group-hover/empty:before:[rotate:-14deg] group-hover/empty:before:[translate:-13px_2px] group-hover/empty:after:[rotate:14deg] group-hover/empty:after:[translate:13px_2px] starting:before:[rotate:0deg] starting:before:[translate:0_0] starting:after:[rotate:0deg] starting:after:[translate:0_0] motion-reduced:before:transition-none motion-reduced:after:transition-none";

const emptyMediaVariants = cva(
  "mb-3 flex shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        icon: cn(
          "relative isolate size-12 rounded-(--button-radius) text-foreground [&_svg:not([class*='size-'])]:size-5",
          STACK,
        ),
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
  children,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof emptyMediaVariants>) {
  return (
    <div
      data-slot="empty-media"
      data-variant={variant}
      className={cn(emptyMediaVariants({ variant, className }))}
      {...props}
    >
      {variant === "icon" ? (
        <span
          data-slot="empty-media-tile"
          className="flex size-full items-center justify-center rounded-[inherit] border bg-card shadow-raised surface-raised"
        >
          {children}
        </span>
      ) : (
        children
      )}
    </div>
  );
}

function EmptyTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="empty-title"
      className={cn("type-display text-lg leading-snug font-heading text-balance", className)}
      {...props}
    />
  );
}

function EmptyDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <div
      data-slot="empty-description"
      className={cn(
        "text-sm/relaxed text-balance text-muted-foreground [&>a]:text-foreground [&>a]:underline [&>a]:decoration-line-strong [&>a]:underline-offset-4 [&>a:hover]:decoration-current",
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
