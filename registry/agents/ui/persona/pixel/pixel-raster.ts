// Copied from Myne (packages/ui/src/lib/persona/raster.ts), Leo's own code.
/**
 * The persona canvas: a 72×72 grid of colour ROLES, not colours.
 *
 * Every part writes roles ("body, lit side", "secondary, shadow", "eye glow"…)
 * and the palette is applied once at the end (`render.ts`). That split is what
 * lets one drawing serve every app hue, both themes and the admin's tone
 * picker without a part ever knowing a colour.
 *
 * Shading is ordered (Bayer) dithering against a fixed threshold map — the same
 * technique as `components/visual/dither-canvas`, so a persona sits in the
 * platform's dither field as if it were cut from it.
 */

export const GRID = 72;

export const Role = {
  None: 0,
  Ink: 1,
  BodyDark: 2,
  Body: 3,
  BodyLight: 4,
  SecDark: 5,
  Sec: 6,
  SecLight: 7,
  Eye: 8,
  White: 9,
  MetalDark: 10,
  MetalLight: 11,
  Gold: 12,
  GoldDark: 13,
  Leaf: 14,
  Pink: 15,
  Flame: 16,
  FlameLight: 17,
  EyeDark: 18,
  LeafDark: 19,
  Fx: 20,
  Shadow: 21,
  Blue: 22,
  Red: 23,
  Void: 24,
} as const;
export type Role = (typeof Role)[keyof typeof Role];
export const ROLE_COUNT = 25;

/** Three-stop ramps a dithered fill snaps to: [shadow, mid, highlight]. */
export type Ramp = readonly [Role, Role, Role];
export const BODY: Ramp = [Role.BodyDark, Role.Body, Role.BodyLight];
export const SEC: Ramp = [Role.SecDark, Role.Sec, Role.SecLight];
export const METAL: Ramp = [Role.MetalDark, Role.MetalLight, Role.White];
export const GOLD: Ramp = [Role.GoldDark, Role.Gold, Role.FlameLight];
export const WHITE: Ramp = [Role.MetalLight, Role.White, Role.White];
export const EYE_RAMP: Ramp = [Role.EyeDark, Role.Eye, Role.White];
export const PINK_RAMP: Ramp = [Role.Pink, Role.Pink, Role.White];
export const INK_RAMP: Ramp = [Role.Ink, Role.Ink, Role.MetalDark];

/** A stable pseudo-random 0…1 for an index: where stars, sparks and motes land. */
export const hash = (n: number): number => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

function bayer(n: 2 | 4 | 8): (x: number, y: number) => number {
  let m: number[][] = [[0]];
  while (m.length < n) {
    const s = m.length;
    const next: number[][] = [];
    for (let y = 0; y < 2 * s; y += 1) {
      const row: number[] = [];
      for (let x = 0; x < 2 * s; x += 1) {
        const q = (y < s ? (x < s ? 0 : 2) : x < s ? 3 : 1) as number;
        row.push((m[y % s]?.[x % s] ?? 0) * 4 + q);
      }
      next.push(row);
    }
    m = next;
  }
  const cells = n * n;
  return (x, y) => ((m[((y % n) + n) % n]?.[((x % n) + n) % n] ?? 0) + 0.5) / cells;
}
const THRESHOLDS = { 2: bayer(2), 4: bayer(4), 8: bayer(8) } as const;

/** A sprite: rows of characters, `.`/space transparent, others looked up in a map. */
export type Rows = readonly string[];
export type RoleMap = Readonly<Record<string, Role>>;

