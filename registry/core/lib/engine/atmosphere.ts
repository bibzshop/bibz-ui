/**
 * Atmosphere: what the whole interface is made of, independent of the style.
 * A backdrop (a gradient, a mesh, an aurora, a dot grid) paints the page
 * ground. Then each kind of thing on screen picks its own finish, a texture
 * and an amount: the ground, the big blocks (every `surface-*`), the primary
 * controls, the secondary ones, the data (charts, gauges, meters, progress)
 * and a film over everything. "Paper on the cards, dots on the charts, grain
 * on the primary buttons" is one atmosphere, on flat, Notion or glass alike.
 * The screen itself takes a vignette and a pointer glow.
 *
 * Every output is a plain CSS image list. Overlays are drawn in
 * `currentColor` (the text colour of whatever wears them), so they read on a
 * light card, a dark one and an accent button alike, and stay under the
 * label. Data takes the texture as a mask: the fill itself becomes dots,
 * grain, fibre, lines or pixels, in its own colour.
 */

export const BACKDROPS = [
  { id: "style", name: "Style", description: "Whatever the style paints." },
  { id: "plain", name: "Plain", description: "The page colour, nothing else." },
  { id: "gradient", name: "Gradient", description: "A soft light falling from a corner in the accent colours." },
  { id: "mesh", name: "Mesh", description: "Soft radial blobs of the accent colours." },
  { id: "aurora", name: "Aurora", description: "A slow drifting mesh (still under reduced motion)." },
  { id: "orbs", name: "Orbs", description: "Three large saturated orbs: what glass and liquid refract." },
  { id: "shapes", name: "Shapes", description: "Bold flat shapes, poster-like, for brutalist and riso." },
  { id: "grid", name: "Dot grid", description: "A fine, faint dot grid under a soft light, fading out." },
] as const;

export const TEXTURES = [
  { id: "none", name: "None", description: "Plain." },
  { id: "noise", name: "Grain", description: "Film grain: fine light and dark specks." },
  { id: "paper", name: "Paper", description: "Paper fibre lit from the top left." },
  { id: "halftone", name: "Dots", description: "A halftone screen at 45°, as printed." },
  { id: "scan", name: "Lines", description: "Fine horizontal scanlines." },
  { id: "pixel", name: "Pixel", description: "An ordered dither that shades the bottom edge in pixels." },
] as const;

/** The kinds of things a finish can go on, from the page up to a film over the screen. */
export const TARGETS = [
  { id: "ground", name: "Ground", description: "The page behind everything." },
  { id: "blocks", name: "Big blocks", description: "Cards, panels, menus, popovers, dialogs, sheets." },
  {
    id: "primary",
    name: "Primary",
    description: "Primary and destructive buttons, the selected tab, checked switches, default badges, slider ranges.",
  },
  {
    id: "secondary",
    name: "Secondary",
    description: "Outline, secondary and soft buttons, fields, tab bars, quiet badges.",
  },
  {
    id: "data",
    name: "Data",
    description: "Chart bars, areas and slices, sparklines, progress bars, meters, status bars, rings.",
  },
  { id: "film", name: "Film", description: "A fixed layer over the whole screen, text included." },
] as const;

export type BackdropId = (typeof BACKDROPS)[number]["id"];
export type TextureId = (typeof TEXTURES)[number]["id"];
export type TargetId = (typeof TARGETS)[number]["id"];

/** What one target is made of. */
export interface Finish {
  readonly texture: TextureId;
  /** 0-1. */
  readonly amount: number;
}

export interface Atmosphere {
  readonly backdrop: BackdropId;
  /** Up to three colours for the backdrop; empty = the chart colours. */
  readonly colors: readonly string[];
  readonly targets: Readonly<Record<TargetId, Finish>>;
  /** Darkened screen edges, 0-1, drawn on the film. */
  readonly vignette: number;
  /** A soft light under the pointer, 0-1, drawn on the ground. */
  readonly glow: number;
}

export const NO_FINISH: Finish = { texture: "none", amount: 0 };

