"use client";

/**
 * MeshGradient — a mesh gradient out of the live palette: five soft pools (the
 * accent and the four chart steps) on a layer a quarter larger than its box,
 * drifting slowly. Copied from Myne's gradient engine
 * (`components/effects/engines/gradient.tsx`).
 *
 *   <MeshGradient />                     a layer that fills its parent
 *   <MeshGradient hue={250} period={20} opacity={0.5} shape="soft" />
 *
 * CSS only — no canvas, no frames to pay for. The drift (`fx-gradient-mesh` in
 * the Bibz stylesheet) pauses off-screen and on a hidden tab, and stops under
 * reduced motion.
 */
import * as React from "react";

import { accentColor } from "@/registry/fx/lib/fx-core/color";
import { FxLayer } from "@/registry/fx/lib/fx-core/layer";
import { useLiveness } from "@/registry/fx/lib/fx-core/liveness";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";

/** Pool centres and extents, chosen so no two pools sit on one diagonal. */
const POOLS = [
  { at: "18% 26%", size: "46% 52%" },
  { at: "82% 18%", size: "42% 48%" },
  { at: "70% 82%", size: "50% 46%" },
  { at: "24% 78%", size: "38% 44%" },
  { at: "52% 50%", size: "34% 36%" },
] as const;

/** The palette's own ramp — the accent then the four chart steps around it. */
const PALETTE_STOPS = [
  "var(--primary)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
] as const;
const ROTATIONS = [0, 32, -32, 64, -64] as const;

export interface MeshGradientFillProps {
  /** OKLCH hue: replaces the palette with that hue fanned ±32°/±64°. */
  readonly hue?: number | undefined;
  /** Seconds per drift cycle; 0 holds the mesh still. */
  readonly period?: number | undefined;
}

/**
 * The bare mesh, filling its positioned parent. A `hue` replaces the palette
 * with that hue fanned ±32°/±64°, the same fan the custom palette builds its
 * chart ramp with.
 */
export function MeshGradientFill({ hue, period = 48 }: MeshGradientFillProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const { live, reduced } = useLiveness(ref);

  const background = POOLS.map(({ at, size }, i) => {
    const colour = hue !== undefined ? accentColor(hue, ROTATIONS[i] ?? 0) : (PALETTE_STOPS[i] ?? "var(--primary)");
    return `radial-gradient(${size} at ${at}, color-mix(in oklab, ${colour} 85%, transparent) 0%, transparent 70%)`;
  }).join(", ");

  return (
    <div ref={ref} data-fx-fill="gradient" className="absolute inset-0 overflow-hidden">
      <div
        className="fx-gradient-mesh"
        style={{
          backgroundImage: background,
          animationDuration: period > 0 ? `${period}s` : undefined,
          animationName: period <= 0 || reduced ? "none" : undefined,
          animationPlayState: live ? "running" : "paused",
        }}
      />
    </div>
  );
}

export interface MeshGradientProps extends MeshGradientFillProps {
  /** Opacity at texture 1 and gain 1. */
  readonly opacity?: number | undefined;
  /** This call site's multiplier on the Texture dial (`--texture-gain`). */
  readonly gain?: number | undefined;
  readonly shape?: EffectShape | undefined;
  /** On the layer: position, size, z. */
  readonly className?: string | undefined;
}

/** The mesh as a layer that follows `--texture-gain`. */
export function MeshGradient({ opacity = 0.7, gain = 1, shape = "full", className, ...fill }: MeshGradientProps) {
  return (
    <FxLayer opacity={opacity} gain={gain} shape={shape} className={className}>
      <MeshGradientFill {...fill} />
    </FxLayer>
  );
}