export interface Raster {
  readonly buf: Uint8Array;
  /** Bayer threshold at a cell, 0…1. */
  readonly th: (x: number, y: number) => number;
  put(x: number, y: number, r: Role): void;
  get(x: number, y: number): Role;
  /** Write only where nothing is drawn yet (effects behind the character). */
  putEmpty(x: number, y: number, r: Role): void;
  /** Pick a ramp stop for brightness `v` at a cell. */
  dith(x: number, y: number, v: number, ramp: Ramp): Role;
  /** Pick a stop of a gradient of any length for `v` 0…1 at a cell: a dithered blend between neighbours. */
  grad(x: number, y: number, v: number, stops: readonly Role[]): Role;
  rect(x: number, y: number, w: number, h: number, r: Role): void;
  /** Rectangle shaded left-lit across its width. */
  rectShaded(x: number, y: number, w: number, h: number, ramp: Ramp): void;
  disc(cx: number, cy: number, rad: number, r: Role): void;
  /** Disc shaded as a sphere lit from the top-left. */
  sphere(cx: number, cy: number, rad: number, ramp: Ramp): void;
  ellipse(cx: number, cy: number, rx: number, ry: number, ramp: Ramp): void;
  ring(cx: number, cy: number, rx: number, ry: number, r: Role): void;
  line(x0: number, y0: number, x1: number, y1: number, r: Role): void;
  sprite(cx: number, cy: number, rows: Rows, map: RoleMap, opts?: { corner?: boolean; flip?: boolean }): void;
}

export function createRaster(grain: 2 | 4 | 8): Raster {
  const buf = new Uint8Array(GRID * GRID);
  const th = THRESHOLDS[grain];
  const inBounds = (x: number, y: number) => x >= 0 && y >= 0 && x < GRID && y < GRID;
  const put = (x: number, y: number, r: Role) => {
    const px = Math.round(x);
    const py = Math.round(y);
    if (inBounds(px, py)) buf[py * GRID + px] = r;
  };
  const get = (x: number, y: number): Role => {
    const px = Math.round(x);
    const py = Math.round(y);
    return (inBounds(px, py) ? (buf[py * GRID + px] ?? 0) : 0) as Role;
  };
  const dith = (x: number, y: number, v: number, ramp: Ramp): Role => {
    const t = th(x, y);
    return v > t + 0.55 ? ramp[2] : v > t * 0.9 ? ramp[1] : ramp[0];
  };
  const shadedBlob = (cx: number, cy: number, rx: number, ry: number, ramp: Ramp, lightX: number, lightY: number) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y += 1) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x += 1) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        const d = dx * dx + dy * dy;
        if (d > 1.03) continue;
        const v = 0.35 + 0.5 * Math.sqrt(Math.max(0, 1 - d)) - lightX * dx - lightY * dy;
        put(x, y, dith(x, y, v, ramp));
      }
    }
  };
  const raster: Raster = {
    buf,
    th,
    put,
    get,
    putEmpty: (x, y, r) => {
      if (get(x, y) === Role.None) put(x, y, r);
    },
    dith,
    grad: (x, y, v, stops) => {
      const pos = Math.min(1, Math.max(0, v)) * (stops.length - 1);
      const i = Math.floor(pos);
      return (pos - i > th(Math.round(x), Math.round(y)) ? stops[i + 1] : stops[i]) ?? Role.None;
    },
    rect: (x, y, w, h, r) => {
      for (let j = 0; j < h; j += 1) for (let i = 0; i < w; i += 1) put(x + i, y + j, r);
    },
    rectShaded: (x, y, w, h, ramp) => {
      for (let j = 0; j < h; j += 1) {
        for (let i = 0; i < w; i += 1) {
          const v = 0.62 - (i / Math.max(1, w - 1)) * 0.5 + (j === 0 ? 0.2 : 0);
          put(x + i, y + j, dith(x + i, y + j, v, ramp));
        }
      }
    },
    disc: (cx, cy, rad, r) => {
      for (let y = Math.floor(cy - rad); y <= Math.ceil(cy + rad); y += 1) {
        for (let x = Math.floor(cx - rad); x <= Math.ceil(cx + rad); x += 1) {
          if ((x - cx) ** 2 + (y - cy) ** 2 <= rad * rad + 0.3) put(x, y, r);
        }
      }
    },
    sphere: (cx, cy, rad, ramp) => shadedBlob(cx, cy, rad, rad, ramp, 0.35, 0.35),
    ellipse: (cx, cy, rx, ry, ramp) => shadedBlob(cx, cy, rx, ry, ramp, 0.3, 0.35),
    ring: (cx, cy, rx, ry, r) => {
      for (let a = 0; a < Math.PI * 2; a += 0.08) put(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, r);
    },
    line: (ax, ay, bx, by, r) => {
      let x0 = Math.round(ax);
      let y0 = Math.round(ay);
      const x1 = Math.round(bx);
      const y1 = Math.round(by);
      const dx = Math.abs(x1 - x0);
      const dy = -Math.abs(y1 - y0);
      const sx = x0 < x1 ? 1 : -1;
      const sy = y0 < y1 ? 1 : -1;
      let err = dx + dy;
      for (;;) {
        put(x0, y0, r);
        if (x0 === x1 && y0 === y1) break;
        const e2 = 2 * err;
        if (e2 >= dy) {
          err += dy;
          x0 += sx;
        }
        if (e2 <= dx) {
          err += dx;
          y0 += sy;
        }
      }
    },
    sprite: (cx, cy, rows, map, opts = {}) => {
      const h = rows.length;
      const w = rows[0]?.length ?? 0;
      const x0 = opts.corner ? cx : cx - Math.floor(w / 2);
      const y0 = opts.corner ? cy : cy - Math.floor(h / 2);
      for (let j = 0; j < h; j += 1) {
        const row = rows[j] ?? "";
        for (let i = 0; i < w; i += 1) {
          const ch = row[opts.flip ? w - 1 - i : i];
          if (ch === undefined || ch === "." || ch === " ") continue;
          const r = map[ch];
          if (r !== undefined) put(x0 + i, y0 + j, r);
        }
      }
    },
  };
  return raster;
}

