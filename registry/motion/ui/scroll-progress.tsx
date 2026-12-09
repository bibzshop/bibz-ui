"use client";
/**
 * ScrollProgress — a bar that fills as the page (or a scroll container) is
 * read. Feedback the reader drives, so it keeps working under reduced motion,
 * only without the smoothing.
 *
 * Props: `container` (a scrolling element, selector or ref; the page by
 * default), `smooth` (0 = locked to the scroll, up to 1 = lagging),
 * `position` ("top" fixed to the viewport, "static" in the flow), `className`
 * (height, colour: `bg-primary` by default).
 */
import { onScroll } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface ScrollProgressProps extends React.HTMLAttributes<HTMLDivElement> {
  container?: string | HTMLElement | React.RefObject<HTMLElement | null>;
  smooth?: number;
  position?: "top" | "static";
}

export function ScrollProgress({
  container,
  smooth = 0.5,
  position = "top",
  className,
  style,
  ...props
}: ScrollProgressProps) {
  const ref = useAnime<HTMLDivElement>(
    (ctx) =>
      // A ref container is attached after this layout effect when it is a
      // later sibling or a parent: resolve it once the commit is done.
      ctx.defer(() => {
        const given =
          container && typeof container === "object" && "current" in container ? container.current : container;
        const scroller = typeof given === "string" ? document.querySelector<HTMLElement>(given) : given;
        const target = scroller ? scroller.firstElementChild : document.body;
        if (!target) return;
        ctx.animate(
          ctx.root,
          {
            scaleX: [0, 1],
            ease: "linear",
            autoplay: onScroll({
              container: scroller ?? undefined,
              target,
              enter: "top top",
              leave: "bottom bottom",
              sync: ctx.reduced || smooth <= 0 ? true : Math.min(1, Math.max(0.01, 1 - smooth)),
            }),
          },
          { reduced: "keep" },
        );
      }),
    [container, smooth],
  );

  return (
    <div
      ref={ref}
      data-slot="scroll-progress"
      role="presentation"
      className={cn(
        "h-1 origin-left bg-primary",
        position === "top" ? "fixed inset-x-0 top-0 z-50" : "w-full",
        className,
      )}
      style={{ transform: "scaleX(0)", ...style }}
      {...props}
    />
  );
}
