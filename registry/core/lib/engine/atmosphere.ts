/**
 * Atmosphere: what the whole interface is made of, independent of the style.
 * A backdrop (a gradient, a mesh, an aurora, a dot grid) paints the page
 * ground; a set of textures (grain, paper, dots, scanlines, pixels, plus the
 * viewport's vignette and pointer glow) each has an amount; and a `reach`
 * says how much of the textures each kind of thing on screen takes: the
 * ground, the big blocks (every `surface-*`), the primary controls, the
 * secondary ones, the data (charts, gauges, meters, progress) and a film over
 * everything. So "dots on the data and the primary buttons, paper on the
 * cards" is one atmosphere, and it works with flat, Notion, glass alike.
 *
 * Every output is a plain CSS image list. Overlays are drawn in
 * `currentColor` (the text colour of whatever wears them), so they read on a
 * light card, a dark one and an accent button alike, and stay under the
 * label. Data takes the texture as a mask: the fill itself becomes dots,
 * grain or pixels.
 */

export const BACKDROPS = [
  { id: "style", name: "Style", description: "Whatever the style paints." },
  { id: "plain", name: "Plain", description: "The page colour, nothing else." },
  { id: "gradient", name: "Gradient", description: "A soft light falling from a corner in the accent colours." },
  { id: "mesh", name: "Mesh", description: "Soft radial blobs of the accent colours." },
  { id: "aurora", name: "Aurora", description: "A slow drifting mesh (still under reduced motion)." },
  { id: "orbs", name: "Orbs", description: "Three large saturated orbs: what glass and liquid refract." },
  { id: "shapes", name: "Shapes", description: "Bold flat shapes, poster-like, for brutalist and riso." },
  { id: "grid", name: "Dot grid", description: "A fine dot grid, like graph paper, fading out from the top." },
] as const;

export const SHADERS = [
  { id: "noise", name: "Grain", description: "Fine film grain, light and dark specks." },
  { id: "paper", name: "Paper", description: "Soft fibre and mottling, like printed stock." },
  { id: "halftone", name: "Dots", description: "A halftone dot screen." },
  { id: "scan", name: "Scanlines", description: "Fine horizontal lines, like a screen." },
  { id: "pixel", name: "Pixel", description: "An ordered dither in square cells." },
  { id: "vignette", name: "Vignette", description: "Darkened edges of the screen." },
  { id: "glow", name: "Pointer glow", description: "A soft light that follows the pointer." },
] as const;

/** What a texture can reach, from the page up to a film over the screen. */
export const REACH = [
  { id: "ground", name: "Ground", description: "The page behind everything." },
  { id: "blocks", name: "Big blocks", description: "Cards, panels, menus, popovers, dialogs, sheets." },
  {
    id: "primary",
    name: "Primary",
    description: "Primary buttons, the selected tab, checked switches, default badges, slider ranges.",
  },
  {
    id: "secondary",
    name: "Secondary",
    description: "Outline, secondary and soft buttons, fields, tab bars, quiet badges.",
  },
  {
    id: "data",
    name: "Data",
    description: "Chart areas and bars, sparklines, progress bars, meters, status bars, rings.",
  },
  { id: "film", name: "Film", description: "A fixed layer over the whole screen, text included." },
] as const;

export type BackdropId = (typeof BACKDROPS)[number]["id"];
export type ShaderId = (typeof SHADERS)[number]["id"];
export type ReachId = (typeof REACH)[number]["id"];
export type Reach = Readonly<Record<ReachId, number>>;

export interface Atmosphere {
  readonly backdrop: BackdropId;
  /** Up to three colours for the backdrop; empty = the accent and the chart colours. */
  readonly colors: readonly string[];
  /** Texture amounts, 0-1. A texture at 0 or absent is off. */
  readonly shaders: Readonly<Partial<Record<ShaderId, number>>>;
  /** How much of the textures each target takes, 0-1. */
  readonly reach: Reach;
}

/** What a theme that sets textures and no reach gets: the ground and the data, blocks and primaries a little. */
export const DEFAULT_REACH: Reach = { ground: 1, blocks: 0.5, primary: 0.5, secondary: 0, data: 1, film: 0 };

export const DEFAULT_ATMOSPHERE: Atmosphere = { backdrop: "style", colors: [], shaders: {}, reach: DEFAULT_REACH };

/** The former single `layer`, read as a reach. */
const LAYER_REACH: Record<string, ReachId> = { under: "ground", surfaces: "blocks", over: "film" };

/** Vignette and glow are about the viewport: never inside a card or a control. */
const VIEWPORT: ReadonlySet<ShaderId> = new Set(["vignette", "glow"]);

const clamp01 = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, Math.min(1, x)) : 0);

