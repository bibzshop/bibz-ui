/**
 * The shapes the effect system passes around: per-engine parameters, and what
 * `<Effect>` hands every engine. Copied from Myne (`components/effects/types.ts`).
 */
import type { EffectPattern } from "@/registry/core/lib/roles";

/** What the `dither` engine forwards to `DitherCanvas` (`@/registry/fx/ui/dither`), unchanged. */
export interface DitherParams {
  readonly src?: string | undefined;
  readonly cellSize?: number | undefined;
  readonly strength?: number | undefined;
  readonly levels?: number | undefined;
  readonly fps?: number | undefined;
  readonly mode?: "block" | "dot" | "led" | undefined;
  readonly wave?: number | undefined;
}

export interface AsciiParams {
  /** CSS pixels per character cell. */
  readonly cellSize?: number | undefined;
  /** Darkest → brightest. A leading space keeps the low end empty. */
  readonly ramp?: string | undefined;
  readonly fps?: number | undefined;
  /** Artwork whose luminance picks the glyphs; omitted, the analytic field. */
  readonly src?: string | undefined;
  /** Travelling swell, 0…1 — the dither's `wave`, so a slot moves alike. */
  readonly wave?: number | undefined;
}

export interface GradientParams {
  /** Seconds per drift cycle; 0 holds the mesh still. */
  readonly period?: number | undefined;
}

export interface LiquidGlassParams {
  /** Refraction depth in CSS pixels at the rim. */
  readonly refraction?: number | undefined;
  /** Width of the curved rim, as a fraction of the shorter side. */
  readonly bezel?: number | undefined;
  /** Corner radius of the pane, CSS pixels. */
  readonly radius?: number | undefined;
  /** Frost behind the refraction, CSS pixels of blur. */
  readonly frost?: number | undefined;
}

/**
 * Per-engine parameters a call site may pass through. Each engine reads only
 * its own key, so one call site can carry a recipe for several engines and the
 * style still decides which of them runs.
 */
export interface EffectParams {
  readonly dither?: DitherParams | undefined;
  readonly ascii?: AsciiParams | undefined;
  readonly gradient?: GradientParams | undefined;
  readonly liquidGlass?: LiquidGlassParams | undefined;
}

/** What every engine component receives from `<Effect>`. */
export interface EngineProps {
  /** Final intensity (user × style × call site), > 0 by construction. */
  readonly gain: number;
  /** Work in flight — an engine may react beyond the host's breathing. */
  readonly active: boolean;
  /** OKLCH hue override (a persona's); omitted, the palette / `--app-h`. */
  readonly hue?: number | undefined;
  /** For `dither` slots: the trame resolved for this host (style or user). */
  readonly pattern?: EffectPattern | undefined;
  readonly params: EffectParams;
}
