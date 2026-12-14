// The goo as a scalar field: a list of soft primitives (balls, tapered capsules, rounded boxes,
// ellipses, domes) joined by a polynomial smooth-min, so neighbours merge like a viscous liquid.
// `evalField` samples the signed distance and a material mix (0 main, 1 second colour) on a small
// grid, through the pose's inverse affine and a slow domain warp that keeps the mass from ever
// holding its shape. It also blends each primitive's own radius (`thick`), so the shader can raise
// a tentacle as a tube and the body as a dome.
const STRIDE = 13;
const CIRCLE = 0;
const CAPSULE = 1;
const BOX = 2;
const ELLIPSE = 3;
const DOME = 4;
const TILE = 16;
const STEP = 4;
const FAR = 1e3;

export class Goo {
  data = new Float32Array(STRIDE * 128);
  count = 0;

  reset(): void {
    this.count = 0;
  }

  private add(
    type: number,
    ax: number,
    ay: number,
    bx: number,
    by: number,
    ra: number,
    rb: number,
    k: number,
    mat: number,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): void {
    if ((this.count + 1) * STRIDE > this.data.length) {
      const grown = new Float32Array(this.data.length * 2);
      grown.set(this.data);
      this.data = grown;
    }
    const m = k * 2 + 3;
    this.data.set([type, ax, ay, bx, by, ra, rb, k, mat, x0 - m, y0 - m, x1 + m, y1 + m], this.count * STRIDE);
    this.count += 1;
  }

  circle(x: number, y: number, r: number, k = 6, mat = 0): void {
    if (r > 0.05) this.add(CIRCLE, x, y, 0, 0, r, 0, k, mat, x - r, y - r, x + r, y + r);
  }

  /** A capsule from a to b whose radius goes from `ra` to `rb`. */
  capsule(ax: number, ay: number, bx: number, by: number, ra: number, rb = ra, k = 5, mat = 0): void {
    const r = Math.max(ra, rb);
    this.add(
      CAPSULE,
      ax,
      ay,
      bx,
      by,
      ra,
      rb,
      k,
      mat,
      Math.min(ax, bx) - r,
      Math.min(ay, by) - r,
      Math.max(ax, bx) + r,
      Math.max(ay, by) + r,
    );
  }

  box(x: number, y: number, hw: number, hh: number, r: number, k = 6, mat = 0): void {
    this.add(BOX, x, y, hw, hh, r, 0, k, mat, x - hw, y - hh, x + hw, y + hh);
  }

  ellipse(x: number, y: number, rx: number, ry: number, k = 6, mat = 0): void {
    this.add(ELLIPSE, x, y, rx, ry, 0, 0, k, mat, x - rx, y - ry, x + rx, y + ry);
  }

  /** A half disc standing on its flat base at (x, y), corners rounded by `round`. */
  dome(x: number, y: number, r: number, round: number, k = 6, mat = 0): void {
    this.add(DOME, x, y, 0, 0, r, round, k, mat, x - r, y - r, x + r, y);
  }

  /** A chain of capsules through `pts` (x0, y0, x1, y1…), tapering from `r0` to `r1`. */
  limb(pts: readonly number[], r0: number, r1: number, k = 4, mat = 0): void {
    const segs = pts.length / 2 - 1;
    for (let i = 0; i < segs; i += 1) {
      const ra = r0 + ((r1 - r0) * i) / segs;
      const rb = r0 + ((r1 - r0) * (i + 1)) / segs;
      this.capsule(pts[i * 2] ?? 0, pts[i * 2 + 1] ?? 0, pts[i * 2 + 2] ?? 0, pts[i * 2 + 3] ?? 0, ra, rb, k, mat);
    }
  }
}

/** The square of unit space a grid covers. */
export interface View {
  x: number;
  y: number;
  s: number;
}

/** Screen → goo space: q = (a·x + c·y + e, b·x + d·y + f), then the warp. */
export interface Warp {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  /** Amplitude of the slow domain warp, units. */
  wobble: number;
  /** Spikes pushed out of the surface around (cx, cy), units. */
  spike: number;
  cx: number;
  cy: number;
  /** Rows torn sideways (error), 0–1. */
  glitch: number;
  t: number;
}

let tileLists = new Int16Array(4096);
let wobbleX = new Float32Array(256);
let wobbleY = new Float32Array(256);
let tears = new Float32Array(256);

/**
 * Samples the field on an n×n grid: a coarse lattice first, then every pixel of the blocks that are
 * not far outside the mass.
 */
