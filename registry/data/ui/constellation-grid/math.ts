/**
 * Pure projection, layout & pole-free quaternion math for ConstellationGrid —
 * shared between the WebGL2 renderer, Canvas2D fallback, and pointer hit-testing.
 *
 * Supports two geometries and continuous morphing between them (`morph` 0..1):
 *  - 0: Constellation — brick-shifted or orthogonal endless sheet with a
 *       configurable central lens plateau (from flat `lensBulge = 0` to deep
 *       optical dome `lensBulge = 1.5`).
 *  - 1: Sphere — golden-angle Fibonacci 3D globe driven by pole-free quaternion
 *       trackball rotation (infinite 360° tumbling in any direction, zero gimbal lock).
 */

export const CELL_W = 108;
export const CELL_H = 148;
export const PLATEAU = 110;
export const TAIL = 0.34;
export const CENTRE_SHARE = 0.46;

export type SheetLayout = "brick" | "grid";

export interface LensOptions {
  /** Optical dome magnification (0 = flat rigid grid, 1 = pronounced lens, up to 1.5). Default `0.65`. */
  readonly bulge?: number;
  /** Central plateau radius in grid px. Default `110`. */
  readonly plateau?: number;
  /** Cell height used to calibrate the crest size. Default `CELL_H`. */
  readonly cellH?: number;
}

export interface Lens {
  readonly a: number;
  readonly s: number;
  readonly b: number;
}

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Unit quaternion `[x, y, z, w]` representing a 3D orientation without poles or gimbal lock. */
export type Quat = readonly [number, number, number, number];

export const QUAT_IDENTITY: Quat = [0, 0, 0, 1];

export const easeOutCubic = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const easeInOutCubic = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};

const core = (r: number, s: number): number => Math.sqrt(1 - Math.exp(-((r / s) ** 2)));

export const lensFor = (width: number, height: number, opts?: LensOptions): Lens => {
  const bulge = Math.max(0, Math.min(1.6, opts?.bulge ?? 0.65));
  const plateau = Math.max(40, opts?.plateau ?? PLATEAU);
  const cellH = Math.max(48, opts?.cellH ?? CELL_H);

  // When bulge === 0, return a completely linear (flat, undistorted) mapping.
  const flatScale = Math.max(0.75, Math.min(1.25, (Math.min(height, width) * 0.28) / cellH));
  if (bulge < 1e-4) {
    return { a: 0, s: plateau, b: flatScale };
  }

  const target = CENTRE_SHARE * (0.78 + 0.34 * bulge) * Math.min(height, width * 1.25);
  const half = cellH / 2;
  const tail = Math.max(0.18, flatScale * (1 - 0.58 * Math.min(1, bulge)));
  const rawA = (target / 2 - tail * half) / core(half, plateau);
  return {
    a: Math.max(0, rawA * Math.min(1.35, bulge / 0.65)),
    s: plateau,
    b: tail,
  };
};

export const lensRadius = (r: number, l: Lens): number => l.a * core(r, l.s) + l.b * r;

export const lensSlope = (r: number, l: Lens): number => {
  if (l.a <= 1e-6) return l.b;
  const x = r / l.s;
  const e = Math.exp(-x * x);
  const c = Math.sqrt(1 - e);
  const coreSlope = c < 1e-6 ? 1 / l.s : (x * e) / (l.s * c);
  return l.a * coreSlope + l.b;
};

export const centreScale = (l: Lens): number => l.a / l.s + l.b;

