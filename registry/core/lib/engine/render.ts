/**
 * Render: what a tone is drawn with. Plain colour, or the marks of another
 * medium: a dot matrix, pixels, an ordered dither, a halftone screen, engraved
 * lines, grain.
 *
 * One render per page, laid on the same lattice in CSS pixels, so a chart, a
 * progress bar and a picture next to each other read as printed together. A
 * gradient is a DENSITY of marks, never an opacity: that is what separates a
 * dithered fill from a pattern laid over a colour.
 *
 * `texture()` is the only drawing primitive: it returns one tile as an SVG path,
 * used as an SVG `<pattern>` by charts and as a CSS mask by everything else
 * (`renderOutput` writes the masks once per theme, `styles/render.css` says
 * where they go and how strong). Pure: no DOM.
 */

export const RENDERS = [
  { id: "plain", name: "Plain", description: "Flat colour. Nothing between you and the content." },
  { id: "dot", name: "Dots", description: "A dot matrix: tone is the size of the dot." },
  { id: "pixel", name: "Pixels", description: "Square cells with a hair of space between them." },
  { id: "dither", name: "Dither", description: "Two-pixel ordered dithering, the 1-bit screen." },
  { id: "halftone", name: "Halftone", description: "The printer's screen, at 45 degrees." },
  { id: "lines", name: "Lines", description: "Engraving: tone is the weight of the line." },
  { id: "noise", name: "Grain", description: "Fine irregular grain, like a photographic print." },
] as const;
export type RenderId = (typeof RENDERS)[number]["id"];

export const isRender = (x: unknown): x is RenderId => RENDERS.some((r) => r.id === x);

/** 8×8 Bayer ranks (0-63): the order in which the cells of an ordered dither switch on. */
const BAYER8 = [
  0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54,
  22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29,
  53, 21,
];
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** The size of a mark's cell, in px, and how many cells make one period of the tile. */
const GRID: Record<Exclude<RenderId, "plain">, { readonly cell: number; readonly period: number }> = {
  dot: { cell: 6, period: 1 },
  pixel: { cell: 5, period: 4 },
  dither: { cell: 2, period: 8 },
  halftone: { cell: 6, period: 1 },
  lines: { cell: 5, period: 1 },
  noise: { cell: 1.5, period: 24 },
};

/** The lattice step of a render, for anything that has to snap to it (a bar's width, a block of progress). */
export const renderCell = (render: RenderId): number => (render === "plain" ? 1 : GRID[render].cell);

export interface TextureOptions {
  /** The direction the tone changes in; `flat` = the same tone everywhere. */
  readonly along?: "flat" | "x" | "y";
  /** The length of the ramp in px (`along` x or y). */
  readonly length?: number;
  /** 0-1 coverage at a position 0-1 along the ramp (from the top, or from the left). A number is a flat tone. */
  readonly density?: number | ((t: number) => number);
}

export interface Texture {
  readonly width: number;
  readonly height: number;
  /** One path, filled. Cells are merged so a tile stays a single node. */
  readonly d: string;
}

const n2 = (x: number) => String(Math.round(x * 100) / 100);
const disc = (x: number, y: number, r: number) =>
  `M${n2(x - r)} ${n2(y)}a${n2(r)} ${n2(r)} 0 1 0 ${n2(r * 2)} 0a${n2(r)} ${n2(r)} 0 1 0 ${n2(-r * 2)} 0`;
const rect = (x: number, y: number, w: number, h: number) => `M${n2(x)} ${n2(y)}h${n2(w)}v${n2(h)}h${n2(-w)}z`;