const reachOf = (pick: (id: ReachId) => number) =>
  Object.fromEntries(REACH.map((t) => [t.id, pick(t.id)])) as Record<ReachId, number>;

function parseReach(value: unknown, layer: unknown): Reach {
  if (typeof value === "object" && value !== null) {
    const raw = value as Record<string, unknown>;
    return reachOf((id) => clamp01(raw[id]));
  }
  const target = typeof layer === "string" ? LAYER_REACH[layer] : undefined;
  return target ? reachOf((id) => (id === target ? 1 : 0)) : DEFAULT_REACH;
}

export function parseAtmosphere(value: unknown): Atmosphere {
  const v = (typeof value === "object" && value !== null ? value : {}) as Record<string, unknown>;
  const shaders: Partial<Record<ShaderId, number>> = {};
  const raw = (typeof v.shaders === "object" && v.shaders !== null ? v.shaders : {}) as Record<string, unknown>;
  for (const s of SHADERS) {
    const x = clamp01(raw[s.id]);
    if (x > 0) shaders[s.id] = x;
  }
  return {
    backdrop: BACKDROPS.some((b) => b.id === v.backdrop) ? (v.backdrop as BackdropId) : "style",
    colors: Array.isArray(v.colors) ? v.colors.filter((c): c is string => typeof c === "string").slice(0, 3) : [],
    shaders,
    reach: parseReach(v.reach, v.layer),
  };
}

/* ── textures ─────────────────────────────────────────────────────────────── */

interface Layer {
  readonly image: string;
  readonly size: string;
}

const n3 = (x: number) => Number(x.toFixed(3));

const svg = (body: string, w: number, h = w) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'>${body}</svg>`,
  )}")`;

/** `currentColor` at `alpha`: the ink of every patterned overlay. */
const ink = (alpha: number) => `color-mix(in oklab, currentColor ${n3(alpha * 100)}%, transparent)`;

/**
 * A grey ramp (in the red channel) made two-sided: full alpha at both ends,
 * nothing in the middle. `ink` reshapes the grey itself.
 */
const twoSided = (alpha: number, ink = "") => {
  const a = n3(alpha);
  return `<feColorMatrix values='1 0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0'/><feComponentTransfer>${ink}<feFuncA type='table' tableValues='${a} ${a} ${n3(alpha * 0.45)} 0 ${n3(alpha * 0.45)} ${a} ${a}'/></feComponentTransfer>`;
};

const STEP = ["R", "G", "B"].map((c) => `<feFunc${c} type='discrete' tableValues='0 1'/>`).join("");

/**
 * Film grain with both polarities: the noise is split at its middle into
 * dark and light specks, transparent in between, so it reads on any colour
 * without greying it.
 */
function grain(alpha: number): string {
  return svg(
    `<filter id='g' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='3' stitchTiles='stitch'/>${twoSided(alpha, STEP)}</filter><rect width='100%' height='100%' filter='url(#g)'/>`,
    180,
  );
}

/**
 * Paper: stretched noise lit from the top left, so the fibres catch the light
 * on one side and shade on the other. Re-centred on the flat grey, so the
 * sheet itself stays the colour it was.
 */
function paper(alpha: number): string {
  const ramp = `type='linear' slope='1.7' intercept='${n3(0.5 - Math.sin((35 * Math.PI) / 180) * 1.7)}'`;
  return svg(
    `<filter id='g' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='0.04 0.08' numOctaves='5' stitchTiles='stitch'/><feDiffuseLighting lighting-color='white' surfaceScale='1.4'><feDistantLight azimuth='45' elevation='35'/></feDiffuseLighting><feComponentTransfer><feFuncR ${ramp}/></feComponentTransfer>${twoSided(alpha)}</filter><rect width='100%' height='100%' filter='url(#g)'/>`,
    300,
  );
}

/** A coverage mask from noise: opaque where the noise is low, down to `1 - depth` where it is high. */
function grainMask(frequency: number | string, octaves: number, depth: number, size: number): string {
  return svg(
    `<filter id='g' color-interpolation-filters='sRGB'><feTurbulence type='fractalNoise' baseFrequency='${frequency}' numOctaves='${octaves}' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -${n3(depth * 1.7)} 0 0 0 ${n3(1 + depth * 0.35)}'/></filter><rect width='100%' height='100%' filter='url(#g)'/>`,
    size,
  );
}

