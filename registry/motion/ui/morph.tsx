"use client";
/**
 * Morph — one SVG shape flowing into the next (Anime.js `morphTo`), cycling
 * through a list or driven by `index`. Shapes are path `d` strings in the same
 * `viewBox`; any number of points (Anime.js resamples them).
 *
 * Props: `shapes`, `viewBox`, `index` (show this shape; omit to cycle),
 * `interval` (ms a shape holds), `duration` (ms of a morph), `precision`
 * (resampling points), plus SVG props (`className` sets size and colour:
 * the path is `fill-current`). Under reduced motion shapes swap instantly.
 */
import { morphTo } from "animejs";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface MorphProps extends Omit<React.SVGProps<SVGSVGElement>, "ref"> {
  shapes: readonly string[];
  viewBox?: string;
  index?: number;
  interval?: number;
  duration?: number;
  precision?: number;
}

export function Morph({
  shapes,
  viewBox = "0 0 100 100",
  index,
  interval = 1400,
  duration,
  precision = 0.33,
  className,
  ...props
}: MorphProps) {
  const key = shapes.join("|");
  // The shape on screen: React renders the first one, Anime.js owns `d` after.
  const shown = React.useRef(index ?? 0);
  const [first] = React.useState(() => shapes[index ?? 0]);
  const ref = useAnime<SVGSVGElement>(
    (ctx) => {
      const path = ctx.root.querySelector<SVGPathElement>("[data-morph-path]");
      const refs = [...ctx.root.querySelectorAll<SVGPathElement>("[data-morph-shape]")];
      if (!path || refs.length < 2) return;
      const { nerve, ease: eases } = ctx.roles;
      const d = duration ?? Math.max(nerve.enter, ctx.roles.duration.slower * 1.4);
      // A shape that springs swells past its outline; elsewhere it flows into it.
      const ease = nerve.character === "spring" || nerve.character === "snap" ? nerve.ease : eases.emphasized;
      if (index !== undefined) {
        const target = index % refs.length;
        path.setAttribute("d", shapes[shown.current] ?? "");
        shown.current = target;
        ctx.animate(path, { d: morphTo(refs[target] as SVGPathElement, precision), duration: d, ease });
        return;
      }
      // Hold, morph to the next, hold… back to the first, forever.
      const tl = ctx.timeline({ loop: true }, { whileVisible: true, reduced: "skip" });
      for (let i = 0; i < refs.length; i++) {
        const next = refs[(i + 1) % refs.length] as SVGPathElement;
        tl.add(path, { d: morphTo(next, precision), duration: d, ease }, i === 0 ? interval : `+=${interval}`);
      }
    },
    [key, index, interval, duration, precision],
  );

  return (
    <svg ref={ref} data-slot="morph" viewBox={viewBox} className={cn("size-24", className)} aria-hidden {...props}>
      <path data-morph-path d={first} className="fill-current" />
      <defs>
        {shapes.map((d) => (
          <path key={d} data-morph-shape d={d} />
        ))}
      </defs>
    </svg>
  );
}
