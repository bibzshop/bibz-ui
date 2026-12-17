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
  "data-animation",
  "data-animation-kind",
  "data-material",
  "data-mat-fill",
  "data-reveal",
  "data-backdrop",
  "data-shade",
  "data-atmosphere",
] as const;

const SURFACES = ["raised", "overlay", "floating"] as const;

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
  const mv = materialVars(material, config.material.params, config.texture);
  if (material !== "solid") attrs["data-material"] = material;
  const reveal = resolveReveal(config.material);
  if (reveal !== "none") attrs["data-reveal"] = reveal;
  if (mv["--mat-fill"]) attrs["data-mat-fill"] = "";

  const atmosphere = atmosphereOutput(config.atmosphere, Math.min(1.5, config.texture));
  Object.assign(vars, atmosphere.vars);
  Object.assign(attrs, atmosphere.attrs);

  // Surface roles: the material's sheen under the atmosphere's block textures.
  const matSheen = (dark && mv["--mat-sheen-dark"]) || mv["--mat-sheen"];
  const sheen = [vars["--atmosphere-surface"], matSheen].filter(Boolean).join(", ");
  for (const level of SURFACES) {
    if (sheen) vars[`--surface-${level}-sheen`] = sheen;
    if (mv["--mat-backdrop"]) vars[`--surface-${level}-backdrop`] = mv["--mat-backdrop"];
  }
  if (mv["--mat-backdrop"]) vars["--rail-backdrop"] = mv["--mat-backdrop"];
  if (mv["--mat-rim"] && material !== "pixel") {
    vars["--surface-raised-shadow"] = `${mv["--mat-rim"]}, 0 8px 24px -12px oklch(0 0 0 / 0.25)`;
    vars["--surface-overlay-shadow"] = `${mv["--mat-rim"]}, 0 14px 40px -10px oklch(0 0 0 / 0.35)`;
    vars["--surface-floating-shadow"] = `${mv["--mat-rim"]}, 0 24px 60px -12px oklch(0 0 0 / 0.45)`;
  }
  if (mv["--mat-shadow"]) for (const level of SURFACES) vars[`--surface-${level}-shadow`] = mv["--mat-shadow"];
  if (mv["--mat-shadow-control"]) vars["--control-shadow"] = mv["--mat-shadow-control"];
  for (const key of [
    "--mat-fill",
    "--mat-fill-overlay",
    "--mat-fill-floating",
    "--mat-backdrop",
    "--mat-backdrop-live",
    "--mat-rim-control",
    "--mat-inset",
    "--mat-text-shadow",
    "--mat-offset",
    "--mat-cell",
  ])
    if (mv[key]) vars[key] = mv[key];

  // Tweaks last: an explicit shadow or colour wins over the material's.
  Object.assign(vars, tweakVars(config.tweaks, dark));
  return { vars, attrs };
}

export { type EngineRuntime, mountEngine } from "./runtime";