/** 4×4 Bayer ranks: the order in which the cells of an ordered dither switch. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const PIXEL = 2;

/** The dither as a mask: the lowest-ranked cells drop out as the depth grows (half of them at 1). */
function pixelMask(depth: number): string {
  const cut = depth * 8;
  const cells = BAYER.map((rank, i) =>
    rank < cut
      ? ""
      : `<rect x='${(i % 4) * PIXEL}' y='${Math.floor(i / 4) * PIXEL}' width='${PIXEL}' height='${PIXEL}'/>`,
  ).join("");
  return svg(`<g shape-rendering='crispEdges'>${cells}</g>`, PIXEL * 4);
}

/** A texture drawn over a target, `a` 0-1. */
function overlay(id: ShaderId, a: number): Layer {
  switch (id) {
    case "noise":
      return { image: grain(a * 0.42), size: "auto" };
    case "paper":
      return { image: paper(a * 0.42), size: "auto" };
    case "halftone":
      return {
        image: `radial-gradient(circle at 50% 50%, ${ink(a * 0.32)} 0 1.05px, transparent 1.55px)`,
        size: "5px 5px",
      };
    case "scan":
      return {
        image: `repeating-linear-gradient(to bottom, ${ink(a * 0.16)} 0 1px, transparent 1px 3px)`,
        size: "auto",
      };
    case "pixel":
      return {
        image: `conic-gradient(${ink(a * 0.2)} 25%, transparent 0 50%, ${ink(a * 0.2)} 0 75%, transparent 0)`,
        size: `${PIXEL * 2}px ${PIXEL * 2}px`,
      };
    case "vignette":
      return {
        image: `radial-gradient(ellipse 120% 100% at 50% 45%, transparent 42%, oklch(0.12 0 0 / ${n3(a * 0.6)}))`,
        size: "auto",
      };
    case "glow":
      return {
        image: `radial-gradient(560px circle at var(--pointer-x, 50%) var(--pointer-y, 40%), color-mix(in oklab, var(--primary) ${Math.round(a * 40)}%, transparent), transparent 70%)`,
        size: "auto",
      };
  }
}

