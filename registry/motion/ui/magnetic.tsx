"use client";
import type { EasingParam } from "animejs";
import type * as React from "react";
/**
 * Magnetic — pulls its content toward the pointer when it comes near, and
 * springs back when it leaves. For a call-to-action, an icon button, a logo.
 * Off under reduced motion and for touch.
 *
 * Props: `strength` (0–1, share of the pointer offset followed), `radius`
 * (px around the element where the pull starts), `asChild` (move the child
 * itself instead of a wrapping span).
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface MagneticProps extends React.HTMLAttributes<HTMLElement> {
  strength?: number;
  radius?: number;
  asChild?: boolean;
}

export function Magnetic({ strength = 0.35, radius = 64, asChild = false, className, ...props }: MagneticProps) {
  const ref = useAnime<HTMLElement>(
    (ctx) => {
      const { roles } = ctx;
      const pull = ctx.animatable<"x" | "y">(ctx.root, { x: 0, y: 0 });
      if (!pull) return;
      // Duration and easing go with every call: an animatable keeps the last ones
      // it was given, and the spring of a leave would slow the next approach.
      const go = (x: number, y: number, ms: number, ease: EasingParam) => {
        pull.x(x, ms, ease);
        pull.y(y, ms, ease);
      };
      const back = roles.spring(roles.duration.slower);
      let near = false;
      // The resting box (without the pull), measured again at most five times a second.
      let box = { x: 0, y: 0, w: 0, h: 0 };
      let measured = Number.NEGATIVE_INFINITY;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        if (e.timeStamp - measured > 200) {
          measured = e.timeStamp;
          const r = ctx.root.getBoundingClientRect();
          box = {
            x: r.left - (pull.x() as number) + r.width / 2,
            y: r.top - (pull.y() as number) + r.height / 2,
            w: r.width / 2 + radius,
            h: r.height / 2 + radius,
          };
        }
        const dx = e.clientX - box.x;
        const dy = e.clientY - box.y;
        if (Math.abs(dx) < box.w && Math.abs(dy) < box.h) {
          near = true;
          go(dx * strength, dy * strength, roles.duration.fast, "out(3)");
        } else if (near) {
          near = false;
          go(0, 0, roles.duration.slower, back);
        }
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      return () => window.removeEventListener("pointermove", onMove);
    },
    [strength, radius],
  );
  const Comp = asChild ? Slot : "span";
  return <Comp ref={ref} data-slot="magnetic" className={cn(!asChild && "inline-block", className)} {...props} />;
}
