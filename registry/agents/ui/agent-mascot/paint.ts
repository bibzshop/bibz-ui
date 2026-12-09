// What every render shares: where the cells land, the frame's tints, the faint background, shades
// derived from the palette (never a colour of their own) and a bilinear read of the grid.
import type { Rgba } from "./color";
import { BOT_COLS, BOT_ROWS, DOT } from "./constants";
import { TINT_COUNT } from "./grid";
import { type BotPalette, botTintColor } from "./palette";
import { type BotFraming, type BotImage, framingBox } from "./raster";

/** Where the cells land on the canvas, in CSS px. */
export interface BotLayout {
  firstCol: number;
  colCount: number;
  pitch: number;
  ox: number;
  oy: number;
}

export function botLayout(framing: BotFraming, width: number, height: number): BotLayout {
  const { firstCol, colCount } = framingBox(framing);
  const pitch = Math.min(width / colCount, height / BOT_ROWS);
  return { firstCol, colCount, pitch, ox: (width - pitch * colCount) / 2, oy: (height - pitch * BOT_ROWS) / 2 };
}

/** The eight tints of this frame, ember zones shifted toward amber or red. */
export function frameTints(
  image: BotImage,
  o: { palette: BotPalette; shift?: { warn: number; alarm: number } },
): Rgba[] {
  const shift = o.shift ?? { warn: image.warn, alarm: image.alarm };
  return Array.from({ length: TINT_COUNT }, (_, t) => botTintColor(o.palette, t, shift.warn, shift.alarm));
}

/** True for a cell of the faint background: outside the figure, inside the soft vignette. */
export function inVignette(L: BotLayout, i: number, j: number): boolean {
  const dx = (i - (L.firstCol + (L.colCount - 1) / 2)) / (L.colCount * DOT.vignetteWidth);
  const dy = (j - (BOT_ROWS - 1) / 2) / (BOT_ROWS * DOT.vignetteHeight);
  return dx * dx + dy * dy < DOT.vignetteLimit;
}

/** A tint darkened (`k` < 1). */
export function shade(c: Rgba, k: number): Rgba {
  return [c[0] * k, c[1] * k, c[2] * k, c[3]];
}

/** A tint lifted toward its own full brightness (`k` 0…1). */
export function lift(c: Rgba, k: number): Rgba {
  return [c[0] + (1 - c[0]) * k, c[1] + (1 - c[1]) * k, c[2] + (1 - c[2]) * k, c[3]];
}

export function blend(a: Rgba, b: Rgba, k: number): Rgba {
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
}

/** Level of cell (i, j), 0 outside the grid. */
export function levelAt(image: BotImage, i: number, j: number): number {
  if (i < 0 || j < 0 || i >= BOT_COLS || j >= BOT_ROWS) return 0;
  return image.grid.level[j * BOT_COLS + i] ?? 0;
}

/**
 * Bilinear level at (x, y) in cell units (cell centres at +0.5), and the tint of the corner that
 * weighs most. Writes into `out` to stay allocation-free in the inner loops.
 */
export function sampleGrid(image: BotImage, x: number, y: number, out: { v: number; t: number }): void {
  const gx = x - 0.5;
  const gy = y - 0.5;
  const i = Math.floor(gx);
  const j = Math.floor(gy);
  const fx = gx - i;
  const fy = gy - j;
  const tint = image.grid.tint;
  let v = 0;
  let best = 0;
  let t = 0;
  for (let n = 0; n < 4; n++) {
    const ci = i + (n & 1);
    const cj = j + (n >> 1);
    const w = (n & 1 ? fx : 1 - fx) * (n >> 1 ? fy : 1 - fy);
    const l = levelAt(image, ci, cj);
    const c = l * w;
    v += c;
    if (c > best) {
      best = c;
      t = tint[cj * BOT_COLS + ci] ?? 0;
    }
  }
  out.v = v;
  out.t = t;
}

/** One path per bucket, filled once: keeps a frame to a few dozen fill calls. */
export class Buckets {
  readonly items: number[][];
  constructor(count: number) {
    this.items = Array.from({ length: count }, () => []);
  }
  reset(): void {
    for (const b of this.items) b.length = 0;
  }
  at(k: number): number[] {
    return this.items[k] ?? (this.items[0] as number[]);
  }
}