export function evalField(
  goo: Goo,
  n: number,
  view: View,
  w: Warp,
  dist: Float32Array,
  mat: Float32Array,
  thick: Float32Array,
): void {
  const P = goo.data;
  const u = view.s / n;
  const reach = w.wobble * 1.6 + w.spike + w.glitch * 5 + 1;
  const { t } = w;

  // The primitives that can touch each tile.
  const tiles = Math.ceil(n / TILE);
  const slot = goo.count + 1;
  if (tileLists.length < tiles * tiles * slot) tileLists = new Int16Array(tiles * tiles * slot);
  for (let ty = 0; ty < tiles; ty += 1) {
    for (let tx = 0; tx < tiles; tx += 1) {
      const xa = view.x + tx * TILE * u - w.glitch * 5;
      const ya = view.y + ty * TILE * u;
      const xb = xa + TILE * u + w.glitch * 10;
      const yb = ya + TILE * u;
      let qx0 = FAR;
      let qy0 = FAR;
      let qx1 = -FAR;
      let qy1 = -FAR;
      for (let c = 0; c < 4; c += 1) {
        const x = c & 1 ? xb : xa;
        const y = c & 2 ? yb : ya;
        const qx = w.a * x + w.c * y + w.e;
        const qy = w.b * x + w.d * y + w.f;
        if (qx < qx0) qx0 = qx;
        if (qx > qx1) qx1 = qx;
        if (qy < qy0) qy0 = qy;
        if (qy > qy1) qy1 = qy;
      }
      qx0 -= reach;
      qy0 -= reach;
      qx1 += reach;
      qy1 += reach;
      const base = (ty * tiles + tx) * slot;
      let listed = 0;
      for (let i = 0; i < goo.count; i += 1) {
        const o = i * STRIDE;
        if (
          (P[o + 9] as number) < qx1 &&
          (P[o + 11] as number) > qx0 &&
          (P[o + 10] as number) < qy1 &&
          (P[o + 12] as number) > qy0
        ) {
          listed += 1;
          tileLists[base + listed] = o;
        }
      }
      tileLists[base] = listed;
    }
  }

  // The slow warp, one table per axis, and the rows torn by a glitch.
  if (wobbleX.length < n) {
    wobbleX = new Float32Array(n);
    wobbleY = new Float32Array(n);
    tears = new Float32Array(n);
  }
  for (let k = 0; k < n; k += 1) {
    const qy = w.d * (view.y + (k + 0.5) * u) + w.f;
    const qx = w.a * (view.x + (k + 0.5) * u) + w.e;
    wobbleX[k] = w.wobble * (Math.sin(qy * 0.13 + t * 1.7) + 0.5 * Math.sin(qy * 0.31 - t * 2.3));
    wobbleY[k] = w.wobble * Math.sin(qx * 0.11 + t * 1.3);
    tears[k] = w.glitch > 0 ? w.glitch * 5 * tearOf(k / n, t) : 0;
  }

  const sample = (i: number, j: number): number => {
    const idx = j * n + i;
    const base = ((j >> 4) * tiles + (i >> 4)) * slot;
    const listed = tileLists[base] as number;
    if (listed === 0) {
      dist[idx] = FAR;
      return FAR;
    }
    const px = view.x + (i + 0.5) * u + (tears[j] as number);
    const py = view.y + (j + 0.5) * u;
    const qx = w.a * px + w.c * py + w.e + (wobbleX[j] as number);
    const qy = w.b * px + w.d * py + w.f + (wobbleY[i] as number);
    let d = FAR;
    let m = 0;
    let rad = 1;
    for (let l = 1; l <= listed; l += 1) {
      const o = tileLists[base + l] as number;
      if (
        qx < (P[o + 9] as number) ||
        qx > (P[o + 11] as number) ||
        qy < (P[o + 10] as number) ||
        qy > (P[o + 12] as number)
      ) {
        continue;
      }
      const ax = P[o + 1] as number;
      const ay = P[o + 2] as number;
      const dx = qx - ax;
      const dy = qy - ay;
      let di: number;
      let ri: number;
      switch (P[o]) {
        case CIRCLE:
          ri = P[o + 5] as number;
          di = Math.sqrt(dx * dx + dy * dy) - ri;
          break;
        case CAPSULE: {
          const ex = (P[o + 3] as number) - ax;
          const ey = (P[o + 4] as number) - ay;
          const len2 = ex * ex + ey * ey;
          let h = len2 > 0 ? (dx * ex + dy * ey) / len2 : 0;
          h = h < 0 ? 0 : h > 1 ? 1 : h;
          const cx = dx - ex * h;
          const cy = dy - ey * h;
          const ra = P[o + 5] as number;
          ri = ra + ((P[o + 6] as number) - ra) * h;
          di = Math.sqrt(cx * cx + cy * cy) - ri;
          break;
        }
        case BOX: {
          const r = P[o + 5] as number;
          const bx = Math.abs(dx) - (P[o + 3] as number) + r;
          const by = Math.abs(dy) - (P[o + 4] as number) + r;
          const ox = bx > 0 ? bx : 0;
          const oy = by > 0 ? by : 0;
          di = Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(bx, by), 0) - r;
          ri = Math.min(P[o + 3] as number, P[o + 4] as number) * 0.6;
          break;
        }
        case ELLIPSE: {
          const rx = P[o + 3] as number;
          const ry = P[o + 4] as number;
          const k0 = Math.sqrt((dx * dx) / (rx * rx) + (dy * dy) / (ry * ry));
          const k1 = Math.sqrt((dx * dx) / (rx * rx * rx * rx) + (dy * dy) / (ry * ry * ry * ry));
          ri = Math.min(rx, ry);
          di = k1 > 1e-6 ? (k0 * (k0 - 1)) / k1 : -ri;
          break;
        }
        default: {
          const round = P[o + 6] as number;
          const disc = Math.sqrt(dx * dx + dy * dy) - (P[o + 5] as number) + round;
          di = Math.max(disc, dy + round) - round;
          ri = (P[o + 5] as number) * 0.36;
        }
      }
      const k = P[o + 7] as number;
      // The radius blends over a wider band than the distance, so heights meet without a cliff.
      const wide = 0.5 + (0.5 * (d - di)) / (k * 2 + 3);
      if (wide >= 1) rad = ri;
      else if (wide > 0) rad += (ri - rad) * wide * wide * (3 - 2 * wide);
      if (di - d >= k) continue;
      if (d - di >= k || k <= 0) {
        d = di;
        m = P[o + 8] as number;
        continue;
      }
      const h = 0.5 + (0.5 * (d - di)) / k;
      d = d + (di - d) * h - k * h * (1 - h);
      m += ((P[o + 8] as number) - m) * h;
    }
    if (w.spike > 0 && d < w.spike + 2 && d > -14) {
      const s = Math.abs(Math.sin(Math.atan2(qy - w.cy, qx - w.cx) * 6.5 + Math.sin(t * 9) * 0.6));
      const s2 = s * s;
      d -= w.spike * s2 * s2 * s2 * (0.75 + 0.25 * Math.sin(t * 23 + s * 9));
    }
    dist[idx] = d;
    mat[idx] = m;
    thick[idx] = rad;
    return d;
  };

  const last = n - 1;
  for (let j = 0; j < n + STEP; j += STEP) {
    const jj = j > last ? last : j;
    for (let i = 0; i < n + STEP; i += STEP) sample(i > last ? last : i, jj);
  }
  const far = STEP * u * 1.5;
  for (let j = 0; j < n; j += STEP) {
    const j1 = Math.min(j + STEP, last);
    for (let i = 0; i < n; i += STEP) {
      const i1 = Math.min(i + STEP, last);
      const a = j * n + i;
      const b = j * n + i1;
      const c = j1 * n + i;
      const e = j1 * n + i1;
      const lo = Math.min(dist[a] as number, dist[b] as number, dist[c] as number, dist[e] as number);
      const outside = lo > far + w.spike;
      for (let y = j; y <= j1; y += 1) {
        for (let x = i; x <= i1; x += 1) {
          if ((x === i || x === i1) && (y === j || y === j1)) continue;
          if ((x === i1 && i1 !== last) || (y === j1 && j1 !== last)) continue;
          if (outside) dist[y * n + x] = FAR;
          else sample(x, y);
        }
      }
    }
  }
}

/** A row's sideways tear: most rows stay, a few bands jump, re-rolled a few times a second. */
function tearOf(v: number, t: number): number {
  const band = Math.floor(v * 14);
  const roll = Math.sin(band * 91.7 + Math.floor(t * 7) * 47.3) * 43758.5453;
  const r = roll - Math.floor(roll);
  return r > 0.8 ? (r - 0.9) * 10 : 0;
}