const allTargets = (pick: (id: TargetId) => Finish) =>
  Object.fromEntries(TARGETS.map((t) => [t.id, pick(t.id)])) as Record<TargetId, Finish>;

export const DEFAULT_ATMOSPHERE: Atmosphere = {
  backdrop: "style",
  colors: [],
  targets: allTargets(() => NO_FINISH),
  vignette: 0,
  glow: 0,
};

/** A finish's amount when a theme names only the texture (`"data": "halftone"`). */
const DEFAULT_AMOUNT = 0.6;

const clamp01 = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);
const isTexture = (x: unknown): x is TextureId => TEXTURES.some((t) => t.id === x);

function parseFinish(value: unknown): Finish {
  if (isTexture(value)) return value === "none" ? NO_FINISH : { texture: value, amount: DEFAULT_AMOUNT };
  if (typeof value !== "object" || value === null) return NO_FINISH;
  const v = value as Record<string, unknown>;
  const amount = v.amount === undefined ? DEFAULT_AMOUNT : clamp01(v.amount);
  return isTexture(v.texture) && v.texture !== "none" && amount > 0 ? { texture: v.texture, amount } : NO_FINISH;
}

/**
 * The first model (one set of `shaders` amounts, a `reach` per target, or a
 * single `layer`), read as finishes: each target takes the strongest texture
 * it reached, at the amount it reached it.
 */
const LEGACY_LAYER: Record<string, TargetId> = { under: "ground", surfaces: "blocks", over: "film" };
const LEGACY_REACH: Record<TargetId, number> = { ground: 1, blocks: 0.5, primary: 0.5, secondary: 0, data: 1, film: 0 };

function legacyTargets(shaders: Record<string, unknown>, reach: unknown, layer: unknown) {
  const r: Record<string, unknown> =
    typeof reach === "object" && reach !== null
      ? (reach as Record<string, unknown>)
      : typeof layer === "string" && LEGACY_LAYER[layer]
        ? { [LEGACY_LAYER[layer]]: 1 }
        : LEGACY_REACH;
  const strongest = TEXTURES.filter((t) => t.id !== "none")
    .map((t) => ({ texture: t.id, amount: clamp01(shaders[t.id]) }))
    .sort((a, b) => b.amount - a.amount)[0];
  return allTargets((id) => {
    const amount = (strongest?.amount ?? 0) * clamp01(r[id]);
    return strongest && amount > 0 ? { texture: strongest.texture, amount: Number(amount.toFixed(2)) } : NO_FINISH;
  });
}

export function parseAtmosphere(value: unknown): Atmosphere {
  const v = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const shaders = (typeof v.shaders === "object" && v.shaders !== null ? v.shaders : {}) as Record<string, unknown>;
  const given = (typeof v.targets === "object" && v.targets !== null ? v.targets : null) as Record<
    string,
    unknown
  > | null;
  return {
    backdrop: BACKDROPS.some((b) => b.id === v.backdrop) ? (v.backdrop as BackdropId) : "style",
    colors: Array.isArray(v.colors) ? v.colors.filter((c): c is string => typeof c === "string").slice(0, 3) : [],
    targets: given ? allTargets((id) => parseFinish(given[id])) : legacyTargets(shaders, v.reach, v.layer),
    vignette: clamp01(v.vignette ?? shaders.vignette),
    glow: clamp01(v.glow ?? shaders.glow),
  };
}

/* ── textures ─────────────────────────────────────────────────────────────── */

interface Layer {
  readonly image: string;
  readonly size: string;
  readonly position?: string;
  readonly repeat?: string;
}

const n3 = (x: number) => Number(x.toFixed(3));

const svg = (body: string, w: number, h = w) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`,
  )}")`;

/** `currentColor` at `alpha`: the ink of every patterned overlay. */
const ink = (alpha: number) => `color-mix(in oklab, currentColor ${n3(alpha * 100)}%, transparent)`;

/**
 * Film grain, after the grainy-gradient recipe (fractal noise around 0.65,
 * three octaves, pushed to near black and white): every speck is either dark
 * or light at the same alpha, the middle tones are dropped, so it reads on any
 * colour, dark buttons included, without greying it.
 */
