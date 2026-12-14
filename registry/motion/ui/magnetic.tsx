"use client";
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
      const pull = ctx.animatable<"x" | "y">(ctx.root, {
        x: { duration: roles.duration.slower },
        y: { duration: roles.duration.slower },
        ease: "out(3)",
      });
      if (!pull) return;
      const back = roles.spring(roles.duration.slower * 2);
      let near = false;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        // The resting box: the transform moves the element, not its layout slot.
        const r = ctx.root.getBoundingClientRect();
        const x0 = r.left - (pull.x() as number);
        const y0 = r.top - (pull.y() as number);
        const dx = e.clientX - (x0 + r.width / 2);
        const dy = e.clientY - (y0 + r.height / 2);
        const inside = Math.abs(dx) < r.width / 2 + radius && Math.abs(dy) < r.height / 2 + radius;
        if (inside) {
          near = true;
          pull.x(dx * strength);
          pull.y(dy * strength);
        } else if (near) {
          near = false;
          pull.x(0, roles.duration.slower * 2, back);
          pull.y(0, roles.duration.slower * 2, back);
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
