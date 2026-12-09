import {
  EFFECT_ENGINES,
  EFFECT_PATTERNS,
  type EffectEngine,
  type EffectPattern,
  type EffectSlot,
} from "@/registry/core/lib/roles";
import { EFFECT_SLOT_SPECS } from "./slots";

/** Replaced by the bundler; typed here so the file compiles without Node types. */
declare const process: { env: { NODE_ENV?: string } };

/** The one method of `CSSStyleDeclaration` resolution needs — easy to fake. */
export interface StyleSource {
  getPropertyValue(property: string): string;
}

export interface ResolvedEffect {
  readonly engine: EffectEngine;
  /** User × style × call site, never negative. */
  readonly gain: number;
  /**
   * The trame a `dither` engine draws in: the user's override
   * (`--fx-pattern-user`, from `data-pattern`) else the style's
   * `--fx-pattern`, else Myne's `dot`. Resolved for every engine so the lab
   * can show it; only `dither` reads it.
   */
  readonly pattern: EffectPattern;
}

export interface ResolveOptions {
  /** Forces an engine regardless of the style — the exception, not the rule. */
  readonly engine?: EffectEngine | undefined;
  /** The call site's own multiplier. */
  readonly gain?: number | undefined;
  /** Forces a trame regardless of user and style (a preview tile). */
  readonly pattern?: EffectPattern | undefined;
}

/** Myne's trame — what a `dither` slot draws when nothing says otherwise. */
export const DEFAULT_PATTERN: EffectPattern = "dot";

const ENGINE_SET = new Set<string>(EFFECT_ENGINES);

const isEngine = (value: string): value is EffectEngine => ENGINE_SET.has(value);

const PATTERN_SET = new Set<string>(EFFECT_PATTERNS);

const isPattern = (value: string): value is EffectPattern => PATTERN_SET.has(value);

/**
 * The trame, from a computed style: user override, then style, then Myne. An
 * unknown ident is skipped (warned in dev) rather than rendering nothing — a
 * typo'd trame still deserves a texture, unlike a typo'd engine.
 */
export function resolvePattern(styles: StyleSource, forced?: EffectPattern): EffectPattern {
  if (forced) return forced;
  for (const property of ["--fx-pattern-user", "--fx-pattern"] as const) {
    const declared = styles.getPropertyValue(property).trim();
    if (!declared) continue;
    if (isPattern(declared)) return declared;
    if (process.env.NODE_ENV !== "production") console.warn(`[effects] unknown trame "${declared}" in ${property}`);
  }
  return DEFAULT_PATTERN;
}

/** A finite, non-negative number, or `undefined` for empty / garbage. */
function readNumber(styles: StyleSource, property: string): number | undefined {
  const raw = styles.getPropertyValue(property).trim();
  if (!raw) return undefined;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? Math.max(0, n) : undefined;
}

/**
 * Which engine paints `slot`, and how loud, from a computed style.
 *
 * Engine: the call site's override, else `--fx-<slot>`, else the slot's Myne
 * default (the stylesheet not loaded at all — a test, an embed). An ident the
 * registry does not know is a typo in a style, and renders nothing rather than
 * guessing: a missing texture is visible in review, a wrong one is not.
 *
 * Gain: the user's `--texture-gain` (falling back to the legacy
 * `--dither-gain`) × `--fx-<slot>-gain` × the call site's `gain`.
 */
export function resolveEffect(styles: StyleSource, slot: EffectSlot, options: ResolveOptions = {}): ResolvedEffect {
  let engine: EffectEngine;
  if (options.engine) engine = options.engine;
  else {
    const declared = styles.getPropertyValue(`--fx-${slot}`).trim();
    if (!declared) engine = EFFECT_SLOT_SPECS[slot].engine;
    else if (isEngine(declared)) engine = declared;
    else {
      if (process.env.NODE_ENV !== "production") console.warn(`[effects] unknown engine "${declared}" in --fx-${slot}`);
      engine = "none";
    }
  }

  const user = readNumber(styles, "--texture-gain") ?? readNumber(styles, "--dither-gain") ?? 1;
  const style = readNumber(styles, `--fx-${slot}-gain`) ?? 1;
  const local = Math.max(0, options.gain ?? 1);
  return {
    engine,
    gain: user * style * local,
    pattern: resolvePattern(styles, options.pattern),
  };
}

/** Whether a resolved effect mounts anything at all. */
export const isRendered = (effect: ResolvedEffect): boolean => effect.engine !== "none" && effect.gain > 0;
