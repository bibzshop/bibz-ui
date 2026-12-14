"use client";
/**
 * TextTypewriter — types a line out, or cycles through several (type, hold,
 * delete), with a blinking caret.
 *
 * Props: `words` (one or more lines), `speed` and `deleteSpeed` (ms per
 * character), `hold` (ms a line stays), `loop`, `caret`, `delay` (ms), `as`.
 * Assistive tech reads every line once; under reduced motion the first line
 * shows, typed.
 */
import { steps } from "animejs";
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface TextTypewriterProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  words: string | readonly string[];
  as?: React.ElementType;
  speed?: number;
  deleteSpeed?: number;
  hold?: number;
  loop?: boolean;
  caret?: boolean;
  delay?: number;
}

export function TextTypewriter({
  words,
  as: Comp = "span",
  speed = 55,
  deleteSpeed = 28,
  hold = 1600,
  loop = true,
  caret = true,
  delay = 0,
  className,
  ...props
}: TextTypewriterProps) {
  const lines = typeof words === "string" ? [words] : [...words];
  const key = lines.join("\u0000");

  const ref = useAnime<HTMLElement>(
    (ctx) => {
      const out = ctx.root.querySelector<HTMLElement>("[data-text]");
      const cursor = ctx.root.querySelector<HTMLElement>("[data-caret]");
      if (!out) return;
      const initial = out.textContent;
      const cycling = lines.length > 1 && loop;
      const tl = ctx.timeline({ loop: cycling, delay }, { reduced: "skip", whileVisible: cycling });
      const state = { n: 0 };
      lines.forEach((line, i) => {
        const show = () => {
          out.textContent = line.slice(0, Math.round(state.n));
        };
        tl.add(state, { n: [0, line.length], duration: line.length * speed, ease: "linear", onUpdate: show });
        const last = i === lines.length - 1;
        if (last && !cycling) return;
        tl.add(state, {
          n: [line.length, 0],
          duration: line.length * deleteSpeed,
          delay: hold,
          ease: "linear",
          onUpdate: show,
        });
      });
      if (cursor)
        ctx.animate(
          cursor,
          { opacity: [1, 0], duration: 530, ease: steps(1), loop: true, alternate: true },
          { reduced: "skip", whileVisible: true },
        );
      return () => {
        out.textContent = initial;
      };
    },
    [key, speed, deleteSpeed, hold, loop, delay],
  );

  return (
    <Comp ref={ref} data-slot="text-typewriter" className={cn("inline-block", className)} {...props}>
      <span className="sr-only">{lines.join(" ")}</span>
      <span aria-hidden className="whitespace-pre-wrap">
        <span key={key} data-text>
          {lines[0]}
        </span>
        {caret ? (
          <span
            data-caret
            className="ml-[0.08em] inline-block h-[1.05em] w-[0.08em] min-w-0.5 translate-y-[0.15em] bg-current"
          />
        ) : null}
      </span>
    </Comp>
  );
}