/** A texture as a coverage mask for data fills, `a` 0-1; null for the viewport ones. */
function mask(id: ShaderId, a: number): Layer | null {
  switch (id) {
    case "noise":
      return { image: grainMask(0.9, 2, a * 0.75, 160), size: "auto" };
    case "paper":
      return { image: grainMask("0.04 0.08", 4, a * 0.5, 300), size: "auto" };
    case "halftone":
      return {
        image: svg(
          `<rect width='4' height='4' fill-opacity='${n3(1 - a * 0.88)}'/><circle cx='2' cy='2' r='1.45'/>`,
          4,
        ),
        size: "auto",
      };
    case "scan":
      return {
        image: `repeating-linear-gradient(to bottom, #000 0 2px, rgb(0 0 0 / ${n3(1 - a * 0.85)}) 2px 3px)`,
        size: "auto",
      };
    case "pixel":
      return { image: pixelMask(a), size: "auto" };
    default:
      return null;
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
  const mix = (c: string, p: number) => `color-mix(in oklab, ${c} ${p}%, transparent)`;
  const whole = (...images: string[]) => images.map((image) => ({ image, size: "auto" }));
  switch (a.backdrop) {
    case "gradient":
      return whole(
        `radial-gradient(120% 90% at 100% 0%, ${mix(c1, 34)}, transparent 62%)`,
        `radial-gradient(90% 80% at 0% 100%, ${mix(c2, 26)}, transparent 60%)`,
        `linear-gradient(160deg, transparent 35%, ${mix(c3, 10)})`,
      );
    case "mesh":
      return whole(
        `radial-gradient(40% 50% at 12% 18%, ${mix(c2, 42)}, transparent)`,
        `radial-gradient(45% 55% at 88% 24%, ${mix(c1, 40)}, transparent)`,
        `radial-gradient(55% 50% at 55% 100%, ${mix(c3, 36)}, transparent)`,
      );
    case "aurora":
      return [
        `radial-gradient(closest-side at 30% 35%, ${mix(c2, 72)}, transparent)`,
        `radial-gradient(closest-side at 70% 55%, ${mix(c1, 64)}, transparent)`,
        `radial-gradient(closest-side at 45% 78%, ${mix(c3, 54)}, transparent)`,
      ].map((image) => ({ image, size: "160% 160%" }));
    case "orbs": {
      // Lit from the top left: a pale core, the full colour, a soft edge.
      const orb = (c: string, at: string, r: string) =>
        `radial-gradient(circle ${r} at ${at}, color-mix(in oklab, ${c} 55%, white), ${c} 56%, transparent 72%)`;
      return whole(orb(c1, "8% 6%", "26vmax"), orb(c2, "96% 38%", "22vmax"), orb(c3, "40% 104%", "30vmax"));
    }
    case "shapes":
      return whole(
        `radial-gradient(circle 15vmax at 10% 10%, ${c1} 99%, transparent)`,
        `radial-gradient(circle 11vmax at 92% 46%, transparent 70%, ${c2} 71% 99%, transparent)`,
        `linear-gradient(172deg, transparent 84%, ${c3} 84%)`,
      );
    case "grid":
      // Fine dots fading out from the top under a faint accent light: the
      // page colour is laid over them, so the falloff works on any ground.
      return [
        { image: `radial-gradient(60% 40% at 50% 0%, ${mix(c1, 9)}, transparent)`, size: "auto" },
        {
          image:
            "radial-gradient(ellipse 85% 75% at 50% 0%, transparent 25%, color-mix(in oklab, var(--background) 92%, transparent))",
          size: "auto",
        },
        {
          image:
            "radial-gradient(circle at 1px 1px, color-mix(in oklab, var(--foreground) 24%, transparent) 0.85px, transparent 1.3px)",
          size: "20px 20px",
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

/** How strong a texture is on each target at full reach: a control carries a label, a block carries text. */
const STRENGTH: Record<ReachId, number> = {
  ground: 0.85,
  blocks: 0.75,
  primary: 0.8,
  secondary: 0.6,
  data: 1,
  film: 0.7,
};

const images = (layers: readonly Layer[]) => layers.map((l) => l.image).join(", ");
const sizes = (layers: readonly Layer[]) => layers.map((l) => l.size).join(", ");

/**
 * The CSS custom properties and data attributes of an atmosphere:
 *
 *   --atmosphere-under              the page ground: textures over the backdrop
 *   --atmosphere-surface            added to every surface's sheen (blocks)
 *   --atmosphere-primary/secondary  a control's background image
 *   --atmosphere-data               a mask on data fills
 *   --atmosphere-over               a fixed film over the UI
 *
 * each with its `-size` list. `data-atmosphere` lists the in-page targets
 * reached, so `engine.css` only touches them when there is something to draw.
 */
export function atmosphereOutput(atmosphere: Atmosphere, gain = 1) {
  const vars: Record<string, string> = {};
  const attrs: Record<string, string | null> = { "data-backdrop": null, "data-shade": null, "data-atmosphere": null };
  const { reach } = atmosphere;
  const active = (Object.entries(atmosphere.shaders) as [ShaderId, number][])
    .map(([id, x]) => [id, Math.min(1, x * gain)] as const)
    .filter(([, x]) => x > 0.001);

  const ground: Layer[] = [];
  const film: Layer[] = [];
  const inPage: Record<InPage, Layer[]> = { blocks: [], primary: [], secondary: [], data: [] };
  for (const [id, x] of active) {
    if (VIEWPORT.has(id)) {
      // Once per screen: on the film when it is reached, else on the ground.
      const r = Math.max(reach.film, reach.ground);
      if (r > 0) (reach.film > 0 ? film : ground).push(overlay(id, x * r));
      continue;
    }
    const at = (target: ReachId) => x * reach[target] * STRENGTH[target];
    if (reach.ground > 0) ground.push(overlay(id, at("ground")));
    if (reach.film > 0) film.push(overlay(id, at("film")));
    for (const target of IN_PAGE) {
      if (reach[target] <= 0) continue;
      const layer = target === "data" ? mask(id, at(target)) : overlay(id, at(target));
      if (layer) inPage[target].push(layer);
    }
  }

  const backdrop = backdropLayers(atmosphere);
  const under = [...ground, ...backdrop];
  if (atmosphere.backdrop !== "style" || under.length) {
    attrs["data-backdrop"] = atmosphere.backdrop;
    vars["--atmosphere-under"] = under.length ? images(under) : "none";
    vars["--atmosphere-under-size"] = under.length ? sizes(under) : "auto";
    if (atmosphere.backdrop === "aurora") {
      // The page drifts the ground on its own composited layer (engine.css);
      // the body keeps only the still textures, so nothing repaints per frame.
      vars["--atmosphere-drift"] = images(backdrop);
      vars["--atmosphere-under-still"] = ground.length ? images(ground) : "none";
      vars["--atmosphere-under-still-size"] = ground.length ? sizes(ground) : "auto";
    }
  }
  if (film.length) {
    attrs["data-shade"] = "over";
    vars["--atmosphere-over"] = images(film);
    vars["--atmosphere-over-size"] = sizes(film);
  }
  const reached = IN_PAGE.filter((t) => inPage[t].length);
  for (const target of reached) {
    vars[TARGET_VAR[target]] = images(inPage[target]);
    vars[`${TARGET_VAR[target]}-size`] = sizes(inPage[target]);
  }
  if (reached.length) attrs["data-atmosphere"] = reached.join(" ");
  return { vars, attrs };
}
