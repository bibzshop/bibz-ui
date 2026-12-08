// The mascot's raster engine: a fixed grid of dots (47 × 27), signed-distance primitives
// rasterised cell by cell, then rendered as dithered dots (Bayer 4×4). Pure: no DOM.
// Copied from Maestro (packages/ui/src/bot/grid.ts), Leo's own code.
import { BOT_COLS, BOT_HOME_X, BOT_HOME_Y, BOT_ROWS } from "./constants";

// --- Animation helpers ----------------------------------------------------------------------

/** Remainder, always positive. */
export function bMod(a: number, b: number): number {
  const r = a % b;
  return r < 0 ? r + b : r;
}
/** Triangle 0 → 1 → 0, period 2. */
export function bTri(x: number): number {
  return Math.abs(bMod(x, 2) - 1);
}
export function bClamp(x: number, a = 0, b = 1): number {
  return Math.min(b, Math.max(a, x));
}
export function bEase(x: number): number {
  const c = bClamp(x);
  return c * c * (3 - 2 * c);
}
export function bLerp(a: number, b: number, k: number): number {
  return a + (b - a) * k;
}
/** Smooth 0 → 1 between a and b. */
export function bRamp(x: number, a: number, b: number): number {
  return bEase((x - a) / (b - a));
}
/** Window: rises over [a, a + f], holds, falls over [b - f, b]. */
export function bWindow(x: number, a: number, b: number, f = 0.25): number {
  return Math.min(bRamp(x, a, a + f), 1 - bRamp(x, b - f, b));
}
/** Deterministic noise 0…1. */
export function bHash(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}
/** Parabolic hop 0 → 1 → 0 over [0, 1]. */
export function bHop(k: number): number {
  return k <= 0 || k >= 1 ? 0 : 4 * k * (1 - k);
}
/** Round to nearest, halves away from zero (Swift `rounded()`). */
export function roundAway(x: number): number {
  return x < 0 ? -Math.round(-x) : Math.round(x);
}

// --- Ink --------------------------------------------------------------------------------------

/** A dot's tints. Ember dominates; the others are rare accents. */
export const TINTS = ["ember", "hot", "deep", "amber", "red", "water", "leaf", "smoke"] as const;
export type BotTint = (typeof TINTS)[number];
export const TINT_COUNT = TINTS.length;

const EMBER = 0;
const HOT = 1;
const DEEP = 2;
const AMBER = 3;
const RED = 4;
const WATER = 5;
const LEAF = 6;
const SMOKE = 7;
/** Tint indices in the grid (same order as `TINTS`). */
export const T = { EMBER, HOT, DEEP, AMBER, RED, WATER, LEAF, SMOKE } as const;
export type TintId = number;

/** How a primitive writes into the grid. */
export interface Ink {
  /** 0…1: above 0.86 the dot is full, below it is dithered. */
  level: number;
  tint: TintId;
  /** Dithered glow around the shape (in cells). */
  halo: number;
  haloLevel: number;
  /** Only replaces when brighter (particles, glows). */
  additive: boolean;
}

export function ink(o: Partial<Ink> = {}): Ink {
  return {
    level: o.level ?? 1,
    tint: o.tint ?? EMBER,
    halo: o.halo ?? 0,
    haloLevel: o.haloLevel ?? 0.42,
    additive: o.additive ?? false,
  };
}
export function lit(tint: TintId = EMBER, halo = 1.1): Ink {
  return ink({ level: 1, tint, halo });
}
export function dim(level: number, tint: TintId = EMBER): Ink {
  return ink({ level, tint });
}
export const CLEAR: Ink = ink({ level: 0 });

// --- Space ------------------------------------------------------------------------------------

/** Local space → grid: translation, rotation around a pivot, squash. */
export class Xform {
  ox: number;
  oy: number;
  sx = 1;
  sy = 1;
  px = 0;
  py = 0;
  private c = 1;
  private s = 0;
  private a = 0;

  constructor(ox = 0, oy = 0) {
    this.ox = ox;
    this.oy = oy;
  }

  get angle(): number {
    return this.a;
  }
  set angle(v: number) {
    this.a = v;
    this.c = Math.cos(v);
    this.s = Math.sin(v);
  }

  apply(x: number, y: number): [number, number] {
    const lx = (x - this.px) * this.sx;
    const ly = (y - this.py) * this.sy;
    return [this.ox + this.px + lx * this.c - ly * this.s, this.oy + this.py + lx * this.s + ly * this.c];
  }

