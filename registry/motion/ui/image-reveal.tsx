"use client";

/**
 * ImageReveal — a picture that arrives instead of popping in: pulled into focus,
 * from behind reeded glass, developed like a print, in cells that get finer, in
 * dots that grow, along an edge of light, or blown together out of sand.
 *
 *   <ImageReveal src={photo} alt="A lake at dawn" />
 *   <ImageReveal src={photo} alt="A lake at dawn" reveal="reeded" trigger="view" />
 *
 * `reveal="auto"` belongs to the page: on a page in dots it grows out of dots and
 * stays in dots, on a stepped one it comes in cells, elsewhere the active effect
 * and the nerves of the style decide. It can be turned back half-way.
 *
 * The `<img>` is always there. Under reduced motion, without WebGL, or when the
 * pixels may not be read, it fades in.
 */
import * as React from "react";

import { Picture } from "@/registry/base/ui/picture";
import { type RenderId, renderCell } from "@/registry/core/lib/engine/render";
import { useRender } from "@/registry/core/lib/live-theme";
import {
  type ComponentEffect,
  cn,
  type EffectProp,
  effectClass,
  effectProps,
  useActiveEffect,
} from "@/registry/core/lib/utils";
import { type NerveCharacter, useMotionRoles } from "@/registry/motion/lib/anime";
import { createDevelop, type Develop, type DevelopKind } from "@/registry/motion/lib/develop";
import { useReducedMotion, watchView } from "@/registry/motion/lib/view";
import { SandAway } from "@/registry/motion/ui/sand-away";

export type ImageRevealStyle = "auto" | "reeded" | "mist" | "dither" | "film" | "curtain" | "dissolve" | "sand";
export type ResolvedImageRevealStyle = Exclude<ImageRevealStyle, "auto">;
export type ImageRevealTrigger = "mount" | "view" | "hover" | "manual";

export interface ImageRevealProps extends Omit<React.ComponentPropsWithoutRef<"figure">, "children"> {
  /** Image source URL or inline SVG/data URI. */
  src: string;
  /** Accessible alternative text for the image. */
  alt: string;
  /** How it arrives. `"auto"` follows the page: its render, its effect, its nerves. Default `"auto"`. */
  reveal?: ImageRevealStyle;
  /** Material effect modifier. `"inherit"` follows the active theme `data-effect`. Default `"inherit"`. */
  effect?: EffectProp;
  /** When the reveal plays: on `"mount"`, entering `"view"`, on `"hover"`, or `"manual"`. Default `"mount"`. */
  trigger?: ImageRevealTrigger;
  /** Controlled reveal state; overrides `trigger` when specified. */
  revealed?: boolean;
  /** Animation duration in seconds. Defaults to the pace of the style. */
  duration?: number;
  /** CSS aspect-ratio for the media frame (e.g. `"16 / 10"`, `"4 / 3"`, `"1 / 1"`). */
  aspectRatio?: string;
  /** Optional caption under the frame. */
  caption?: React.ReactNode;
}

const BY_RENDER: Partial<Record<RenderId, ResolvedImageRevealStyle>> = {
  dot: "dissolve",
  halftone: "dissolve",
  pixel: "dither",
  dither: "dither",
  lines: "curtain",
  noise: "film",
};
const BY_EFFECT: Partial<Record<ComponentEffect, ResolvedImageRevealStyle>> = {
  dither: "dither",
  dot: "dissolve",
  glass: "reeded",
  grainient: "film",
  afterglow: "curtain",
};
const BY_NERVE: Record<NerveCharacter, ResolvedImageRevealStyle> = {
  glide: "mist",
  spring: "mist",
  snap: "dither",
  ink: "film",
  still: "curtain",
};

/** What `auto` means on a page: its render first, then its effect, then how it moves. */
export function resolveRevealStyle(
  reveal: ImageRevealStyle,
  activeEffect: ComponentEffect,
  render: RenderId = "plain",
  character: NerveCharacter = "glide",
): ResolvedImageRevealStyle {
  if (reveal !== "auto") return reveal;
  return BY_RENDER[render] ?? BY_EFFECT[activeEffect] ?? BY_NERVE[character];
}

const KIND: Record<Exclude<ResolvedImageRevealStyle, "sand">, DevelopKind> = {
  mist: "focus",
  reeded: "reeded",
  dither: "cells",
  dissolve: "dots",
  film: "film",
  curtain: "curtain",
};

/** Seconds, by the way the style moves. */
const PACE: Record<NerveCharacter, number> = { glide: 0.75, spring: 0.85, snap: 0.5, ink: 1, still: 0.4 };

/** Off at once, and slower as the last of it settles. */
const settle = (t: number) => 1 - (1 - t) ** 1.7;
/** Ten hard steps: a stepped style never slides. */
const stepped = (t: number) => Math.floor(t * 10 + 0.0001) / 10;