/** A repeatable 0-1 value per cell: grain that is the same on the server, on the client and at every render. */
function hash(x: number, y: number): number {
  let h = (Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

const cache = new Map<string, Texture>();

/** One tile of `render`. Tile it from the origin of the element (or of the plot) and the marks line up everywhere. */
export function texture(render: Exclude<RenderId, "plain">, options: TextureOptions = {}): Texture {
  const { along = "flat", length = 120, density = 0.5 } = options;
  const { cell, period } = GRID[render];
  const span = cell * period;
  const flat = along === "flat";
  const long = flat ? span : Math.max(span, Math.ceil(length / cell) * cell);
  const width = along === "x" ? long : span;
  const height = along === "y" ? long : span;
  const toneAt = (t: number) => Math.min(1, Math.max(0, typeof density === "number" ? density : density(t)));
  const steps = Array.from({ length: flat ? 1 : 9 }, (_, i) => n2(toneAt(i / 8))).join();
  const key = `${render}|${along}|${width}|${height}|${steps}`;
  const known = cache.get(key);
  if (known) return known;

  const cols = Math.round(width / cell);
  const rows = Math.round(height / cell);
  const tone = (col: number, row: number) =>
    toneAt(along === "x" ? (col + 0.5) / cols : along === "y" ? (row + 0.5) / rows : 0.5);
  let d = "";

  if (render === "dot") {
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const r = 2.55 * Math.sqrt(tone(x, y));
        if (r >= 0.45) d += disc((x + 0.5) * cell, (y + 0.5) * cell, r);
      }
  } else if (render === "halftone") {
    // Two square grids, the second half a cell off: the 45° screen. Drawn past the edges so it tiles.
    for (let y = -1; y <= rows; y++)
      for (let x = -1; x <= cols; x++)
        for (const shift of [0, 0.5]) {
          const t = along === "x" ? (x + 0.5 + shift) / cols : along === "y" ? (y + 0.5 + shift) / rows : 0.5;
          const r = 2.35 * Math.sqrt(toneAt(Math.min(1, Math.max(0, t))));
          if (r >= 0.4) d += disc((x + 0.25 + shift) * cell, (y + 0.25 + shift) * cell, r);
        }
  } else if (render === "lines") {
    if (flat) {
      // A hatch at 45°, its tile closed on itself.
      const w = cell * Math.min(0.92, toneAt(0.5));
      d = `M0 0L${n2(w)} 0L0 ${n2(w)}zM${n2(cell)} 0L${n2(cell)} ${n2(w)}L${n2(w)} ${n2(cell)}L0 ${n2(cell)}z`;
    } else
      for (let i = 0; i < (along === "x" ? cols : rows); i++) {
        const w = cell * Math.min(0.92, tone(i, i));
        if (w < 0.3) continue;
        const at = (i + 0.5) * cell - w / 2;
        d += along === "x" ? rect(at, 0, w, height) : rect(0, at, width, w);
      }
  } else {
    const on = (x: number, y: number) => {
      const t = tone(x, y);
      if (render === "noise") return hash(x % period, y) < t;
      if (render === "pixel") return ((BAYER4[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5) / 16 < t;
      return ((BAYER8[(y % 8) * 8 + (x % 8)] ?? 0) + 0.5) / 64 < t;
    };
    const mark = render === "pixel" ? cell - 1 : cell;
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        if (!on(x, y)) continue;
        let run = 1;
        if (render !== "pixel") while (x + run < cols && on(x + run, y)) run++;
        d += rect(x * cell, y * cell, mark * run, mark);
        x += run - 1;
      }
  }
  const tile = { width, height, d };
  // A handful of ramps per page; the cap only guards a chart that is resized by hand for minutes.
  if (cache.size > 200) cache.clear();
  cache.set(key, tile);
  return tile;
}

/** A tile as a CSS `url()`, for a mask (or, with `color`, a background-image). */
export const textureUrl = ({ width, height, d }: Texture, color = "#000"): string =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' width='${n2(width)}' height='${n2(height)}'><path fill='${color}' d='${d}'/></svg>`,
  )}")`;

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * The masks a theme writes (each tiles on its own lattice from the top left):
 *
 *   --render-fill   a data fill: the bar itself becomes marks
 *   --render-foot   a control: marks gather along its foot, under the label
 *   --render-fade   a large control with room to show it: marks gather towards its end
 *   --render-rise   a panel: marks gather along the bottom edge
 *   --render-cell   the lattice step
 *
 * A light mark on a dark ground looks larger than it is, so dark takes a third less.
 */
export function renderOutput(render: RenderId, dark: boolean) {
  if (render === "plain") return { vars: {}, attrs: { "data-render": null } };
  const k = dark ? 0.68 : 1;
  const url = (o: TextureOptions) => textureUrl(texture(render, o));
  return {
    vars: {
      "--render-cell": `${renderCell(render)}px`,
      "--render-fill": url({ density: (render === "lines" ? 0.5 : 0.62) * (dark ? 0.82 : 1) }),
      "--render-foot": url({ along: "y", length: 18, density: (t) => 0.8 * k * smooth(t) }),
      "--render-fade": url({ along: "x", length: 96, density: (t) => 0.72 * k * smooth(t) }),
      "--render-rise": url({ along: "y", length: 120, density: (t) => 0.6 * k * smooth(t) }),
    } as Record<string, string>,
    attrs: { "data-render": render as string | null },
  };
}
