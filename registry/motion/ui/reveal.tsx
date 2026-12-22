"use client";
import type * as React from "react";
/**
 * Reveal — content that enters when it scrolls into view (or on mount):
 * fade, rise, scale, blur, a clip wipe, or a slide from a side.
 *
 * Props: `effect`, `trigger` ("view" | "mount"), `once` (false replays on
 * every entry), `delay` and `duration` (ms), `distance` (multiplier of the
 * style's travel), `amount` (share visible before it plays), `asChild`.
 * Also exports `revealKeyframes`, which Stagger and Timeline reuse.
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { type MotionRoles, type Trigger, useAnime } from "@/registry/motion/lib/anime";

export type RevealEffect = "fade" | "rise" | "scale" | "blur" | "clip" | "slide-left" | "slide-right";

/** The from → to values of an entrance, sized by the style's roles. */
export function revealKeyframes(
  effect: RevealEffect,
  roles: MotionRoles,
  distance = 1,
): Record<string, (number | string)[]> {
  const d = roles.distance * 2.5 * distance;
  switch (effect) {
    case "fade":
      return { opacity: [0, 1] };
    case "scale":
      return { opacity: [0, 1], scale: [Math.min(roles.scaleEnter, 1) - 0.03 * distance, 1] };
    case "blur":
      return { opacity: [0, 1], filter: ["blur(6px)", "blur(0px)"], translateY: [d / 2, 0] };
    case "clip":
      return { clipPath: ["inset(0% 0% 100% 0%)", "inset(0% 0% 0% 0%)"], translateY: [d / 2, 0] };
    case "slide-left":
      return { opacity: [0, 1], translateX: [d * 1.5, 0] };
    case "slide-right":
      return { opacity: [0, 1], translateX: [-d * 1.5, 0] };
    default:
      return { opacity: [0, 1], translateY: [d, 0] };
  }
}

export interface RevealProps extends React.HTMLAttributes<HTMLDivElement> {
  effect?: RevealEffect;
  trigger?: Trigger;
  once?: boolean;
  delay?: number;
  duration?: number;
  distance?: number;
  amount?: number;
  asChild?: boolean;
}

export function Reveal({
  effect = "rise",
  trigger = "view",
  once = true,
  delay = 0,
  duration,
  distance = 1,
  amount,
  asChild = false,
  className,
  ...props
}: RevealProps) {
  const ref = useAnime<HTMLDivElement>(
    (ctx) => {
      const tween = ctx.animate(ctx.root, {
        ...revealKeyframes(effect, ctx.roles, distance),
        duration: duration ?? ctx.roles.duration.slower * 1.3,
        delay,
        ease: ctx.roles.ease.enter,
        autoplay: false,
      });
      ctx.start(tween, trigger, { once, amount });
    },
    [effect, trigger, once, delay, duration, distance, amount],
  );
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} data-slot="reveal" className={cn(className)} {...props} />;
}
