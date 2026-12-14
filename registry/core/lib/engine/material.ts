/**
 * Materials: what a surface is made of, on top of the style's colours and shapes.
 *
 * A material turns the surface roles (`--surface-<level>-sheen`, `-backdrop`,
 * `-shadow`) and, for the translucent ones, the fill of every `surface-*`
 * element. It also names a `reveal`: how an overlay materialises from its
 * trigger (a liquid drop grows out of the button, pixels deploy from it…),
 * played by the engine runtime. `materialVars` compiles a material and its
 * params to CSS custom properties; `engine.css` consumes them.
 */
import { ditherImage, noiseImage } from "./textures";

export type RevealId = "none" | "drop" | "pixel" | "ink" | "inflate" | "print";

export const REVEALS: readonly { readonly id: RevealId; readonly name: string; readonly description: string }[] = [
  { id: "none", name: "Animation only", description: "The overlay follows the animation preset." },
  { id: "drop", name: "Drop", description: "A liquid drop grows out of the trigger and becomes the panel." },
  { id: "pixel", name: "Pixels", description: "Pixels deploy from the trigger, cell by cell." },
  { id: "ink", name: "Ink", description: "A rule is drawn, the panel is printed under it." },
  { id: "inflate", name: "Inflate", description: "The panel puffs out of the trigger and wobbles to rest." },
  { id: "print", name: "Print", description: "Two ink passes slide into register." },
];

export type MaterialParam =
  | {
      readonly key: string;
      readonly name: string;
      readonly min: number;
      readonly max: number;
      readonly step: number;
      readonly default: number;
    }
  | { readonly key: string; readonly name: string; readonly options: readonly string[]; readonly default: string };

export interface MaterialDef {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly reveal: RevealId;
  /** Reads the backdrop: blur filters on the surface itself would break it. */
  readonly backdrop: boolean;
  readonly params: readonly MaterialParam[];
}

export const MATERIALS = [
  {
    id: "solid",
    name: "Solid",
    description: "The style as designed: opaque surfaces, its own shadows.",
    reveal: "none",
    backdrop: false,
    params: [],
  },
  {
    id: "glass",
    name: "Glass",
    description: "Frosted translucent panes with a specular rim.",
    reveal: "none",
    backdrop: true,
    params: [
      { key: "frost", name: "Frost", min: 0, max: 40, step: 1, default: 18 },
      { key: "fill", name: "Opacity", min: 10, max: 100, step: 1, default: 62 },
    ],
  },
  {
    id: "liquid",
    name: "Liquid",
    description: "Refracting liquid glass that follows the pointer; overlays grow as drops.",
    reveal: "drop",
    backdrop: true,
    params: [
      { key: "variant", name: "Variant", options: ["organic", "crystal", "mercury"], default: "organic" },
      { key: "liquidity", name: "Liquidity", min: 0, max: 100, step: 1, default: 60 },
      { key: "chroma", name: "Dispersion", min: 0, max: 100, step: 1, default: 45 },
      { key: "frost", name: "Frost", min: 0, max: 16, step: 0.5, default: 2 },
      { key: "fill", name: "Opacity", min: 5, max: 90, step: 1, default: 28 },
    ],
  },
  {
    id: "pixel",
    name: "Pixel",
    description: "Dithered surfaces; overlays deploy pixel by pixel.",
    reveal: "pixel",
    backdrop: false,
    params: [
      { key: "cell", name: "Pixel size", min: 4, max: 32, step: 1, default: 12 },
      { key: "dither", name: "Dither", min: 0, max: 100, step: 1, default: 50 },
    ],
  },
  {
    id: "holo",
    name: "Holographic",
    description: "Iridescent foil that turns with the pointer.",
    reveal: "none",
    backdrop: true,
    params: [
      { key: "iris", name: "Iridescence", min: 0, max: 100, step: 1, default: 60 },
      { key: "hue", name: "Hue shift", min: 0, max: 360, step: 1, default: 0 },
      { key: "fill", name: "Opacity", min: 20, max: 100, step: 1, default: 72 },
    ],
  },
  {
    id: "riso",
    name: "Riso",
    description: "Grainy two-ink print, slightly out of register.",
    reveal: "print",
    backdrop: false,
    params: [
      { key: "misregister", name: "Misregister", min: 0, max: 8, step: 0.5, default: 3 },
      { key: "grain", name: "Grain", min: 0, max: 100, step: 1, default: 45 },
    ],
  },
  {
    id: "paper",
    name: "Paper",
    description: "Flat paper stock with a fibre grain; overlays are inked in.",
    reveal: "ink",
    backdrop: false,
    params: [{ key: "grain", name: "Grain", min: 0, max: 100, step: 1, default: 40 }],
  },
  {
    id: "clay",
    name: "Clay",
    description: "Soft inflated volumes; overlays puff out of their trigger.",
    reveal: "inflate",
    backdrop: false,
    params: [{ key: "puff", name: "Puff", min: 0, max: 100, step: 1, default: 60 }],
  },
] as const satisfies readonly MaterialDef[];

