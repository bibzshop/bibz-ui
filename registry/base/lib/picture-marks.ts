/**
 * Picture marks: how a photo is drawn in each render (`lib/engine/render.ts`).
 *
 * The photo is read once per cell of the page's lattice, its tones are stretched
 * so a dark one is not a black square, and each cell becomes a mark: a disc whose
 * size is the tone, a square, a 1-bit pixel, a line whose weight is the tone.
 * Loaded on demand by `picture`: a page in the plain render never downloads it.
 */
import { type RenderId, renderCell } from "@/registry/core/lib/engine/render";
import { parseCssColor, type Rgba, rgbaToCss } from "@/registry/fx/lib/dither-kit/colors";
import { bayer4, bayer8, clamp01, hash } from "@/registry/fx/lib/dither-kit/core";
import { createFrameLoop } from "@/registry/fx/lib/fx-core/frames";

export type PictureTone = "ink" | "color";
export type PictureFit = "cover" | "contain";
export type Marks = Exclude<RenderId, "plain">;

/** Under this, a picture is too small for marks and stays as it is. */
const PLAIN_UNDER = 32;

/** The render and the lattice step of a picture whose shorter side is `side` px; `null` = leave it alone. */
export function pictureGrid(render: Marks, side: number): { render: Marks; cell: number } | null {
  if (side < PLAIN_UNDER) return null;
  // An avatar has no room for dots: the finest 1-bit screen keeps a face a face.
  if (side <= 48) return { render: "dither", cell: 1 };
  const cell = renderCell(render);
  // A thumbnail takes half a step: finer, and still on the page's lattice.
  return { render, cell: side < 128 && cell > 2 ? cell / 2 : cell };
}

const lumaOf = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

export interface Cells {
  readonly cols: number;
  readonly rows: number;
  /** 0-1 per cell, dark to light, stretched to the whole range. */
  readonly tone: Float32Array;
  readonly rgba: Uint8ClampedArray;
  /** The picture has holes: no ground is painted under it. */
  readonly cut: boolean;
}

/**
 * The tones of a small copy of the photo. The darkest and lightest 2% go to the
 * ends, the mean lands near the middle, and each cell is pushed away from its
 * neighbours: a few thousand cells keep an edge only if it is exaggerated.
 */
export function readCells(rgba: Uint8ClampedArray, cols: number, rows: number): Cells {
  const count = cols * rows;
  const lum = new Float32Array(count);
  const bins = new Uint32Array(256);
  let seen = 0;
  let sum = 0;
  let cut = false;
  for (let i = 0, p = 0; i < count; i++, p += 4) {
    const l = lumaOf(rgba[p] ?? 0, rgba[p + 1] ?? 0, rgba[p + 2] ?? 0) / 255;
    lum[i] = l;
    if ((rgba[p + 3] ?? 0) < 128) {
      cut = true;
      continue;
    }
    const bin = Math.round(l * 255);
    bins[bin] = (bins[bin] ?? 0) + 1;
    seen++;
    sum += l;
  }
  const at = (share: number) => {
    let n = 0;
    for (let i = 0; i < 255; i++) {
      n += bins[i] ?? 0;
      if (n >= share * seen) return i / 255;
    }
    return 1;
  };
  const lo = at(0.02);
  const range = Math.max(0.3, at(0.99) - lo);
  const mean = Math.min(0.92, Math.max(0.08, (sum / Math.max(1, seen) - lo) / range));
  const gamma = Math.min(1.7, Math.max(0.55, Math.log(0.48) / Math.log(mean)));

  const tone = new Float32Array(count);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const here = lum[i] ?? 0;
      const around =
        ((lum[x > 0 ? i - 1 : i] ?? 0) +
          (lum[x < cols - 1 ? i + 1 : i] ?? 0) +
          (lum[y > 0 ? i - cols : i] ?? 0) +
          (lum[y < rows - 1 ? i + cols : i] ?? 0)) /
        4;
      tone[i] = clamp01((here + (here - around) * 0.9 - lo) / range) ** gamma;
    }
  return { cols, rows, tone, rgba, cut };
}

