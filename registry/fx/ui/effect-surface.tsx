"use client";

/**
 * EffectSurface — composable universal wrapper that genuinely transforms a
 * component's material, lighting, border, and nested media with any named
 * Bibz FX layer in one line.
 *
 *   <EffectSurface effect="glass" interactive className="rounded-xl p-6">
 *     ...
 *   </EffectSurface>
 *
 *   <EffectSurface effect="dither" active>
 *     <DitherImage src={...} alt="..." />
 *   </EffectSurface>
 *
 *   <EffectSurface effect="afterglow" active tone="success">
 *     ...
 *   </EffectSurface>
 *
 * Applies Bibz material classes (`fx-glass`, `fx-dither`, `fx-afterglow`,
 * `fx-grainient`, `fx-shimmer`, `fx-dot`), composes `Dither`, `Grainient`,
 * `Afterglow`, `MeshGradient`, `LiquidGlass`, and `Ascii`, and broadcasts
 * `ComponentEffectContext` so nested media components automatically adapt.
 */
import * as React from "react";

import { type ComponentEffect, cn, effectClass, effectProps } from "@/registry/core/lib/utils";
import { prefersReducedMotion, watchReducedMotion } from "@/registry/fx/lib/fx-core/liveness";
import type { EffectShape } from "@/registry/fx/lib/fx-core/shapes";
import { Afterglow, type AfterglowTone } from "@/registry/fx/ui/afterglow";
import { Ascii } from "@/registry/fx/ui/ascii";
import { Dither } from "@/registry/fx/ui/dither";
import { Grainient } from "@/registry/fx/ui/grainient";
import { LiquidGlass } from "@/registry/fx/ui/liquid-glass";
import { MeshGradient } from "@/registry/fx/ui/mesh-gradient";

export type EffectSurfaceKind =
  | "none"
  | "glass"
  | "dither"
  | "grainient"
  | "afterglow"
  | "mesh-gradient"
  | "liquid-glass"
  | "ascii"
  | "shimmer"
  | "dot";

export interface ComponentEffectContextValue {
  /** Active material / FX kind set by the nearest `EffectSurface`. */
  readonly effect: EffectSurfaceKind;
  /** Whether the surface is in its elevated/active state. */
  readonly active: boolean;
  /** Whether pointer interactivity is enabled on the surface. */
  readonly interactive: boolean;
}

const DEFAULT_COMPONENT_EFFECT: ComponentEffectContextValue = {
  effect: "none",
  active: false,
  interactive: false,
};

export const ComponentEffectContext = React.createContext<ComponentEffectContextValue>(DEFAULT_COMPONENT_EFFECT);

const EffectSurfacePresenceContext = React.createContext(false);

/** Read the nearest ancestor `EffectSurface`'s `{ effect, active, interactive }` state. */
export function useComponentEffect(): ComponentEffectContextValue {
  return React.useContext(ComponentEffectContext);
}

/** Whether the caller is nested inside an `EffectSurface`. */
export function useInsideEffectSurface(): boolean {
  return React.useContext(EffectSurfacePresenceContext);
}

const MATERIAL_EFFECTS = new Set<EffectSurfaceKind>(["glass", "dither", "afterglow", "grainient", "shimmer", "dot"]);

function toMaterialEffect(effect: EffectSurfaceKind): ComponentEffect | undefined {
  return MATERIAL_EFFECTS.has(effect) ? (effect as ComponentEffect) : undefined;
}

