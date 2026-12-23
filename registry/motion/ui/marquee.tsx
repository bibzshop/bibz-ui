"use client";
/**
 * Marquee — content scrolling in a seamless loop (logos, testimonials, a
 * ticker), horizontally or vertically, with faded edges. Pauses on hover and
 * focus, and while off-screen; stands still under reduced motion.
 *
 * Props: `children` (one copy of the content), `speed` (px per second),
 * `direction` ("left" | "right" | "up" | "down"), `pauseOnHover`, `repeat`
 * (copies laid end to end, enough to fill the width), `fade` (edge mask),
 * `gap` (a Tailwind gap class shared by items and copies).
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface MarqueeProps extends React.HTMLAttributes<HTMLDivElement> {
  speed?: number;
  direction?: "left" | "right" | "up" | "down";
  pauseOnHover?: boolean;
  repeat?: number;
  fade?: boolean;
  gap?: string;
}

export function Marquee({
  speed = 48,
  direction = "left",
  pauseOnHover = true,
  repeat = 4,
  fade = true,
  gap = "gap-6",
  className,
  style,
  children,
  ...props
}: MarqueeProps) {
  const vertical = direction === "up" || direction === "down";
  const count = Math.max(2, repeat);

  const ref = useAnime<HTMLDivElement>(
    (ctx) => {
      const track = ctx.root.querySelector<HTMLElement>("[data-track]");
      const copy = track?.firstElementChild as HTMLElement | null;
      if (!track || !copy) return;
      const reverse = direction === "right" || direction === "down";
      const axis = vertical ? "Y" : "X";
      const measure = () => {
        const style = getComputedStyle(track);
        const space = Number.parseFloat(vertical ? style.rowGap : style.columnGap) || 0;
        return (vertical ? copy.offsetHeight : copy.offsetWidth) + space;
      };
      // One copy plus the gap that follows it: shifting by that is seamless.
      const make = (length: number) =>
        ctx.loop(track, [{ transform: `translate${axis}(0)` }, { transform: `translate${axis}(${-length}px)` }], {
          duration: Math.max(1000, (length / speed) * 1000),
          direction: reverse ? "reverse" : "normal",
        });
      let length = measure();
      let loop = make(length);
      if (!loop) return;
      let hovered = false;
      let focused = false;
      const hold = () => loop?.hold(pauseOnHover && (hovered || focused));
      // Built again when the copy resizes (fonts, images, viewport), from the same place.
      const ro = new ResizeObserver(() => {
        const next = measure();
        if (next === length || !loop) return;
        const { progress } = loop.animation.effect?.getComputedTiming() ?? {};
        loop.cancel();
        length = next;
        loop = make(length);
        if (loop)
          loop.animation.currentTime = (reverse ? 1 - (progress ?? 0) : (progress ?? 0)) * (length / speed) * 1000;
        hold();
      });
      ro.observe(copy);
      const on: [string, () => void][] = [
        ["pointerenter", () => (hovered = true)],
        ["pointerleave", () => (hovered = false)],
        ["focusin", () => (focused = true)],
        ["focusout", () => (focused = false)],
      ].map(([type, set]) => [
        type as string,
        () => {
          (set as () => void)();
          hold();
        },
      ]);
      for (const [type, fn] of on) ctx.root.addEventListener(type, fn);
      return () => {
        ro.disconnect();
        for (const [type, fn] of on) ctx.root.removeEventListener(type, fn);
      };
    },
    [speed, direction, pauseOnHover, count, vertical],
  );

  const mask = vertical
    ? "linear-gradient(to bottom, transparent, #000 12%, #000 88%, transparent)"
    : "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)";

  return (
    <div
      ref={ref}
      data-slot="marquee"
      className={cn("overflow-hidden", vertical && "h-full", className)}
      style={fade ? { maskImage: mask, WebkitMaskImage: mask, ...style } : style}
      {...props}
    >
      <div data-track className={cn("flex w-max", gap, vertical && "w-auto flex-col")}>
        {Array.from({ length: count }, (_, i) => (
          <div
            key={i}
            aria-hidden={i > 0 || undefined}
            inert={i > 0 || undefined}
            className={cn("flex shrink-0", gap, vertical && "flex-col")}
          >
            {children}
          </div>
        ))}
      </div>
    </div>
  );
}

/** One item of a marquee: a slot that does not shrink. */
export function MarqueeItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="marquee-item" className={cn("shrink-0", className)} {...props} />;
}
