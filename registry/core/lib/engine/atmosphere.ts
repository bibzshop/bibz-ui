/**
 * Atmosphere: what is behind, inside and over the interface, independent of
 * the style. A backdrop (a gradient, a mesh, an aurora, a grid) and a stack of
 * shaders (noise, paper, halftone, scanlines, vignette, pointer glow), each
 * with an amount. Shaders go under the surfaces (on the page ground), inside
 * them (in every surface's sheen) or over everything (a fixed blend layer),
 * so noise works with flat, with Notion, with glass alike. Every layer is a
 * plain `background-image` list: tiles carry their own size (SVG data URLs).
 */
import { halftoneImage, noiseImage } from "./textures";

export const BACKDROPS = [
  { id: "style", name: "Style", description: "Whatever the style paints." },
  { id: "plain", name: "Plain", description: "The page colour, nothing else." },
  { id: "gradient", name: "Gradient", description: "A diagonal blend of the accent colours." },
  { id: "mesh", name: "Mesh", description: "Soft radial blobs of the accent colours." },
  { id: "aurora", name: "Aurora", description: "A slow drifting mesh (still under reduced motion)." },
  { id: "orbs", name: "Orbs", description: "Three large saturated orbs: what glass and liquid refract." },
  { id: "shapes", name: "Shapes", description: "Bold flat shapes, poster-like, for brutalist and riso." },
  { id: "grid", name: "Dot grid", description: "A fine dot grid, like graph paper." },
] as const;

export const SHADERS = [
  { id: "noise", name: "Noise", description: "Fine film grain." },
  { id: "paper", name: "Paper", description: "Low-frequency fibre, like stock." },
  { id: "halftone", name: "Halftone", description: "A dot screen." },
  { id: "scan", name: "Scanlines", description: "CRT lines." },
  { id: "vignette", name: "Vignette", description: "Darkened edges." },
  { id: "glow", name: "Pointer glow", description: "A soft light that follows the pointer." },
] as const;

export const SHADER_LAYERS = [
  { id: "under", name: "Under surfaces" },
  { id: "surfaces", name: "Inside surfaces" },
  { id: "over", name: "Over everything" },
] as const;

export type BackdropId = (typeof BACKDROPS)[number]["id"];
export type ShaderId = (typeof SHADERS)[number]["id"];
export type ShaderLayer = (typeof SHADER_LAYERS)[number]["id"];

export interface Atmosphere {
  readonly backdrop: BackdropId;
  /** Up to three colours for the backdrop; empty = the accent and the chart colours. */
  readonly colors: readonly string[];
  /** Shader amounts, 0-1. A shader at 0 or absent is off. */
  readonly shaders: Readonly<Partial<Record<ShaderId, number>>>;
  readonly layer: ShaderLayer;
}

export const DEFAULT_ATMOSPHERE: Atmosphere = { backdrop: "style", colors: [], shaders: {}, layer: "under" };

export function parseAtmosphere(value: unknown): Atmosphere {
  const v = (typeof value === "object" && value !== null ? value : {}) as Partial<Record<keyof Atmosphere, unknown>>;
  const shaders: Partial<Record<ShaderId, number>> = {};
  const raw = (typeof v.shaders === "object" && v.shaders !== null ? v.shaders : {}) as Record<string, unknown>;
  for (const s of SHADERS) {
    const x = raw[s.id];
    if (typeof x === "number" && x > 0) shaders[s.id] = Math.min(1, x);
  }
  return {
    backdrop: BACKDROPS.some((b) => b.id === v.backdrop) ? (v.backdrop as BackdropId) : "style",
    colors: Array.isArray(v.colors) ? v.colors.filter((c): c is string => typeof c === "string").slice(0, 3) : [],
    shaders,
    layer: SHADER_LAYERS.some((l) => l.id === v.layer) ? (v.layer as ShaderLayer) : "under",
  };
}

function shaderImage(id: ShaderId, amount: number, surface: boolean): string {
  const k = surface ? 0.6 : 1;
  switch (id) {
    case "noise":
      return noiseImage(0.85, 2, amount * 0.35 * k);
    case "paper":
      return noiseImage(0.03, 4, amount * 0.35 * k, 440);
    case "halftone":
      return halftoneImage(6, `rgba(0,0,0,${(amount * 0.35 * k).toFixed(3)})`);
    case "scan":
      return `repeating-linear-gradient(0deg, oklch(0 0 0 / ${(amount * 0.25 * k).toFixed(3)}) 0 1px, transparent 1px 3px)`;
    case "vignette":
      return `radial-gradient(ellipse at 50% 45%, transparent 45%, oklch(0 0 0 / ${(amount * 0.55).toFixed(3)}))`;
    case "glow":
      return `radial-gradient(520px circle at var(--pointer-x, 50%) var(--pointer-y, 40%), color-mix(in oklab, var(--primary) ${Math.round(amount * 45)}%, transparent), transparent 65%)`;
  }
}

