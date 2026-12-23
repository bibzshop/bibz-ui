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

/** The three inks an effect is drawn with, as `el` wears them. */
export interface FxInks {
  /** The page behind. */
  readonly paper: Rgba;
  readonly ink: Rgba;
  /** The far end: what the ink warms or darkens towards. */
  readonly text: Rgba;
  /** The page is darker than the ink: more ink is more light. */
  readonly dark: boolean;
}

const luminance = (c: Rgba) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

/**
 * An explicit `hue`, else the style's own ink (`--fx-ink`), else the app's hue
 * (`--app-h`), else the accent — always at a lightness that reads on the page.
 */
export function readFxInks(el: Element, hue?: number): FxInks {
  const style = getComputedStyle(el);
  const paper = readColor(style, "--background", [0.05, 0.05, 0.06, 1]);
  const text = readColor(style, "--foreground", [0.95, 0.95, 0.96, 1]);
  const dark = luminance(paper) < luminance(text);
  const own = style.getPropertyValue("--fx-ink").trim();
  const appHue = hue ?? Number.parseFloat(style.getPropertyValue("--app-h"));
  let ink = hue === undefined && own && own !== "auto" ? parseCssColor(own) : null;
  // The lightness and chroma of the app accents: the effect and the flat accents around it are one colour.
  if (!ink && Number.isFinite(appHue)) ink = parseCssColor(`oklch(${dark ? "0.78 0.15" : "0.56 0.16"} ${appHue})`);
  return { paper, ink: ink ?? readColor(style, "--primary", FALLBACK.accent), text, dark };
}

export const mixInk = (a: Rgba, b: Rgba, k: number): Rgba => mixRgba(a, b, k);

/** sRGB to OKLab, for a shader that mixes colours there (`fromLab`). */
export function toOklab(c: Rgba): readonly [number, number, number] {
  const f = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [f(c[0]), f(c[1]), f(c[2])];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** The colours of a painted field: a neutral accent leaves the lead to the first chart colour. */
export interface FxPalette extends FxInks {
  readonly lead: Rgba;
  /** The lead in full light. */
  readonly light: Rgba;
  readonly second: Rgba;
  readonly third: Rgba;
}

const WHITE: Rgba = [1, 1, 1, 1];

/** How far a colour is from grey, 0…0.3. */
const chroma = (c: Rgba) => {
  const [, a, b] = toOklab(c);
  return Math.hypot(a, b);
};

export function readFxPalette(el: Element, hue?: number): FxPalette {
  const inks = readFxInks(el, hue);
  const style = getComputedStyle(el);
  const charts = [1, 2, 3, 4, 5].map((n) => readColor(style, `--chart-${n}`, inks.ink));
  const lead = chroma(inks.ink) > 0.05 ? inks.ink : (charts[0] ?? inks.ink);
  // Two greys next to a colour look like dirt: the others are taken among those that have one.
  const others = charts.slice(1).filter((c) => chroma(c) > 0.05);
  const light = mixRgba(lead, WHITE, inks.dark ? 0.3 : 0.6);
  return { ...inks, lead, light, second: others[0] ?? light, third: others[1] ?? mixRgba(lead, inks.paper, 0.5) };
}

/** What `el` makes of a CSS colour, a bare `var(--token)` included. */
export function resolveColor(el: Element, value: string): Rgba | null {
  const name = /^var\(\s*(--[\w-]+)/.exec(value.trim())?.[1];
  return parseCssColor(name ? getComputedStyle(el).getPropertyValue(name) : value);
}
