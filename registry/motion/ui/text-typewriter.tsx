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
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { graphemes, useAnime } from "@/registry/motion/lib/anime";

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
  speed = 45,
  deleteSpeed = 20,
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
      if (!ctx.reduced) out.textContent = "";
      lines.map(graphemes).forEach((line, i) => {
        let typed = -1;
        const show = () => {
          const n = Math.round(state.n);
          if (n === typed) return;
          typed = n;
          out.textContent = line.slice(0, n).join("");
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
        ctx.loop(
          cursor,
          [
            { opacity: 1, offset: 0 },
            { opacity: 1, offset: 0.5 },
            { opacity: 0, offset: 0.5 },
            { opacity: 0, offset: 1 },
          ],
          { duration: 1060 },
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
      {/* Every line is laid out, unseen, in the same cell: typing never moves what is around. */}
      <span aria-hidden className="inline-grid whitespace-pre-wrap *:col-start-1 *:row-start-1">
        {lines.map((line, index) => (
          <span key={index} className={cn("invisible", caret && "pe-[0.2em]")}>
            {line}
          </span>
        ))}
        <span key={key} className="text-start">
          <span data-text>{lines[0]}</span>
          {caret ? (
            <span
              data-caret
              className="ml-[0.08em] inline-block h-[1.05em] w-[0.08em] min-w-0.5 translate-y-[0.15em] bg-current"
            />
          ) : null}
        </span>
      </span>
    </Comp>
  );
}