function grain(alpha: number): string {
  const a = n3(alpha);
  const ramp = [a, a, n3(alpha * 0.7), n3(alpha * 0.25), 0, n3(alpha * 0.25), n3(alpha * 0.7), a, a].join(" ");
  const step = ["R", "G", "B"].map((c) => `<feFunc${c} type='discrete' tableValues='0 1'/>`).join("");
  return svg(
    `<filter id='g' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0'/><feComponentTransfer>${step}<feFuncA type='table' tableValues='${ramp}'/></feComponentTransfer></filter><rect width='100%' height='100%' filter='url(#g)'/>`,
    200,
  );
}

/**
 * Paper, after the classic SVG recipe (fractal noise lit by a distant light
 * from the top left), tuned finer than the "rough paper" version: noise
 * stretched three to one so the relief reads as the fibre of printing stock,
 * a low surface and a high light so it stays quiet under text. `body` turns
 * the lit relief into the output.
 */
const PAPER_FLAT = Math.sin((50 * Math.PI) / 180);
const paperRelief = (body: string) =>
  svg(
    `<filter id='p' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.1 0.3' numOctaves='4' stitchTiles='stitch'/><feDiffuseLighting lighting-color='white' surfaceScale='1.2'><feDistantLight azimuth='45' elevation='50'/></feDiffuseLighting>${body}</filter><rect width='100%' height='100%' filter='url(#p)'/>`,
    300,
  );

/** Lit fibre as an overlay: the lit side lightens, the shaded side darkens, the flat sheet is untouched. */
function paper(alpha: number): string {
  const a = n3(alpha);
  const k = 1.7;
  return paperRelief(
    `<feComponentTransfer><feFuncR type='linear' slope='${k}' intercept='${n3(0.5 - PAPER_FLAT * k)}'/></feComponentTransfer><feColorMatrix values='1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0'/><feComponentTransfer><feFuncA type='table' tableValues='${a} ${n3(alpha * 0.45)} 0 ${n3(alpha * 0.45)} ${a}'/></feComponentTransfer>`,
  );
}

/** Fibre as a coverage mask: the ink thins where the fibres catch the light, like ink on uncoated stock. */
function paperMask(depth: number): string {
  const d = (x: number) => n3(1 - depth * x);
  return paperRelief(
    `<feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0'/><feComponentTransfer><feFuncA type='table' tableValues='1 1 1 1 ${d(0.35)} ${d(1)}'/></feComponentTransfer>`,
  );
}

/** A coverage mask from grain: opaque where the noise is low, down to `1 - depth` where it is high. */
function grainMask(depth: number): string {
  return svg(
    `<filter id='g' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -${n3(depth * 2)} 0 0 0 ${n3(1 + depth * 0.5)}'/></filter><rect width='100%' height='100%' filter='url(#g)'/>`,
    200,
  );
}

/**
 * A halftone screen at 45°, the angle print uses because it hides the grid
 * best: two square grids, the second shifted by half a cell. The amount sets
 * both the dot and its ink, as tone sets the dot in print.
 */
function halftone(a: number): Layer[] {
  const step = 6;
  const dot = `radial-gradient(circle at 50% 50%, ${ink(0.08 + a * 0.22)} 0 ${n3(0.7 + a * 0.55)}px, transparent ${n3(1.2 + a * 0.55)}px)`;
  return [
    { image: dot, size: `${step}px ${step}px` },
    { image: dot, size: `${step}px ${step}px`, position: `${step / 2}px ${step / 2}px` },
  ];
}

/** The same 45° screen as a mask: the bar is made of dots over a faint tint of itself. */
function halftoneMask(a: number): Layer {
  const s = 6;
  const r = n3(1.45 + (1 - a) * 0.6);
  const corners = [
    [0, 0],
    [s, 0],
    [0, s],
    [s, s],
  ]
    .map(([x, y]) => `<circle cx='${x}' cy='${y}' r='${r}'/>`)
    .join("");
  return {
    image: svg(
      `<rect width='${s}' height='${s}' fill-opacity='${n3(1 - a * 0.85)}'/><circle cx='${s / 2}' cy='${s / 2}' r='${r}'/>${corners}`,
      s,
    ),
    size: "auto",
  };
}