export type MaterialId = (typeof MATERIALS)[number]["id"];

export const materialDef = (id: string): MaterialDef => MATERIALS.find((m) => m.id === id) ?? MATERIALS[0];

export type MaterialParams = Readonly<Record<string, number | string>>;

/** Every param of the material, user values over defaults, numbers clamped. */
export function materialParams(id: string, params: MaterialParams = {}): Record<string, number | string> {
  const out: Record<string, number | string> = {};
  for (const p of materialDef(id).params) {
    const v = params[p.key];
    if ("options" in p) out[p.key] = typeof v === "string" && p.options.includes(v) ? v : p.default;
    else out[p.key] = typeof v === "number" && Number.isFinite(v) ? Math.min(p.max, Math.max(p.min, v)) : p.default;
  }
  return out;
}

const pct = (x: number) => `${Math.round(Math.max(0, Math.min(100, x)))}%`;
const a = (x: number) => Math.max(0, Math.min(1, x)).toFixed(3);

/**
 * The CSS custom properties of a material. `gain` is the theme's effect level
 * (`texture`): 0 silences the material's decoration, 1 is as designed.
 * Only `--mat-*` names: `engine.css` maps them onto the roles.
 */
export function materialVars(id: string, params: MaterialParams = {}, gain = 1): Record<string, string> {
  const p = materialParams(id, params);
  const num = (k: string) => Number(p[k]);
  const g = Math.max(0, gain);
  switch (id) {
    case "glass":
      return {
        "--mat-fill": pct(num("fill")),
        // Floating panels sit over busy content: they keep enough body to be read.
        "--mat-fill-overlay": pct(Math.max(num("fill") + 34, 62)),
        "--mat-fill-floating": pct(Math.max(num("fill") + 50, 80)),
        "--mat-backdrop": `blur(${num("frost")}px) saturate(160%)`,
        "--mat-sheen": `linear-gradient(140deg, oklch(1 0 0 / ${a(0.3 * g)}), transparent 42%)`,
        "--mat-rim": `inset 0 1px 0 0 oklch(1 0 0 / ${a(0.45 * g)}), inset 0 0 0 1px oklch(1 0 0 / ${a(0.12 * g)})`,
        "--mat-rim-control": `inset 0 1px 0 0 oklch(1 0 0 / ${a(0.35 * g)}), inset 0 0 0 1px oklch(1 0 0 / ${a(0.14 * g)})`,
      };
    case "liquid": {
      const mercury = p.variant === "mercury";
      const crystal = p.variant === "crystal";
      const frost = num("frost");
      const saturate = mercury ? 30 : 170;
      return {
        "--mat-fill": pct(num("fill")),
        // Floating panels sit over busy content: they keep enough body to be read.
        "--mat-fill-overlay": pct(Math.max(num("fill") + 34, 62)),
        "--mat-fill-floating": pct(Math.max(num("fill") + 50, 80)),
        "--mat-backdrop": `blur(${frost + 6}px) saturate(${saturate}%)`,
        "--mat-backdrop-live": `url(#bibz-liquid) blur(${frost}px) saturate(${saturate}%) brightness(${mercury ? 1.12 : 1.05})`,
        "--mat-sheen": `${crystal ? `linear-gradient(125deg, oklch(1 0 0 / ${a(0.45 * g)}), transparent 30%), ` : ""}radial-gradient(circle at var(--mx, 22%) var(--my, 0%), oklch(1 0 0 / ${a(0.3 * g)}), transparent 45%)`,
        "--mat-rim": `inset 1.5px 1.5px 0 oklch(1 0 0 / ${a(0.75 * g)}), inset -1px -1px 0 oklch(1 0 0 / ${a(0.3 * g)}), inset 0 0 24px oklch(1 0 0 / ${a(0.14 * g)})`,
        "--mat-rim-control": `inset 1px 1px 0 oklch(1 0 0 / ${a(0.6 * g)}), inset -1px -1px 0 oklch(1 0 0 / ${a(0.22 * g)}), 0 4px 14px -6px oklch(0 0 0 / ${a(0.35 * g)})`,
        "--mat-text-shadow": "0 1px 2px oklch(0 0 0 / 0.25)",
      };
    }
    case "pixel": {
      const cell = Math.max(2, Math.round(num("cell") / 4));
      const alpha = (num("dither") / 100) * 0.22 * g;
      return {
        "--mat-cell": `${num("cell")}px`,
        "--mat-sheen": ditherImage(cell, `rgba(0,0,0,${a(alpha)})`),
        "--mat-sheen-dark": ditherImage(cell, `rgba(255,255,255,${a(alpha * 0.7)})`),
        "--mat-rim": "0 0 0 0 transparent",
      };
    }
    case "holo": {
      const al = (num("iris") / 100) * 0.5 * g;
      const stops = ["255,154,213", "154,208,255", "184,255,218", "255,243,161", "255,179,138", "255,154,213"]
        .map((c) => `rgba(${c},${a(al)})`)
        .join(", ");
      return {
        "--mat-fill": pct(num("fill")),
        // Floating panels sit over busy content: they keep enough body to be read.
        "--mat-fill-overlay": pct(Math.max(num("fill") + 34, 62)),
        "--mat-fill-floating": pct(Math.max(num("fill") + 50, 80)),
        "--mat-backdrop": "blur(14px) saturate(140%)",
        "--mat-sheen": `conic-gradient(from ${num("hue")}deg at var(--mx, 50%) var(--my, 50%), ${stops})`,
        "--mat-rim": `inset 0 1px 0 0 oklch(1 0 0 / ${a(0.6 * g)})`,
      };
    }
    case "riso": {
      const m = num("misregister") * g;
      return {
        "--mat-sheen": noiseImage(0.9, 2, (num("grain") / 100) * 0.35 * g, 160),
        "--mat-sheen-dark": noiseImage(0.9, 2, (num("grain") / 100) * 0.5 * g, 160),
        "--mat-offset": `${m.toFixed(1)}px`,
        "--mat-shadow": `${m.toFixed(1)}px ${(m * 0.7).toFixed(1)}px 0 color-mix(in oklab, var(--primary) 75%, transparent)`,
      };
    }
    case "paper":
      return {
        "--mat-sheen": noiseImage(0.035, 4, (num("grain") / 100) * 0.3 * g, 440),
        "--mat-sheen-dark": noiseImage(0.035, 4, (num("grain") / 100) * 0.45 * g, 440),
        "--mat-shadow": "0 0 0 0 transparent",
      };
    case "clay": {
      const k = (num("puff") / 100) * g;
      return {
        "--mat-shadow": `inset 5px 5px 10px oklch(1 0 0 / ${a(0.45 + k * 0.35)}), inset -6px -6px 14px oklch(0.35 0.05 50 / ${a(0.12 * k)}), 10px 16px 30px -8px oklch(0.35 0.05 50 / ${a(0.25 * k)})`,
        "--mat-inset": `inset 3px 3px 6px oklch(0.35 0.05 50 / ${a(0.16 * k)}), inset -3px -3px 6px oklch(1 0 0 / ${a(0.7 * k)})`,
        "--mat-shadow-control": `inset 2px 2px 4px oklch(1 0 0 / 0.6), inset -3px -3px 6px oklch(0 0 0 / ${a(0.08 * k)}), 3px 5px 10px -2px oklch(0.35 0.05 50 / ${a(0.22 * k)})`,
      };
    }
    default:
      return {};
  }
}
