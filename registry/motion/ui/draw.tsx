"use client";
/**
 * Draw — the strokes of an SVG (an icon, a signature, a diagram) drawn as if
 * by hand, one after another, on mount or when scrolled into view.
 *
 * Props: `children` (the SVG: any element, an icon from the icon module…),
 * `duration` (ms per stroke), `stagger` (ms between strokes), `delay`,
 * `trigger`, `once`, `loop` (draw, then erase from the start, forever),
 * `selector` (which shapes to draw).
 */
import { createDrawable } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { cascade, type Trigger, useAnime } from "@/registry/motion/lib/anime";

export interface DrawProps extends React.HTMLAttributes<HTMLSpanElement> {
  duration?: number;
  stagger?: number;
  delay?: number;
  trigger?: Trigger;
  once?: boolean;
  loop?: boolean;
  selector?: string;
}

export function Draw({
  duration,
  stagger,
  delay = 0,
  trigger = "mount",
  once = true,
  loop = false,
  selector = "path, line, polyline, polygon, circle, ellipse, rect",
  className,
  ...props
}: DrawProps) {
  const ref = useAnime<HTMLSpanElement>(
    (ctx) => {
      const shapes = [...ctx.root.querySelectorAll<SVGGeometryElement>(selector)];
      // Settled, the plain SVG is the end state: no drawable needed.
      if (shapes.length === 0 || ctx.reduced) return;
      // createDrawable rewrites pathLength, dasharray and linecap; put them
      // back once drawn (and on cleanup) so the SVG looks exactly as authored.
      const ATTRS = ["pathLength", "stroke-dasharray", "stroke-dashoffset", "style"];
      const saved = shapes.map((el) => ATTRS.map((a) => el.getAttribute(a)));
      const restore = () => {
        shapes.forEach((el, i) => {
          ATTRS.forEach((a, j) => {
            const v = saved[i]?.[j];
            if (v == null) el.removeAttribute(a);
            else el.setAttribute(a, v);
          });
        });
      };
      const { roles } = ctx;
      const d = duration ?? roles.duration.slower * 1.6;
      const tween = ctx.animate(
        createDrawable(shapes),
        {
          draw: loop ? ["0 0", "0 1", "1 1"] : ["0 0", "0 1"],
          duration: loop ? d * 2 : d,
          delay: ctx.stagger(stagger ?? cascade(d * 0.2, shapes.length), { start: delay }),
          ease: loop ? "inOut(3)" : roles.nerve.character === "snap" ? roles.nerve.ease : roles.ease.emphasized,
          loop,
          loopDelay: roles.duration.slower,
          autoplay: false,
          ...(loop ? {} : { onComplete: restore }),
        },
        loop ? { whileVisible: true } : {},
      );
      ctx.start(tween, trigger, { once });
      return restore;
    },
    [duration, stagger, delay, trigger, once, loop, selector],
  );
  return <span ref={ref} data-slot="draw" className={cn("inline-flex", className)} {...props} />;
}
