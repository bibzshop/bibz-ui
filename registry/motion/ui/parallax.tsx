"use client";
/**
 * Parallax — its content drifts against the scroll while it crosses the
 * viewport (or a scroll container): a layer that moves slower or faster than
 * the page. Scroll-linked; still under reduced motion.
 *
 * Props: `offset` (px of drift across the whole crossing; negative moves the
 * other way), `rotate` and `scale` (extra drift), `container` (a scrolling
 * element or selector; the page by default), `smooth` (0 = locked to the
 * scroll, up to 1 = lagging), `asChild`.
 */
import { onScroll } from "animejs";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface ParallaxProps extends React.HTMLAttributes<HTMLDivElement> {
  offset?: number;
  rotate?: number;
  scale?: number;
  container?: string | HTMLElement | React.RefObject<HTMLElement | null>;
  smooth?: number;
  asChild?: boolean;
}

export function Parallax({
  offset = 80,
  rotate = 0,
  scale = 0,
  container,
  smooth = 0.4,
  asChild = false,
  className,
  ...props
}: ParallaxProps) {
  const ref = useAnime<HTMLDivElement>(
    (ctx) =>
      // A ref container is attached after this layout effect when it is a
      // later sibling or a parent: resolve it once the commit is done.
      ctx.defer(() => {
        const scroller =
          container && typeof container === "object" && "current" in container ? container.current : container;
        ctx.animate(
          ctx.root,
          {
            translateY: [offset / 2, -offset / 2],
            ...(rotate ? { rotate: [-rotate / 2, rotate / 2] } : {}),
            ...(scale ? { scale: [1 - scale / 2, 1 + scale / 2] } : {}),
            ease: "linear",
            autoplay: onScroll({
              container: scroller ?? undefined,
              target: ctx.root,
              enter: "bottom top",
              leave: "top bottom",
              sync: smooth > 0 ? Math.min(1, Math.max(0.01, 1 - smooth)) : true,
            }),
          },
          { reduced: "skip" },
        );
      }),
    [offset, rotate, scale, container, smooth],
  );
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} data-slot="parallax" className={cn(className)} {...props} />;
}
