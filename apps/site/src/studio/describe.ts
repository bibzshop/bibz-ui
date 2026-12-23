/**
 * Words for the studio: every theme value said in plain language, the curve of
 * an easing as points, and the difference between two themes as a change log.
 */
import {
  ANIMATIONS,
  type AnimationChoice,
  type AnimationSpec,
  BACKDROPS,
  type Easing,
  MATERIALS,
  parseAnimation,
  REVEALS,
  SHADOW_KINDS,
  springEasing,
  TARGETS,
  TEXTURES,
} from "@/registry/core/lib/engine";
import { FONTS, type FontChoice } from "@/registry/core/lib/fonts";
import {
  EFFECT_STYLES,
  resolveThemeEffect,
  resolveThemeNerves,
  resolveThemeRender,
  type Theme,
} from "@/registry/core/lib/theme";
import { PALETTES } from "@/registry/core/lib/theme-options";
import { nervesOf, renderChoice, renderOf, skinName } from "./axis-ops";
import { schemeOf } from "./schemes";

export const paletteName = (id: string) => PALETTES.find((p) => p.id === id)?.name ?? id;
export const materialName = (id: string) =>
  id === "auto" ? "As styled" : (MATERIALS.find((m) => m.id === id)?.name ?? id);
export const revealName = (id: string) =>
  id === "auto" ? "Material's own" : (REVEALS.find((r) => r.id === id)?.name ?? id);
export const backdropName = (id: string) => BACKDROPS.find((b) => b.id === id)?.name ?? id;
export const fontName = (choice: FontChoice | string) =>
  choice === "style" ? "Style's face" : (FONTS.find((f) => f.id === choice)?.name ?? choice);
export const effectName = (id: string) =>
  EFFECT_STYLES.find((e) => e.id === id)?.name ?? id.charAt(0).toUpperCase() + id.slice(1);

/** A theme in one line: its style, how it answers, what it is drawn with, its colours. */
export function themeWords(theme: Theme): string {
  const drawn = theme.texture > 0 ? resolveThemeRender(theme) : "plain";
  return [
    skinName(theme.skin),
    nervesOf(resolveThemeNerves(theme))?.name,
    drawn === "plain" ? undefined : renderOf(drawn)?.name,
    schemeOf(theme.tweaks.colors, theme.tweaks.dark)?.name ??
      (theme.tweaks.colors || theme.tweaks.dark ? "exact colours" : paletteName(theme.palette)),
  ]
    .filter((word) => word !== undefined)
    .join(" · ");
}

export function animationName(choice: AnimationChoice): string {
  if (choice === "auto") return "As styled";
  if (typeof choice === "string") return ANIMATIONS.find((a) => a.id === choice)?.name ?? choice;
  return choice.name;
}

/** The spec behind a choice, or `null` for `auto` (the style's own motion roles). */
export const specOf = (choice: AnimationChoice): AnimationSpec | null =>
  choice === "auto" ? null : parseAnimation(choice);

/** Each part that has a finish, in words: "blocks paper 40%, data dots 60%". */
export function finishWords(theme: Theme): string {
  const on = TARGETS.filter((t) => theme.atmosphere.targets[t.id].texture !== "none").map((t) => {
    const f = theme.atmosphere.targets[t.id];
    const name = TEXTURES.find((x) => x.id === f.texture)?.name ?? f.texture;
    return `${t.name.toLowerCase()} ${name.toLowerCase()} ${Math.round(f.amount * 100)}%`;
  });
  return on.length ? on.join(", ") : "all plain";
}

/* ── motion in words ─────────────────────────────────────────────────────── */

const pct = (n: number) => `${Math.round(n * 100)}%`;

export function describeEasing(easing: Easing): { title: string; body: string } {
  if (easing.type === "spring") {
    const b = easing.bounce;
    return {
      title: `Spring, bounce ${pct(b)}`,
      body:
        b < 0.08
          ? "A physical spring with no overshoot: quick, then settles softly."
          : b < 0.3
            ? "A physical spring: overshoots a little past rest, then settles."
            : "A loose spring: overshoots clearly and wobbles before it settles.",
    };
  }
  if (easing.type === "steps")
    return {
      title: `${easing.count} steps`,
      body: `No in-between: the movement jumps in ${easing.count} frames, like stop-motion or an old screen.`,
    };
  const [x1, y1, , y2] = easing.value;
  const overshoot = y1 > 1 || y2 > 1;
  return {
    title: `Curve (${easing.value.join(", ")})`,
    body: overshoot
      ? "Goes past rest and snaps back: a thrown, punchy arrival."
      : x1 < 0.25 && y1 > 0.8
        ? "Starts fast and lands slowly: most of the distance is covered at once."
        : "Eases in and out evenly: a smooth, unhurried move.",
  };
}

function cubic(a: number, b: number, t: number) {
  const u = 1 - t;
  return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
}

/** The easing sampled as `[time, progress]` points, time and progress 0-1 (progress may overshoot). */
export function sampleEasing(easing: Easing, count = 60): [number, number][] {
  if (easing.type === "spring") {
    const values = springEasing(easing.bounce)
      .slice(7, -1)
      .split(",")
      .map((v) => Number(v.trim()));
    return values.map((v, i) => [i / (values.length - 1), v]);
  }
  if (easing.type === "steps") {
    const n = Math.max(1, Math.round(easing.count));
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      out.push([i / n, i / n], [(i + 1) / n, i / n]);
    }
    out.push([1, 1]);
    return out;
  }
  const [x1, y1, x2, y2] = easing.value;
  const out: [number, number][] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    out.push([cubic(x1, x2, t), cubic(y1, y2, t)]);
  }
  return out;
}