/** 8×8 Bayer ranks (0-63): the order in which the cells of an ordered dither switch on. */
const BAYER = [
  [0, 32, 8, 40, 2, 34, 10, 42],
  [48, 16, 56, 24, 50, 18, 58, 26],
  [12, 44, 4, 36, 14, 46, 6, 38],
  [60, 28, 52, 20, 62, 30, 54, 22],
  [3, 35, 11, 43, 1, 33, 9, 41],
  [51, 19, 59, 27, 49, 17, 57, 25],
  [15, 47, 7, 39, 13, 45, 5, 37],
  [63, 31, 55, 23, 61, 29, 53, 21],
];
const PX = 2;

/** One row of an ordered dither at `coverage`, as a horizontal stripe of cells in `color`. */
function ditherRow(row: number, coverage: number, color: string): string {
  const stops: string[] = [];
  for (let x = 0; x < 8; x++) {
    const on = (BAYER[row % 8]?.[x] ?? 0) < coverage * 64;
    stops.push(`${on ? color : "transparent"} ${x * PX}px ${(x + 1) * PX}px`);
  }
  return `linear-gradient(90deg, ${stops.join(", ")})`;
}

/**
 * Pixel: an ordered dither is only beautiful when it renders a ramp (a flat
 * area just shows its grid, like a transparency checkerboard). So it shades
 * an edge: `coverage(i)` gives each row's share of cells, counted from the
 * bottom, over a band that grows with the amount.
 */
function pixelRamp(a: number, color: string, coverage: (i: number, rows: number) => number): Layer[] {
  const rows = Math.round(4 + a * 6);
  return Array.from({ length: rows }, (_, i) => ({
    image: ditherRow(i, coverage(i, rows), color),
    size: `${PX * 8}px ${PX}px`,
    position: `0 calc(100% - ${i * PX}px)`,
    repeat: "repeat-x",
  }));
}

/** A texture drawn over a target, `a` 0-1. */
function overlay(id: TextureId, a: number): Layer[] {
  switch (id) {
    case "noise":
      return [{ image: grain(0.12 + a * 0.43), size: "auto" }];
    case "paper":
      return [{ image: paper(0.08 + a * 0.26), size: "auto" }];
    case "halftone":
      return halftone(a);
    case "scan":
      return [
        {
          image: `repeating-linear-gradient(to bottom, ${ink(0.05 + a * 0.17)} 0 1px, transparent 1px 3px)`,
          size: "auto",
        },
      ];
    case "pixel":
      // Densest along the bottom edge, gone at the top of the band: a pixel shade.
      return pixelRamp(a, ink(0.12 + a * 0.2), (i, rows) => 0.75 * (1 - i / rows));
    default:
      return [];
  }
}

/**
 * A texture as a coverage mask for data fills, `a` 0-1. Pixel dissolves the
 * bar towards its baseline, the value end stays crisp: a solid layer over the
 * top, the dither ramp under it (the layers add up).
 */
function mask(id: TextureId, a: number): Layer[] {
  switch (id) {
    case "noise":
      return [{ image: grainMask(0.2 + a * 0.6), size: "auto" }];
    case "paper":
      return [{ image: paperMask(0.25 + a * 0.6), size: "auto" }];
    case "halftone":
      return [halftoneMask(0.3 + a * 0.7)];
    case "scan":
      return [
        {
          image: `repeating-linear-gradient(to bottom, #000 0 2px, rgb(0 0 0 / ${n3(0.85 - a * 0.7)}) 2px 3px)`,
          size: "auto",
        },
      ];
    case "pixel": {
      // Whole above the band, thinning out towards the baseline.
      const ramp = pixelRamp(a, "#000", (i, rows) => 1 - (0.4 + a * 0.5) * (1 - (i + 1) / (rows + 1)));
      return [
        {
          image: "linear-gradient(#000, #000)",
          size: `100% calc(100% - ${ramp.length * PX}px)`,
          position: "0 0",
          repeat: "no-repeat",
        },
        ...ramp,
      ];
    }
    default:
      return [];
  }
}

