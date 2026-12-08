import type { EffectPattern } from "@/registry/core/lib/roles";
import type { AsciiParams, DitherParams } from "./types";

/**
 * How much ink a trame lays down per cell, relative to a solid `block` cell —
 * what keeps a slot equally present whichever trame the style (or the user)
 * picked. A recipe's opacities are tuned for ITS `mode`; drawn in another
 * trame they are scaled by `coverage[native] / coverage[pattern]`.
 *
 *   block  every cell painted, ground to accent: the reference.
 *   dot    the disc mask keeps about a third of each cell (see `DitherCanvas`),
 *          but its darkest stop is the page itself, so in practice a dot field
 *          reads about half as loud as squares: squares get half its budget
 *          (a third, the call sites' "3× the block figures", left the squares
 *          of a block style almost invisible on a light ground).
 *   led    accent only, on a transparent canvas, lit dots at most ~40% of the
 *          pitch and the unlit ones barely there: it needs a little more than
 *          a dot field to read as a panel rather than as dust.
 *   ascii  a glyph inks a fifth of its cell at best, and the low end of the
 *          ramp is a space: glyphs need the most opacity of all.
 */
export const PATTERN_COVERAGE: Record<EffectPattern, number> = {
  block: 1,
  dot: 1 / 2,
  led: 0.4,
  ascii: 1 / 4,
};

/** What a `dither` slot actually mounts once its trame is known. */
export interface PatternRecipe {
  /** `ascii` routes to the glyph engine; every other trame is `DitherCanvas`. */
  readonly engine: "dither" | "ascii";
  readonly pattern: EffectPattern;
  /** For `dot` / `block` / `led`: the canvas recipe, `mode` set to the trame. */
  readonly dither: DitherParams;
  /** For `ascii`: the glyph recipe derived from the same slot. */
  readonly ascii: AsciiParams;
  /** Multiplier on the slot's opacity budget (see `PATTERN_COVERAGE`). */
  readonly ink: number;
}

/** `ascii` minus its `undefined` fields, so a spread keeps the derived value. */
function defined(ascii: AsciiParams | undefined): AsciiParams {
  if (!ascii) return {};
  return Object.fromEntries(Object.entries(ascii).filter(([, v]) => v !== undefined));
}

const nativeOf = (dither: DitherParams): EffectPattern => dither.mode ?? "block";

/**
 * A slot's recipe (tuned for its own `mode`) redrawn in `pattern`.
 *
 * The cell is the one thing that cannot carry over: a 3px dot is a screen, a
 * 3px LED is noise and a 3px glyph is illegible. So `dot` keeps the recipe's
 * cell (never under 4px — a disc needs that to read round), `block` keeps it verbatim, `led` widens it by three quarters
 * (6px minimum — a round LED needs that, and a panel has a visible pitch) and `ascii` by 2.5 (9px minimum
 * — the smallest a monospace ramp stays a ramp). Everything else — levels,
 * strength, wave, fps, the artwork `src` — rides along unchanged, so a film
 * backdrop is the same film in every trame.
 *
 * Under the recipe's own trame the result is the recipe itself and `ink` is 1:
 * the Myne look, drawn in the trames its call sites were tuned in, is exactly
 * what they painted before trames existed.
 */
export function patternRecipe(pattern: EffectPattern, dither: DitherParams, ascii?: AsciiParams): PatternRecipe {
  const native = nativeOf(dither);
  const ink = PATTERN_COVERAGE[native] / PATTERN_COVERAGE[pattern];
  const cell = dither.cellSize ?? 3;
  if (pattern === native) return { engine: "dither", pattern, dither, ascii: ascii ?? {}, ink: 1 };

  switch (pattern) {
    case "dot":
      return {
        engine: "dither",
        pattern,
        dither: { ...dither, mode: "dot", cellSize: Math.max(4, cell) },
        ascii: ascii ?? {},
        ink,
      };
    case "block":
      return {
        engine: "dither",
        pattern,
        dither: { ...dither, mode: "block" },
        ascii: ascii ?? {},
        ink,
      };
    case "led":
      return {
        engine: "dither",
        pattern,
        dither: {
          ...dither,
          mode: "led",
          cellSize: Math.max(6, Math.round(cell * 1.75)),
        },
        ascii: ascii ?? {},
        ink,
      };
    case "ascii":
      return {
        engine: "ascii",
        pattern,
        dither,
        ascii: {
          cellSize: Math.max(9, Math.round(cell * 2.5)),
          fps: dither.fps,
          src: dither.src,
          wave: dither.wave,
          ...defined(ascii),
        },
        ink,
      };
  }
}

/** A slot opacity, scaled for the trame and capped at fully opaque. */
export const inked = (opacity: number, ink: number): number => Math.min(1, opacity * ink);
