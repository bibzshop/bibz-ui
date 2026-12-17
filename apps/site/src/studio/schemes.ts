/**
 * Colour schemes from one primary colour. Pure: a hex in, five complete sets
 * of exact colours out (`tweaks.colors` for light, `tweaks.dark` for dark),
 * computed in OKLCH so every scheme keeps the primary's hue at a balanced
 * weight, and checked against WCAG: body text, and the muted text the engine
 * derives from it, clear 4.5:1 on the page and on surfaces; the label on the
 * primary clears 4.5:1 in both modes.
 *
 * The primary also drives the accent palette (`custom`, its hue and chroma)
 * so charts and status ramps follow it; a near-grey primary takes `ink`,
 * whose charts keep one colour (see `primaryPalette`).
 */
import { hexToOklch, oklchToHex, parseColor } from "@/registry/base/ui/color-picker";
import type { TweakColors } from "@/registry/core/lib/engine";
import { type Theme, withStyle } from "@/registry/core/lib/theme";
import { PALETTES, type PaletteId } from "@/registry/core/lib/theme-options";

export type SchemeId = "neutral" | "tinted" | "soft" | "bold" | "ink";

export interface Scheme {
  readonly id: SchemeId;
  readonly name: string;
  readonly description: string;
  readonly light: TweakColors;
  readonly dark: TweakColors;
}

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

/** `color-mix(in oklab, a p%, b)`, as the engine derives muted text from the text and the surface. */
function mixOklab(a: string, p: number, b: string): string {
  const lab = (hex: string) => {
    const { l, c, h } = hexToOklch(hex);
    const r = (h * Math.PI) / 180;
    return [l, c * Math.cos(r), c * Math.sin(r)] as const;
  };
  const [la, aa, ba] = lab(a);
  const [lb, ab, bb] = lab(b);
  const t = p / 100;
  const [L, A, B] = [la * t + lb * (1 - t), aa * t + ab * (1 - t), ba * t + bb * (1 - t)];
  return oklchToHex(L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360);
}

/** Matches `--text-muted` in `lib/engine/tweaks.ts`. */
const MUTED = 62;
const AA = 4.5;

/**
 * Text that reads on the page and on surfaces: pushed towards black (light) or
 * white (dark) until the text, and the muted text the engine mixes from it and
 * the surface, clear AA on both.
 */
function readableText(text: Lch, page: string, surface: string, dark: boolean): string {
  let t = text;
  for (let i = 0; i < 40; i++) {
    const hex = toHex(t);
    const muted = mixOklab(hex, MUTED, surface);
    if ([page, surface].every((g) => contrast(hex, g) >= AA && contrast(muted, g) >= AA)) return hex;
    t = { ...t, l: clamp(t.l + (dark ? 0.02 : -0.02), 0, 1) };
  }
  return dark ? "#ffffff" : "#000000";
}

/** The label for a fill: whichever of a near-white and a near-black reads better, AA guaranteed. */
export function labelOn(fill: string, h: number): string {
  const options = [toHex({ l: 0.985, c: 0.006, h }), toHex({ l: 0.2, c: 0.02, h }), "#ffffff", "#000000"];
  const best = options.slice(0, 2).sort((a, b) => contrast(b, fill) - contrast(a, fill))[0] as string;
  if (contrast(best, fill) >= AA) return best;
  return contrast("#ffffff", fill) >= contrast("#000000", fill) ? "#ffffff" : "#000000";
}

/** The primary in dark mode: lifted so it still reads as the accent on a dark ground. */
function darkAccent(p: Lch): Lch {
  if (p.l >= 0.68) return p;
  // A near-black primary inverts to a near-white of the same hue.
  if (p.l < 0.32 && p.c < 0.06) return { l: 0.9, c: p.c, h: p.h };
  return { l: 0.72, c: p.c, h: p.h };
}

/* ── the schemes ─────────────────────────────────────────────────────────── */

interface Grounds {
  readonly page: Lch;
  readonly surface: Lch;
  readonly text: Lch;
}

interface Recipe {
  readonly id: SchemeId;
  readonly name: string;
  readonly description: string;
  /** Grounds for (hue, chroma of the primary), per mode; none = the style's own. */
  readonly light?: (h: number, c: number) => Grounds;
  readonly dark?: (h: number, c: number) => Grounds;
}

/** A tint never louder than `max`, proportional to how colourful the primary is. */
const tint = (c: number, k: number, max: number) => Math.min(c * k, max);

