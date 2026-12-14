// Plain 2D geometry the designs share: a seeded generator, outlines of the anatomy's shapes as
// points, and smooth or rounded SVG paths through points. Pure, no DOM.
import type { Shape } from "./anatomy";

export type Pt = readonly [number, number];

/** Mulberry32: a small seeded generator, 0–1. */
export function personaRng(seed: number): () => number {
  let a = (Math.floor(seed * 9301) + 49297) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const f1 = (n: number) => Math.round(n * 10) / 10;

/** Points of an ellipse, `n` of them, starting at the top and turning clockwise. */
export function ellipsePoints(cx: number, cy: number, rx: number, ry: number, n: number, rot = 0): Pt[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return Array.from({ length: n }, (_, i) => {
    const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * c - y * s, cy + x * s + y * c] as const;
  });
}

/** Points along a rounded rectangle, corners sampled with `k` points each. */
export function roundRectPoints(cx: number, cy: number, w: number, h: number, r: number, k = 3): Pt[] {
  const rr = Math.min(r, w / 2, h / 2);
  const corners: [number, number, number][] = [
    [cx + w / 2 - rr, cy - h / 2 + rr, -Math.PI / 2],
    [cx + w / 2 - rr, cy + h / 2 - rr, 0],
    [cx - w / 2 + rr, cy + h / 2 - rr, Math.PI / 2],
    [cx - w / 2 + rr, cy - h / 2 + rr, Math.PI],
  ];
  const out: Pt[] = [];
  for (const [x, y, a0] of corners) {
    for (let i = 0; i <= k; i++) {
      const a = a0 + (i / k) * (Math.PI / 2);
      out.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
    }
  }
  return out;
}

/** Splits each edge of a closed polygon until no edge is longer than `step`. */
export function densify(points: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i] as Pt;
    const b = points[(i + 1) % points.length] as Pt;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(1, Math.ceil(len / step));
    for (let j = 0; j < n; j++) out.push([a[0] + ((b[0] - a[0]) * j) / n, a[1] + ((b[1] - a[1]) * j) / n]);
  }
  return out;
}

/** Points along an open polyline smoothed by quadratic corners (used for thick strokes). */
export function arcPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  a0: number,
  a1: number,
  n: number,
  rot = 0,
): Pt[] {
  const c = Math.cos(rot);
  const s = Math.sin(rot);
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    const x = Math.cos(a) * rx;
    const y = Math.sin(a) * ry;
    return [cx + x * c - y * s, cy + x * s + y * c] as const;
  });
}

/** The closed outline of a filled shape, as points (strokes give their centre line). */
export function shapeOutline(shape: Shape, detail = 1): Pt[] {
  switch (shape.kind) {
    case "ellipse":
      return ellipsePoints(
        shape.cx,
        shape.cy,
        shape.rx,
        shape.ry,
        Math.max(6, Math.round((shape.rx + shape.ry) * 0.5 * detail)),
        shape.rot ?? 0,
      );
    case "rect":
      return roundRectPoints(shape.cx, shape.cy, shape.w, shape.h, shape.r, Math.max(1, Math.round(2 * detail)));
    case "poly":
      return [...shape.pts];
    case "line":
      return [...shape.pts];
    case "arc":
      return arcPoints(shape.cx, shape.cy, shape.rx, shape.ry, shape.a0, shape.a1, 16, shape.rot ?? 0);
  }
}

/** A closed smooth path through points (Catmull-Rom as cubic Béziers). */
export function smoothClosedPath(points: readonly Pt[], tension = 1): string {
  const n = points.length;
  if (n < 3) return "";
  const p = (i: number) => points[(i + n) % n] as Pt;
  let d = `M${f1(p(0)[0])} ${f1(p(0)[1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    const k = tension / 6;
    d += `C${f1(p1[0] + (p2[0] - p0[0]) * k)} ${f1(p1[1] + (p2[1] - p0[1]) * k)} ${f1(p2[0] - (p3[0] - p1[0]) * k)} ${f1(
      p2[1] - (p3[1] - p1[1]) * k,
    )} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return `${d}Z`;
}

