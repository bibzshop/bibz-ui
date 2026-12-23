/**
 * Pure operations on whole themes: what a lock keeps, a theme drawn from a
 * word, and a theme packed into a link.
 */
import { seedTheme } from "@/registry/core/lib/engine";
import { DEFAULT_THEME, parseTheme, type Theme, withStyle } from "@/registry/core/lib/theme";
import type { SkinId } from "@/registry/core/lib/theme-options";
import { PAIRINGS } from "./pairings";
import { type SchemeId, toHex, withPrimary, withScheme } from "./schemes";

export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/* ── locks ───────────────────────────────────────────────────────────────── */

export const PARTS = [
  { id: "colour", name: "Colour" },
  { id: "shape", name: "Shape" },
  { id: "type", name: "Type" },
  { id: "motion", name: "Motion" },
  { id: "surface", name: "Surface" },
] as const;
export type Part = (typeof PARTS)[number]["id"];

/** `next`, with the locked parts of `current` put back. */
export function keepLocked(current: Theme, next: Theme, locks: readonly Part[]): Theme {
  if (locks.length === 0) return next;
  const has = (p: Part) => locks.includes(p);
  const colour = has("colour") ? current.tweaks : next.tweaks;
  const shape = has("shape") ? current.tweaks : next.tweaks;
  return {
    ...next,
    ...(has("colour") && {
      mode: current.mode,
      palette: current.palette,
      hue: current.hue,
      chroma: current.chroma,
    }),
    ...(has("shape") && { skin: current.skin }),
    ...(has("type") && { fonts: current.fonts, icons: current.icons }),
    ...(has("motion") && { animation: current.animation, motion: current.motion }),
    ...(has("surface") && {
      material: current.material,
      atmosphere: current.atmosphere,
      effect: current.effect,
      texture: current.texture,
    }),
    tweaks: { radius: shape.radius, shadow: shape.shadow, colors: colour.colors, dark: colour.dark },
  };
}

/** Another style with its own colours, faces and effects, minus what is locked. */
export function pickStyle(theme: Theme, skin: SkinId, locks: readonly Part[]): Theme {
  const next = withStyle(theme, skin, [
    ...(locks.includes("colour") ? (["palette"] as const) : []),
    ...(locks.includes("type") ? (["icons", "fonts"] as const) : []),
    ...(locks.includes("surface") ? (["texture", "effect"] as const) : []),
  ]);
  return locks.includes("colour") ? next : { ...next, tweaks: { ...next.tweaks, colors: undefined, dark: undefined } };
}

/* ── a theme from a word ─────────────────────────────────────────────────── */

interface Mood {
  /** OKLCH hue, and how loud (0-0.25) and how light (0-1) the accent is. */
  readonly h: number;
  readonly c: number;
  readonly l: number;
  readonly dark?: boolean;
}

/** Words that carry a colour of their own: "ember" is orange whatever its letters say. */
const MOODS: Record<string, Mood> = {
  ember: { h: 45, c: 0.19, l: 0.62 },
  harbour: { h: 235, c: 0.11, l: 0.48 },
  orchard: { h: 135, c: 0.15, l: 0.52 },
  glacier: { h: 215, c: 0.09, l: 0.6 },
  neon: { h: 330, c: 0.25, l: 0.64, dark: true },
  dune: { h: 75, c: 0.1, l: 0.58 },
  velvet: { h: 350, c: 0.17, l: 0.42, dark: true },
  quartz: { h: 0, c: 0.07, l: 0.62 },
  moss: { h: 125, c: 0.11, l: 0.45 },
  ocean: { h: 245, c: 0.16, l: 0.5 },
  forest: { h: 150, c: 0.12, l: 0.42 },
  sunset: { h: 32, c: 0.2, l: 0.62 },
  midnight: { h: 275, c: 0.16, l: 0.5, dark: true },
  lemon: { h: 100, c: 0.17, l: 0.82 },
  mint: { h: 165, c: 0.12, l: 0.66 },
  cherry: { h: 15, c: 0.21, l: 0.52 },
  plum: { h: 325, c: 0.16, l: 0.42 },
  lagoon: { h: 195, c: 0.12, l: 0.55 },
  copper: { h: 50, c: 0.12, l: 0.52 },
  ink: { h: 265, c: 0.02, l: 0.24 },
  graphite: { h: 260, c: 0.01, l: 0.32 },
  rose: { h: 5, c: 0.17, l: 0.6 },
  lavender: { h: 295, c: 0.12, l: 0.6 },
  aurora: { h: 160, c: 0.17, l: 0.66, dark: true },
  coffee: { h: 55, c: 0.07, l: 0.4 },
  peach: { h: 50, c: 0.13, l: 0.74 },
  storm: { h: 250, c: 0.05, l: 0.46, dark: true },
  coral: { h: 28, c: 0.18, l: 0.66 },
  jade: { h: 160, c: 0.13, l: 0.5 },
  saffron: { h: 80, c: 0.16, l: 0.74 },
  cobalt: { h: 262, c: 0.21, l: 0.48 },
  matcha: { h: 125, c: 0.1, l: 0.58 },
  blue: { h: 255, c: 0.19, l: 0.54 },
  green: { h: 148, c: 0.16, l: 0.52 },
  red: { h: 27, c: 0.21, l: 0.54 },
  pink: { h: 350, c: 0.19, l: 0.62 },
  purple: { h: 300, c: 0.2, l: 0.52 },
  yellow: { h: 95, c: 0.17, l: 0.82 },
  orange: { h: 52, c: 0.18, l: 0.68 },
};
const WORDS = Object.keys(MOODS).slice(0, 32);

