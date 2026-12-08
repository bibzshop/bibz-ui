/**
 * The theme's colours and intensities, read from its CSS variables (no colour
 * is hard-coded): `getComputedStyle` on the element, re-read when the theme
 * changes. Copied from Maestro (`effects/colors.ts`); colours are resolved by
 * painting one pixel on a canvas instead of with culori, so any CSS colour the
 * browser parses (oklch, color-mix…) works with no dependency.
 */
import { clamp01 } from "./core";
import { ditherTokens } from "./tokens";

/** sRGB 0…1, alpha 0…1. */
export type Rgba = readonly [number, number, number, number];

export interface EffectColors {
  ink: Rgba;
  accent: Rgba;
  hot: Rgba;
  muted: Rgba;
  /** The user's Texture dial (`--texture-gain`, 0–2.2). */
  dither: number;
  /** The style's glow (`--fx-glow`, 0–1). */
  glow: number;
}

const FALLBACK: EffectColors = {
  ink: ditherTokens.fallbackInk,
  accent: ditherTokens.fallbackAccent,
  hot: ditherTokens.fallbackHot,
  muted: ditherTokens.fallbackMuted,
  dither: ditherTokens.fallbackDither,
  glow: ditherTokens.fallbackGlow,
};

let probe: CanvasRenderingContext2D | null | undefined;

/**
 * Any CSS colour to sRGB, by painting it on a 1×1 canvas and reading the pixel
 * back. The two sentinels catch a value `fillStyle` silently ignores. `null`
 * for an unparseable value, or where canvas is unavailable.
 */
export function parseCssColor(value: string): Rgba | null {
  const text = value.trim();
  if (!text || typeof document === "undefined") return null;
  if (probe === undefined) {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    probe = canvas.getContext("2d", { willReadFrequently: true });
  }
  if (!probe) return null;
  probe.fillStyle = "#000000";
  probe.fillStyle = text;
  const first = probe.fillStyle;
  probe.fillStyle = "#ffffff";
  probe.fillStyle = text;
  if (first !== probe.fillStyle) return null;
  probe.clearRect(0, 0, 1, 1);
  probe.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 255] = probe.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255, a / 255];
}

function readColor(style: CSSStyleDeclaration, name: string, fb: Rgba): Rgba {
  return parseCssColor(style.getPropertyValue(name)) ?? fb;
}

function readNumber(style: CSSStyleDeclaration, name: string, fb: number, max = 1): number {
  const n = Number.parseFloat(style.getPropertyValue(name));
  return Number.isFinite(n) ? Math.min(Math.max(n, 0), max) : fb;
}

const mixRgba = (a: Rgba, b: Rgba, k: number): Rgba => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
  a[3],
];

/** The current colours as seen from `el` (custom properties inherit). */
export function readEffectColors(el: Element): EffectColors {
  const win = el.ownerDocument.defaultView;
  if (!win) return FALLBACK;
  const style = win.getComputedStyle(el);
  const v = ditherTokens.vars;
  const accent = readColor(style, v.accent, FALLBACK.accent);
  const ink = style.getPropertyValue(v.ink).trim();
  const hot = readColor(style, v.hot, FALLBACK.hot);
  return {
    ink: ink && ink !== "auto" ? (parseCssColor(ink) ?? accent) : accent,
    accent,
    hot: mixRgba(accent, hot, ditherTokens.hotMix),
    muted: readColor(style, v.muted, FALLBACK.muted),
    dither: readNumber(style, v.dither, FALLBACK.dither, 2.2),
    glow: readNumber(style, v.glow, FALLBACK.glow),
  };
}

export function rgbaToCss(c: Rgba, alpha = 1): string {
  const r = Math.round(c[0] * 255);
  const g = Math.round(c[1] * 255);
  const b = Math.round(c[2] * 255);
  return `rgb(${r} ${g} ${b} / ${clamp01(c[3] * alpha)})`;
}

/** The colour of level `f` (0…1): deep → ink → hot (the shader's formula). */
export function levelColor(ink: Rgba, hot: Rgba, f: number): Rgba {
  const k = ditherTokens.deepFactor;
  const out: number[] = [];
  for (let i = 0; i < 3; i++) {
    const base = ink[i] ?? 0;
    const deep = base * k;
    const h = hot[i] ?? 0;
    out.push(f <= 0.5 ? deep + (base - deep) * f * 2 : base + (h - base) * (f - 0.5) * 2);
  }
  const { alphaBase, alphaRange } = ditherTokens;
  return [out[0] ?? 0, out[1] ?? 0, out[2] ?? 0, alphaBase + alphaRange * f];
}
