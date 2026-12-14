"use client";
/**
 * TextRotate — cycles through words in place: the current word's letters
 * leave upward, the next one's rise in, staggered, while the box eases to the
 * new width so the sentence around it reflows smoothly.
 *
 * Props: `words`, `interval` (ms a word stays), `by` ("chars" | "words"),
 * `stagger` and `duration` (ms), `as`. Assistive tech reads the list once;
 * under reduced motion the words swap without moving.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { useAnime } from "@/registry/motion/lib/anime";

export interface TextRotateProps extends Omit<React.HTMLAttributes<HTMLElement>, "children"> {
  words: readonly string[];
  as?: React.ElementType;
  interval?: number;
  by?: "chars" | "words";
  stagger?: number;
  duration?: number;
}

function build(word: string, by: "chars" | "words"): HTMLSpanElement {
  const group = document.createElement("span");
  group.className = "inline-block whitespace-pre";
  for (const part of by === "chars" ? Array.from(word) : word.split(/(\s+)/)) {
    const span = document.createElement("span");
    span.className = "inline-block whitespace-pre";
    span.textContent = part;
    group.append(span);
  }
  return group;
}

export function TextRotate({
  words,
  as: Comp = "span",
  interval = 2200,
  by = "chars",
  stagger,
  duration,
  className,
  ...props
}: TextRotateProps) {
  const key = words.join("\u0000");

  const ref = useAnime<HTMLElement>(
    (ctx) => {
      const box = ctx.root.querySelector<HTMLElement>("[data-box]");
      if (!box || words.length < 2 || ctx.reduced) return;
      const { roles } = ctx;
      const initial = [...box.childNodes];
      let index = 0;
      let current = build(words[0] ?? "", by);
      box.replaceChildren(current);
      let timer: ReturnType<typeof setTimeout> | undefined;
      let visible = false;
      let swapping = false;
      const d = duration ?? roles.duration.slower * 1.4;
      const gap = stagger ?? roles.stagger * 0.6;

      const next = () => {
        timer = undefined;
        swapping = true;
        index = (index + 1) % words.length;
        const incoming = build(words[index] ?? "", by);
        const from = box.offsetWidth;
        incoming.style.position = "absolute";
        incoming.style.left = "0";
        // Its letters start later in the timeline: hidden until then.
        for (const letter of incoming.children) (letter as HTMLElement).style.opacity = "0";
        box.append(incoming);
        const to = incoming.offsetWidth;
        const outgoing = current;
        current = incoming;
        ctx.run(() => {
          const tl = ctx.timeline({
            onComplete: () => {
              outgoing.remove();
              incoming.style.position = "";
              box.style.width = "";
              swapping = false;
              if (visible) timer = setTimeout(next, interval);
            },
          });
          tl.add(
            outgoing.children,
            {
              translateY: ["0%", "-110%"],
              opacity: [1, 0],
              duration: d * 0.7,
              ease: roles.ease.exit,
              delay: ctx.stagger(gap),
            },
            0,
          )
            .add(box, { width: [from, to], duration: d, ease: roles.ease.emphasized }, 0)
            .add(
              incoming.children,
              {
                translateY: ["110%", "0%"],
                opacity: [0, 1],
                duration: d,
                ease: roles.ease.enter,
                delay: ctx.stagger(gap),
              },
              d * 0.25,
            );
        });
      };

      ctx.onView(
        () => {
          visible = true;
          if (!swapping && timer === undefined) timer = setTimeout(next, interval);
        },
        {
          once: false,
          amount: 0,
          onLeave: () => {
            visible = false;
            clearTimeout(timer);
            timer = undefined;
          },
        },
      );
      return () => {
        clearTimeout(timer);
        box.style.width = "";
        box.replaceChildren(...initial);
      };
    },
    [key, interval, by, stagger, duration],
  );

  return (
    <Comp ref={ref} data-slot="text-rotate" className={cn("inline-block", className)} {...props}>
      <span className="sr-only">{words.join(", ")}</span>
      <span
        key={key}
        data-box
        aria-hidden
        className="relative inline-flex overflow-hidden whitespace-pre pb-[0.12em] -mb-[0.12em] align-bottom"
      >
        {words[0]}
      </span>
    </Comp>
  );
}
