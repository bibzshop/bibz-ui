// The low-poly design's tiny 3D engine, no library: each shape of the anatomy is inflated into a
// faceted "pillow" (its outline, an inner ring and an apex, on both sides; thick lines and arcs
// become chains of small blocks), then each frame the mesh is turned, projected with a little
// perspective, back faces are dropped, every facet is shaded from one light by its normal and
// the facets are sorted back to front. Pure.
import type { Anatomy, Shape, Tone } from "./anatomy";
import {
  arcPoints,
  centroid,
  densify,
  ellipsePoints,
  type Pt,
  personaRng,
  roundRectPoints,
  shapeOutline,
} from "./geometry";

export type V3 = [number, number, number];

export interface MeshFace {
  a: number;
  b: number;
  c: number;
  tone: Tone;
  /** Index of the part's centre (in `centres`): normals point away from it. */
  part: number;
  /** A small fixed shade offset per facet: the crystal look. */
  jitter: number;
}

export interface PersonaMesh {
  verts: V3[];
  centres: V3[];
  faces: MeshFace[];
}

function depthOf(s: Shape, w: number, h: number): number {
  const m = Math.min(w, h);
  if (s.role === "head" || s.role === "body") return m * 0.42;
  if (s.role === "detail") return Math.max(1.6, m * 0.12);
  return m * 0.5;
}

function outlineFor(s: Shape): Pt[] {
  switch (s.kind) {
    case "ellipse": {
      const n = Math.max(6, Math.min(11, Math.round((s.rx + s.ry) / 4)));
      return ellipsePoints(s.cx, s.cy, s.rx, s.ry, n, s.rot ?? 0);
    }
    case "rect":
      return roundRectPoints(s.cx, s.cy, s.w, s.h, s.r, 1);
    case "poly":
      return densify(s.pts, 14);
    default:
      return shapeOutline(s);
  }
}

/** Builds the mesh of an anatomy (signs excluded). */
export function buildPersonaMesh(anatomy: Anatomy, seed: number): PersonaMesh {
  const rng = personaRng(seed + 3);
  const verts: V3[] = [];
  const centres: V3[] = [];
  const faces: MeshFace[] = [];
  const add = (v: V3) => verts.push(v) - 1;
  const tri = (a: number, b: number, c: number, tone: Tone, part: number) =>
    faces.push({ a, b, c, tone, part, jitter: (rng() - 0.5) * 0.1 });

  const pillow = (outline: Pt[], z0: number, depth: number, tone: Tone) => {
    const [cx, cy] = centroid(outline);
    const part = centres.push([cx, cy, z0]) - 1;
    const n = outline.length;
    const j = () => (rng() - 0.5) * 0.9;
    const ring0 = outline.map(([x, y]) => add([x + j(), y + j(), z0]));
    for (const side of [1, -1]) {
      const ring1 = outline.map(([x, y]) =>
        add([cx + (x - cx) * 0.64 + j(), cy + (y - cy) * 0.64 + j(), z0 + side * depth * (0.72 + rng() * 0.1)]),
      );
      const apex = add([cx + j(), cy + j(), z0 + side * depth]);
      for (let i = 0; i < n; i++) {
        const a0 = ring0[i] as number;
        const b0 = ring0[(i + 1) % n] as number;
        const a1 = ring1[i] as number;
        const b1 = ring1[(i + 1) % n] as number;
        tri(a0, b0, b1, tone, part);
        tri(a0, b1, a1, tone, part);
        tri(a1, b1, apex, tone, part);
      }
    }
  };

  /** A thick polyline as a chain of short blocks; `zAt` gives each point's depth. */
  const chain = (pts: Pt[], w: number, tone: Tone, zAt: (i: number) => number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i] as Pt;
      const [x1, y1] = pts[i + 1] as Pt;
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = (-(y1 - y0) / len) * (w / 2);
      const ny = ((x1 - x0) / len) * (w / 2);
      const z = (zAt(i) + zAt(i + 1)) / 2;
      pillow(
        [
          [x0 + nx, y0 + ny],
          [x1 + nx, y1 + ny],
          [x1 - nx, y1 - ny],
          [x0 - nx, y0 - ny],
        ],
        z,
        w * 0.55,
        tone,
      );
    }
  };

  for (const s of anatomy.shapes) {
    if (s.role === "sign") continue;
    const z0 = s.z ?? 0;
    if (s.kind === "line") {
      chain(s.pts, s.w * 1.2, s.tone, () => z0);
      continue;
    }
    if (s.kind === "arc") {
      const n = Math.max(6, Math.round(((s.a1 - s.a0) / (Math.PI * 2)) * 18));
      const pts = arcPoints(s.cx, s.cy, s.rx, s.ry, s.a0, s.a1, n, s.rot ?? 0);
      const angle = (i: number) => s.a0 + ((s.a1 - s.a0) * i) / n;
      chain(pts, s.w * 1.3, s.tone, (i) => z0 + (s.tilt ? Math.sin(angle(i)) * s.rx * 0.9 : 0));
      continue;
    }
    const outline = outlineFor(s);
    let x0 = Number.POSITIVE_INFINITY;
    let x1 = Number.NEGATIVE_INFINITY;
    let y0 = Number.POSITIVE_INFINITY;
    let y1 = Number.NEGATIVE_INFINITY;
    for (const [x, y] of outline) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
      y0 = Math.min(y0, y);
      y1 = Math.max(y1, y);
    }
    pillow(outline, z0, depthOf(s, x1 - x0, y1 - y0), s.tone);
  }
  return { verts, centres, faces };
}

