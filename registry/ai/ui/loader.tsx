"use client";

/**
 * Loader — the small "still working" marks of a chat, all made of dots:
 * - `Loader`: three dots rising in turn ("typing").
 * - `RunningDot`: a pinging dot ("still answering, even out of sight").
 * - `DotGrid`: a square of dots lit in a wave ("thinking"). Its order follows the
 *   site's effect: a diagonal sweep by default, the Bayer order under `dither`
 *   (pixels lighting like a halftone), a ripple from the centre under `dot`.
 *   Props: `size` (dots per side, 3–5), `effect`, `className`.
 * - `DotWave`: a row of dots that bob like a voice; `level` (0–1) drives their
 *   height live (a microphone), absent it idles.
 * Decorative (`aria-hidden`): the label next to it speaks. Reduced motion: still dots.
 * Adapted from Vercel AI Elements (Apache-2.0), see NOTICE.
 */
import type * as React from "react";

import { cn, type EffectProp, useActiveEffect } from "@/registry/core/lib/utils";
import { bayer4 } from "@/registry/fx/lib/dither-kit/core";

const CSS = `
@keyframes bibz-loader-rise{0%,60%,100%{transform:translateY(0);opacity:.45}30%{transform:translateY(-35%);opacity:1}}
@keyframes bibz-loader-cell{0%,100%{opacity:.18;transform:scale(.7)}45%{opacity:1;transform:scale(1)}}
@keyframes bibz-loader-bob{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
@media (prefers-reduced-motion:reduce){[data-slot^=loader] *{animation:none!important}}
[data-motion=reduced] [data-slot^=loader] *{animation:none!important}
`;

function LoaderStyle() {
  return (
    <style href="bibz-loader" precedence="default">
      {CSS}
    </style>
  );
}

/** Three dots rising in turn. */
export function Loader(props: { className?: string }) {
  return (
    <span aria-hidden data-slot="loader" className={cn("inline-flex h-3 items-center gap-1", props.className)}>
      <LoaderStyle />
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className="size-1 rounded-full bg-current"
          style={{ animation: `bibz-loader-rise 1.1s ${i * 140}ms cubic-bezier(0.34,1.36,0.64,1) infinite` }}
        />
      ))}
    </span>
  );
}

/** A pinging dot: something is still running, even out of sight. */
export function RunningDot({ className }: { readonly className?: string }) {
  return (
    <span aria-hidden data-slot="loader-running" className={cn("relative flex size-2 shrink-0", className)}>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-60 motion-reduce:animate-none" />
      <span className="relative inline-flex size-2 rounded-full bg-primary" />
    </span>
  );
}

export interface DotGridProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** Dots per side. */
  readonly size?: 3 | 4 | 5;
  readonly effect?: EffectProp;
}

/** When each cell lights, in [0, 1): the effect decides the order. */
function cellPhase(effect: string, col: number, row: number, n: number): number {
  if (effect === "dither") return bayer4(col, row);
  if (effect === "dot") {
    const c = (n - 1) / 2;
    return Math.hypot(col - c, row - c) / (Math.hypot(c, c) + 1);
  }
  return (col + row) / (2 * n);
}

/** A square of dots lit in a wave: "thinking". */
export function DotGrid({ size = 3, effect, className, style, ...props }: DotGridProps) {
  const fx = useActiveEffect(effect);
  const cells = Array.from({ length: size * size }, (_, i) => ({ col: i % size, row: Math.floor(i / size) }));
  const period = 1400;
  return (
    <span
      aria-hidden
      data-slot="loader-grid"
      data-effect={fx}
      className={cn("inline-grid size-3.5 shrink-0 gap-px", className)}
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`, ...style }}
      {...props}
    >
      <LoaderStyle />
      {cells.map(({ col, row }) => (
        <span
          key={`${col}-${row}`}
          className={cn("aspect-square bg-current opacity-60", fx === "dither" ? "rounded-[1px]" : "rounded-full")}
          style={{
            animation: `bibz-loader-cell ${period}ms ${Math.round(cellPhase(fx, col, row, size) * period)}ms ${
              fx === "dither" ? "steps(3, jump-none)" : "ease-in-out"
            } infinite backwards`,
          }}
        />
      ))}
    </span>
  );
}

export interface DotWaveProps extends Omit<React.ComponentProps<"span">, "children"> {
  /** How many dots. */
  readonly bars?: number;
  /** The live level, 0–1 (a microphone's volume). Absent, the dots idle in a wave. */
  readonly level?: number | undefined;
}

/** A row of dots that bob like a voice. */
export function DotWave({ bars = 5, level, className, ...props }: DotWaveProps) {
  const live = level !== undefined;
  return (
    <span
      aria-hidden
      data-slot="loader-wave"
      className={cn("inline-flex h-4 shrink-0 items-center gap-0.5", className)}
      {...props}
    >
      <LoaderStyle />
      {Array.from({ length: bars }, (_, i) => {
        // The middle dots move most, like a voice's envelope.
        const weight = 1 - Math.abs(i - (bars - 1) / 2) / bars;
        const height = live ? Math.max(0.25, Math.min(1, (level ?? 0) * (0.6 + weight))) : 1;
        return (
          <span
            key={i}
            className="h-full w-1 origin-center rounded-full bg-current transition-transform duration-fast"
            style={
              live
                ? { transform: `scaleY(${height})` }
                : {
                    animation: `bibz-loader-bob 1s ${i * 110}ms var(--motion-ease-standard, ease-in-out) infinite`,
                    transform: "scaleY(0.35)",
                  }
            }
          />
        );
      })}
    </span>
  );
}
