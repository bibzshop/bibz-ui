/**
 * Card — a raised panel with surface variants, padding presets, optional material effects, and interactive hover lift.
 * Parts: Card, CardHeader, CardTitle, CardDescription, CardAction, CardMedia, CardContent, CardFooter.
 * Props on Card: `variant`, `padding`, `effect`, `interactive`, `asChild`.
 */

import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";

export type CardVariant = "default" | "elevated" | "outline" | "ghost" | "interactive";
export type CardPadding = "none" | "sm" | "md" | "lg";

const CARD_VARIANT_CLASS: Record<CardVariant, string> = {
  default: "border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
  elevated: "border border-line bg-surface-raised text-card-foreground shadow-raised surface-raised",
  outline: "border border-line bg-transparent text-card-foreground shadow-none",
  ghost: "border border-transparent bg-transparent text-card-foreground shadow-none",
  interactive: "border bg-card text-card-foreground shadow-(--card-shadow) surface-card",
};

const CARD_PADDING_CLASS: Record<CardPadding, string> = {
  none: "gap-0 py-0 [--card-py:0px] [&>[data-slot=card-header]]:px-0 [&>[data-slot=card-content]]:px-0 [&>[data-slot=card-footer]]:px-0",
  sm: "gap-3 py-3 [--card-py:--spacing(3)] [&>[data-slot=card-header]]:px-4 [&>[data-slot=card-content]]:px-4 [&>[data-slot=card-footer]]:px-4",
  md: "gap-6 py-6 [--card-py:--spacing(6)]",
  lg: "gap-8 py-8 [--card-py:--spacing(8)] [&>[data-slot=card-header]]:px-8 [&>[data-slot=card-content]]:px-8 [&>[data-slot=card-footer]]:px-8",
};

export interface CardProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
  /** Visual surface treatment (`default` | `elevated` | `outline` | `ghost` | `interactive`). */
  variant?: CardVariant;
  /** Internal spacing scale (`none` | `sm` | `md` | `lg`). Defaults to `md`. */
  padding?: CardPadding;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: EffectProp;
  /** Adds tactile hover lift, border emphasis, and focus-visible ring for clickable cards. */
  interactive?: boolean;
}

function Card({
  className,
  asChild = false,
  variant = "default",
  padding = "md",
  effect,
  interactive = false,
  ...props
}: CardProps) {
  const Comp = asChild ? Slot : "div";
  const isInteractive = interactive || variant === "interactive";
  return (
    <Comp
      data-slot="card"
      data-variant={variant}
      data-padding={padding}
      data-interactive={isInteractive ? "" : undefined}
      data-fx-surface=""
      {...effectProps(effect)}
      className={cn(
        "flex flex-col rounded-(--card-radius) transition-[border-color,box-shadow,background-color] duration-base ease-standard",
        CARD_VARIANT_CLASS[variant],
        CARD_PADDING_CLASS[padding],
        isInteractive &&
          "cursor-pointer transition-[transform,box-shadow,border-color,background-color] duration-base ease-enter hover:-translate-y-0.5 hover:border-line-strong hover:shadow-raised active:translate-y-0 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 motion-reduced:hover:translate-y-0",
        effectClass(effect),
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-1.5 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-title"
      className={cn("type-display leading-tight font-heading text-balance", className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-description"
      className={cn("text-sm text-pretty text-muted-foreground", className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        // Centred on the title whatever its height; the margins keep a button from growing the row.
        "col-start-2 row-start-1 -my-[min(--spacing(2.5),calc(var(--card-py,--spacing(6))/2))] self-center justify-self-end",
        className,
      )}
      {...props}
    />
  );
}

function CardMedia({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-media"
      className={cn(
        "overflow-hidden first:-mt-(--card-py) first:rounded-t-[calc(var(--card-radius)-1px)] [&_img]:block [&_img]:w-full [&_img]:object-cover",
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-content" className={cn("px-6", className)} {...props} />;
}

function CardFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div data-slot="card-footer" className={cn("flex items-center px-6 [.border-t]:pt-6", className)} {...props} />
  );
}

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardMedia, CardTitle };
