"use client";
/**
 * Tilt — a surface that leans toward the pointer in 3D, with a glare that
 * follows it, and settles back on the style's spring when the pointer leaves.
 * Flat under reduced motion.
 *
 * Props: `max` (degrees at the edges), `scale` (grow while hovered),
 * `glare` (the light sheen), `perspective` (px), `asChild`.
 * The glare is white light (`--tilt-glare` to change it). A child with a
 * `translate-z-*` stands off the surface. Give it the surface's shape (`rounded-(--card-radius)`) so the glare clips.
 */
import { type EasingParam, utils } from "animejs";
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
      // The light is painted once, twice as large as the surface, and slides under its edge.
      const spot = light?.firstElementChild
        ? ctx.animatable<"x" | "y">(light.firstElementChild as HTMLElement, { x: 0, y: 0, ease: "out(3)" })
        : null;
      const tilt = ctx.animatable<"rotateX" | "rotateY" | "scale">(ctx.root, { rotateX: 0, rotateY: 0, scale: 0 });
      const sheen = light ? ctx.animatable<"opacity">(light, { opacity: 0 }) : null;
      if (!tilt) return;
      // The perspective goes first in the transform, before the rotations.
      utils.set(ctx.root, { perspective, rotateX: 0, rotateY: 0, scale: 1 });
      // Duration and easing go with every call: an animatable keeps the last ones
      // it was given, and the spring of a leave would slow the next hover.
      const lean = (x: number, y: number, s: number, ms: number, ease: EasingParam) => {
        tilt.rotateX(x, ms, ease);
        tilt.rotateY(y, ms, ease);
        tilt.scale(s, ms, ease);
      };
      const settle = roles.spring(roles.duration.slower);
      // The box at rest: measured on the way in, a leaning one would feed back.
      let box: DOMRect | undefined;
      const onMove = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        box ??= ctx.root.getBoundingClientRect();
        const px = Math.max(0, Math.min(1, (e.clientX - box.left) / box.width));
        const py = Math.max(0, Math.min(1, (e.clientY - box.top) / box.height));
        lean((0.5 - py) * 2 * max, (px - 0.5) * 2 * max, scale, roles.duration.base, "out(3)");
        if (sheen && spot) {
          spot.x((px - 0.5) * box.width, roles.duration.base);
          spot.y((py - 0.5) * box.height, roles.duration.base);
          sheen.opacity(1, roles.duration.base, "out(2)");
        }
      };
      const onLeave = () => {
        box = undefined;
        lean(0, 0, 1, roles.duration.slower, settle);
        sheen?.opacity(0, roles.duration.slow, "out(2)");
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
      {...props}
    >
      <span
        className="absolute -inset-1/2"
        style={{
          background: "radial-gradient(closest-side, var(--tilt-glare, oklch(1 0 0 / 0.22)), transparent)",
        }}
      />
    </span>
  );
}