  invert(X: number, Y: number): [number, number] {
    const dx = X - this.ox - this.px;
    const dy = Y - this.oy - this.py;
    return [this.px + (dx * this.c + dy * this.s) / this.sx, this.py + (-dx * this.s + dy * this.c) / this.sy];
  }

  get unit(): number {
    return Math.min(this.sx, this.sy);
  }

  clone(): Xform {
    const o = new Xform(this.ox, this.oy);
    o.sx = this.sx;
    o.sy = this.sy;
    o.px = this.px;
    o.py = this.py;
    o.angle = this.a;
    return o;
  }
}

// --- Distances --------------------------------------------------------------------------------

export function sdBox(x: number, y: number, hw: number, hh: number, r: number): number {
  const qx = Math.abs(x) - hw + r;
  const qy = Math.abs(y) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

export function sdSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const vx = bx - ax;
  const vy = by - ay;
  const l2 = vx * vx + vy * vy;
  const k = l2 < 0.0001 ? 0 : Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / l2));
  return Math.hypot(px - (ax + k * vx), py - (ay + k * vy));
}

/** Approximate distance to an ellipse (accurate near the edge, which is what matters). */
export function sdEllipse(x: number, y: number, rx: number, ry: number): number {
  const k = Math.hypot(x / rx, y / ry);
  if (!(k > 0.001)) return -Math.min(rx, ry);
  const g = Math.hypot(x / (rx * rx), y / (ry * ry)) / k;
  return (k - 1) / Math.max(g, 0.001);
}

// --- Grid -------------------------------------------------------------------------------------

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/** Bayer 4×4 dither threshold of cell (i, j). */
export function threshold(i: number, j: number): number {
  return BAYER[(j & 3) * 4 + (i & 3)] ?? 0;
}

type Sdf = (x: number, y: number) => number;

export class BotGrid {
  static readonly cols = BOT_COLS;
  static readonly rows = BOT_ROWS;
  readonly cols = BOT_COLS;
  readonly rows = BOT_ROWS;
  level = new Float32Array(BOT_COLS * BOT_ROWS);
  tint = new Uint8Array(BOT_COLS * BOT_ROWS);
  xf = new Xform(BOT_HOME_X, BOT_HOME_Y);
  /** Global attenuation (dithered fade of a vanishing figure). */
  fade = 1;

  /** Stage space: origin on the resting head, no transform. */
  stageSpace(): void {
    this.xf = new Xform(BOT_HOME_X, BOT_HOME_Y);
  }

  /** Cell (i, j): intensity 0…1 and named tint. */
  cell(i: number, j: number): { level: number; tint: BotTint } {
    const k = j * BOT_COLS + i;
    return { level: this.level[k] ?? 0, tint: TINTS[this.tint[k] ?? 0] ?? "ember" };
  }

  private write(k: number, d: number, o: Ink): void {
    if (d <= 0.05) {
      const v = o.level * this.fade;
      if (o.level === 0) {
        this.level[k] = 0;
      } else if (!o.additive || v > (this.level[k] ?? 0)) {
        this.level[k] = v;
        this.tint[k] = o.tint;
      }
      return;
    }
    if (!(o.level > 0)) return;
    // Anti-aliasing band: a half-covered cell gets an intermediate level, so a thin stroke
    // never vanishes between two rows.
    let v = 0;
    if (d < 0.35) v = o.level * (1 - (d - 0.05) / 0.3);
    if (o.halo > 0 && d < o.halo) v = Math.max(v, o.haloLevel * (1 - d / o.halo));
    v *= this.fade;
    if (v > (this.level[k] ?? 0)) {
      this.level[k] = v;
      this.tint[k] = o.tint;
    }
  }

