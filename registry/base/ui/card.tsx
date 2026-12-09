/**
 * Card — a raised panel with optional material effects and interactive hover lift.
 * Parts: Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent, CardFooter.
 * Props on Card: `effect`, `interactive`, `asChild`.
 */
import { Slot } from "radix-ui";
import type * as React from "react";

import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";

export interface CardProps extends React.ComponentProps<"div"> {
  asChild?: boolean;
  /** Surface material effect modifier (`glass`, `dither`, `afterglow`, `grainient`, `shimmer`, `dot`). */
  effect?: ComponentEffect;
  /** Adds tactile hover lift, border emphasis, and focus-visible ring for clickable cards. */
  interactive?: boolean;
}

function Card({ className, asChild = false, effect, interactive = false, ...props }: CardProps) {
  const Comp = asChild ? Slot.Root : "div";
  return (
    <Comp
      data-slot="card"
      data-interactive={interactive ? "" : undefined}
      {...effectProps(effect)}
      className={cn(
        "flex flex-col gap-6 rounded-(--card-radius) border bg-card py-6 text-card-foreground shadow-(--card-shadow) surface-card",
        interactive &&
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
        "@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6",
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-title" className={cn("type-display leading-none font-heading", className)} {...props} />;
}

function CardDescription({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="card-description" className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

function CardAction({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="card-action"
      className={cn("col-start-2 row-span-2 row-start-1 self-start justify-self-end", className)}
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

export { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle };
