"use client";
/**
 * Spotlight — a soft light in the accent colour that follows the pointer
 * over a surface, and lights the surface's border where it passes. It eases
 * after the pointer; under reduced motion it follows without easing.
 *
 * Props: `size` (px, the light's radius), `intensity` (0–1), `border`
 * (light the edge too), `asChild`. Give it the surface's look as classes
 * (`rounded-(--card-radius) border bg-card`…); its content sits above the light.
 */
import { Slot, Slottable } from "@/registry/core/lib/slot";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface SpotlightProps extends React.HTMLAttributes<HTMLDivElement> {
  size?: number;
  intensity?: number;
  border?: boolean;
  asChild?: boolean;
}

export function Spotlight({
  size = 280,
  intensity = 0.22,
  border = true,
  asChild = false,
  className,
  style,
  children,
  ...props
}: SpotlightProps) {
  const ref = useAnime<HTMLDivElement>((ctx) => {
    const el = ctx.root;
    const pos = { x: 0, y: 0, o: 0 };
    const paint = () => {
      el.style.setProperty("--spot-x", `${pos.x}px`);
      el.style.setProperty("--spot-y", `${pos.y}px`);
      el.style.setProperty("--spot-o", `${pos.o}`);
    };
    const d = ctx.roles.duration.slower;
    const follow = ctx.animatable<"x" | "y" | "o">(pos, { x: d, y: d, o: d * 1.5, ease: "out(3)", onRender: paint });
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (!follow) {
        Object.assign(pos, { x, y, o: 1 });
        return paint();
      }
      // Enter from where the pointer is, not from the last exit point.
      if ((follow.o() as number) < 0.05) Object.assign(pos, { x, y });
      follow.x(x);
      follow.y(y);
      follow.o(1);
    };
    const onLeave = () => {
      if (follow) follow.o(0);
      else {
        pos.o = 0;
        paint();
      }
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      for (const p of ["--spot-x", "--spot-y", "--spot-o"]) el.style.removeProperty(p);
    };
  }, []);

  const light = (strength: number) =>
    `radial-gradient(${size}px circle at var(--spot-x, 50%) var(--spot-y, 50%), color-mix(in oklab, var(--primary) ${Math.round(strength * 100)}%, transparent), transparent 70%)`;

  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      ref={ref}
      data-slot="spotlight"
      className={cn("relative isolate overflow-hidden", className)}
      style={style}
      {...props}
    >
      <Slottable>{children}</Slottable>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        style={{ background: light(intensity), opacity: "var(--spot-o, 0)" }}
      />
      {border ? (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] p-px"
          style={
            {
              background: light(Math.min(1, intensity * 4)),
              opacity: "var(--spot-o, 0)",
              mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              WebkitMask: "linear-gradient(#000 0 0) content-box xor, linear-gradient(#000 0 0)",
            } as React.CSSProperties
          }
        />
      ) : null}
    </Comp>
  );
}
