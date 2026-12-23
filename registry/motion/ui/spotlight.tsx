"use client";
import type * as React from "react";
/**
 * Spotlight — a soft light in the accent colour that follows the pointer
 * over a surface, and catches its edge where it passes. It eases after the
 * pointer; under reduced motion it follows without easing.
 *
 * Props: `size` (px, the light's radius), `intensity` (0–1), `border`
 * (light the edge too), `asChild`. Give it the surface's look as classes
 * (`rounded-(--card-radius) border bg-card`…); its content sits above the light.
 */
import { Slot, Slottable } from "@/registry/core/lib/slot";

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
  intensity = 0.14,
  border = true,
  asChild = false,
  className,
  style,
  children,
  ...props
}: SpotlightProps) {
  const ref = useAnime<HTMLDivElement>((ctx) => {
    const el = ctx.root;
    const lights = [...el.querySelectorAll<HTMLElement>("[data-spotlight]")];
    const layers = [...el.querySelectorAll<HTMLElement>("[data-spotlight-layer]")];
    const d = ctx.roles.duration.slow;
    // The light itself moves, already painted: nothing is redrawn under it.
    const follow = ctx.animatable<"x" | "y">(lights, { x: d, y: d, ease: "out(3)" });
    let on = false;
    const show = (next: boolean) => {
      on = next;
      for (const layer of layers) layer.style.opacity = next ? "1" : "0";
    };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      if (follow) {
        // It lights up where the pointer comes in, not where it last went out.
        const glide = on ? d : 0;
        follow.x(x, glide);
        follow.y(y, glide);
      } else for (const light of lights) light.style.transform = `translate(${x}px, ${y}px)`;
      if (!on) show(true);
    };
    const onLeave = () => show(false);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      show(false);
    };
  }, []);

  const light = (strength: number): React.CSSProperties => ({
    width: size * 2,
    height: size * 2,
    margin: `${-size}px 0 0 ${-size}px`,
    background: `radial-gradient(circle closest-side, color-mix(in oklab, var(--primary) ${Math.round(strength * 100)}%, transparent), transparent 70%)`,
  });
  const layer =
    "pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] opacity-0 transition-opacity duration-slow ease-standard";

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
      <span aria-hidden data-spotlight-layer className={cn(layer, "-z-10")}>
        <span data-spotlight className="absolute top-0 left-0 rounded-full" style={light(intensity)} />
      </span>
      {border ? (
        <span
          aria-hidden
          data-spotlight-layer
          className={cn(layer, "p-px")}
          style={
            {
              mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
              WebkitMask: "linear-gradient(#000 0 0) content-box xor, linear-gradient(#000 0 0)",
            } as React.CSSProperties
          }
        >
          <span
            data-spotlight
            className="absolute top-0 left-0 rounded-full"
            style={light(Math.min(1, intensity * 6))}
          />
        </span>
      ) : null}
    </Comp>
  );
}