export const lensInverse = (d: number, l: Lens): number => {
  if (l.a <= 1e-6) return d / Math.max(0.05, l.b);
  let lo = 0;
  let hi = Math.max(1, d / Math.max(0.05, l.b));
  for (let i = 0; i < 48; i += 1) {
    const mid = (lo + hi) / 2;
    if (lensRadius(mid, l) < d) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};

export const projectSheet = (
  dx: number,
  dy: number,
  l: Lens,
): { x: number; y: number; scale: number; height: number } => {
  const r = Math.hypot(dx, dy);
  const xNorm = r / l.s;
  const h = l.a <= 1e-6 ? 1 : Math.exp(-(xNorm * xNorm));
  if (r < 1e-5) return { x: 0, y: 0, scale: centreScale(l), height: 1 };
  const d = lensRadius(r, l);
  return {
    x: (dx / r) * d,
    y: (dy / r) * d,
    scale: Math.sqrt(lensSlope(r, l) * (d / r)),
    height: h,
  };
};

export const cellCenter = (
  col: number,
  row: number,
  cellW: number = CELL_W,
  cellH: number = CELL_H,
  layout: SheetLayout = "brick",
): { x: number; y: number } => ({
  x: col * cellW + (layout === "brick" && row & 1 ? cellW / 2 : 0),
  y: row * cellH,
});

export const nearestCell = (
  x: number,
  y: number,
  cellW: number = CELL_W,
  cellH: number = CELL_H,
  layout: SheetLayout = "brick",
): { col: number; row: number } => {
  const row = Math.round(y / cellH);
  const col = Math.round((x - (layout === "brick" && row & 1 ? cellW / 2 : 0)) / cellW);
  return { col: col + 0, row: row + 0 };
};

const mod = (a: number, n: number): number => ((a % n) + n) % n;

export const blockCols = (n: number, cellW: number = CELL_W, cellH: number = CELL_H): number =>
  Math.max(1, Math.ceil(Math.sqrt((n * cellH) / cellW)));

export const tileAt = (col: number, row: number, n: number, cellW: number = CELL_W, cellH: number = CELL_H): number => {
  if (n <= 0) return -1;
  const cols = blockCols(n, cellW, cellH);
  const rows = Math.max(1, Math.ceil(n / cols));
  return (mod(row, rows) * cols + mod(col, cols)) % n;
};

/**
 * Golden-angle Fibonacci points distributed uniformly on the unit sphere
 * using half-step polar offsets `(i + 0.5) / n` so points never pinch at a pole.
 */
export const fibonacciSphere = (count: number): Vec3[] => {
  const n = Math.max(1, count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const out: Vec3[] = [];
  for (let i = 0; i < n; i += 1) {
    const y = n === 1 ? 0 : 1 - ((i + 0.5) / n) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    out.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return out;
};

// ── Pole-free Quaternion Trackball Operations ────────────────────────────────

export const quatNormalize = (q: Quat): Quat => {
  const len = Math.hypot(q[0], q[1], q[2], q[3]);
  if (len < 1e-8) return QUAT_IDENTITY;
  return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
};

export const quatFromAxisAngle = (ax: number, ay: number, az: number, angle: number): Quat => {
  const len = Math.hypot(ax, ay, az);
  if (len < 1e-8 || Math.abs(angle) < 1e-8) return QUAT_IDENTITY;
  const half = angle * 0.5;
  const s = Math.sin(half) / len;
  return [ax * s, ay * s, az * s, Math.cos(half)];
};

/** Hamilton product `a * b` (applies `b` first, then `a` in world/screen space). */
export const quatMultiply = (a: Quat, b: Quat): Quat => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];

/** Rotate 3D vector `p` by unit quaternion `q`. */
export const quatRotateVec3 = (p: Vec3, q: Quat): Vec3 => {
  const [qx, qy, qz, qw] = q;
  const tx = 2 * (qy * p.z - qz * p.y);
  const ty = 2 * (qz * p.x - qx * p.z);
  const tz = 2 * (qx * p.y - qy * p.x);
  return {
    x: p.x + qw * tx + (qy * tz - qz * ty),
    y: p.y + qw * ty + (qz * tx - qx * tz),
    z: p.z + qw * tz + (qx * ty - qy * tx),
  };
};

/** Shortest-arc spherical linear interpolation between unit quaternions. */
export const quatSlerp = (a: Quat, b: Quat, t: number): Quat => {
  const clamped = Math.max(0, Math.min(1, t));
  let bx = b[0];
  let by = b[1];
  let bz = b[2];
  let bw = b[3];
  let dot = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
  if (dot < 0) {
    dot = -dot;
    bx = -bx;
    by = -by;
    bz = -bz;
    bw = -bw;
  }
  if (dot > 0.9995) {
    return quatNormalize([
      a[0] + (bx - a[0]) * clamped,
      a[1] + (by - a[1]) * clamped,
      a[2] + (bz - a[2]) * clamped,
      a[3] + (bw - a[3]) * clamped,
    ]);
  }
  const theta0 = Math.acos(Math.min(1, dot));
  const sin0 = Math.sin(theta0);
  const s0 = Math.sin((1 - clamped) * theta0) / sin0;
  const s1 = Math.sin(clamped * theta0) / sin0;
  return [a[0] * s0 + bx * s1, a[1] * s0 + by * s1, a[2] * s0 + bz * s1, a[3] * s0 + bw * s1];
};

/**
 * Shortest-arc delta quaternion that brings unit vector `v` directly to `+Z` `(0, 0, 1)`.
 * Multiply on the left of the current orientation (`quatMultiply(delta, current)`) so the
 * sphere rolls smoothly without snapping to any pole.
 */
export const quatAlignToFront = (v: Vec3): Quat => {
  const len = Math.hypot(v.x, v.y, v.z);
  if (len < 1e-8) return QUAT_IDENTITY;
  const x = v.x / len;
  const y = v.y / len;
  const z = v.z / len;
  if (z > 0.99999) return QUAT_IDENTITY;
  if (z < -0.99999) return [0, 1, 0, 0]; // 180° horizontal turn
  // cross(v, +Z) = (y, -x, 0), w = 1 + dot(v, +Z) = 1 + z
  return quatNormalize([y, -x, 0, 1 + z]);
};

// ── Legacy Euler orbit helpers (kept for backwards compatibility) ─────────────

/** Rotate a 3D unit vector by yaw (`theta`) around Y and pitch (`phi`) around X. */
export const rotateOrbit = (p: Vec3, theta: number, phi: number): Vec3 => {
  const ct = Math.cos(theta);
  const st = Math.sin(theta);
  const x1 = p.x * ct + p.z * st;
  const z1 = -p.x * st + p.z * ct;
  const cp = Math.cos(phi);
  const sp = Math.sin(phi);
  const y2 = p.y * cp - z1 * sp;
  const z2 = p.y * sp + z1 * cp;
  return { x: x1, y: y2, z: z2 };
};

/** Sphere yaw & pitch that bring unit vector `p` straight to the front (+Z). */
export const orbitForPoint = (p: Vec3): { theta: number; phi: number } => {
  const theta = -Math.atan2(p.x, p.z);
  const xz = Math.hypot(p.x, p.z);
  const phi = Math.atan2(p.y, xz);
  return { theta, phi };
};