/* ── backdrops ────────────────────────────────────────────────────────────── */

function backdropLayers(a: Atmosphere): Layer[] {
  // The chart colours, not the primary: a style's primary is often near black
  // or white, which paints grey blobs; a palette's first chart colour is its accent.
  const [c1, c2, c3] = [
    a.colors[0] ?? "var(--chart-1, var(--primary))",
    a.colors[1] ?? "var(--chart-2, var(--primary))",
    a.colors[2] ?? "var(--chart-4, var(--chart-2, var(--primary)))",
  ];
  // Mixed and interpolated in Oklab: two hues meet through a colour, never through the grey of sRGB.
  const mix = (c: string, p: number) => `color-mix(in oklab, ${c} ${p}%, transparent)`;
  const whole = (...images: string[]) => images.map((image) => ({ image, size: "auto" }));
  switch (a.backdrop) {
    case "gradient":
      return whole(
        `radial-gradient(120% 90% at 100% 0% in oklab, ${mix(c1, 36)}, transparent 62%)`,
        `radial-gradient(90% 80% at 0% 100% in oklab, ${mix(c2, 28)}, transparent 60%)`,
        `linear-gradient(160deg in oklab, transparent 35%, ${mix(c3, 12)})`,
      );
    case "mesh":
      return whole(
        `radial-gradient(40% 50% at 12% 18% in oklab, ${mix(c2, 44)}, transparent)`,
        `radial-gradient(45% 55% at 88% 24% in oklab, ${mix(c1, 42)}, transparent)`,
        `radial-gradient(55% 50% at 55% 100% in oklab, ${mix(c3, 38)}, transparent)`,
      );
    case "aurora":
      return [
        `radial-gradient(closest-side at 30% 35% in oklab, ${mix(c2, 72)}, transparent)`,
        `radial-gradient(closest-side at 70% 55% in oklab, ${mix(c1, 64)}, transparent)`,
        `radial-gradient(closest-side at 45% 78% in oklab, ${mix(c3, 54)}, transparent)`,
      ].map((image) => ({ image, size: "160% 160%" }));
    case "orbs": {
      // Lit from the top left: a pale core, the full colour, a soft edge.
      const orb = (c: string, at: string, r: string) =>
        `radial-gradient(circle ${r} at ${at} in oklab, color-mix(in oklab, ${c} 55%, white), ${c} 56%, transparent 72%)`;
      return whole(orb(c1, "8% 6%", "26vmax"), orb(c2, "96% 38%", "22vmax"), orb(c3, "40% 104%", "30vmax"));
    }
    case "shapes":
      return whole(
        `radial-gradient(circle 15vmax at 10% 10%, ${c1} 99%, transparent)`,
        `radial-gradient(circle 11vmax at 92% 46%, transparent 70%, ${c2} 71% 99%, transparent)`,
        `linear-gradient(172deg, transparent 84%, ${c3} 84%)`,
      );
    case "grid":
      // As the "barely there" grids do it: a 1px dot every 18px at a fifth of
      // the text colour, under a faint light from the top, faded out by the
      // page colour laid over it (the ground cannot take a mask).
      return [
        { image: `radial-gradient(70% 50% at 50% 0% in oklab, ${mix(c1, 10)}, transparent)`, size: "auto" },
        {
          image:
            "radial-gradient(ellipse 90% 75% at 50% 0%, transparent 15%, color-mix(in oklab, var(--background) 65%, transparent) 55%, var(--background) 95%)",
          size: "auto",
        },
        {
          image:
            "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--foreground) 22%, transparent) 0.9px, transparent 1.25px)",
          size: "18px 18px",
        },
      ];
    default:
      return [];
  }
}

/* ── output ───────────────────────────────────────────────────────────────── */

