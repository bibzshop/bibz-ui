"use client";
import type * as React from "react";
/**
 * Stagger — its direct children enter one after another (a list, a grid of
 * cards, a row of logos), on mount or when scrolled into view.
 *
 * Props: `effect` (any Reveal effect), `gap` (ms between children, default
 * from the style), `from` ("first" | "center" | "last" | "random"), `grid`
 * ([columns, rows] for a 2D wave), `trigger`, `once`, `delay`, `duration`,
 * `distance`, `asChild`.
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { cascade, settled, type Trigger, useAnime } from "@/registry/motion/lib/anime";
import { type RevealEffect, revealKeyframes } from "@/registry/motion/ui/reveal";

export interface StaggerProps extends React.HTMLAttributes<HTMLDivElement> {
  effect?: RevealEffect;
  gap?: number;
  from?: "first" | "center" | "last" | "random";
  grid?: [number, number];
  trigger?: Trigger;
  once?: boolean;
  delay?: number;
  duration?: number;
  distance?: number;
  asChild?: boolean;
}

export function Stagger({
  effect = "rise",
  gap,
  from = "first",
  grid,
  trigger = "view",
  once = true,
  delay = 0,
  duration,
  distance = 1,
  asChild = false,
  className,
  ...props
}: StaggerProps) {
  const [cols, rows] = grid ?? [];
  const ref = useAnime<HTMLDivElement>(
    (ctx) => {
      const { roles } = ctx;
      const items = [...ctx.root.children];
      const tween = ctx.animate(items, {
        duration: duration ?? roles.nerve.enter,
        ease: roles.nerve.ease,
        ...revealKeyframes(effect, roles, distance, items),
        delay: ctx.stagger(gap ?? cascade(roles.stagger * 0.9, grid ? cols! + rows! : items.length), {
          start: delay,
          from,
          grid: cols && rows ? [cols, rows] : undefined,
        }),
        autoplay: false,
        onComplete: () => settled(items),
      });
      ctx.start(tween, trigger, { once });
    },
    [effect, gap, from, cols, rows, trigger, once, delay, duration, distance],
  );
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} data-slot="stagger" className={cn(className)} {...props} />;
}
