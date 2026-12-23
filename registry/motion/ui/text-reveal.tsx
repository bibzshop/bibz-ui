"use client";
/**
 * TextReveal — text that arrives piece by piece: chars, words or lines, each
 * rising (in the way of the style: springing, stepping, written on), unblurring,
 * sliding out of a clip or fading in, staggered.
 *
 * Props: `children` (the text), `by`, `effect`, `trigger` ("mount" | "view"),
 * `once`, `delay`, `stagger` and `duration` in ms (defaults from the style's
 * motion roles), `as` (the element, default `span`).
 * The real text stays in the accessibility tree; the split copy is hidden.
 */
import { type AnimationParams, splitText } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import {
  type AnimeContext,
  cascade,
  entrance,
  graphemes,
  type MotionRoles,
  settled,
  type Trigger,
  useAnime,
} from "@/registry/motion/lib/anime";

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

function keyframes(effect: TextRevealEffect, roles: MotionRoles): AnimationParams {
  const fade = { opacity: { from: 0, to: 1, ease: roles.nerve.fade } };
  switch (effect) {
    case "clip":
      // The clip cuts at the line: past it, an overshoot would show the feet of the letters.
      return { translateY: { from: "110%", to: "0%", ease: roles.nerve.fade } };
    case "blur":
      return { ...fade, filter: ["blur(6px)", "blur(0px)"], translateY: [roles.distance, 0] };
    case "fade":
      return fade;
    default:
      return entrance(roles, { px: roles.distance * 1.5 });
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
        duration: duration ?? roles.nerve.enter,
        ease: roles.nerve.ease,
        ...keyframes(effect, roles),
        delay: ctx.stagger(stagger ?? cascade(roles.stagger * GAP[by], count), { start: delay }),
        autoplay: false,
      });
      if (by !== "lines") {
        const units = ctx.root.querySelectorAll("[data-unit]");
        // Blurred letters side by side are as many layers: at rest none is left.
        const tween = ctx.animate(units, { ...params(units.length), onComplete: () => settled(units) });
        ctx.start(tween, trigger, { once });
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