function backdropImage(a: Atmosphere): string | null {
  const [c1, c2, c3] = [
    a.colors[0] ?? "var(--primary)",
    a.colors[1] ?? "var(--chart-2, var(--primary))",
    a.colors[2] ?? "var(--chart-4, var(--chart-2, var(--primary)))",
  ];
  const mix = (c: string, p: number) => `color-mix(in oklab, ${c} ${p}%, transparent)`;
  switch (a.backdrop) {
    case "gradient":
      return `linear-gradient(155deg, transparent 5%, ${mix(c1, 30)} 55%, ${mix(c2, 40)})`;
    case "mesh":
      return [
        `radial-gradient(at 12% 18%, ${mix(c2, 55)}, transparent 48%)`,
        `radial-gradient(at 88% 28%, ${mix(c1, 50)}, transparent 50%)`,
        `radial-gradient(at 55% 100%, ${mix(c3, 45)}, transparent 58%)`,
      ].join(", ");
    case "aurora":
      return [
        `radial-gradient(closest-side at 30% 35%, ${mix(c2, 80)}, transparent)`,
        `radial-gradient(closest-side at 70% 55%, ${mix(c1, 72)}, transparent)`,
        `radial-gradient(closest-side at 45% 78%, ${mix(c3, 60)}, transparent)`,
      ].join(", ");
    case "orbs": {
      // Lit from the top left: a pale core, the full colour, a soft edge.
      const orb = (c: string, at: string, r: string) =>
        `radial-gradient(circle ${r} at ${at}, color-mix(in oklab, ${c} 55%, white), ${c} 56%, transparent 72%)`;
      return [orb(c1, "8% 6%", "26vmax"), orb(c2, "96% 38%", "22vmax"), orb(c3, "40% 104%", "30vmax")].join(", ");
    }
    case "shapes":
      return [
        `radial-gradient(circle 15vmax at 10% 10%, ${c1} 99%, transparent)`,
        `radial-gradient(circle 11vmax at 92% 46%, transparent 70%, ${c2} 71% 99%, transparent)`,
        `linear-gradient(172deg, transparent 84%, ${c3} 84%)`,
      ].join(", ");
    case "grid":
      return halftoneImage(18, "rgba(128,128,128,0.35)");
    default:
      return null;
  }
}

/**
 * The CSS custom properties and data attributes of an atmosphere.
 * `--atmosphere-under` paints the page ground; `--atmosphere-surface` is added
 * to every surface's sheen; `--atmosphere-over` is a fixed layer over the UI.
 */
export function atmosphereOutput(atmosphere: Atmosphere, gain = 1) {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string | null> = { "data-backdrop": null, "data-shade": null };
  const shaders = Object.entries(atmosphere.shaders) as [ShaderId, number][];
  const active = shaders.filter(([, x]) => x * gain > 0.001);
  const under: string[] = [];
  const over: string[] = [];
  const surface: string[] = [];
  for (const [id, x] of active) {
    const amount = Math.min(1, x * gain);
    // Vignette and glow are about the viewport, never inside a card.
    const layer = (id === "vignette" || id === "glow") && atmosphere.layer === "surfaces" ? "over" : atmosphere.layer;
    if (layer === "under") under.push(shaderImage(id, amount, false));
    else if (layer === "over") over.push(shaderImage(id, amount, false));
    else surface.push(shaderImage(id, amount, true));
  }
  const ground = backdropImage(atmosphere);
  // Shader tiles keep their own size; the backdrop's gradients are larger
  // than the box so the aurora has room to drift.
  const sizes = under.map(() => "auto");
  if (ground) {
    const layers = ground.split(/,\s*(?=radial-gradient|linear-gradient|url)/);
    under.push(...layers);
    const size = atmosphere.backdrop === "aurora" ? "160% 160%" : "auto";
    sizes.push(...layers.map(() => size));
  }
  if (atmosphere.backdrop !== "style" || under.length) {
    attrs["data-backdrop"] = atmosphere.backdrop;
    vars["--atmosphere-under"] = under.length ? under.join(", ") : "none";
    vars["--atmosphere-under-size"] = sizes.length ? sizes.join(", ") : "auto";
    if (ground && atmosphere.backdrop === "aurora") {
      // The page drifts the ground on its own composited layer (engine.css);
      // the body keeps only the still shaders, so nothing repaints per frame.
      const shaderCount = under.length - ground.split(/,\s*(?=radial-gradient|linear-gradient|url)/).length;
      vars["--atmosphere-drift"] = ground;
      vars["--atmosphere-under-still"] = shaderCount > 0 ? under.slice(0, shaderCount).join(", ") : "none";
      vars["--atmosphere-under-still-size"] = shaderCount > 0 ? sizes.slice(0, shaderCount).join(", ") : "auto";
    }
  }
  if (over.length) {
    attrs["data-shade"] = "over";
    vars["--atmosphere-over"] = over.join(", ");
  }
  if (surface.length) vars["--atmosphere-surface"] = surface.join(", ");
  return { vars, attrs };
}