/** Where the photo lands in a box, as `object-fit` would put it. */
function place(natural: { w: number; h: number }, w: number, h: number, fit: PictureFit) {
  const scale = (fit === "cover" ? Math.max : Math.min)(w / natural.w, h / natural.h);
  const dw = natural.w * scale;
  const dh = natural.h * scale;
  return { x: (w - dw) / 2, y: (h - dh) / 2, w: dw, h: dh };
}

const surface = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  return canvas;
};

export interface PaintOptions {
  readonly render: Marks;
  readonly tone: PictureTone;
  readonly fit: PictureFit;
  readonly ink: Rgba;
  readonly paper: Rgba;
  /** The ink is lighter than the paper: marks are the lights, not the shadows. */
  readonly light: boolean;
}

/** Draws `img` into `canvas` (`width` × `height` CSS px). Throws when the photo may not be read (another origin). */
export function paintPicture(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  width: number,
  height: number,
  { render, tone, fit, ink, paper, light }: PaintOptions,
): boolean {
  const grid = pictureGrid(render, Math.min(width, height));
  const ctx = canvas.getContext("2d");
  if (!grid || !ctx) return false;
  const { cell } = grid;
  // Marks want device pixels; a wall-sized picture settles for fewer.
  const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(5e6 / (width * height)));

  // The halftone reads two points per cell, a line reads its weight every two pixels.
  const stepX = grid.render === "halftone" ? cell / 2 : grid.render === "lines" ? 2 : cell;
  const stepY = grid.render === "halftone" ? cell / 2 : cell;
  const cols = Math.ceil(width / stepX);
  const rows = Math.ceil(height / stepY);
  const small = surface(cols, rows);
  const read = small.getContext("2d", { willReadFrequently: true });
  if (!read) return false;
  const box = place({ w: img.naturalWidth || width, h: img.naturalHeight || height }, width, height, fit);
  read.imageSmoothingQuality = "high";
  read.drawImage(img, box.x / stepX, box.y / stepY, box.w / stepX, box.h / stepY);
  const pixels = read.getImageData(0, 0, cols, rows);
  const cells = readCells(pixels.data, cols, rows);

  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const color = tone === "color";
  if (!cells.cut) {
    ctx.fillStyle = rgbaToCss(paper);
    ctx.fillRect(0, 0, width, height);
  }

  const inkCss = rgbaToCss(ink);
  /** How much ink a cell asks for. Light marks on a dark ground look larger than they are. */
  const density = (i: number) => {
    if ((cells.rgba[i * 4 + 3] ?? 0) < 128) return 0;
    const t = cells.tone[i] ?? 0;
    return light ? t ** 1.2 : 1 - t;
  };
  const own = (i: number) => `rgb(${cells.rgba[i * 4]} ${cells.rgba[i * 4 + 1]} ${cells.rgba[i * 4 + 2]})`;
  /** In its own colours a mark never vanishes: the colour already carries the tone. */
  const size = (d: number) => (color ? (d === 0 ? 0 : 0.5 + 0.5 * d) : d);
  ctx.fillStyle = inkCss;

  if (grid.render === "dot" || grid.render === "halftone") {
    const halftone = grid.render === "halftone";
    // Dots stay apart, a printer's dots run into each other.
    const most = cell * (halftone ? 0.43 : 0.49);
    if (!color) ctx.beginPath();
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        if (halftone && (x + y) % 2) continue;
        const i = y * cols + x;
        const r = most * Math.sqrt(size(density(i)));
        if (r < 0.32) continue;
        const cx = (x + 0.5) * stepX;
        const cy = (y + 0.5) * stepY;
        if (color) {
          ctx.fillStyle = own(i);
          ctx.beginPath();
        } else ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        if (color) ctx.fill();
      }
    if (!color) ctx.fill();
    return true;
  }

  if (grid.render === "lines") {
    for (let y = 0; y < rows; y++) {
      const mid = (y + 0.5) * cell;
      const half = (x: number) => (cell * 0.47 * size(density(y * cols + Math.min(cols - 1, x)))) as number;
      if (color) {
        for (let x = 0; x < cols; x++) {
          const h = half(x);
          if (h < 0.12) continue;
          ctx.fillStyle = own(y * cols + x);
          ctx.fillRect(x * stepX, mid - h, stepX + 0.5, h * 2);
        }
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(0, mid - half(0));
      for (let x = 1; x <= cols; x++) ctx.lineTo(x * stepX, mid - half(x));
      for (let x = cols; x >= 0; x--) ctx.lineTo(x * stepX, mid + half(x));
      ctx.fill();
    }
    return true;
  }

  if (grid.render === "pixel") {
    const mark = cell - (cell >= 4 ? 1 : 0.5);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const i = y * cols + x;
        const d = density(i);
        // Five shades of ink, the ordered matrix between two of them.
        const level = Math.min(4, Math.floor(d * 4 + bayer4(x, y)));
        if (color ? d === 0 : level === 0) continue;
        if (color) ctx.fillStyle = own(i);
        else ctx.globalAlpha = level / 4;
        ctx.fillRect(x * cell, y * cell, mark, mark);
      }
    ctx.globalAlpha = 1;
    return true;
  }

  // One bit per cell (four levels per channel in colour), written into the small copy and scaled up with hard edges.
  const px = pixels.data;
  const [r, g, b] = [ink[0] * 255, ink[1] * 255, ink[2] * 255];
  const grain = grid.render === "noise";
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const i = y * cols + x;
      const p = i * 4;
      const cut = grain ? 0.04 + hash(x, y, 7) * 0.92 : bayer8(x, y);
      if (color) {
        for (let k = p; k < p + 3; k++) px[k] = (Math.min(3, Math.floor(((px[k] ?? 0) / 255) * 3 + cut)) / 3) * 255;
        continue;
      }
      const on = density(i) > cut;
      px[p] = r;
      px[p + 1] = g;
      px[p + 2] = b;
      px[p + 3] = on ? 255 * ink[3] : 0;
    }
  read.putImageData(pixels, 0, 0);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, cols * cell, rows * cell);
  return true;
}

