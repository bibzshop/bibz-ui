/**
 * effect-fill — paints an HTML surface (a bar, a cell, a swatch) the way
 * `ChartContainer` paints SVG series, so the data family follows the active
 * effect: `default` is a flat tone, `dot` a dot matrix, `dither` an ordered
 * pixel screen. `density` (0..1) thins the pattern for lower intensities.
 *
 *   <div style={effectFill("var(--chart-1)", mode, 0.6)} />
 */
import type * as React from "react";

import { type ComponentEffect } from "@/registry/core/lib/utils";

export type FillMode = "default" | "dot" | "dither";

/** An explicit mode wins; otherwise the active effect picks dot or dither. */
export function resolveFillMode(explicit: FillMode | undefined, effect: ComponentEffect): FillMode {
  if (explicit) return explicit;
  return effect === "dot" ? "dot" : effect === "dither" ? "dither" : "default";
}

function wash(color: string, percent: number): string {
  return `color-mix(in oklab, ${color} ${Math.round(percent)}%, transparent)`;
}

export function effectFill(color: string, mode: FillMode, density = 1): React.CSSProperties {
  const d = Math.min(1, Math.max(0, density));
  if (mode === "dot") {
    const radius = (0.55 + d * 1.1).toFixed(2);
    return {
      backgroundColor: wash(color, 10 + d * 12),
      backgroundImage: `radial-gradient(circle, ${color} ${radius}px, transparent ${(Number(radius) + 0.35).toFixed(2)}px)`,
      backgroundSize: "5px 5px",
    };
  }
  if (mode === "dither") {
    const solid = color;
    const a = `conic-gradient(${solid} 25%, transparent 0 50%, ${solid} 0 75%, transparent 0)`;
    const sparse = `radial-gradient(circle at 25% 25%, ${solid} 0.8px, transparent 0.9px)`;
    return {
      backgroundColor: wash(color, 8 + d * 14),
      backgroundImage: d < 0.4 ? sparse : d < 0.8 ? a : `${a}, ${sparse}`,
      backgroundSize: d < 0.4 ? "4px 4px" : "4px 4px, 4px 4px",
      imageRendering: "pixelated",
    };
  }
  return { backgroundColor: color };
}