/** The custom property each in-page target reads. */
const TARGET_VAR = {
  blocks: "--atmosphere-surface",
  primary: "--atmosphere-primary",
  secondary: "--atmosphere-secondary",
  data: "--atmosphere-data",
} as const;
type InPage = keyof typeof TARGET_VAR;
const IN_PAGE = Object.keys(TARGET_VAR) as InPage[];

const list = (layers: readonly Layer[], key: "image" | "size" | "position" | "repeat") =>
  layers.map((l) => l[key] ?? (key === "position" ? "0 0" : key === "repeat" ? "repeat" : "auto")).join(", ");

/** `--name`, `--name-size`, and `-position` / `-repeat` when a layer needs them. */
function write(vars: Record<string, string>, name: string, layers: readonly Layer[]) {
  vars[name] = list(layers, "image");
  vars[`${name}-size`] = list(layers, "size");
  if (layers.some((l) => l.position)) vars[`${name}-position`] = list(layers, "position");
  if (layers.some((l) => l.repeat)) vars[`${name}-repeat`] = list(layers, "repeat");
}

/**
 * The CSS custom properties and data attributes of an atmosphere:
 *
 *   --atmosphere-under              the page ground: its finish over the backdrop
 *   --atmosphere-surface            added to every surface's sheen (blocks)
 *   --atmosphere-primary/secondary  a control's background image
 *   --atmosphere-data               a mask on data fills
 *   --atmosphere-over               a fixed film over the UI
 *
 * each with its `-size` (and `-position`, `-repeat` when needed) list.
 * `data-atmosphere` lists the in-page targets that have a finish, so
 * `engine.css` only touches them when there is something to draw.
 */
export function atmosphereOutput(atmosphere: Atmosphere, gain = 1) {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string | null> = { "data-backdrop": null, "data-shade": null, "data-atmosphere": null };
  const amountOf = (target: TargetId) => {
    const f = atmosphere.targets[target];
    const a = Math.min(1, f.amount * gain);
    return f.texture === "none" || a <= 0.001 ? null : a;
  };
  const finish = (target: TargetId, draw: (id: TextureId, a: number) => Layer[]) => {
    const a = amountOf(target);
    return a === null ? [] : draw(atmosphere.targets[target].texture, a);
  };

  const glow = Math.min(1, atmosphere.glow * gain);
  const vignette = Math.min(1, atmosphere.vignette * gain);
  const ground = finish("ground", overlay);
  if (glow > 0.001)
    ground.unshift({
      image: `radial-gradient(560px circle at var(--pointer-x, 50%) var(--pointer-y, 40%), color-mix(in oklab, var(--primary) ${Math.round(glow * 40)}%, transparent), transparent 70%)`,
      size: "auto",
    });
  const film = finish("film", overlay);
  if (vignette > 0.001)
    film.push({
      image: `radial-gradient(ellipse 120% 100% at 50% 45%, transparent 42%, oklch(0.12 0 0 / ${n3(vignette * 0.6)}))`,
      size: "auto",
    });

  const backdrop = backdropLayers(atmosphere);
  const under = [...ground, ...backdrop];
  if (atmosphere.backdrop !== "style" || under.length) {
    attrs["data-backdrop"] = atmosphere.backdrop;
    if (under.length) write(vars, "--atmosphere-under", under);
    else vars["--atmosphere-under"] = "none";
    if (atmosphere.backdrop === "aurora") {
      // The page drifts the ground on its own composited layer (engine.css);
      // the body keeps only the still finish, so nothing repaints per frame.
      vars["--atmosphere-drift"] = list(backdrop, "image");
      if (ground.length) write(vars, "--atmosphere-under-still", ground);
      else vars["--atmosphere-under-still"] = "none";
    }
  }
  if (film.length) {
    attrs["data-shade"] = "over";
    write(vars, "--atmosphere-over", film);
  }
  const reached = IN_PAGE.filter((t) => amountOf(t) !== null);
  for (const target of reached) write(vars, TARGET_VAR[target], finish(target, target === "data" ? mask : overlay));
  if (reached.length) attrs["data-atmosphere"] = reached.join(" ");
  return { vars, attrs };
}
