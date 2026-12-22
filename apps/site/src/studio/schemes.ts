/**
 * Colour schemes from one primary colour. Pure: a hex in, five complete sets
 * of exact colours out (`tweaks.colors` for light, `tweaks.dark` for dark).
 *
 * Each scheme is a small scale per mode, after the way design systems build
 * theirs (Radix Colors' 12 steps, Material 3's tonal surfaces, Tailwind's
 * OKLCH ramps): a page, a surface, a quiet fill, a line, muted text, text, the
 * accent and the label on it, every step with one job. Neutrals carry the
 * primary's hue at low chroma (tinted greys), lightness steps are fixed per
 * scheme so every hue lands at the same weight, and dark mode lowers chroma.
 *
 * Contrast is checked, not hoped for: text clears 7:1 and muted text 4.5:1 on
 * the page, the surface and the fill, the label on the primary 4.5:1. When a
 * step misses, the muted text moves, never the body text.
 *
 * A near-grey primary has no hue to lend: each scheme then takes a neutral
 * family of its own (cool slate, warm stone, pure monochrome, blue-black ink),
 * so the five stay distinct. The primary also drives the accent palette
 * (`custom` at its hue and chroma, `ink` when grey) so charts follow it.
 */
import { hexToOklch, oklchToHex, parseColor } from "@/registry/base/ui/color-picker";
import type { TweakColors } from "@/registry/core/lib/engine";
import { type Theme, withStyle } from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId } from "@/registry/core/lib/theme-options";

export type SchemeId = "neutral" | "tonal" | "soft" | "bold" | "ink";

export interface Scheme {
  readonly id: SchemeId;
  readonly name: string;
  readonly description: string;
  readonly light: TweakColors;
  readonly dark: TweakColors;
}

/** The steps a scheme sets, in the order the studio shows them, and what each is for. */
export const SCALE_STEPS: readonly { key: keyof TweakColors; name: string; use: string }[] = [
  { key: "page", name: "Page", use: "the ground" },
  { key: "surface", name: "Surface", use: "cards, menus, fields" },
  { key: "fill", name: "Fill", use: "wells, secondary, hover" },
  { key: "line", name: "Line", use: "borders, separators" },
  { key: "muted", name: "Muted", use: "secondary text" },
  { key: "text", name: "Text", use: "body and titles" },
  { key: "accent", name: "Accent", use: "primary action, focus" },
  { key: "accentText", name: "On accent", use: "label on the accent" },
];