export interface EffectSurfaceProps extends React.ComponentProps<"div"> {
  /** Which FX engine or material wraps or backs this surface. Default `"none"`. */
  readonly effect?: EffectSurfaceKind | undefined;
  /** Intensity multiplier forwarded to the effect (and `--texture-gain`). Default `1`. */
  readonly gain?: number | undefined;
  /** Optional opacity override for background-layer effects, 0–1. */
  readonly opacity?: number | undefined;
  /** Enable pointer interactivity where supported (`glass`, `dither`, `grainient`, `afterglow`). Default `true`. */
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
  onPointerMove,
  onPointerEnter,
  onPointerLeave,
  ...props
}: EffectSurfaceProps) {
  const hostRef = React.useRef<HTMLDivElement | null>(null);
  const [sheenVisible, setSheenVisible] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);

  React.useEffect(() => {
    const el = hostRef.current;
    const sync = () => setReducedMotion(prefersReducedMotion(el));
    sync();
    return watchReducedMotion(sync);
  }, []);

  const contextValue = React.useMemo<ComponentEffectContextValue>(
    () => ({ effect, active, interactive }),
    [effect, active, interactive],
  );

  const material = toMaterialEffect(effect);
  const materialClass = effectClass(material);
  const materialData = effectProps(material);
  const isGlass = effect === "glass";

  const handlePointerMove: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerMove?.(event);
    if (!isGlass || !interactive || reducedMotion) return;
    const host = hostRef.current;
    if (!host) return;
    const rect = host.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    host.style.setProperty("--fx-sheen-x", `${Math.round(x)}px`);
    host.style.setProperty("--fx-sheen-y", `${Math.round(y)}px`);
  };

  const handlePointerEnter: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerEnter?.(event);
    if (isGlass && interactive && !reducedMotion) setSheenVisible(true);
  };

  const handlePointerLeave: React.PointerEventHandler<HTMLDivElement> = (event) => {
    onPointerLeave?.(event);
    if (isGlass) setSheenVisible(false);
  };

  const wrappedChildren = (
    <EffectSurfacePresenceContext.Provider value={true}>
      <ComponentEffectContext.Provider value={contextValue}>{children}</ComponentEffectContext.Provider>
    </EffectSurfacePresenceContext.Provider>
  );

  const rootProps = {
    ref: hostRef,
    "data-slot": "effect-surface" as const,
    "data-effect": effect,
    "data-active": active ? "true" : "false",
    ...materialData,
    onPointerMove: handlePointerMove,
    onPointerEnter: handlePointerEnter,
    onPointerLeave: handlePointerLeave,
    ...props,
  };

  if (effect === "none") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", className)}>
        <div className="relative z-10 h-full w-full">{wrappedChildren}</div>
      </div>
    );
  }

  if (effect === "glass") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", materialClass, className)}>
        <div
          aria-hidden="true"
          data-fx-glass-rim="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
          style={{
            background:
              "linear-gradient(90deg, transparent 4%, color-mix(in oklab, var(--foreground) 44%, transparent) 28%, color-mix(in oklab, var(--foreground) 68%, transparent) 50%, color-mix(in oklab, var(--foreground) 44%, transparent) 72%, transparent 96%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-0 h-20"
          style={{
            background:
              "linear-gradient(180deg, color-mix(in oklab, var(--foreground) 11%, transparent) 0%, transparent 100%)",
          }}
        />
        <div
          aria-hidden="true"
          data-fx-glass-sheen="true"
          className={cn(
            "pointer-events-none absolute inset-0 z-20",
            !reducedMotion && "transition-opacity duration-slow",
            (sheenVisible || active) && interactive ? "opacity-100" : "opacity-0",
          )}
          style={{
            background:
              "radial-gradient(240px circle at var(--fx-sheen-x, 50%) var(--fx-sheen-y, 0%), color-mix(in oklab, var(--foreground) 15%, transparent), color-mix(in oklab, var(--primary) 8%, transparent) 44%, transparent 72%)",
          }}
        />
        <div className="relative z-10 h-full w-full">{wrappedChildren}</div>
      </div>
    );
  }

  if (effect === "grainient") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", materialClass, className)}>
        <Grainient
          gain={gain}
          opacity={opacity ?? (active ? 0.92 : 0.72)}
          interactive={interactive}
          clickSwirl={interactive}
          className="h-full w-full"
        >
          {wrappedChildren}
        </Grainient>
      </div>
    );
  }

  if (effect === "afterglow") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", materialClass, className)}>
        <Afterglow
          trigger={interactive ? "hover" : "manual"}
          active={active}
          tone={tone}
          pulseKey={pulseKey}
          intensity={gain}
          className="h-full w-full rounded-[inherit]"
        >
          {wrappedChildren}
        </Afterglow>
      </div>
    );
  }

  if (effect === "liquid-glass") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", className)}>
        <LiquidGlass gain={gain} radius={radius} className="h-full w-full">
          {wrappedChildren}
        </LiquidGlass>
      </div>
    );
  }

  if (effect === "shimmer" || effect === "dot") {
    return (
      <div {...rootProps} className={cn("relative isolate overflow-hidden", materialClass, className)}>
        {effect === "shimmer" && active ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px"
            style={{
              background:
                "linear-gradient(90deg, transparent 8%, color-mix(in oklab, var(--primary) 42%, transparent) 50%, transparent 92%)",
            }}
          />
        ) : null}
        {effect === "dot" && active ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0"
            style={{
              background:
                "radial-gradient(ellipse at 50% 0%, color-mix(in oklab, var(--primary) 14%, transparent), transparent 68%)",
            }}
          />
        ) : null}
        <div className="relative z-10 h-full w-full">{wrappedChildren}</div>
      </div>
    );
  }

  return (
    <div {...rootProps} className={cn("relative isolate overflow-hidden", materialClass, className)}>
      {effect === "dither" ? (
        <Dither
          gain={gain}
          opacity={opacity ?? (active ? 0.36 : 0.26)}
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
      <div className="relative z-10 h-full w-full">{wrappedChildren}</div>
    </div>
  );
}
