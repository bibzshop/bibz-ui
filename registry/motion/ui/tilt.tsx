"use client";
/**
 * Tilt — a surface that leans toward the pointer in 3D, with a glare that
 * follows it, and settles back on the style's spring when the pointer leaves.
 * Flat under reduced motion.
 *
 * Props: `max` (degrees at the edges), `scale` (grow while hovered),
 * `glare` (the light sheen), `perspective` (px), `asChild`.
 * The glare is white light (`--tilt-glare` to change it). Give it the surface's shape (`rounded-(--card-radius)`) so the glare clips.
 */
import { utils } from "animejs";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface TiltProps extends React.HTMLAttributes<HTMLDivElement> {
  max?: number;
  scale?: number;
  glare?: boolean;
  perspective?: number;
  asChild?: boolean;
}

export function Tilt({
  max = 10,
  scale = 1.03,
  glare = true,
  perspective = 900,
  asChild = false,
  className,
  style,
  children,
  ...props
}: TiltProps) {
  const ref = useAnime<HTMLDivElement>(
    (ctx) => {
      const { roles } = ctx;
      const light = ctx.root.querySelector<HTMLElement>("[data-tilt-glare]");
      const d = roles.duration.slow * 2;
      const tilt = ctx.animatable<"rotateX" | "rotateY" | "scale">(ctx.root, {
        rotateX: { duration: d },
        rotateY: { duration: d },
        scale: { duration: d },
        ease: "out(3)",
      });
      const sheen = light ? ctx.animatable<"opacity">(light, { opacity: { duration: d }, ease: "out(2)" }) : null;
      if (!tilt) return;
      // The perspective goes first in the transform, before the rotations.
      utils.set(ctx.root, { perspective, rotateX: 0, rotateY: 0, scale: 1 });
      const settle = roles.spring(d * 2);
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        const r = ctx.root.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        tilt.rotateY((px - 0.5) * 2 * max);
        tilt.rotateX((0.5 - py) * 2 * max);
        tilt.scale(scale);
        if (light) {
          light.style.setProperty("--x", `${px * 100}%`);
          light.style.setProperty("--y", `${py * 100}%`);
          sheen?.opacity(1);
        }
      };
      const onLeave = () => {
        tilt.rotateX(0, d * 2, settle);
        tilt.rotateY(0, d * 2, settle);
        tilt.scale(1, d * 2, settle);
        sheen?.opacity(0);
      };
      ctx.root.addEventListener("pointermove", onMove);
      ctx.root.addEventListener("pointerleave", onLeave);
      return () => {
        ctx.root.removeEventListener("pointermove", onMove);
        ctx.root.removeEventListener("pointerleave", onLeave);
      };
    },
    [max, scale, perspective],
  );

  const Comp = asChild ? Slot : "div";
  return (
    <Comp ref={ref} data-slot="tilt" className={cn("relative transform-3d", className)} style={style} {...props}>
      {asChild ? (
        children
      ) : (
        <>
          {children}
          {glare ? <TiltGlare /> : null}
        </>
      )}
    </Comp>
  );
}

/** The sheen; placed automatically, or by hand inside an `asChild` tilt. */
export function TiltGlare({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      data-tilt-glare
      aria-hidden
      className={cn("pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-0", className)}
      style={{
        background:
          "radial-gradient(circle at var(--x, 50%) var(--y, 50%), var(--tilt-glare, oklch(1 0 0 / 0.28)), transparent 60%)",
        mixBlendMode: "soft-light",
      }}
      {...props}
    />
  );
}