  /** Rasterises a shape given by its local signed distance, within its local bounding box. */
  shape(x0: number, y0: number, x1: number, y1: number, o: Ink, sdf: Sdf): void {
    if (this.fade <= 0.01 && o.level > 0) return;
    const pad = o.halo + 1;
    let minX = Number.POSITIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x0, y1],
      [x1, y1],
    ] as const) {
      const p = this.xf.apply(x, y);
      minX = Math.min(minX, p[0]);
      maxX = Math.max(maxX, p[0]);
      minY = Math.min(minY, p[1]);
      maxY = Math.max(maxY, p[1]);
    }
    const i0 = Math.max(0, Math.floor(minX - pad));
    const i1 = Math.min(BOT_COLS - 1, Math.ceil(maxX + pad));
    const j0 = Math.max(0, Math.floor(minY - pad));
    const j1 = Math.min(BOT_ROWS - 1, Math.ceil(maxY + pad));
    if (i0 > i1 || j0 > j1) return;
    const u = this.xf.unit;
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const l = this.xf.invert(i, j);
        this.write(j * BOT_COLS + i, sdf(l[0], l[1]) * u, o);
      }
    }
  }

  // Primitives (local coordinates, in cells)

  ellipse(cx: number, cy: number, rxIn: number, ryIn: number, o: Ink): void {
    const rx = Math.max(rxIn, 0.3);
    const ry = Math.max(ryIn, 0.3);
    this.shape(cx - rx, cy - ry, cx + rx, cy + ry, o, (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const k = Math.sqrt((dx / rx) * (dx / rx) + (dy / ry) * (dy / ry));
      if (!(k > 0.001)) return -Math.min(rx, ry);
      const g = Math.sqrt((dx / (rx * rx)) * (dx / (rx * rx)) + (dy / (ry * ry)) * (dy / (ry * ry))) / k;
      return (k - 1) / Math.max(g, 0.001);
    });
  }

  disc(cx: number, cy: number, rIn: number, o: Ink): void {
    const r = Math.max(rIn, 0.3);
    this.shape(cx - r, cy - r, cx + r, cy + r, o, (x, y) => Math.hypot(x - cx, y - cy) - r);
  }

  /** Filled rounded rectangle. */
  box(cx: number, cy: number, w: number, h: number, rIn: number, o: Ink): void {
    const hw = w / 2;
    const hh = h / 2;
    const r = Math.min(rIn, hw, hh);
    this.shape(cx - hw, cy - hh, cx + hw, cy + hh, o, (x, y) => sdBox(x - cx, y - cy, hw, hh, r));
  }

  /** Rounded rectangle outline. */
  frame(cx: number, cy: number, w: number, h: number, rIn: number, width: number, o: Ink): void {
    const hw = w / 2;
    const hh = h / 2;
    const r = Math.min(rIn, hw, hh);
    this.shape(
      cx - hw - width,
      cy - hh - width,
      cx + hw + width,
      cy + hh + width,
      o,
      (x, y) => Math.abs(sdBox(x - cx, y - cy, hw, hh, r)) - width / 2,
    );
  }

  seg(ax: number, ay: number, bx: number, by: number, w: number, o: Ink): void {
    const hw = Math.max(w, 0.5) / 2;
    this.shape(
      Math.min(ax, bx) - hw,
      Math.min(ay, by) - hw,
      Math.max(ax, bx) + hw,
      Math.max(ay, by) + hw,
      o,
      (x, y) => sdSegment(x, y, ax, ay, bx, by) - hw,
    );
  }

  /** Circular arc (radians, y down: π/2 = bottom). */
  arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, o: Ink): void {
    const hw = Math.max(w, 0.5) / 2;
    const mid = (a0 + a1) / 2;
    const span = Math.abs(a1 - a0) / 2;
    const e0x = cx + r * Math.cos(a0);
    const e0y = cy + r * Math.sin(a0);
    const e1x = cx + r * Math.cos(a1);
    const e1y = cy + r * Math.sin(a1);
    this.shape(cx - r - hw, cy - r - hw, cx + r + hw, cy + r + hw, o, (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      let da = Math.atan2(dy, dx) - mid;
      da = bMod(da + Math.PI, 2 * Math.PI) - Math.PI;
      if (Math.abs(da) <= span) return Math.abs(Math.hypot(dx, dy) - r) - hw;
      return Math.min(Math.hypot(x - e0x, y - e0y), Math.hypot(x - e1x, y - e1y)) - hw;
    });
  }

  ring(cx: number, cy: number, r: number, w: number, o: Ink): void {
    const hw = Math.max(w, 0.5) / 2;
    this.shape(
      cx - r - hw,
      cy - r - hw,
      cx + r + hw,
      cy + r + hw,
      o,
      (x, y) => Math.abs(Math.hypot(x - cx, y - cy) - r) - hw,
    );
  }

  /** One cell, at the nearest local point (particles and pixel art). */
  dot(x: number, y: number, o: Ink): void {
    const p = this.xf.apply(x, y);
    const i = roundAway(p[0]);
    const j = roundAway(p[1]);
    if (i < 0 || i >= BOT_COLS || j < 0 || j >= BOT_ROWS) return;
    this.write(j * BOT_COLS + i, 0, o);
    if (o.halo > 0) {
      for (const [di, dj] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ] as const) {
        const a = i + di;
        const b = j + dj;
        if (a < 0 || a >= BOT_COLS || b < 0 || b >= BOT_ROWS) continue;
        // A level-0 ink draws nothing.
        this.write(b * BOT_COLS + a, 1, ink({ level: 0, tint: o.tint, halo: 2, haloLevel: o.haloLevel }));
      }
    }
  }

  /** Pixel art: `#` full, `+` half dithered, `-` erases. Anchored at its centre. */
  sprite(rows: readonly string[], cx: number, cy: number, o: Ink): void {
    const h = rows.length;
    const w = Math.max(0, ...rows.map((r) => r.length));
    const ox = cx - (w - 1) / 2;
    const oy = cy - (h - 1) / 2;
    rows.forEach((row, j) => {
      [...row].forEach((ch, i) => {
        if (ch === "#") this.dot(ox + i, oy + j, o);
        else if (ch === "+")
          this.dot(ox + i, oy + j, ink({ level: o.level * 0.5, tint: o.tint, additive: o.additive }));
        else if (ch === "-") this.dot(ox + i, oy + j, CLEAR);
      });
    });
  }

  /** Text in a 3 × 5 font, centred. */
  text(s: string, cx: number, cy: number, o: Ink): void {
    const glyphs = [...s].map(glyph);
    const width = glyphs.reduce((acc, g) => acc + (g[0]?.length ?? 0), 0) + Math.max(0, glyphs.length - 1);
    let x = cx - (width - 1) / 2;
    for (const g of glyphs) {
      const w = g[0]?.length ?? 0;
      this.sprite(g, x + (w - 1) / 2, cy, o);
      x += w + 1;
    }
  }

  /** Procedural field in grid coordinates (backgrounds, auras). `fn` returns a level or null. */
  field(
    i0: number,
    j0: number,
    i1: number,
    j1: number,
    tint: TintId,
    additive: boolean,
    fn: (i: number, j: number) => number | null,
  ): void {
    for (let j = Math.max(0, j0); j <= Math.min(BOT_ROWS - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(BOT_COLS - 1, i1); i++) {
        const v = fn(i, j);
        if (v === null) continue;
        const k = j * BOT_COLS + i;
        if (!additive || v * this.fade > (this.level[k] ?? 0)) {
          this.level[k] = v * this.fade;
          this.tint[k] = tint;
        }
      }
    }
  }

  /** Dotted dissolve: each cell flips from `from` to `this` along the dither (`k`: 0…1). */
  static dissolve(from: BotGrid, next: BotGrid, k: number): BotGrid {
    const out = new BotGrid();
    out.level.set(next.level);
    out.tint.set(next.tint);
    for (let j = 0; j < BOT_ROWS; j++) {
      for (let i = 0; i < BOT_COLS; i++) {
        if (threshold(i, j) >= k) {
          const n = j * BOT_COLS + i;
          out.level[n] = from.level[n] ?? 0;
          out.tint[n] = from.tint[n] ?? 0;
        }
      }
    }
    return out;
  }
}

