/**
 * Pure projection & layout math for ConstellationGrid — shared between the
 * WebGL2 renderer, Canvas2D fallback, and pointer hit-testing.
 *
 * Supports two geometries and continuous morphing between them (`morph` 0..1):
 *  - 0: Constellation — brick-shifted endless liquid sheet with a central bulge
 *       plateau, velocity stretch, and focus parting.
 *  - 1: Sphere — golden-angle Fibonacci 3D globe with smooth orbital rotation.
 */

export const CELL_W = 108;
export const CELL_H = 148;
export const PLATEAU = 96;
export const TAIL = 0.28;
export const CENTRE_SHARE = 0.54;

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

export const easeOutCubic = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const easeInOutCubic = (t: number): number => {
  const x = Math.min(1, Math.max(0, t));
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
};

const core = (r: number, s: number): number => Math.sqrt(1 - Math.exp(-((r / s) ** 2)));

export const lensFor = (width: number, height: number): Lens => {
  const target = CENTRE_SHARE * Math.min(height, width * 1.25);
  const half = CELL_H / 2;
  return {
    a: (target / 2 - TAIL * half) / core(half, PLATEAU),
    s: PLATEAU,
    b: TAIL,
  };
};

export const lensRadius = (r: number, l: Lens): number => l.a * core(r, l.s) + l.b * r;

export const lensSlope = (r: number, l: Lens): number => {
  const x = r / l.s;
  const e = Math.exp(-x * x);
  const c = Math.sqrt(1 - e);
  const coreSlope = c < 1e-6 ? 1 / l.s : (x * e) / (l.s * c);
  return l.a * coreSlope + l.b;
};

export const centreScale = (l: Lens): number => l.a / l.s + l.b;

export const lensInverse = (d: number, l: Lens): number => {
  let lo = 0;
  let hi = Math.max(1, d / l.b);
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
  const h = Math.exp(-(xNorm * xNorm));
  if (r < 1e-5) return { x: 0, y: 0, scale: centreScale(l), height: 1 };
  const d = lensRadius(r, l);
  return {
    x: (dx / r) * d,
    y: (dy / r) * d,
    scale: Math.sqrt(lensSlope(r, l) * (d / r)),
    height: h,
  };
};

export const cellCenter = (col: number, row: number): { x: number; y: number } => ({
  x: col * CELL_W + (row & 1 ? CELL_W / 2 : 0),
  y: row * CELL_H,
});

export const nearestCell = (x: number, y: number): { col: number; row: number } => {
  const row = Math.round(y / CELL_H);
  const col = Math.round((x - (row & 1 ? CELL_W / 2 : 0)) / CELL_W);
  return { col: col + 0, row: row + 0 };
};

const mod = (a: number, n: number): number => ((a % n) + n) % n;

export const blockCols = (n: number): number => Math.max(1, Math.ceil(Math.sqrt((n * CELL_H) / CELL_W)));

export const tileAt = (col: number, row: number, n: number): number => {
  if (n <= 0) return -1;
  const cols = blockCols(n);
  const rows = Math.max(1, Math.ceil(n / cols));
  return (mod(row, rows) * cols + mod(col, cols)) % n;
};

/** Golden-angle Fibonacci points on a sphere of radius 1. */
export const fibonacciSphere = (count: number): Vec3[] => {
  const n = Math.max(1, count);
  const golden = Math.PI * (3 - Math.sqrt(5));
  const out: Vec3[] = [];
  for (let i = 0; i < n; i += 1) {
    const y = n === 1 ? 0 : 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;
    out.push({ x: Math.cos(theta) * r, y, z: Math.sin(theta) * r });
  }
  return out;
};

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