export function ImageReveal({
  src,
  alt,
  reveal = "auto",
  effect = "inherit",
  trigger = "mount",
  revealed,
  duration,
  aspectRatio = "16 / 10",
  caption,
  className,
  style,
  onPointerEnter,
  onPointerLeave,
  ...props
}: ImageRevealProps) {
  const { nerve } = useMotionRoles();
  const activeEffect = useActiveEffect(effect);
  const page = useRender();
  // An effect given by hand prints this picture even on a plain page.
  const render: RenderId = effect === "dither" || effect === "dot" ? effect : effect === "none" ? "plain" : page;
  const way = resolveRevealStyle(reveal, activeEffect, render, nerve.character);
  const printed = render !== "plain";

  const frameRef = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const develop = React.useRef<Develop | null>(null);
  const reduced = useReducedMotion(frameRef);
  const seconds = duration ?? PACE[nerve.character];

  const [entered, setEntered] = React.useState(trigger === "mount");
  const shown = revealed ?? entered;
  // Something to look at before it is asked for; a picture that plays by itself starts from nothing.
  const veil = revealed !== undefined || trigger === "hover" || trigger === "manual";

  React.useEffect(() => {
    if (revealed !== undefined) return;
    setEntered(trigger === "mount");
    if (trigger !== "view" || !frameRef.current) return;
    return watchView(frameRef.current, 0.2, (visible) => visible && setEntered(true));
  }, [trigger, revealed]);

  /** `drawn`: the canvas holds the picture. `there`: the `<img>` has taken over. `plain`: no canvas, it fades. */
  const [state, setState] = React.useState<"waiting" | "drawn" | "there" | "plain">("waiting");
  const kind = way === "sand" ? undefined : way === "curtain" && render === "lines" ? "lines" : KIND[way];
  const cell = printed ? renderCell(render) : kind === "dots" ? 11 : kind === "lines" ? 8 : 6;

  React.useEffect(() => {
    const host = frameRef.current;
    const canvas = canvasRef.current;
    if (!kind || reduced || !host || !canvas) return setState("plain");
    setState("waiting");
    const made = createDevelop({
      host,
      canvas,
      src,
      kind,
      cell,
      turn: render === "halftone" ? Math.PI / 4 : 0,
      veil,
      inked: printed,
      onReady: () => {
        develop.current = made;
        setState("drawn");
      },
      onRefused: () => setState("plain"),
    });
    return () => {
      develop.current = null;
      made.dispose();
    };
  }, [src, kind, cell, veil, printed, render, reduced]);

  const ready = state === "drawn" || state === "there";
  React.useEffect(() => {
    const made = develop.current;
    if (!ready || !made) return;
    if (!shown) setState("drawn");
    // Leaving is quicker than arriving.
    made.to(shown ? 1 : 0, seconds * (shown ? 1000 : 600), nerve.character === "snap" ? stepped : settle, () => {
      if (!shown) return;
      setState("there");
      // It plays once: nothing is kept for a second time.
      if (!veil) develop.current = null;
    });
  }, [ready, shown, seconds, nerve.character, veil]);

  // Sand is blown together: it starts away, one frame later it is asked back.
  const [gathered, setGathered] = React.useState(false);
  React.useEffect(() => {
    if (way !== "sand" || !shown) return setGathered(false);
    const id = requestAnimationFrame(() => setGathered(true));
    return () => cancelAnimationFrame(id);
  }, [way, shown]);

  const picture = (
    <Picture src={src} alt={alt} loading="eager" ratio={aspectRatio} radius="none" render={render} className="h-full" />
  );
  const visible = state === "there" || (state === "plain" && shown);

  return (
    <figure
      data-slot="image-reveal"
      data-reveal={way}
      data-revealed={shown ? "true" : "false"}
      data-trigger={trigger}
      onPointerEnter={(event) => {
        onPointerEnter?.(event);
        if (trigger === "hover" && event.pointerType !== "touch") setEntered(true);
      }}
      onPointerLeave={(event) => {
        onPointerLeave?.(event);
        if (trigger === "hover" && event.pointerType !== "touch") setEntered(false);
      }}
      // A finger has no hover: a tap turns the picture over.
      onClick={trigger === "hover" ? () => setEntered(true) : undefined}
      className={cn("flex w-full flex-col gap-3", className)}
      {...props}
    >
      <div
        ref={frameRef}
        data-slot="image-reveal-frame"
        {...effectProps(effect)}
        style={{ aspectRatio, ...style }}
        className={cn(
          "relative isolate w-full overflow-hidden rounded-(--card-radius) bg-surface-sunken",
          effectClass(activeEffect),
        )}
      >
        {way === "sand" ? (
          <SandAway
            dissolved={!gathered}
            direction="right"
            duration={seconds * 1.4}
            className="absolute inset-0 size-full"
          >
            {picture}
          </SandAway>
        ) : (
          <>
            <div
              data-slot="image-reveal-media"
              className={cn(
                "absolute inset-0",
                state === "plain" && "transition-opacity duration-slow ease-standard",
                visible ? "opacity-100" : state === "plain" && veil ? "opacity-20" : "opacity-0",
              )}
            >
              {picture}
            </div>
            {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable. */}
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              data-slot="image-reveal-canvas"
              className={cn(
                "pointer-events-none absolute top-0 left-0 block max-w-none",
                state === "drawn" ? "opacity-100" : "opacity-0",
                // Printed, the marks below are not exactly the ones of the shader: one melts into the other.
                state === "there" && printed && "transition-opacity duration-slow ease-standard",
              )}
            />
          </>
        )}
        {/* A hairline drawn on the picture: a light photo keeps its edge on a light page. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] ring-1 ring-foreground/10 ring-inset"
        />
      </div>

      {caption ? (
        <figcaption
          data-slot="image-reveal-caption"
          className="flex items-center justify-between gap-3 text-sm text-muted-foreground"
        >
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
