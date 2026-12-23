/**
 * The procedural engine: four configs that compile to CSS custom properties
 * and `data-*` attributes, applied by `applyTheme` like everything else.
 *
 *   animation   how things move (a preset id or an `AnimationSpec` JSON)
 *   material    what surfaces are made of, and how overlays materialise
 *   atmosphere  backdrop + textures, and how much of them each target takes
 *   tweaks      radius, shadow and colours over the style
 *
 * `engineOutput` is pure (no DOM): the export (`themeToCss`) and the runtime
 * use the same result. Components need nothing but the contract: a
 * `surface-<level>` utility on every surface, `animate-in`/`animate-out` with
 * `data-state` on overlays, `animate-enter` on content that arrives.
 */
import { type AnimationId, type AnimationSpec, animationKind, animationVars, parseAnimation } from "./animation";
import { type Atmosphere, atmosphereOutput } from "./atmosphere";
import { type MaterialId, type MaterialParams, materialDef, materialVars, REVEALS, type RevealId } from "./material";
import { type Tweaks, tweakVars } from "./tweaks";

export * from "./animation";
export * from "./atmosphere";
export * from "./material";
export * from "./nerves";
export * from "./render";
export * from "./seed";
export * from "./tweaks";

export type AnimationChoice = "auto" | AnimationId | AnimationSpec;

export interface MaterialChoice {
  readonly id: "auto" | MaterialId;
  readonly params: MaterialParams;
  /** `auto` = the material's own reveal. */
  readonly reveal: "auto" | RevealId;
}

export interface EngineConfig {
  readonly animation: AnimationChoice;
  readonly material: MaterialChoice;
  readonly atmosphere: Atmosphere;
  readonly tweaks: Tweaks;
  /** The effect level (the theme's `texture`), 0-2.2. */
  readonly texture: number;
}

export interface EngineOutput {
  readonly vars: Record<string, string>;
  readonly attrs: Record<string, string | null>;
}

export const resolveMaterial = (m: MaterialChoice): MaterialId => (m.id === "auto" ? "solid" : m.id) as MaterialId;

export const resolveReveal = (m: MaterialChoice): RevealId =>
  m.reveal !== "auto" && REVEALS.some((r) => r.id === m.reveal) ? m.reveal : materialDef(resolveMaterial(m)).reveal;

/** Every attribute the engine may write, so a re-apply can clear the stale ones. */
export const ENGINE_ATTRS = [
  "data-nerves",
  "data-render",
  "data-animation",
  "data-animation-kind",
  "data-material",
  "data-mat-fill",
  "data-reveal",
  "data-backdrop",
  "data-shade",
  "data-atmosphere",
] as const;

const shade = (p: number) => `color-mix(in oklab, var(--shade) ${p}%, transparent)`;
const SURFACES = ["raised", "overlay", "floating"] as const;
/** Material values that only feed the roles above, never read directly. */
const ROLE_ONLY = /^--mat-(sheen|rim$|shadow)/;

export function engineOutput(config: EngineConfig, dark: boolean): EngineOutput {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string | null> = Object.fromEntries(ENGINE_ATTRS.map((a) => [a, null]));

  if (config.animation !== "auto") {
    const spec = parseAnimation(config.animation);
    Object.assign(vars, animationVars(spec));
    attrs["data-animation"] = spec.id;
    attrs["data-animation-kind"] = animationKind(spec);
  }

  const material = resolveMaterial(config.material);
  const compiled = materialVars(material, config.material.params, config.texture);
  // A material may give a value its own dark-mode take, `--mat-<name>-dark`.
  const mv = Object.fromEntries(
    Object.entries(compiled)
      .filter(([k]) => !k.endsWith("-dark"))
      .map(([k, v]) => [k, (dark && compiled[`${k}-dark`]) || v]),
  );
  if (material !== "solid") attrs["data-material"] = material;
  const reveal = resolveReveal(config.material);
  if (reveal !== "none") attrs["data-reveal"] = reveal;
  if (mv["--mat-fill"]) attrs["data-mat-fill"] = "";

  const atmosphere = atmosphereOutput(config.atmosphere, Math.min(1.5, config.texture));
  Object.assign(vars, atmosphere.vars);
  Object.assign(attrs, atmosphere.attrs);

  // Surface roles: the material's sheen under the atmosphere's block textures.
  const sheen = [vars["--atmosphere-surface"], mv["--mat-sheen"]].filter(Boolean).join(", ");
  for (const level of SURFACES) {
    if (sheen) vars[`--surface-${level}-sheen`] = sheen;
    if (mv["--mat-backdrop"]) vars[`--surface-${level}-backdrop`] = mv["--mat-backdrop"];
  }
  if (mv["--mat-backdrop"]) vars["--rail-backdrop"] = mv["--mat-backdrop"];
  if (mv["--mat-rim"]) {
    vars["--surface-raised-shadow"] = `${mv["--mat-rim"]}, 0 1px 2px 0 ${shade(8)}, 0 10px 28px -12px ${shade(28)}`;
    vars["--surface-overlay-shadow"] = `${mv["--mat-rim"]}, 0 2px 6px 0 ${shade(10)}, 0 18px 44px -12px ${shade(38)}`;
    vars["--surface-floating-shadow"] = `${mv["--mat-rim"]}, 0 4px 10px 0 ${shade(12)}, 0 32px 72px -18px ${shade(48)}`;
  }
  if (mv["--mat-shadow"])
    for (const level of SURFACES) vars[`--surface-${level}-shadow`] = mv[`--mat-shadow-${level}`] ?? mv["--mat-shadow"];
  if (mv["--mat-shadow-control"]) vars["--control-shadow"] = mv["--mat-shadow-control"];
  // Everything else a material compiles is read by engine.css as is.
  for (const [key, value] of Object.entries(mv)) if (!ROLE_ONLY.test(key)) vars[key] = value;

  // Tweaks last: an explicit shadow or colour wins over the material's.
  Object.assign(vars, tweakVars(config.tweaks, dark));
  return { vars, attrs };
}

export { type EngineRuntime, mountEngine } from "./runtime";
