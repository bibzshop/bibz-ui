import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { EFFECT_MASKS, type EffectShape } from "./shapes";

/**
 * An opacity budget scaled by the user's Texture dial (`--texture-gain`, the
 * legacy `--dither-gain` as fallback) and a call site's `gain`, as a CSS
 * `calc()` — so the first paint and every theme change agree without JS.
 */
export function fxOpacity(opacity: number, gain = 1): string {
  return `min(1, calc(${opacity} * var(--texture-gain, var(--dither-gain, 1)) * ${Math.max(0, gain)}))`;
}

export interface FxLayerProps {
  /** Opacity at texture 1 and gain 1. */
  readonly opacity?: number | undefined;
  /** This call site's multiplier on the Texture dial. */
  readonly gain?: number | undefined;
  /** Where inside the box the effect may show (`full` = no mask). */
  readonly shape?: EffectShape | undefined;
  readonly className?: string | undefined;
  readonly style?: React.CSSProperties | undefined;
  readonly children?: React.ReactNode;
}

/**
 * The host every standalone effect paints in: absolutely positioned,
 * pointer-transparent, hidden from assistive tech, masked to a shape and as
 * loud as `fxOpacity` says. The same box `<Effect>` draws, without the slot.
 * Put it as the first child of a `relative` container.
 */
export function FxLayer({ opacity = 1, gain = 1, shape = "full", className, style, children }: FxLayerProps) {
  const mask = EFFECT_MASKS[shape];
  return (
    <div
      aria-hidden
      data-slot="fx-layer"
      className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}
      style={{
        opacity: fxOpacity(opacity, gain),
        ...(mask ? { maskImage: mask, WebkitMaskImage: mask } : {}),
        ...style,
      }}
    >
      {children}
    </div>
  );
}
