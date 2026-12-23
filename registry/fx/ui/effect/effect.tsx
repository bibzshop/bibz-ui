"use client";

/**
 * Effect — one decorated PLACE (`slot`: page, header, hero, card-corner…),
 * painted by whichever engine the style assigns to it (`--fx-<slot>`: dither,
 * ascii, gradient, solid, liquid-glass or none), as loud as the user's
 * Texture dial × the style's slot gain × `gain`. Copied from Myne
 * (`components/effects/effect.tsx`).
 *
 *   <div className="relative"><Effect slot="card-corner" /> …</div>
 *   <Effect slot="activity" active />            work in flight: breathes
 *   <Effect slot="hero" engine="gradient" />     forces an engine
 *
 * Each engine is its own lazy chunk; nothing renders on the server.
 */
import * as React from "react";
import type { EffectEngine, EffectPattern, EffectSlot } from "@/registry/core/lib/roles";
import { cn } from "@/registry/core/lib/utils";
import { watchTheme } from "@/registry/fx/lib/fx-core/liveness";
import { inked, patternRecipe } from "@/registry/fx/lib/fx-core/pattern";
import { isRendered, type ResolvedEffect, resolveEffect } from "@/registry/fx/lib/fx-core/resolve";
import { EFFECT_MASKS, type EffectShape } from "@/registry/fx/lib/fx-core/shapes";
import { EFFECT_SLOT_SPECS } from "@/registry/fx/lib/fx-core/slots";
import type { EffectParams, EngineProps } from "@/registry/fx/lib/fx-core/types";

type PaintingEngine = Exclude<EffectEngine, "none">;

interface EngineEntry {
  readonly Component: React.LazyExoticComponent<React.ComponentType<EngineProps>>;
  /**
   * `opacity` — a texture: the slot's opacity budget × gain is how loud it is.
   * `self` — a material (glass) that reads the gain itself; the host only
   * fades it in, capped at fully opaque.
   */
  readonly budget: "opacity" | "self";
}

/**
 * Every engine is its own chunk, fetched the first time a slot resolves to it:
 * a style that never names `ascii` never downloads it, and the default look
 * pays for the dither alone. Declared at module level — a `lazy()` created
 * during render would reset its subtree on every render.
 */
const ENGINES: Record<PaintingEngine, EngineEntry> = {
  dither: {
    Component: React.lazy(() => import("./engines/dither").then((m) => ({ default: m.DitherEngine }))),
    budget: "opacity",
  },
  ascii: {
    Component: React.lazy(() => import("./engines/ascii").then((m) => ({ default: m.AsciiEngine }))),
    budget: "opacity",
  },
  gradient: {
    Component: React.lazy(() => import("./engines/gradient").then((m) => ({ default: m.GradientEngine }))),
    budget: "opacity",
  },
  solid: {
    Component: React.lazy(() => import("./engines/solid").then((m) => ({ default: m.SolidEngine }))),
    budget: "opacity",
  },
  "liquid-glass": {
    Component: React.lazy(() =>
      import("./engines/liquid-glass").then((m) => ({
        default: m.LiquidGlassEngine,
      })),
    ),
    budget: "self",
  },
};

/**
 * What a re-resolve listens to on the nearest themed ancestor (`watchTheme` does <html>):
 * light/dark, style, palette, the Trame override, and inline custom properties
 * (the effect intensity, a preview tile's own `--dither-gain`, the custom hue).
 */
const OBSERVED = ["class", "style", "data-skin", "data-palette", "data-pattern"] as const;

export interface EffectProps {
  /** The place being decorated. The style decides what paints it. */
  readonly slot: EffectSlot;
  /**
   * Forces an engine whatever the style says. The exception, not the rule —
   * a call site that needs it is usually a slot the taxonomy is missing.
   */
  readonly engine?: EffectEngine | undefined;
  /**
   * Forces the trame a `dither` slot draws in, over the user's and the
   * style's — a preview tile showing one trame. Call sites never need it.
   */
  readonly pattern?: EffectPattern | undefined;
  /** This call site's multiplier on the slot's intensity. */
  readonly gain?: number | undefined;
  /** Mask; defaults to the slot's. */
  readonly shape?: EffectShape | undefined;
  /** Work in flight: raises the layer to `activeOpacity` and breathes. */
  readonly active?: boolean | undefined;
  readonly idleOpacity?: number | undefined;
  readonly activeOpacity?: number | undefined;
  /** OKLCH hue to paint in — a persona's; omitted, the palette / `--app-h`. */
  readonly hue?: number | undefined;
  /**
   * Per-engine pass-through, merged over the slot's recipe. `dither.mode` is
   * the trame this call site's opacities were tuned in, not the one drawn:
   * the style's (or the user's) trame decides that, and the budget is
   * rescaled to match (`fx-core/pattern.ts`).
   */
  readonly params?: EffectParams | undefined;
  /** On the host layer: position/size/z overrides (`-z-10`, `bottom-auto h-12`). */
  readonly className?: string | undefined;
}

/** `{...a, ...b}` where an `undefined` in `b` keeps `a`'s value. */
function merge<T extends object>(base: T, over: Partial<T> | undefined): T {
  if (!over) return base;
  const out = { ...base } as Record<string, unknown>;
  for (const [key, value] of Object.entries(over)) if (value !== undefined) out[key] = value;
  return out as T;
}

