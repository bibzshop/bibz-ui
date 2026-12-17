/**
 * A whole theme from a seed: the same word always gives the same style,
 * palette, material, motion, atmosphere and fonts, so a theme can be shared as
 * a code ("k3x9") and a hundred can be drawn to keep the good ones.
 *
 * `seedTheme` returns theme JSON (the shape `parseTheme` reads): pass it
 * through `parseTheme` before applying. The draw is constrained so the result
 * holds together: a translucent material gets a dark page and orbs to refract,
 * pixel gets a pixel font and hard corners, paper gets a serif.
 */
import { ANIMATIONS } from "./animation";
import { MATERIALS, materialParams } from "./material";

function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: string): () => number {
  let a = hash(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hsl(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + hue / 30) % 12;
  const amp = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - amp * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return `#${[f(0), f(8), f(4)]
    .map((x) =>
      Math.round(x * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

const FONT_PAIRS = [
  { body: "inter", display: "inter" },
  { body: "geist", display: "bricolage-grotesque" },
  { body: "space-grotesk", display: "space-grotesk" },
  { body: "manrope", display: "syne" },
  { body: "dm-sans", display: "instrument-serif" },
  { body: "outfit", display: "unbounded" },
  { body: "fraunces", display: "fraunces" },
] as const;

const STYLES_FOR: Record<string, readonly string[]> = {
  solid: ["flat", "modern", "tonal", "brutalist", "nothing"],
  glass: ["glass", "modern"],
  liquid: ["modern", "glass"],
  pixel: ["bitmap"],
  riso: ["flat", "brutalist"],
  paper: ["notion", "flat"],
  clay: ["clay", "neumorph"],
};

/** Theme JSON drawn from `seed`; `parseTheme` it before use. */
export function seedTheme(seed: string): Record<string, unknown> {
  const word = seed.trim().slice(0, 24) || "bibz";
  const r = rng(word);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)] as T;

  const material = pick(MATERIALS.map((m) => m.id));
  const translucent = material === "glass" || material === "liquid";
  const dark = translucent || r() < 0.3;
  const h = Math.floor(r() * 360);
  const accent = hsl(h + pick([0, 35, 150, 180, 210]), 80 + r() * 15, dark ? 66 : 48);
  const orbs = [hsl(h + 20, 90, 60), hsl(h + 300, 85, 55), hsl(h + 200, 85, 55)];

  const params: Record<string, number | string> = {};
  for (const [k, v] of Object.entries(materialParams(material))) {
    const def = MATERIALS.find((m) => m.id === material)?.params.find((p) => p.key === k);
    if (def && "options" in def) params[k] = pick(def.options);
    else if (def && "min" in def) params[k] = Math.round(def.min + r() * (def.max - def.min));
    else params[k] = v;
  }

  const backdrop = translucent ? "orbs" : pick(["plain", "mesh", "aurora", "gradient", "shapes", "grid"]);
  // A finish per target, never on the ground or the film: a textured page reads as noise.
  // Blocks lean on stock (paper, grain), data on print (dots, lines, pixels).
  const amount = () => Math.round((0.3 + r() * 0.5) * 100) / 100;
  const finish = (odds: number, textures: readonly string[]) =>
    r() < odds ? { texture: pick(textures), amount: amount() } : undefined;
  const targets = {
    blocks: finish(0.3, ["paper", "noise"]),
    primary: finish(0.25, ["noise", "halftone", "scan"]),
    data: finish(0.55, ["halftone", "scan", "pixel", "paper"]),
  };

  const fonts =
    material === "pixel"
      ? { body: "ibm-plex-mono", display: "silkscreen", code: "ibm-plex-mono" }
      : material === "paper"
        ? { body: "newsreader", display: "newsreader", code: "style" }
        : { ...pick(FONT_PAIRS), code: "style" };

  const radius =
    material === "pixel" || material === "paper"
      ? 0
      : material === "clay" || material === "liquid"
        ? pick([24, 28, 32])
        : pick([0, 6, 10, 14, 20]);

  return {
    name: `Seed ${word}`,
    palette: "custom",
    hue: h,
    chroma: Math.round((0.7 + r() * 0.7) * 100) / 100,
    skin: pick(STYLES_FOR[material] ?? ["flat"]),
    texture: Math.round((0.8 + r() * 0.6) * 100) / 100,
    mode: dark ? "dark" : "light",
    fonts,
    animation: pick(ANIMATIONS.map((a) => a.id)),
    material: { id: material, params, reveal: "auto" },
    atmosphere: { backdrop, colors: orbs, targets, vignette: r() < 0.2 ? 0.3 : 0 },
    tweaks: { radius, ...(dark ? {} : { colors: { accent } }) },
  };
}