const OPAQUE: Rgba = [1, 1, 1, 1];

/** Ink and paper as the canvas wears them (`text-*` and `bg-*`), and which one is the light. */
function readInks(canvas: HTMLCanvasElement) {
  const style = getComputedStyle(canvas);
  const ink = parseCssColor(style.color) ?? [0, 0, 0, 1];
  const paper = parseCssColor(style.getPropertyValue("--picture-paper")) ?? OPAQUE;
  const page = parseCssColor(style.getPropertyValue("--surface-page")) ?? OPAQUE;
  const over = lumaOf(paper[0], paper[1], paper[2]) * paper[3] + lumaOf(page[0], page[1], page[2]) * (1 - paper[3]);
  return { ink, paper, light: lumaOf(ink[0], ink[1], ink[2]) > over };
}

export interface MarksOptions {
  readonly render: Marks;
  readonly tone: PictureTone;
  readonly fit: PictureFit;
  /** Called after each drawing: `false` when the photo stays as it is (too small, or it may not be read). */
  readonly onPaint: (result: "painted" | "small" | "refused") => void;
}

/**
 * Keeps `canvas` drawn from `source`, at the size of `img`: once now, then only when the
 * size or the theme changes, and not while it is off screen. Returns the cleanup.
 */
export function keepPainted(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  source: HTMLImageElement,
  { onPaint, ...options }: MarksOptions,
): () => void {
  let width = 1;
  let height = 1;
  const loop = createFrameLoop(img, {
    fps: 1,
    animated: false,
    resize(w, h) {
      width = w;
      height = h;
    },
    retint() {},
    draw() {
      try {
        const done = paintPicture(canvas, source, width, height, { ...options, ...readInks(canvas) });
        onPaint(done ? "painted" : "small");
      } catch {
        onPaint("refused");
      }
    },
  });
  return () => loop.dispose();
}
