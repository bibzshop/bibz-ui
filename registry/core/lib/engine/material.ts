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
import { noiseImage } from "./textures";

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
    description:
      "An 8-bit game interface: stepped corners, square ink frames, hard shadows; overlays deploy cell by cell.",
    reveal: "pixel",
    backdrop: false,
    params: [
      { key: "cell", name: "Pixel size", min: 2, max: 6, step: 1, default: 3 },
      { key: "steps", name: "Corner steps", min: 0, max: 4, step: 1, default: 2 },
      { key: "depth", name: "Shadow", min: 0, max: 3, step: 1, default: 1 },
    ],
  },
  {
    id: "riso",
    name: "Riso",
    description: "Two-ink print: crisp ink lines, a second colour plate slightly out of register behind the shapes.",
    reveal: "print",
    backdrop: false,
    params: [
      { key: "misregister", name: "Misregister", min: 0, max: 8, step: 0.5, default: 3 },
      { key: "grain", name: "Grain", min: 0, max: 100, step: 1, default: 40 },
    ],
  },
  {
    id: "paper",
    name: "Paper",
    description: "Matte paper stock: warm, even, with crisp cut edges and ink lines; overlays are inked in.",
    reveal: "ink",
    backdrop: false,
    params: [{ key: "grain", name: "Tooth", min: 0, max: 100, step: 1, default: 40 }],
  },
  {
    id: "clay",
    name: "Clay",
    description: "Soft inflated volumes lit from the top left; overlays puff out of their trigger.",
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
 * A white whose alpha follows the lightness of the surface it sits on: a lit
 * rim on a pale pane, a faint one on a dark pane (where full white glares).
 * `lo` is the alpha over black, `hi` over white.
 */
const lit = (lo: number, hi: number) =>
  `oklch(from var(--surface-raised) 1 0 0 / calc(${lo.toFixed(3)} + l * ${(hi - lo).toFixed(3)}))`;

/**
 * Paper sheets lying on the desk, as a stack seen from above: a tight
 * contact shadow (layered, tinted by the ink rather than black, after
 * Comeau), then `sheets` more sheets peeking out under the bottom edge, each
 * a little smaller, its cut edge drawn as a hairline, and a soft ambient
 * shadow under the pile. Menus are a single slip; cards sit on one more
 * sheet; dialogs on two.
 */
function paperStack(sheets: number, gain: number): string {
  const ink = (x: number) =>
    `color-mix(in oklab, var(--foreground) ${Math.round(x * Math.min(1, gain) * 100)}%, transparent)`;
  const out = [`0 1px 1px 0 ${ink(0.14)}`, `0 2px 4px 0 ${ink(0.08)}`];
  for (let i = 1; i <= sheets; i++) {
    const sheet = `oklch(from var(--surface-raised) calc(l - ${(0.018 * i).toFixed(3)}) c h)`;
    out.push(`0 ${5 * i}px 0 ${-3 * i}px ${sheet}`, `0 ${5 * i}px 0 ${1 - 3 * i}px ${ink(0.2)}`);
  }
  out.push(`0 ${6 + 6 * sheets}px ${14 + 10 * sheets}px -8px ${ink(0.22)}`);
  return out.join(", ");
}

/**
 * A clay volume over `base`, after the claymorphism recipe (Malewicz, Bece):
 * a short, tight drop shadow, a dark inner shadow pushed to the bottom right
 * and a light one to the top left, both as strong as the outer one. That
 * inner pair is what reads as a puffed lump instead of a floating card; the
 * drop stays small (offset = blur / 2, one light at the top left) and takes
 * the clay's own hue, darker (Comeau). Alphas follow the clay's lightness so
 * the same recipe holds on white, on a colour and in dark mode.
 */
function clayVolume(base: string, puff: number, scale = 1): string {
  const n = (x: number) => `${Math.round(x * scale)}px`;
  const k = 0.4 + puff * 0.6;
  return [
    `${n(6 * k)} ${n(8 * k)} ${n(16 * k)} 0 oklch(from ${base} calc(l * 0.35) calc(c * 1.2) h / calc(0.5 - l * 0.26))`,
    `${n(1)} ${n(2)} ${n(3)} 0 oklch(from ${base} calc(l * 0.35) c h / calc(0.3 - l * 0.16))`,
    `inset ${n(-6 * k)} ${n(-8 * k)} ${n(14 * k)} 0 oklch(from ${base} calc(l * 0.55) calc(c * 1.2) h / ${a(0.2 + 0.2 * puff)})`,
    `inset ${n(6 * k)} ${n(7 * k)} ${n(12 * k)} 0 oklch(from ${base} 1 0 0 / calc(${a(0.1 + 0.1 * puff)} + l * 0.45))`,
    `inset 0 ${n(1.5)} ${n(1)} 0 oklch(from ${base} 1 0 0 / calc(0.06 + l * 0.4))`,
  ].join(", ");
}

/*
 * Pixel corners. A corner is cut as classic pixel art: `CUT[k][j]` is how many
 * pixels deep column `j` (outermost first) is cut. The silhouette is a union
 * of rectangles, drawn as mask layers; the hard shadow is the same rectangles
 * shifted by the depth, so the mask keeps it (it lies outside the box). The
 * frame is painted, not a border, so it can follow the stairs: four bands and,
 * at each corner, conic gradients anchored there (a staircase is a union of
 * corner quadrants). The cut cells take the shadow's ink: where the mask keeps
 * them, they are the shadow showing round the corner.
 */
const CUT: readonly (readonly number[])[] = [[], [1], [2, 1], [3, 1, 1], [4, 2, 1, 1]];

/** The corner quadrants (in pixels) that cover a staircase given as column depths. */
const quadrants = (depths: readonly number[]) => {
  const out: [number, number][] = [];
  depths.forEach((d, c) => {
    if (d > (depths[c + 1] ?? 0)) out.push([c + 1, d]);
  });
  return out;
};

function pixelCorner(steps: number) {
  const cut = CUT[steps] ?? [];
  const k = cut.length;
  // The silhouette near a corner: one rectangle per column, minus the redundant ones.
  const rects: [number, number][] = [];
  for (let j = 0; j <= k; j++) {
    const r: [number, number] = [j, cut[j] ?? 0];
    if (!rects.some(([x, y]) => x <= r[0] && y <= r[1])) rects.push(r);
  }
  // The frame along the stairs: the cells next to a cut one.
  const isCut = (c: number, r: number) => c < k && r < (cut[c] ?? 0);
  const framed: number[] = [];
  for (let c = 0; c <= k; c++) {
    let d = 0;
    for (let r = 0; r <= k; r++) if (isCut(c, r) || (c > 0 && r > 0 && (isCut(c - 1, r) || isCut(c, r - 1)))) d = r + 1;
    framed.push(d);
  }
  return { rects, frame: quadrants(framed), cut: quadrants(cut) };
}

function pixelVars(u: number, steps: number, depth: number, prefix: string): Record<string, string> {
  const { rects, frame, cut } = pixelCorner(steps);
  const len = (n: number) => (n ? `calc(100% - ${2 * n * u}px)` : "100%");
  const layers = [...rects, ...rects];
  const at = (d: number) =>
    layers.map((_, i) => (i < rects.length || !d ? "50% 50%" : `calc(50% + ${d}px) calc(50% + ${d}px)`)).join(", ");
  const px = (n: number) => `${n * u}px`;
  const far = (n: number) => `calc(100% - ${n * u}px)`;
  const corners = (list: [number, number][], ink: string) =>
    list.flatMap(([w, h]) => [
      `conic-gradient(from 270deg at ${px(w)} ${px(h)}, ${ink} 90deg, #0000 0)`,
      `conic-gradient(at ${far(w)} ${px(h)}, ${ink} 90deg, #0000 0)`,
      `conic-gradient(from 90deg at ${far(w)} ${far(h)}, ${ink} 90deg, #0000 0)`,
      `conic-gradient(from 180deg at ${px(w)} ${far(h)}, ${ink} 90deg, #0000 0)`,
    ]);
  const bands = ["bottom", "top", "right", "left"].map(
    (to) => `linear-gradient(to ${to}, var(--mat-ink) ${u}px, #0000 0)`,
  );
  return {
    [`--mat-px${prefix}-mask`]: layers.map(() => "linear-gradient(#000 0 0)").join(", "),
    [`--mat-px${prefix}-size`]: layers.map(([x, y]) => `${len(x)} ${len(y)}`).join(", "),
    [`--mat-px${prefix}-at`]: at(0),
    [`--mat-px${prefix}-at-1`]: at(depth * u),
    [`--mat-px${prefix}-at-2`]: at(2 * depth * u),
    [`--mat-px${prefix}-frame`]: [
      ...corners(cut, "var(--mat-px-shade)"),
      ...corners(frame, "var(--mat-ink)"),
      ...bands,
    ].join(", "),
  };
}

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
        "--mat-sheen-dark": `linear-gradient(140deg, oklch(1 0 0 / ${a(0.1 * g)}), transparent 42%)`,
        "--mat-rim": `inset 0 1px 0 0 ${lit(0.18 * g, 0.5 * g)}, inset 0 0 0 1px ${lit(0.06 * g, 0.14 * g)}`,
        "--mat-rim-control": `inset 0 1px 0 0 ${lit(0.14 * g, 0.4 * g)}, inset 0 0 0 1px ${lit(0.07 * g, 0.16 * g)}`,
      };
    case "liquid": {
      const mercury = p.variant === "mercury";
      const crystal = p.variant === "crystal";
      const frost = num("frost");
      const saturate = mercury ? 30 : 170;
      const chrome = (x: number) => `oklch(from var(--primary) 1 0 0 / calc(l * ${x}))`;
      // Crystal adds a sharp facet; mercury a satin sheen, lit at the top and
      // the bottom edge only: a horizon across a card would cut its text.
      const facet = (k: number) =>
        crystal
          ? `linear-gradient(125deg, oklch(1 0 0 / ${a(0.4 * k * g)}), transparent 30%), `
          : mercury
            ? `linear-gradient(to bottom, oklch(1 0 0 / ${a(0.3 * k * g)}), oklch(1 0 0 / ${a(0.08 * k * g)}) 14%, transparent 42%, transparent 78%, oklch(1 0 0 / ${a(0.14 * k * g)})), `
            : "";
      const gloss = (k: number) =>
        `${facet(k)}radial-gradient(120% 90% at var(--mx, 20%) var(--my, 0%), oklch(1 0 0 / ${a(0.26 * k * g)}), transparent 55%)`;
      return {
        "--mat-fill": pct(num("fill")),
        // Floating panels sit over busy content: they keep enough body to be read.
        "--mat-fill-overlay": pct(Math.max(num("fill") + 40, 70)),
        "--mat-fill-floating": pct(Math.max(num("fill") + 50, 80)),
        "--mat-backdrop": `blur(${frost + 8}px) saturate(${saturate}%)`,
        // What a live lens adds to its bezel refraction: little blur, so the middle reads clear.
        "--mat-lens-rest": `blur(${frost + 2}px) saturate(${saturate}%) brightness(${mercury ? 1.08 : 1.04})`,
        // Dark glass dims what it lets through: light text stays readable over a bright orb.
        "--mat-backdrop-dark": `blur(${frost + 8}px) saturate(${saturate}%) brightness(0.62)`,
        "--mat-lens-rest-dark": `blur(${frost + 2}px) saturate(${saturate}%) brightness(${mercury ? 0.78 : 0.66})`,
        // The face of a filled button. Mercury is chrome: a bright sky, then a dark horizon
        // under the label, never through it. Its whites follow the accent's lightness, so a
        // dark accent keeps its light label.
        "--mat-lens-face": mercury
          ? `linear-gradient(to bottom, ${chrome(0.9)}, ${chrome(0.4)} 34%, ${chrome(0.22)} 72%, oklch(0.25 0.01 250 / 0.42) 78%, oklch(0.45 0.01 250 / 0.2) 88%, ${chrome(0.6)})`
          : "linear-gradient(to bottom, oklch(1 0 0 / 0.3), oklch(1 0 0 / 0.04) 52%, oklch(0 0 0 / 0.1))",
        "--mat-sheen": gloss(1),
        // On a dark pane the glass catches a little light of its own, so it reads as a lens, not a grey veil.
        "--mat-sheen-dark": `${gloss(0.45)}, linear-gradient(to bottom, oklch(1 0 0 / ${a(0.07 * g)}), oklch(1 0 0 / ${a(0.02 * g)}))`,
        "--mat-rim": `inset 0 1px 0 0 ${lit(0.3 * g, 0.85 * g)}, inset 1px 0 0 0 ${lit(0.1 * g, 0.4 * g)}, inset 0 -1px 0 0 ${lit(0.05 * g, 0.3 * g)}, inset 0 0 0 1px ${lit(0.06 * g, 0.12 * g)}`,
        "--mat-rim-control": `inset 0 1px 0 0 ${lit(0.28 * g, 0.75 * g)}, inset 0 -1px 0 0 ${lit(0.04 * g, 0.25 * g)}, inset 0 0 0 1px ${lit(0.08 * g, 0.16 * g)}`,
        "--mat-text-shadow": `0 1px 2px oklch(from var(--surface-raised) 0.1 0 0 / calc(0.45 - l * 0.45))`,
      };
    }
    case "pixel": {
      const u = num("cell");
      const depth = g > 0 ? num("depth") : 0;
      const card = pixelVars(u, num("steps"), depth, "");
      const hard = (d: number) => `${d * u}px ${d * u}px 0 0 var(--mat-px-shade)`;
      return {
        "--mat-px": `${u}px`,
        "--mat-px-depth": `${depth * u}px`,
        "--mat-cell": `${u * 4}px`,
        "--mat-ink": "var(--foreground)",
        // The shadow is the ink on a light page; on a dark page full ink would glare, so it dims with the ink's lightness.
        "--mat-px-shade": "oklch(from var(--foreground) calc(l * l * 0.42 + (1 - l) * 0.15) c h)",
        ...card,
        // Controls and small parts take a single notch: a full staircase would eat them.
        ...pixelVars(u, Math.min(1, num("steps")), depth, "-sm"),
        "--mat-sheen": card["--mat-px-frame"] ?? "none",
        "--mat-shadow": hard(depth),
        "--mat-shadow-floating": hard(2 * depth),
      };
    }
    case "riso": {
      const m = num("misregister") * g;
      return {
        "--mat-sheen": noiseImage(0.8, 2, (num("grain") / 100) * 0.1 * g, 180),
        "--mat-sheen-dark": noiseImage(0.8, 2, (num("grain") / 100) * 0.14 * g, 180),
        "--mat-offset": `${m.toFixed(1)}px`,
        "--mat-shadow": `${m.toFixed(1)}px ${m.toFixed(1)}px 0 0 color-mix(in oklab, var(--primary) 42%, transparent)`,
        // On dark stock the plate is a fluorescent ink: at the light-page strength it goes muddy.
        "--mat-shadow-dark": `${m.toFixed(1)}px ${m.toFixed(1)}px 0 0 color-mix(in oklab, var(--primary) 72%, transparent)`,
      };
    }
    case "paper": {
      const t = (num("grain") / 100) * g;
      // A fine, even tooth (high frequency, one octave): clouds of low-frequency noise read as dirt.
      const tooth = (alpha: number) => noiseImage(0.9, 1, alpha, 160);
      return {
        "--mat-sheen": `${tooth(0.09 * t)}, linear-gradient(oklch(0.97 0.025 85 / ${a(0.35 * g)}), oklch(0.97 0.025 85 / ${a(0.35 * g)}))`,
        "--mat-sheen-dark": `${tooth(0.12 * t)}, linear-gradient(oklch(0.8 0.03 80 / ${a(0.04 * g)}), oklch(0.8 0.03 80 / ${a(0.04 * g)}))`,
        "--mat-shadow": paperStack(1, g),
        "--mat-shadow-overlay": paperStack(0, g),
        "--mat-shadow-floating": paperStack(2, g),
      };
    }
    case "clay": {
      const k = (num("puff") / 100) * g;
      const volume = (s: number) => clayVolume("var(--surface-raised)", k, s);
      return {
        "--mat-puff": k.toFixed(3),
        "--mat-shadow": volume(1),
        "--mat-shadow-overlay": volume(1.15),
        "--mat-shadow-floating": volume(1.4),
        // Controls are small lumps of their own colour.
        "--mat-clay-primary": clayVolume("var(--primary)", k, 0.55),
        "--mat-clay-destructive": clayVolume("var(--destructive)", k, 0.55),
        "--mat-clay-control": clayVolume("var(--surface-raised)", k, 0.55),
        // Wells (fields, tracks) are pressed into the clay: the light falls inside them.
        "--mat-clay-well": `inset ${Math.round(2 + 2 * k)}px ${Math.round(2 + 3 * k)}px ${Math.round(4 + 6 * k)}px oklch(from var(--background) calc(l - 0.16) calc(c * 1.3) h / 0.55), inset ${Math.round(-2 - 2 * k)}px ${Math.round(-2 - 3 * k)}px ${Math.round(4 + 6 * k)}px oklch(from var(--background) calc(l + 0.08) c h / 0.8)`,
      };
    }
    default:
      return {};
  }
}