/**
 * A limb: discs along a path, thinning from `from` to `to` cells of radius, lit from the top-left.
 * Tentacles, tails and tendrils are this with a path that moves.
 */
export function taper(
  r: Raster,
  path: (q: number) => readonly [number, number],
  from: number,
  to: number,
  ramp: Ramp,
  steps = 24,
): void {
  for (let k = 0; k <= steps; k += 1) {
    const q = k / steps;
    const [px, py] = path(q);
    const rad = from + (to - from) * q;
    for (let y = Math.floor(py - rad); y <= Math.ceil(py + rad); y += 1) {
      for (let x = Math.floor(px - rad); x <= Math.ceil(px + rad); x += 1) {
        const ox = x - px;
        const oy = y - py;
        if (ox * ox + oy * oy > rad * rad + 0.25) continue;
        r.put(x, y, r.dith(x, y, 0.5 - ((ox + oy) / Math.max(1, rad)) * 0.3, ramp));
      }
    }
  }
}

/** Ink every empty cell touching the character — what keeps it legible at 28px. */
export function outline(r: Raster): void {
  const src = r.buf.slice();
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      if (src[y * GRID + x]) continue;
      const near =
        (x > 0 && src[y * GRID + x - 1]) ||
        (x < GRID - 1 && src[y * GRID + x + 1]) ||
        (y > 0 && src[(y - 1) * GRID + x]) ||
        (y < GRID - 1 && src[(y + 1) * GRID + x]);
      if (near) r.buf[y * GRID + x] = Role.Ink;
    }
  }
}

/** Tight box around the character, ignoring the ground shadow and effects. */
export function characterBounds(r: Raster): readonly [number, number, number, number] {
  let x0 = GRID;
  let y0 = GRID;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < GRID; y += 1) {
    for (let x = 0; x < GRID; x += 1) {
      const v = r.buf[y * GRID + x];
      if (!v || v === Role.Shadow || v === Role.Fx) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  return x1 < 0 ? [0, 0, GRID, GRID] : [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
}
