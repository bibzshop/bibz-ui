"use client";
import type { AnimationParams } from "animejs";
import type * as React from "react";
/**
 * Reveal — content that enters when it scrolls into view (or on mount):
 * fade, rise, scale, blur, a clip wipe, or a slide from a side. How it moves
 * is the style's: it glides in a flat one, lands soft in clay, steps in a
 * brutalist one, is drawn on in an inked one.
 *
 * Props: `effect`, `trigger` ("view" | "mount"), `once` (false replays on
 * every entry), `delay` and `duration` (ms), `distance` (multiplier of the
 * style's travel), `amount` (share visible before it plays), `asChild`.
 * Also exports `revealKeyframes`, which Stagger and Timeline reuse.
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { entrance, type MotionRoles, settled, type Trigger, useAnime } from "@/registry/motion/lib/anime";

export type RevealEffect = "fade" | "rise" | "scale" | "blur" | "clip" | "slide-left" | "slide-right";

/** Past this many px², a blur redraws too much of the screen at every frame. */
const BLUR_AREA = 90_000;

/**
 * The from → to values of an entrance, in the way of the style's nerves. Given the
 * `targets`, a blur too large to be smooth becomes a slight focus pull.
 */
export function revealKeyframes(
  effect: RevealEffect,
  roles: MotionRoles,
  distance = 1,
  targets: readonly Element[] = [],
): AnimationParams {
  const { nerve } = roles;
  const d = roles.distance * 2.5 * distance;
  const fade = { opacity: { from: 0, to: 1, ease: nerve.fade } };
  const side = (from: 1 | -1): AnimationParams => {
    if (nerve.character === "still") return fade;
    if (nerve.character === "ink") {
      const shut = from > 0 ? "inset(-10% -10% -10% 100%)" : "inset(-10% 100% -10% -10%)";
      return { ...fade, clipPath: [shut, "inset(-10% -10% -10% -10%)"], translateX: [from * nerve.y, 0] };
    }
    return { ...entrance(roles, { px: 0 }), translateX: [from * d * 1.5, 0] };
  };
  switch (effect) {
    case "fade":
      return fade;
    case "scale": {
      const start = Math.min(roles.scaleEnter, nerve.scale, 1) - 0.03 * distance;
      return { ...fade, scale: [start, 1] };
    }
    case "blur": {
      const area = targets.reduce((sum, el) => sum + el.clientWidth * el.clientHeight, 0);
      return area > BLUR_AREA
        ? { ...fade, scale: [1 + 0.03 * distance, 1] }
        : { ...fade, filter: ["blur(6px)", "blur(0px)"], translateY: [d / 2, 0] };
    }
    case "clip":
      return { clipPath: ["inset(-10% -10% 100% -10%)", "inset(-10% -10% -10% -10%)"], translateY: [d / 2, 0] };
    case "slide-left":
      return side(1);
    case "slide-right":
      return side(-1);
    default:
      return entrance(roles, { travel: distance });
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
        duration: duration ?? ctx.roles.nerve.enter,
        ease: ctx.roles.nerve.ease,
        ...revealKeyframes(effect, ctx.roles, distance, [ctx.root]),
        delay,
        autoplay: false,
        onComplete: () => settled([ctx.root]),
      });
      ctx.start(tween, trigger, { once, amount });
    },
    [effect, trigger, once, delay, duration, distance, amount],
  );
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} data-slot="reveal" className={cn(className)} {...props} />;
}
