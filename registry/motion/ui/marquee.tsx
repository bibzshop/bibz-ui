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
      // One copy plus the gap that follows it: shifting by that is seamless.
      // Measured again when the copy resizes (fonts, images, viewport).
      const make = () => {
        const style = getComputedStyle(track);
        const space = Number.parseFloat(vertical ? style.rowGap : style.columnGap) || 0;
        const length = (vertical ? copy.offsetHeight : copy.offsetWidth) + space;
        return ctx.animate(
          track,
          {
            [vertical ? "translateY" : "translateX"]: reverse ? [-length, 0] : [0, -length],
            duration: Math.max(1000, (length / speed) * 1000),
            ease: "linear",
            loop: true,
          },
          { reduced: "skip", whileVisible: true },
        );
      };
      let loop = make();
      let size = copy.offsetWidth + copy.offsetHeight;
      const ro = new ResizeObserver(() => {
        const next = copy.offsetWidth + copy.offsetHeight;
        if (next === size) return;
        size = next;
        const paused = loop.paused;
        loop.revert();
        loop = ctx.run(make);
        if (paused) loop.pause();
      });
      ro.observe(copy);
      if (!pauseOnHover) return () => ro.disconnect();
      const pause = () => loop.pause();
      const play = () => loop.play();
      ctx.root.addEventListener("pointerenter", pause);
      ctx.root.addEventListener("pointerleave", play);
      ctx.root.addEventListener("focusin", pause);
      ctx.root.addEventListener("focusout", play);
      return () => {
        ro.disconnect();
        ctx.root.removeEventListener("pointerenter", pause);
        ctx.root.removeEventListener("pointerleave", play);
        ctx.root.removeEventListener("focusin", pause);
        ctx.root.removeEventListener("focusout", play);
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
      style={fade ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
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