// --- 3 × 5 font and sprites ------------------------------------------------------------------

const FONT: Record<string, readonly string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", ".##", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", "..#", ".#.", ".#."],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
  C: ["###", "#..", "#..", "#..", "###"],
  M: ["#.#", "###", "###", "#.#", "#.#"],
  O: ["###", "#.#", "#.#", "#.#", "###"],
  W: ["#.#", "#.#", "###", "###", "#.#"],
  Z: ["####", "..#.", ".#..", "#...", "####"],
  z: ["...", "###", ".#.", "#..", "###"],
  "!": ["#", "#", "#", ".", "#"],
  "?": ["###", "..#", ".##", "...", ".#."],
  "+": ["...", ".#.", "###", ".#.", "..."],
  "-": ["...", "...", "###", "...", "..."],
  x: ["...", "#.#", ".#.", "#.#", "..."],
  ".": [".", ".", ".", ".", "#"],
  ":": [".", "#", ".", "#", "."],
  " ": ["..", "..", "..", "..", ".."],
};

function glyph(c: string): readonly string[] {
  return FONT[c] ?? FONT[c.toUpperCase()] ?? FONT[" "] ?? [];
}

export const SPRITES = {
  heart: [".#.#.", "#####", ".###.", "..#.."],
  file: ["###+.", "#.#++", "#...#", "#.#.#", "#...#", "#####"],
} as const;
