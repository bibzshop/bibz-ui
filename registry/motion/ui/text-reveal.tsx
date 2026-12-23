"use client";
/**
 * TextReveal — text that arrives piece by piece: chars, words or lines, each
 * rising, unblurring, sliding out of a clip or fading in, staggered.
 *
 * Props: `children` (the text), `by`, `effect`, `trigger` ("mount" | "view"),
 * `once`, `delay`, `stagger` and `duration` in ms (defaults from the style's
 * motion roles), `as` (the element, default `span`).
 * The real text stays in the accessibility tree; the split copy is hidden.
 */
import { splitText } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { type AnimeContext, cascade, graphemes, type Trigger, useAnime } from "@/registry/motion/lib/anime";

export type TextRevealEffect = "rise" | "blur" | "clip" | "fade";

export interface TextRevealProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  children: string;
  as?: React.ElementType;
  by?: "chars" | "words" | "lines";
  effect?: TextRevealEffect;
  trigger?: Trigger;
  once?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
}

/** Gap between units, in steps of the style's stagger. */
const GAP = { chars: 0.4, words: 0.9, lines: 1.8 } as const;

function keyframes(effect: TextRevealEffect, distance: number): Record<string, (number | string)[]> {
  switch (effect) {
    case "clip":
      return { translateY: ["110%", "0%"] };
    case "blur":
      return { opacity: [0, 1], filter: ["blur(6px)", "blur(0px)"], translateY: [distance, 0] };
    case "fade":
      return { opacity: [0, 1] };
    default:
      return { opacity: [0, 1], translateY: [distance * 1.5, 0] };
  }
}

export function TextReveal({
  children: text,
  as: Comp = "span",
  by = "words",
  effect = "rise",
  trigger = "mount",
  once = true,
  delay = 0,
  stagger,
  duration,
  className,
  ...props
}: TextRevealProps) {
  const ref = useAnime<HTMLElement>(
    (ctx: AnimeContext<HTMLElement>) => {
      const { roles } = ctx;
      const params = (count: number) => ({
        ...keyframes(effect, roles.distance),
        duration: duration ?? roles.duration.slower * 1.3,
        ease: roles.ease.enter,
        delay: ctx.stagger(stagger ?? cascade(roles.stagger * GAP[by], count), { start: delay }),
        autoplay: false,
      });
      if (by !== "lines") {
        const units = ctx.root.querySelectorAll("[data-unit]");
        ctx.start(ctx.animate(units, params(units.length)), trigger, { once });
        return;
      }
      const target = ctx.root.querySelector<HTMLElement>("[data-lines]");
      // Settled (reduced motion, no layout): the plain text is the end state.
      if (!target || ctx.reduced || !document.fonts) return;
      let played = false;
      const split = splitText(target, {
        lines: { wrap: effect === "clip" ? "clip" : false },
        accessible: false,
      });
      // Re-splits on resize or font load would replay: play the first one only.
      split.addEffect(({ lines }: { lines: HTMLElement[] }) => {
        if (played) return;
        played = true;
        ctx.start(ctx.animate(lines, params(lines.length)), trigger, { once });
      });
      return () => split.revert();
    },
    [text, by, effect, trigger, once, delay, stagger, duration],
  );

  const clip = effect === "clip";
  const unit = (content: string, key: React.Key) =>
    clip ? (
      <span key={key} className="-mb-[0.12em] inline-block overflow-hidden pb-[0.12em] align-bottom">
        <span data-unit className="inline-block">
          {content}
        </span>
      </span>
    ) : (
      <span key={key} data-unit className="inline-block">
        {content}
      </span>
    );

  return (
    <Comp ref={ref} data-slot="text-reveal" className={cn("inline-block", className)} {...props}>
      <span className="sr-only">{text}</span>
      {by === "lines" ? (
        <span key={text} data-lines aria-hidden className="block">
          {text}
        </span>
      ) : (
        <span aria-hidden>
          {text.split(/(\s+)/).map((word, i) => {
            if (word === "") return null;
            if (/^\s+$/.test(word)) return " ";
            if (by === "words") return unit(word, i);
            return (
              <span key={i} className="inline-block whitespace-nowrap">
                {graphemes(word).map((ch, j) => unit(ch, j))}
              </span>
            );
          })}
        </span>
      )}
    </Comp>
  );
}
