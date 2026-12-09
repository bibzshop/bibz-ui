"use client";

/**
 * EffectSurface — composable universal wrapper that applies any named Bibz FX
 * layer to a card, panel, hero or button container in one line.
 *
 *   <EffectSurface effect="grainient" interactive className="rounded-xl p-6">
 *     ...
 *   </EffectSurface>
 *
 *   <EffectSurface effect="afterglow" active tone="success">
 *     ...
 *   </EffectSurface>
 *
 * Composes `Dither`, `Grainient`, `Afterglow`, `MeshGradient`, `LiquidGlass`,
 * and `Ascii`, always keeping `children` above the effect layer.
 */
import type * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";
import { Afterglow, type AfterglowTone } from "@/registry/fx/ui/afterglow";
import { Ascii } from "@/registry/fx/ui/ascii";
import { Dither } from "@/registry/fx/ui/dither";
import { Grainient } from "@/registry/fx/ui/grainient";
import { LiquidGlass } from "@/registry/fx/ui/liquid-glass";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

export type EffectSurfaceKind =
  | "dither"
  | "grainient"
  | "afterglow"
  | "mesh-gradient"
  | "liquid-glass"
  | "ascii"
  | "none";

export interface EffectSurfaceProps extends React.ComponentProps<"div"> {
  /** Which FX engine wraps or backs this surface. Default `"none"`. */
  readonly effect?: EffectSurfaceKind | undefined;
  /** Intensity multiplier forwarded to the effect (and `--texture-gain`). Default `1`. */
  readonly gain?: number | undefined;
  /** Optional opacity override for background-layer effects, 0–1. */
  readonly opacity?: number | undefined;
  /** Enable pointer interactivity where supported (`dither`, `grainient`, `afterglow`). Default `true`. */
  readonly interactive?: boolean | undefined;
  /** Sustained active/elevated state (halo on `afterglow`, stronger presence on backdrop effects). Default `false`. */
  readonly active?: boolean | undefined;
  /** Semantic tone for `afterglow`. Default `"primary"`. */
  readonly tone?: AfterglowTone | undefined;
  /** Pulse key forwarded to `afterglow` to trigger a completion sweep. */
  readonly pulseKey?: string | number | undefined;
  /** Mask shape forwarded to `dither`, `mesh-gradient`, and `ascii`. Default `"full"`. */
  readonly shape?: EffectShape | undefined;
  /** Optional OKLCH hue override forwarded to `dither`, `mesh-gradient`, and `ascii`. */
  readonly hue?: number | undefined;
  /** Corner radius in px forwarded to `liquid-glass`. Default `16`. */
  readonly radius?: number | undefined;
}

export function EffectSurface({
  effect = "none",
  gain = 1,
  opacity,
  interactive = true,
  active = false,
  tone = "primary",
  pulseKey,
  shape = "full",
  hue,
  radius = 16,
  className,
  children,
  ...props
}: EffectSurfaceProps) {
  if (effect === "none") {
    return (
      <div
        data-slot="effect-surface"
        data-effect="none"
        data-active={active ? "true" : "false"}
        className={cn("relative isolate overflow-hidden", className)}
        {...props}
      >
        <div className="relative z-10 h-full w-full">{children}</div>
      </div>
    );
  }

  if (effect === "grainient") {
    return (
      <div
        data-slot="effect-surface"
        data-effect="grainient"
        data-active={active ? "true" : "false"}
        className={cn("relative isolate overflow-hidden", className)}
        {...props}
      >
        <Grainient
          gain={gain}
          opacity={opacity ?? (active ? 0.92 : 0.72)}
          interactive={interactive}
          clickSwirl={interactive}
          className="h-full w-full"
        >
          {children}
        </Grainient>
      </div>
    );
  }

  if (effect === "afterglow") {
    return (
      <div
        data-slot="effect-surface"
        data-effect="afterglow"
        data-active={active ? "true" : "false"}
        className={cn("relative isolate overflow-hidden", className)}
        {...props}
      >
        <Afterglow
          trigger={interactive ? "hover" : "manual"}
          active={active}
          tone={tone}
          pulseKey={pulseKey}
          intensity={gain}
          className="h-full w-full rounded-[inherit]"
        >
          {children}
        </Afterglow>
      </div>
    );
  }

  if (effect === "liquid-glass") {
    return (
      <div
        data-slot="effect-surface"
        data-effect="liquid-glass"
        data-active={active ? "true" : "false"}
        className={cn("relative isolate overflow-hidden", className)}
        {...props}
      >
        <LiquidGlass gain={gain} radius={radius} className="h-full w-full">
          {children}
        </LiquidGlass>
      </div>
    );
  }

  return (
    <div
      data-slot="effect-surface"
      data-effect={effect}
      data-active={active ? "true" : "false"}
      className={cn("relative isolate overflow-hidden", className)}
      {...props}
    >
      {effect === "dither" ? (
        <Dither
          gain={gain}
          opacity={opacity ?? (active ? 0.7 : 0.48)}
          interactive={interactive}
          shape={shape}
          hue={hue}
        />
      ) : null}
      {effect === "mesh-gradient" ? (
        <MeshGradient gain={gain} opacity={opacity ?? (active ? 0.85 : 0.62)} shape={shape} hue={hue} />
      ) : null}
      {effect === "ascii" ? (
        <Ascii gain={gain} opacity={opacity ?? (active ? 0.65 : 0.45)} shape={shape} hue={hue} />
      ) : null}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
}