export interface MeshPose {
  yaw: number;
  pitch: number;
  roll: number;
  pivot: V3;
}

export interface ProjectedFace {
  points: string;
  tone: Tone;
  /** Shade level, 0 darkest. */
  level: number;
}

const LIGHT: V3 = (() => {
  const v: V3 = [-0.48, -0.72, 0.62];
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
})();
const FOCAL = 300;

/** Turns a point around the pivot (yaw about y, pitch about x, roll about z). */
export function turnPoint(p: V3, pose: MeshPose): V3 {
  const [px, py, pz] = pose.pivot;
  let x = p[0] - px;
  let y = p[1] - py;
  let z = p[2] - pz;
  const cy = Math.cos(pose.yaw);
  const sy = Math.sin(pose.yaw);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  const cp = Math.cos(pose.pitch);
  const sp = Math.sin(pose.pitch);
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  const cr = Math.cos(pose.roll);
  const sr = Math.sin(pose.roll);
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  return [x + px, y + py, z + pz];
}

/** Projects a turned point to the 2D box. */
export function projectPoint(p: V3, pivot: V3): [number, number] {
  const k = FOCAL / (FOCAL - (p[2] - pivot[2]));
  return [pivot[0] + (p[0] - pivot[0]) * k, pivot[1] + (p[1] - pivot[1]) * k];
}

/** One frame: the visible facets, back to front, with their shade level. */
export function projectPersonaMesh(mesh: PersonaMesh, pose: MeshPose, levels: number): ProjectedFace[] {
  const turned = mesh.verts.map((v) => turnPoint(v, pose));
  const centres = mesh.centres.map((v) => turnPoint(v, pose));
  const flat = turned.map((v) => projectPoint(v, pose.pivot));
  const out: { z: number; face: ProjectedFace }[] = [];
  for (const f of mesh.faces) {
    const a = turned[f.a] as V3;
    const b = turned[f.b] as V3;
    const c = turned[f.c] as V3;
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const mx = (a[0] + b[0] + c[0]) / 3;
    const my = (a[1] + b[1] + c[1]) / 3;
    const mz = (a[2] + b[2] + c[2]) / 3;
    const o = centres[f.part] as V3;
    if (nx * (mx - o[0]) + ny * (my - o[1]) + nz * (mz - o[2]) < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    if (nz <= 0.02) continue;
    const lambert = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
    const shade = Math.min(1, Math.max(0, 0.16 + lambert * 0.86 + f.jitter));
    const pa = flat[f.a] as [number, number];
    const pb = flat[f.b] as [number, number];
    const pc = flat[f.c] as [number, number];
    out.push({
      z: mz,
      face: {
        points: `${pa[0].toFixed(1)},${pa[1].toFixed(1)} ${pb[0].toFixed(1)},${pb[1].toFixed(1)} ${pc[0].toFixed(1)},${pc[1].toFixed(1)}`,
        tone: f.tone,
        level: Math.round(shade * (levels - 1)),
      },
    });
  }
  out.sort((p, q) => p.z - q.z);
  return out.map((o) => o.face);
}