/** An open smooth path through points. */
export function smoothOpenPath(points: readonly Pt[]): string {
  const n = points.length;
  if (n < 2) return "";
  const p = (i: number) => points[Math.max(0, Math.min(n - 1, i))] as Pt;
  let d = `M${f1(p(0)[0])} ${f1(p(0)[1])}`;
  for (let i = 0; i < n - 1; i++) {
    const p0 = p(i - 1);
    const p1 = p(i);
    const p2 = p(i + 1);
    const p3 = p(i + 2);
    d += `C${f1(p1[0] + (p2[0] - p0[0]) / 6)} ${f1(p1[1] + (p2[1] - p0[1]) / 6)} ${f1(p2[0] - (p3[0] - p1[0]) / 6)} ${f1(
      p2[1] - (p3[1] - p1[1]) / 6,
    )} ${f1(p2[0])} ${f1(p2[1])}`;
  }
  return d;
}

/** A closed polygon whose corners are rounded with radius `r` (quadratic corners). */
export function roundedPolyPath(points: readonly Pt[], r: number): string {
  const n = points.length;
  if (n < 3) return "";
  if (r <= 0) return `M${points.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L")}Z`;
  let d = "";
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n] as Pt;
    const cur = points[i] as Pt;
    const next = points[(i + 1) % n] as Pt;
    const toward = (q: Pt, len: number): Pt => {
      const dx = q[0] - cur[0];
      const dy = q[1] - cur[1];
      const l = Math.hypot(dx, dy) || 1;
      const k = Math.min(len, l / 2) / l;
      return [cur[0] + dx * k, cur[1] + dy * k];
    };
    const a = toward(prev, r);
    const b = toward(next, r);
    d += `${i === 0 ? "M" : "L"}${f1(a[0])} ${f1(a[1])}Q${f1(cur[0])} ${f1(cur[1])} ${f1(b[0])} ${f1(b[1])}`;
  }
  return `${d}Z`;
}

/** Straight polygon path. */
export function polyPath(points: readonly Pt[], closed = true): string {
  return `M${points.map((q) => `${f1(q[0])} ${f1(q[1])}`).join("L")}${closed ? "Z" : ""}`;
}

/** The SVG path of a shape drawn the plain way (smooth ellipses, rounded rects and polygons). */
export function shapePath(shape: Shape): string {
  switch (shape.kind) {
    case "ellipse": {
      if (shape.rot) return smoothClosedPath(shapeOutline(shape, 0.6));
      const { cx, cy, rx, ry } = shape;
      return `M${f1(cx - rx)} ${f1(cy)}a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(rx * 2)} 0a${f1(rx)} ${f1(ry)} 0 1 0 ${f1(-rx * 2)} 0Z`;
    }
    case "rect": {
      const { cx, cy, w, h } = shape;
      const r = Math.min(shape.r, w / 2, h / 2);
      const x = cx - w / 2;
      const y = cy - h / 2;
      return `M${f1(x + r)} ${f1(y)}H${f1(x + w - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + w)} ${f1(y + r)}V${f1(y + h - r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + w - r)} ${f1(y + h)}H${f1(x + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x)} ${f1(y + h - r)}V${f1(y + r)}A${f1(r)} ${f1(r)} 0 0 1 ${f1(x + r)} ${f1(y)}Z`;
    }
    case "poly":
      return shape.smooth ? smoothClosedPath(shape.pts) : roundedPolyPath(shape.pts, shape.r);
    case "line":
      return smoothOpenPath(shape.pts);
    case "arc":
      return smoothOpenPath(shapeOutline(shape));
  }
}

/** Centre of a list of points. */
export function centroid(points: readonly Pt[]): Pt {
  let x = 0;
  let y = 0;
  for (const q of points) {
    x += q[0];
    y += q[1];
  }
  return [x / Math.max(1, points.length), y / Math.max(1, points.length)];
}

/** Axis-aligned box of a shape: [minX, minY, maxX, maxY]. */
export function shapeBox(shape: Shape): [number, number, number, number] {
  const pts = shapeOutline(shape, 0.5);
  const pad = shape.kind === "line" || shape.kind === "arc" ? shape.w / 2 : 0;
  let a = Number.POSITIVE_INFINITY;
  let b = Number.POSITIVE_INFINITY;
  let c = Number.NEGATIVE_INFINITY;
  let d = Number.NEGATIVE_INFINITY;
  for (const [x, y] of pts) {
    a = Math.min(a, x - pad);
    b = Math.min(b, y - pad);
    c = Math.max(c, x + pad);
    d = Math.max(d, y + pad);
  }
  return [a, b, c, d];
}
