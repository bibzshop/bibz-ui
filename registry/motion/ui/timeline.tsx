"use client";
/**
 * Timeline — a declarative entrance sequence: each `TimelineStep` inside it,
 * at any depth, enters in document order, one Anime.js timeline for all. A
 * hero (badge, title, text, buttons, image) choreographed without code.
 *
 * Timeline props: `trigger` ("mount" | "view"), `once`, `delay` (ms), `gap`
 * (ms between steps, default the style's stagger × 3; negative overlaps),
 * `asChild`.
 * TimelineStep props: `effect` (any Reveal effect), `at` (an Anime.js position:
 * "<" after the previous step ends, "<<+=80" 80 ms after it starts, or a time
 * in ms; default: the gap after the previous start), `duration` (ms),
 * `stagger` (stagger the step's own children instead of moving it whole),
 * `asChild`. Steps are read on mount: replay the timeline after changing them.
 */
import { utils } from "animejs";
import type * as React from "react";
import { Slot } from "@/registry/core/lib/slot";

import { cn } from "@/registry/core/lib/utils";
import { type Trigger, useAnime } from "@/registry/motion/lib/anime";
import { type RevealEffect, revealKeyframes } from "@/registry/motion/ui/reveal";

export interface TimelineProps extends React.HTMLAttributes<HTMLDivElement> {
  trigger?: Trigger;
  once?: boolean;
  delay?: number;
  gap?: number;
  asChild?: boolean;
}

export function Timeline({
  trigger = "mount",
  once = true,
  delay = 0,
  gap,
  asChild = false,
  className,
  ...props
}: TimelineProps) {
  const ref = useAnime<HTMLDivElement>(
    (ctx) => {
      const { roles } = ctx;
      const steps = [...ctx.root.querySelectorAll<HTMLElement>("[data-timeline-step]")];
      if (steps.length === 0) return;
      const tl = ctx.timeline({ delay, autoplay: false });
      const space = gap ?? roles.stagger * 3;
      steps.forEach((step, i) => {
        const effect = (step.dataset.effect ?? "rise") as RevealEffect;
        const duration = Number(step.dataset.duration) || roles.duration.slower * 2;
        const at = step.dataset.at;
        const position = at ? (Number.isNaN(Number(at)) ? at : Number(at)) : i === 0 ? 0 : `<<+=${space}`;
        const children = step.dataset.stagger !== undefined;
        const targets = children ? [...step.children] : step;
        const keyframes = revealKeyframes(effect, roles);
        // A timeline only renders a step once it starts: hide the later ones now.
        utils.set(targets, Object.fromEntries(Object.entries(keyframes).map(([k, v]) => [k, v[0] ?? 0])));
        tl.add(
          targets,
          {
            ...keyframes,
            duration,
            ease: roles.ease.enter,
            ...(children ? { delay: ctx.stagger(roles.stagger * 1.6) } : {}),
          },
          position,
        );
      });
      ctx.start(tl, trigger, { once });
    },
    [trigger, once, delay, gap],
  );
  const Comp = asChild ? Slot : "div";
  return <Comp ref={ref} data-slot="timeline" className={cn(className)} {...props} />;
}

export interface TimelineStepProps extends React.HTMLAttributes<HTMLDivElement> {
  effect?: RevealEffect;
  at?: string | number;
  duration?: number;
  stagger?: boolean;
  asChild?: boolean;
}

export function TimelineStep({
  effect = "rise",
  at,
  duration,
  stagger = false,
  asChild = false,
  className,
  ...props
}: TimelineStepProps) {
  const Comp = asChild ? Slot : "div";
  return (
    <Comp
      data-slot="timeline-step"
      data-timeline-step=""
      data-effect={effect}
      data-at={at}
      data-duration={duration}
      data-stagger={stagger ? "" : undefined}
      className={cn(className)}
      {...props}
    />
  );
}