/** A repeatable stream of numbers in 0-1 for a word. */
function stream(seed: string) {
  let a = 2166136261;
  for (const ch of seed) a = Math.imul(a ^ ch.charCodeAt(0), 16777619);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The library's seeded theme, dressed for the studio: the word's own colour
 * when it has one, a whole scheme (so both modes keep their contrast) and a
 * chosen pair of faces. The same word always gives the same theme.
 */
export function themeFromWord(input: string): Theme {
  const word = input.trim().toLowerCase().replace(/\s+/g, " ").slice(0, 24) || "bibz";
  const r = stream(`studio:${word}`);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;
  const drawn = parseTheme(seedTheme(word));
  const mood = MOODS[word.split(" ")[0] ?? ""];
  const h = (mood?.h ?? drawn.hue) + (/\d/.test(word) ? r() * 24 - 12 : 0);
  const accent = toHex({ l: mood?.l ?? 0.48 + r() * 0.18, c: mood?.c ?? 0.1 + r() * 0.12, h });
  const translucent = drawn.material.id === "glass" || drawn.material.id === "liquid";
  const dark = translucent || (mood?.dark ?? drawn.mode === "dark");
  const ownFaces = drawn.material.id === "pixel" || drawn.material.id === "paper";
  const pair = pick(PAIRINGS);
  const base: Theme = {
    ...drawn,
    name: word.charAt(0).toUpperCase() + word.slice(1),
    mode: dark ? "dark" : "light",
    fonts: ownFaces ? drawn.fonts : { display: pair.display, body: pair.body, code: pair.code },
    icons: { ...drawn.icons, set: pick(["lucide", "lucide", "phosphor", "tabler", "remix", "hugeicons"] as const) },
    atmosphere: {
      ...drawn.atmosphere,
      colors: [0, 45, -50].map((turn) => toHex({ l: dark ? 0.6 : 0.72, c: 0.15, h: h + turn })),
    },
    tweaks: { radius: drawn.tweaks.radius },
  };
  const scheme = pick<SchemeId>(
    translucent ? ["bold", "ink", "tonal"] : ["neutral", "tonal", "tonal", "soft", "bold", "ink"],
  );
  return withScheme(withPrimary(base, accent), scheme, accent);
}

export const randomWord = () =>
  `${WORDS[Math.floor(Math.random() * WORDS.length)]} ${Math.floor(Math.random() * 99) + 1}`;

/* ── a theme in a link ───────────────────────────────────────────────────── */

const toBase64Url = (text: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(text)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

const fromBase64Url = (code: string) =>
  new TextDecoder().decode(Uint8Array.from(atob(code.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)));

/** The theme as a URL-safe code: only what differs from the default is written. */
export function encodeTheme(theme: Theme): string {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(theme))
    if (!same(value, DEFAULT_THEME[key as keyof Theme])) out[key] = value;
  return toBase64Url(JSON.stringify(out));
}

/** The theme a code holds, or `null` when it cannot be read. */
export function decodeTheme(code: string | null | undefined): Theme | null {
  if (!code) return null;
  try {
    const value: unknown = JSON.parse(fromBase64Url(code));
    return typeof value === "object" && value !== null ? parseTheme(value) : null;
  } catch {
    return null;
  }
}