const RECIPES: readonly Recipe[] = [
  {
    id: "neutral",
    name: "Neutral",
    description: "The style's own grounds and text; your colour only on the accent.",
  },
  {
    id: "tinted",
    name: "Tinted",
    description: "Grounds and text faintly tinted with your colour's hue.",
    light: (h, c) => ({
      page: { l: 0.982, c: tint(c, 0.06, 0.01), h },
      surface: { l: 0.997, c: tint(c, 0.025, 0.004), h },
      text: { l: 0.22, c: tint(c, 0.12, 0.025), h },
    }),
    dark: (h, c) => ({
      page: { l: 0.165, c: tint(c, 0.08, 0.014), h },
      surface: { l: 0.21, c: tint(c, 0.09, 0.016), h },
      text: { l: 0.955, c: tint(c, 0.05, 0.01), h },
    }),
  },
  {
    id: "soft",
    name: "Soft",
    description: "Pale tinted surfaces, quiet lines, a gentle contrast.",
    light: (h, c) => ({
      page: { l: 0.955, c: tint(c, 0.2, 0.032), h },
      surface: { l: 0.982, c: tint(c, 0.1, 0.016), h },
      text: { l: 0.34, c: tint(c, 0.25, 0.045), h },
    }),
    dark: (h, c) => ({
      page: { l: 0.235, c: tint(c, 0.2, 0.032), h },
      surface: { l: 0.275, c: tint(c, 0.22, 0.036), h },
      text: { l: 0.9, c: tint(c, 0.12, 0.022), h },
    }),
  },
  {
    id: "bold",
    name: "Bold",
    description: "A saturated ground in your colour, plain surfaces on it.",
    light: (h, c) => ({
      page: { l: 0.89, c: tint(c, 0.5, 0.085), h },
      surface: { l: 0.99, c: tint(c, 0.06, 0.01), h },
      text: { l: 0.2, c: tint(c, 0.25, 0.04), h },
    }),
    dark: (h, c) => ({
      page: { l: 0.26, c: tint(c, 0.55, 0.095), h },
      surface: { l: 0.2, c: tint(c, 0.35, 0.06), h },
      text: { l: 0.97, c: tint(c, 0.06, 0.012), h },
    }),
  },
  {
    id: "ink",
    name: "Ink",
    description: "Deep and dark-leaning: text in your colour's ink, a night of its hue.",
    light: (h, c) => ({
      page: { l: 0.975, c: tint(c, 0.03, 0.006), h },
      surface: { l: 1, c: 0, h },
      text: { l: 0.24, c: tint(c, 0.55, 0.09), h },
    }),
    dark: (h, c) => ({
      page: { l: 0.13, c: tint(c, 0.3, 0.05), h },
      surface: { l: 0.175, c: tint(c, 0.32, 0.055), h },
      text: { l: 0.95, c: tint(c, 0.12, 0.024), h },
    }),
  },
];

function colorsFor(grounds: Grounds | undefined, accent: Lch, dark: boolean): TweakColors {
  const accentHex = toHex(accent);
  const accentText = labelOn(accentHex, accent.h);
  if (!grounds) return { accent: accentHex, accentText };
  const page = toHex(grounds.page);
  const surface = toHex(grounds.surface);
  return { page, surface, text: readableText(grounds.text, page, surface, dark), accent: accentHex, accentText };
}

/** The five schemes for a primary colour (hex), each a complete set for light and dark. */
export function schemesFor(primary: string): Scheme[] {
  const p = hexToOklch(primary);
  return RECIPES.map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    light: colorsFor(r.light?.(p.h, p.c), p, false),
    dark: colorsFor(r.dark?.(p.h, p.c), darkAccent(p), true),
  }));
}

/** The scheme a theme's exact colours were made from, if they still match one exactly. */
export function schemeOf(colors: TweakColors | undefined, dark: TweakColors | undefined): Scheme | undefined {
  const accent = colors?.accent;
  if (!accent?.startsWith("#")) return undefined;
  const same = (a: TweakColors | undefined, b: TweakColors) => JSON.stringify(a ?? {}) === JSON.stringify(b);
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
  const exact = theme.tweaks.colors?.accent;
  if (exact?.startsWith("#")) return exact;
  if (theme.palette === "custom") return toHex({ l: 0.58, c: 0.17 * theme.chroma, h: theme.hue });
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