interface Lch {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** The sRGB hex nearest to an OKLCH colour, chroma reduced until it fits the gamut (hue and lightness kept). */
export function toHex({ l, c, h }: Lch): string {
  let chroma = c;
  for (let i = 0; i < 24; i++) {
    const hex = oklchToHex(l, chroma, h);
    if (chroma < 0.002 || Math.abs(hexToOklch(hex).c - chroma) < 0.004) return hex;
    chroma *= 0.88;
  }
  return oklchToHex(l, 0, h);
}

/* ── contrast (WCAG 2.x) ─────────────────────────────────────────────────── */

const channel = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function luminance(hex: string): number {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => channel(v / 255)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio of two hex colours, 1 to 21. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (x + 0.05) / (y + 0.05);
}

const AA = 4.5;
/** Body text aims at AAA: the scale's softness lives in its grounds and lines, not in the text. */
const AAA = 7;

/** `step` moved towards the far end of its mode (darker in light, lighter in dark) until it clears `min` on every ground. */
export function reach(step: Lch, grounds: readonly string[], min: number, dark: boolean): string {
  let t = step;
  for (let i = 0; i < 50; i++) {
    const hex = toHex(t);
    if (grounds.every((g) => contrast(hex, g) >= min)) return hex;
    t = { ...t, l: clamp(t.l + (dark ? 0.015 : -0.015), 0, 1) };
  }
  return dark ? "#ffffff" : "#000000";
}

/** The label for a fill: whichever of a near-white and a near-black reads better, AA guaranteed. */
export function labelOn(fill: string, h: number): string {
  // A grey accent takes a grey label: its hue angle means nothing.
  const c = hexToOklch(fill).c < 0.03 ? 0 : 0.02;
  const options = [toHex({ l: 0.985, c: c * 0.3, h }), toHex({ l: 0.2, c, h })];
  const best = options.sort((a, b) => contrast(b, fill) - contrast(a, fill))[0] as string;
  if (contrast(best, fill) >= AA) return best;
  return contrast("#ffffff", fill) >= contrast("#000000", fill) ? "#ffffff" : "#000000";
}

/** The primary in dark mode: lifted to the tone a dark ground needs (Material uses tone 80 there). */
function darkAccent(p: Lch): Lch {
  if (p.l >= 0.68) return p;
  if (p.c < 0.03) return { l: 0.92, c: p.c, h: p.h };
  return { l: 0.74, c: p.c, h: p.h };
}

/* ── the schemes ─────────────────────────────────────────────────────────── */

/** Lightness (L) and chroma (C) of each neutral step, for one mode. */
interface Steps {
  readonly page: readonly [number, number];
  readonly surface: readonly [number, number];
  readonly fill: readonly [number, number];
  readonly line: readonly [number, number];
  readonly muted: readonly [number, number];
  readonly text: readonly [number, number];
}

interface Recipe {
  readonly id: SchemeId;
  readonly name: string;
  readonly description: string;
  /** For a grey primary: its own name, description and neutral family. */
  readonly grey?: {
    readonly name?: string;
    readonly description: string;
    readonly hue: number;
    readonly chroma: number;
  };
  /** The steps for a primary of chroma `c`; none = the style's own grounds. */
  readonly light?: (c: number) => Steps;
  readonly dark?: (c: number) => Steps;
}

/** A tint proportional to the primary's colourfulness, never louder than `max`. */
const t = (c: number, k: number, max: number) => Math.min(c * k, max);

const RECIPES: readonly Recipe[] = [
  {
    id: "neutral",
    name: "Neutral",
    description: "The style's own grounds and text; your colour only on the accent.",
  },
  {
    id: "tonal",
    name: "Tonal",
    description: "Tinted greys in your colour's hue, white cards, crisp text: the everyday product scheme.",
    grey: { description: "Cool slate greys, white cards, crisp text.", hue: 255, chroma: 0.1 },
    light: (c) => ({
      page: [0.982, t(c, 0.06, 0.01)],
      surface: [1, t(c, 0.015, 0.003)],
      fill: [0.955, t(c, 0.08, 0.014)],
      line: [0.905, t(c, 0.1, 0.018)],
      muted: [0.52, t(c, 0.15, 0.03)],
      text: [0.22, t(c, 0.12, 0.025)],
    }),
    dark: (c) => ({
      page: [0.17, t(c, 0.06, 0.012)],
      surface: [0.205, t(c, 0.07, 0.014)],
      fill: [0.25, t(c, 0.08, 0.016)],
      line: [0.32, t(c, 0.09, 0.018)],
      muted: [0.74, t(c, 0.08, 0.02)],
      text: [0.96, t(c, 0.03, 0.008)],
    }),
  },
  {
    id: "soft",
    name: "Soft",
    description: "Pastel grounds a step apart, faint lines, tinted text: gentle, still 7:1.",
    grey: { description: "Warm stone grounds a step apart, faint lines.", hue: 70, chroma: 0.06 },
    light: (c) => ({
      page: [0.962, t(c, 0.2, 0.03)],
      surface: [0.985, t(c, 0.1, 0.016)],
      fill: [0.94, t(c, 0.22, 0.034)],
      line: [0.91, t(c, 0.24, 0.036)],
      muted: [0.54, t(c, 0.3, 0.05)],
      text: [0.33, t(c, 0.3, 0.05)],
    }),
    dark: (c) => ({
      page: [0.24, t(c, 0.16, 0.026)],
      surface: [0.275, t(c, 0.17, 0.028)],
      fill: [0.31, t(c, 0.18, 0.03)],
      line: [0.36, t(c, 0.18, 0.03)],
      muted: [0.76, t(c, 0.12, 0.03)],
      text: [0.93, t(c, 0.06, 0.014)],
    }),
  },
  {
    id: "bold",
    name: "Bold",
    description: "Your colour as the ground, white cards on it, strong lines.",
    grey: {
      name: "Contrast",
      description: "Pure black and white, hard lines: maximum contrast.",
      hue: 0,
      chroma: 0,
    },
    light: (c) =>
      c === 0
        ? { page: [1, 0], surface: [1, 0], fill: [0.95, 0], line: [0.3, 0], muted: [0.42, 0], text: [0.12, 0] }
        : {
            page: [0.9, t(c, 0.5, 0.085)],
            surface: [0.995, t(c, 0.05, 0.008)],
            fill: [0.93, t(c, 0.3, 0.05)],
            line: [0.8, t(c, 0.45, 0.075)],
            muted: [0.46, t(c, 0.35, 0.06)],
            text: [0.2, t(c, 0.25, 0.04)],
          },
    dark: (c) =>
      c === 0
        ? { page: [0.08, 0], surface: [0.12, 0], fill: [0.2, 0], line: [0.82, 0], muted: [0.8, 0], text: [1, 0] }
        : {
            page: [0.27, t(c, 0.45, 0.08)],
            surface: [0.2, t(c, 0.28, 0.05)],
            fill: [0.32, t(c, 0.4, 0.07)],
            line: [0.42, t(c, 0.4, 0.07)],
            muted: [0.8, t(c, 0.15, 0.04)],
            text: [0.97, t(c, 0.05, 0.012)],
          },
  },
  {
    id: "ink",
    name: "Ink",
    description: "Paper and coloured ink by day, a night of your hue in the dark.",
    grey: { description: "Paper and blue-black ink, a deep blue night.", hue: 265, chroma: 0.14 },
    light: (c) => ({
      page: [0.992, t(c, 0.02, 0.004)],
      surface: [1, 0],
      fill: [0.96, t(c, 0.06, 0.012)],
      line: [0.9, t(c, 0.1, 0.02)],
      muted: [0.46, t(c, 0.4, 0.07)],
      text: [0.25, t(c, 0.6, 0.1)],
    }),
    dark: (c) => ({
      page: [0.13, t(c, 0.3, 0.05)],
      surface: [0.17, t(c, 0.32, 0.055)],
      fill: [0.21, t(c, 0.32, 0.055)],
      line: [0.28, t(c, 0.3, 0.05)],
      muted: [0.75, t(c, 0.2, 0.05)],
      text: [0.95, t(c, 0.08, 0.02)],
    }),
  },
];

function scaleFor(steps: Steps | undefined, h: number, accent: Lch, dark: boolean): TweakColors {
  const accentHex = toHex(accent);
  const accentText = labelOn(accentHex, accent.h);
  if (!steps) return { accent: accentHex, accentText };
  const at = ([l, c]: readonly [number, number]) => toHex({ l, c, h });
  const page = at(steps.page);
  const surface = at(steps.surface);
  const fill = at(steps.fill);
  const grounds = [page, surface, fill];
  return {
    page,
    surface,
    fill,
    line: at(steps.line),
    muted: reach({ l: steps.muted[0], c: steps.muted[1], h }, grounds, AA, dark),
    text: reach({ l: steps.text[0], c: steps.text[1], h }, grounds, AAA, dark),
    accent: accentHex,
    accentText,
  };
}

/** Whether a primary is too grey to lend its hue. */
export const isGrey = (primary: string) => hexToOklch(primary).c < 0.03;

/** The five schemes for a primary colour (hex), each a complete scale for light and dark. */
export function schemesFor(primary: string): Scheme[] {
  const p = hexToOklch(primary);
  const grey = p.c < 0.03;
  return RECIPES.map((r) => {
    const hue = grey && r.grey ? r.grey.hue : p.h;
    const c = grey && r.grey ? r.grey.chroma : p.c;
    return {
      id: r.id,
      name: (grey && r.grey?.name) || r.name,
      description: (grey && r.grey?.description) || r.description,
      light: scaleFor(r.light?.(c), hue, p, false),
      dark: scaleFor(r.dark?.(c), hue, darkAccent(p), true),
    };
  });
}

/** The scheme a theme's exact colours were made from, if they still match one exactly. */
export function schemeOf(colors: TweakColors | undefined, dark: TweakColors | undefined): Scheme | undefined {
  const accent = colors?.accent;
  if (!accent?.startsWith("#")) return undefined;
  const same = (a: TweakColors | undefined, b: TweakColors) =>
    Object.keys({ ...a, ...b }).every((k) => a?.[k as keyof TweakColors] === b[k as keyof TweakColors]);
  return schemesFor(accent).find((s) => same(colors, s.light) && same(dark, s.dark));
}

/**
 * The accent palette that follows a primary: `custom` at its hue and chroma
 * (the palette's own lightness, so chart ramps stay balanced), or `ink` for a
 * near-grey primary, whose hue would mean nothing.
 */
export function primaryPalette(
  primary: string,
): { palette: "ink" } | { palette: "custom"; hue: number; chroma: number } {
  const { c, h } = hexToOklch(primary);
  if (c < 0.03) return { palette: "ink" };
  return { palette: "custom", hue: Math.round(h), chroma: Math.round(clamp(c / 0.17, 0.2, 1.6) * 20) / 20 };
}

/* ── on a theme ──────────────────────────────────────────────────────────── */

/** The theme's primary as a hex: its exact accent, else its palette's. */
export function primaryOf(theme: Theme): string {
  // A look drawn for the dark only says its accent there.
  const exact = theme.tweaks.colors?.accent ?? (theme.mode === "dark" ? theme.tweaks.dark?.accent : undefined);
  if (exact?.startsWith("#")) return exact;
  if (theme.palette === "custom") return toHex({ l: 0.5, c: Math.min(0.17 * theme.chroma, 0.19), h: theme.hue });
  const swatch = PALETTES.find((p) => p.id === theme.palette)?.swatch[0];
  return (swatch && parseColor(swatch)) || "#171717";
}

const withColors = (theme: Theme, colors: TweakColors | undefined, dark: TweakColors | undefined): Theme => ({
  ...theme,
  tweaks: { ...theme.tweaks, colors, dark },
});

/** The theme dressed in one scheme of its current primary (its palette kept). */
export function withScheme(theme: Theme, id: SchemeId, primary = primaryOf(theme)): Theme {
  const s = schemesFor(primary).find((x) => x.id === id) ?? schemesFor(primary)[0];
  return s ? withColors(theme, s.light, s.dark) : theme;
}

/**
 * A new primary. From a palette swatch the palette follows it; from the picker
 * the accent palette is derived from the colour. The scheme in use stays: its
 * grounds are recomputed for the new hue. Hand-set exact colours keep their
 * grounds and only take the new accent; with the style's own colours, a
 * palette alone is enough.
 */
export function withPrimary(theme: Theme, primary: string, palette?: PaletteId): Theme {
  const next = { ...theme, ...(palette ? { palette } : primaryPalette(primary)) } as Theme;
  const { colors, dark } = theme.tweaks;
  if (!colors && !dark) return palette ? next : withScheme(next, "neutral", primary);
  const scheme = schemeOf(colors, dark);
  if (scheme) return withScheme(next, scheme.id, primary);
  const neutral = schemesFor(primary)[0] as Scheme;
  return withColors(next, { ...colors, ...neutral.light }, { ...(dark ?? colors), ...neutral.dark });
}

/** Back to the style's colours: its own palette, no exact colours. */
export function styleColors(theme: Theme): Theme {
  const own = withStyle(theme, theme.skin, ["fonts", "icons", "texture", "effect"]);
  return withColors({ ...theme, palette: own.palette }, undefined, undefined);
}
