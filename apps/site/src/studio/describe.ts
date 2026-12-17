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
  type Pose,
  parseAnimation,
  REVEALS,
  resolveMaterial,
  resolveReveal,
  SHADOW_KINDS,
  springEasing,
  TARGETS,
  TEXTURES,
  type Wipe,
} from "@/registry/core/lib/engine";
import { FONTS, type FontChoice } from "@/registry/core/lib/fonts";
import { EFFECT_STYLES, resolveThemeEffect, type Theme } from "@/registry/core/lib/theme";
import { PALETTES, SKINS } from "@/registry/core/lib/theme-options";
import { schemeOf } from "./schemes";

export const skinName = (id: string) => SKINS.find((s) => s.id === id)?.name ?? id;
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

const px = (n: number) => `${Math.round(n * 10) / 10}px`;
const deg = (n: number) => `${Math.round(n * 10) / 10}°`;
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** What a pose does on the way to rest, one short clause per property that moves. */
export function describePose(pose: Pose, what: "enter" | "overlay"): string[] {
  const out: string[] = [];
  const opacity = pose.opacity ?? 0;
  if (opacity < 1) out.push(opacity === 0 ? "fades in from invisible" : `fades in from ${pct(opacity)} opacity`);
  const d = pose.distance ?? 0;
  if (d !== 0)
    out.push(
      what === "overlay"
        ? `travels ${px(Math.abs(d))} out of its trigger`
        : `rises ${px(Math.abs(d))} into place${d < 0 ? " (from above)" : ""}`,
    );
  const s = pose.scale ?? 1;
  if (s !== 1) out.push(s < 1 ? `grows from ${pct(s)} of its size` : `shrinks down from ${pct(s)}`);
  if (pose.rotate) out.push(`turns ${deg(pose.rotate)} back to straight`);
  if (pose.rotateX) out.push(`folds down from ${deg(Math.abs(pose.rotateX))} (tilted on its top edge)`);
  if (pose.skew) out.push(`straightens from a ${deg(pose.skew)} slant`);
  if (pose.blur) out.push(`comes into focus from a ${px(pose.blur)} blur`);
  if (out.length === 0) out.push("appears at once, with no movement of its own");
  return out;
}

export const WIPE_WORDS: Record<Wipe, string> = {
  none: "No clip: the whole element is visible as it moves.",
  left: "Clipped from the left edge, uncovered like a line being typed.",
  top: "Clipped from the top, uncovered downwards.",
  letterbox: "Two bars open from the middle, like a cinema letterbox.",
  iris: "A circle opens from the trigger, like a camera iris.",
};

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

/* ── layer summaries ─────────────────────────────────────────────────────── */

export function materialSummary(theme: Theme): string {
  const resolved = resolveMaterial(theme.material);
  const name = MATERIALS.find((m) => m.id === resolved)?.name ?? resolved;
  return theme.material.id === "auto" ? `As styled (${name})` : name;
}

export function revealSummary(theme: Theme): string {
  const r = resolveReveal(theme.material);
  return REVEALS.find((x) => x.id === r)?.name ?? r;
}

export function atmosphereSummary(theme: Theme): string {
  const backdrop = backdropName(theme.atmosphere.backdrop);
  const finishes = TARGETS.filter((t) => theme.atmosphere.targets[t.id].texture !== "none").length;
  return finishes ? `${backdrop} + ${finishes} finish${finishes > 1 ? "es" : ""}` : backdrop;
}

export function colorSummary(theme: Theme): string {
  const scheme = schemeOf(theme.tweaks.colors, theme.tweaks.dark);
  const palette = scheme
    ? `${scheme.name} · ${theme.tweaks.colors?.accent?.toUpperCase()}`
    : theme.palette === "custom"
      ? `Custom ${theme.hue}°`
      : paletteName(theme.palette);
  const mode = theme.mode === "system" ? "system mode" : theme.mode;
  return `${palette} · ${mode}`;
}

export function typeSummary(theme: Theme): string {
  const display = theme.fonts.display === "style" ? null : fontName(theme.fonts.display);
  const body = theme.fonts.body === "style" ? null : fontName(theme.fonts.body);
  const faces = display || body ? [display, body].filter(Boolean).join(" / ") : "Style's faces";
  return `${faces} · ${theme.icons.set}`;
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
  if (a.effect !== b.effect)
    add("effect", "Atmosphere", `Effect ${effectName(resolveThemeEffect(a))} → ${effectName(resolveThemeEffect(b))}`);
  if (a.texture !== b.texture) add("texture", "Atmosphere", `Effect level ${b.texture.toFixed(2)}×`);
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