/**
 * One decorated place. Renders an absolutely positioned, pointer-transparent
 * host layer, and inside it whichever engine
 * the style assigns to `slot`.
 *
 * Resolution happens on the client, from the computed style of the host
 * ITSELF: `--fx-<slot>` and `--fx-<slot>-gain` are inherited custom
 * properties, so a host inside a Settings preview tile with its own
 * `data-skin` resolves that tile's style. It re-resolves when <html> or the
 * nearest themed ancestor changes theme, style, palette or texture. On the
 * server, and until the first resolve, the host is empty — engines are client
 * paint, never markup.
 *
 * A `dither` slot is drawn in the resolved TRAME — the user's override
 * (`data-pattern`), else the style's `--fx-pattern`: `dot` and `block` are
 * `DitherCanvas` modes, `led` its lit dot-matrix mode, and `ascii` routes the
 * slot to the glyph engine with a recipe derived from the same slot. The
 * opacity budget follows the trame's ink (`patternRecipe`), so a slot is as
 * present in every trame; in the trame the recipe was tuned in, it is the
 * recipe exactly.
 *
 * Final intensity = the user's Texture dial × the style's slot gain × `gain`.
 * At 0, or with engine `none`, nothing is mounted inside the host: no canvas,
 * no observer, no frame.
 *
 * The opacity budget is written as a CSS `calc()` over the same custom
 * properties rather than as the resolved number, so the first paint and every
 * later one agree.
 */
export function Effect({
  slot,
  engine,
  pattern,
  gain = 1,
  shape,
  active = false,
  idleOpacity,
  activeOpacity,
  hue,
  params,
  className,
}: EffectProps) {
  const spec = EFFECT_SLOT_SPECS[slot];
  const ref = React.useRef<HTMLDivElement | null>(null);
  const [resolved, setResolved] = React.useState<ResolvedEffect | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => {
      const next = resolveEffect(getComputedStyle(el), slot, {
        engine,
        gain,
        pattern,
      });
      setResolved((prev) =>
        prev && prev.engine === next.engine && prev.gain === next.gain && prev.pattern === next.pattern ? prev : next,
      );
    };
    read();

    const unwatchTheme = watchTheme(read);
    // Themed ancestors other than <html>: a preview tile with its own style.
    const targets = new Set<Element>();
    const scoped = el.parentElement?.closest("[data-skin], [data-palette], [data-pattern]");
    if (scoped) targets.add(scoped);
    // A trame override can sit above the nearest themed scope (the lab sets it
    // on the whole matrix, around cells that each carry a `data-skin`).
    const forced = el.parentElement?.closest("[data-pattern]");
    if (forced) targets.add(forced);
    targets.delete(document.documentElement);
    if (targets.size === 0) return unwatchTheme;
    const observer = new MutationObserver(read);
    for (const target of targets)
      observer.observe(target, {
        attributes: true,
        attributeFilter: [...OBSERVED],
      });
    return () => {
      unwatchTheme();
      observer.disconnect();
    };
  }, [slot, engine, gain, pattern]);

  const dither = merge(spec.dither, params?.dither);
  // Only a `dither` slot has a trame. A style that names `ascii` outright gets
  // the same glyph recipe the `ascii` trame would — cell and budget derived
  // from the slot — just not overridable by the user's trame. Every other
  // engine paints as declared.
  const recipe =
    resolved?.engine === "dither"
      ? patternRecipe(resolved.pattern, dither, params?.ascii)
      : resolved?.engine === "ascii"
        ? patternRecipe("ascii", dither, params?.ascii)
        : undefined;
  const drawn: PaintingEngine | undefined =
    resolved && isRendered(resolved) ? (recipe?.engine ?? (resolved.engine as PaintingEngine)) : undefined;
  const painting = drawn ? ENGINES[drawn] : undefined;
  const budget = painting?.budget ?? "opacity";
  const ink = recipe?.ink ?? 1;

  const idle = inked(idleOpacity ?? spec.idleOpacity, ink);
  const peak = inked(activeOpacity ?? spec.activeOpacity, ink);
  const scale = (o: number) =>
    `calc(${o} * var(--texture-gain, var(--dither-gain, 1)) * var(--fx-${slot}-gain, 1) * ${Math.max(0, gain)})`;
  const mask = EFFECT_MASKS[shape ?? spec.shape];
  const breathing = active && budget === "opacity";

  const merged: EffectParams = {
    dither: recipe?.dither ?? dither,
    ascii: recipe ? recipe.ascii : params?.ascii,
    gradient: params?.gradient,
    liquidGlass: params?.liquidGlass,
  };

  return (
    <div
      ref={ref}
      aria-hidden
      data-fx-slot={slot}
      data-fx-engine={resolved?.engine ?? "pending"}
      data-fx-pattern={recipe?.pattern}
      className={cn(
        "pointer-events-none absolute inset-0 transition-opacity duration-slower ease-enter",
        breathing && "animate-dither-breathe",
        className,
      )}
      style={{
        opacity: budget === "opacity" ? scale(active ? peak : idle) : `min(1, ${scale(1)})`,
        ...(breathing ? { "--veil-lo": scale(peak * 0.62), "--veil-hi": scale(peak) } : {}),
        ...(mask ? { maskImage: mask, WebkitMaskImage: mask } : {}),
      }}
    >
      {painting && resolved ? (
        <React.Suspense fallback={null}>
          <painting.Component
            gain={resolved.gain}
            active={active}
            hue={hue}
            pattern={recipe?.pattern}
            params={merged}
          />
        </React.Suspense>
      ) : null}
    </div>
  );
}