/* ── change log ──────────────────────────────────────────────────────────── */

export interface Change {
  /** Stable key, so successive slider moves on one control merge into one entry. */
  readonly key: string;
  readonly layer: string;
  readonly text: string;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** What changed from `a` to `b`, in words. */
export function diffThemes(a: Theme, b: Theme): Change[] {
  const out: Change[] = [];
  const add = (key: string, layer: string, text: string) => out.push({ key, layer, text });
  if (a.name !== b.name) add("name", "Look", `Renamed to "${b.name}"`);
  if (a.skin !== b.skin) add("skin", "Style", `${skinName(a.skin)} → ${skinName(b.skin)}`);
  if (a.mode !== b.mode) add("mode", "Colour", `Mode ${a.mode} → ${b.mode}`);
  if (a.palette !== b.palette)
    add("palette", "Colour", `Palette ${paletteName(a.palette)} → ${paletteName(b.palette)}`);
  else if (b.palette === "custom" && (a.hue !== b.hue || a.chroma !== b.chroma))
    add("hue", "Colour", `Custom colour ${b.hue}°, chroma ${b.chroma.toFixed(2)}`);
  if (a.nerves !== b.nerves)
    add(
      "nerves",
      "Behaviour",
      b.nerves === "auto" ? "Behaviour back to the style's" : `Behaviour ${nervesOf(b.nerves)?.name}`,
    );
  // `dot` and `dither` were effects: moving one from an axis to the other changes nothing on screen.
  if (renderChoice(a) !== renderChoice(b)) {
    const to = renderChoice(b);
    add("render", "Render", to === "auto" ? "Render back to the style's" : `Render ${renderOf(to)?.name}`);
  }
  if (a.effect !== b.effect)
    add("effect", "Render", `Effect ${effectName(resolveThemeEffect(a))} → ${effectName(resolveThemeEffect(b))}`);
  if (a.texture !== b.texture) add("texture", "Render", `Strength ${b.texture.toFixed(2)}×`);
  if (a.motion !== b.motion) add("reduced", "Motion", b.motion === "reduced" ? "Reduced motion on" : "Full motion");
  if (!same(a.animation, b.animation)) {
    const edited = typeof a.animation === "object" && typeof b.animation === "object";
    add(
      typeof b.animation === "object" ? "animation-spec" : "animation",
      "Motion",
      edited ? `Edited ${animationName(b.animation)}` : `${animationName(a.animation)} → ${animationName(b.animation)}`,
    );
  }
  if (a.material.id !== b.material.id)
    add("material", "Material", `${materialName(a.material.id)} → ${materialName(b.material.id)}`);
  else if (!same(a.material.params, b.material.params)) add("material-params", "Material", "Material settings tuned");
  if (a.material.reveal !== b.material.reveal)
    add("reveal", "Material", `Reveal ${revealName(a.material.reveal)} → ${revealName(b.material.reveal)}`);
  if (a.atmosphere.backdrop !== b.atmosphere.backdrop)
    add(
      "backdrop",
      "Atmosphere",
      `Backdrop ${backdropName(a.atmosphere.backdrop)} → ${backdropName(b.atmosphere.backdrop)}`,
    );
  if (!same(a.atmosphere.targets, b.atmosphere.targets)) add("finish", "Atmosphere", `Finishes: ${finishWords(b)}`);
  if (a.atmosphere.vignette !== b.atmosphere.vignette || a.atmosphere.glow !== b.atmosphere.glow)
    add("screen", "Atmosphere", `Vignette ${b.atmosphere.vignette.toFixed(2)}, glow ${b.atmosphere.glow.toFixed(2)}`);
  if (!same(a.atmosphere.colors, b.atmosphere.colors)) add("backdrop-colors", "Atmosphere", "Backdrop colours changed");
  if (a.tweaks.radius !== b.tweaks.radius)
    add(
      "radius",
      "Style",
      b.tweaks.radius === undefined ? "Radius back to the style's" : `Radius ${b.tweaks.radius}px`,
    );
  if (a.tweaks.shadow !== b.tweaks.shadow)
    add("shadow", "Style", `Shadow ${SHADOW_KINDS.find((s) => s.id === (b.tweaks.shadow ?? "style"))?.name}`);
  if (!same(a.tweaks.colors, b.tweaks.colors) || !same(a.tweaks.dark, b.tweaks.dark)) {
    const scheme = schemeOf(b.tweaks.colors, b.tweaks.dark);
    add(
      "tweak-colors",
      "Colour",
      scheme
        ? `${scheme.name} scheme from ${b.tweaks.colors?.accent?.toUpperCase()}`
        : b.tweaks.colors || b.tweaks.dark
          ? "Exact colours changed"
          : "Back to the style's colours",
    );
  }
  if (!same(a.icons, b.icons)) add("icons", "Type", `Icons ${b.icons.set}, ${b.icons.stroke}`);
  if (!same(a.fonts, b.fonts))
    add("fonts", "Type", `Faces: ${fontName(b.fonts.display)} / ${fontName(b.fonts.body)} / ${fontName(b.fonts.code)}`);
  return out;
}
