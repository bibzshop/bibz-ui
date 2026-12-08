"use client";
/**
 * TextScramble — text that decodes from random glyphs, a wave sweeping across
 * it (Anime.js `scrambleText`).
 *
 * Props: `children` (the text), `trigger` ("mount" | "view" | "hover"),
 * `chars` (the glyph set: "uppercase", "symbols", "blocks", "A-Z0-9"…),
 * `from` (where the wave starts), `cursor`, `revealRate` (chars per second),
 * `delay` (ms), `as`. The real text stays in the accessibility tree.
 */
import { scrambleText } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface TextScrambleProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  children: string;
  as?: React.ElementType;
  trigger?: "mount" | "view" | "hover";
  chars?: string;
  from?: "left" | "center" | "right" | "random";
  cursor?: boolean | string;
  revealRate?: number;
  delay?: number;
}

export function TextScramble({
  children: text,
  as: Comp = "span",
  trigger = "mount",
  chars = "A-Z0-9!#%_",
  from = "left",
  cursor = false,
  revealRate,
  delay = 0,
  className,
  ...props
}: TextScrambleProps) {
  const ref = useAnime<HTMLElement>(
    (ctx) => {
      const target = ctx.root.querySelector<HTMLElement>("[data-text]");
      if (!target) return;
      const play = (autoplay: boolean) =>
        ctx.animate(target, {
          innerHTML: scrambleText({
            text,
            chars,
            from,
            cursor,
            revealRate: revealRate ?? Math.max(20, 9000 / ctx.roles.duration.slower),
            settleDuration: ctx.roles.duration.slower,
            delay,
          }),
          autoplay,
        });
      if (trigger !== "hover") {
        ctx.start(play(false), trigger);
        return;
      }
      const onEnter = () => ctx.run(() => play(true));
      ctx.root.addEventListener("pointerenter", onEnter);
      ctx.root.addEventListener("focusin", onEnter);
      return () => {
        ctx.root.removeEventListener("pointerenter", onEnter);
        ctx.root.removeEventListener("focusin", onEnter);
      };
    },
    [text, trigger, chars, from, cursor, revealRate, delay],
  );

  return (
    <Comp ref={ref} data-slot="text-scramble" className={cn("inline-block", className)} {...props}>
      <span className="sr-only">{text}</span>
      <span key={text} data-text aria-hidden className="whitespace-pre-wrap">
        {text}
      </span>
    </Comp>
  );
}
