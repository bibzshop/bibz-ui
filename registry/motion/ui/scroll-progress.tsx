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
    (ctx) => {
      let stop = () => {};
      // A ref container is attached after this layout effect when it is a
      // later sibling or a parent: resolve it once the commit is done.
      ctx.defer(() => {
        const given =
          container && typeof container === "object" && "current" in container ? container.current : container;
        const scroller = typeof given === "string" ? document.querySelector<HTMLElement>(given) : given;
        if (container && !scroller) return;
        const el = scroller ?? document.documentElement;
        const source: HTMLElement | Window = scroller ?? window;
        const lag = ctx.reduced ? 0 : Math.max(0, Math.min(1, smooth)) * 600;
        const bar = lag > 0 ? ctx.animatable<"scaleX">(ctx.root, { scaleX: lag, ease: "out(3)" }) : null;
        const update = () => {
          const room = el.scrollHeight - el.clientHeight;
          const read = room > 0 ? Math.min(1, Math.max(0, el.scrollTop / room)) : 0;
          if (bar) bar.scaleX(read);
          else ctx.root.style.transform = `scaleX(${read})`;
        };
        update();
        source.addEventListener("scroll", update, { passive: true });
        window.addEventListener("resize", update);
        // Content that loads or unfolds changes what is left to read, without a scroll or a resize.
        const content = scroller ?? document.body;
        const sizes = new ResizeObserver(update);
        const watch = () => {
          sizes.disconnect();
          for (const box of [content, ...content.children]) sizes.observe(box);
        };
        const nodes = new MutationObserver(watch);
        nodes.observe(content, { childList: true });
        watch();
        stop = () => {
          sizes.disconnect();
          nodes.disconnect();
          source.removeEventListener("scroll", update);
          window.removeEventListener("resize", update);
        };
      });
      return () => stop();
    },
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
