"use client";
import type * as React from "react";
/**
 * Ripple — a wave that spreads from where a surface is pressed (pointer, or
 * the centre for Enter/Space), in the current text colour. Wrap a button or
 * a card. It stays while the press is held and leaves with it; under reduced
 * motion it only fades.
 *
 * Props: `opacity` (of the wave at its start), `duration` (ms), `asChild`
 * (put the ripple on the child itself; it needs to be able to hold an
 * absolutely-positioned layer).
 */
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface RippleProps extends React.HTMLAttributes<HTMLElement> {
  opacity?: number;
  duration?: number;
  asChild?: boolean;
}

export function Ripple({ opacity = 0.22, duration, asChild = false, className, ...props }: RippleProps) {
  const ref = useAnime<HTMLElement>(
    (ctx) => {
      const el = ctx.root;
      const wave = (x: number, y: number) => {
        const r = el.getBoundingClientRect();
        const reach = Math.hypot(Math.max(x, r.width - x), Math.max(y, r.height - y));
        const dot = document.createElement("span");
        dot.setAttribute("aria-hidden", "true");
        dot.dataset.rippleWave = "";
        dot.className = "pointer-events-none absolute -z-10 rounded-full bg-current";
        Object.assign(dot.style, {
          left: `${x - reach}px`,
          top: `${y - reach}px`,
          width: `${reach * 2}px`,
          height: `${reach * 2}px`,
        });
        el.append(dot);
        const d = duration ?? ctx.roles.duration.slower * 1.4;
        // An inked or a still style has no wave: the whole surface answers.
        const still = ctx.reduced || ctx.roles.nerve.character === "still";
        dot.style.opacity = `${opacity}`;
        ctx.run(() =>
          ctx.animate(
            dot,
            { scale: [still ? 1 : 0.12, 1], duration: d, ease: ctx.roles.nerve.fade },
            { reduced: "keep" },
          ),
        );
        const born = performance.now();
        let left = false;
        return () => {
          if (left) return;
          left = true;
          // A quick tap still shows its wave; a held press keeps it until the finger lifts.
          const wait = Math.max(0, d * 0.3 - (performance.now() - born));
          ctx.run(() =>
            ctx.animate(
              dot,
              { opacity: [opacity, 0], delay: wait, duration: d * 0.6, ease: "out(2)", onComplete: () => dot.remove() },
              { reduced: "keep" },
            ),
          );
        };
      };
      const onDown = (e: PointerEvent) => {
        const r = el.getBoundingClientRect();
        const leave = wave(e.clientX - r.left, e.clientY - r.top);
        const gone = new AbortController();
        const lift = () => {
          gone.abort();
          leave();
        };
        for (const type of ["pointerup", "pointercancel"]) window.addEventListener(type, lift, { signal: gone.signal });
        el.addEventListener("pointerleave", lift, { signal: gone.signal });
      };
      const onKey = (e: KeyboardEvent) => {
        if (e.repeat || (e.key !== "Enter" && e.key !== " ")) return;
        wave(el.offsetWidth / 2, el.offsetHeight / 2)();
      };
      el.addEventListener("pointerdown", onDown);
      el.addEventListener("keydown", onKey);
      return () => {
        el.removeEventListener("pointerdown", onDown);
        el.removeEventListener("keydown", onKey);
        for (const dot of el.querySelectorAll(":scope > [data-ripple-wave]")) dot.remove();
      };
    },
    [opacity, duration],
  );
  const Comp = asChild ? Slot : "span";
  return (
    <Comp
      ref={ref}
      data-slot="ripple"
      className={cn("relative isolate overflow-hidden", !asChild && "inline-block", className)}
      {...props}
    />
  );
}
