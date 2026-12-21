/**
 * A small bounding-volume hierarchy over a part's triangles, so a click or a
 * hover finds its triangle in microseconds at 500,000 triangles instead of
 * testing them all. Built once per geometry, lazily (first ray) or ahead of
 * time (`prepareRaycast`), and dropped with the geometry. No dependency:
 * flat typed arrays, a median split on the longest axis, a slab test per node.
 */
import { type BufferGeometry, type Material, Matrix4, type Mesh, type Raycaster, Ray, Vector3 } from "three";

const LEAF = 8;

export interface TriangleBVH {
  /** min x, y, z, max x, y, z per node. */
  bounds: Float32Array;
  /** First child (the second is `left + 1`), or -1 for a leaf. */
  left: Int32Array;
  /** A leaf's triangles: `order[start … start + count)`. */
  start: Uint32Array;
  count: Uint32Array;
  order: Uint32Array;
  nodes: number;
}

/** Corner indices of triangle `t` (indexed or not). */
function corner(index: ArrayLike<number> | null, t: number, k: number): number {
  return index ? (index[3 * t + k] as number) : 3 * t + k;
}

export function buildBVH(positions: ArrayLike<number>, index: ArrayLike<number> | null): TriangleBVH {
  const triangles = Math.floor((index ? index.length : positions.length / 3) / 3);
  const centroid = new Float32Array(triangles * 3);
  const box = new Float32Array(triangles * 6);
  for (let t = 0; t < triangles; t++) {
    let x0 = Number.POSITIVE_INFINITY;
    let y0 = x0;
    let z0 = x0;
    let x1 = Number.NEGATIVE_INFINITY;
    let y1 = x1;
    let z1 = x1;
    for (let k = 0; k < 3; k++) {
      const v = corner(index, t, k) * 3;
      const x = positions[v] as number;
      const y = positions[v + 1] as number;
      const z = positions[v + 2] as number;
      if (x < x0) x0 = x;
      if (y < y0) y0 = y;
      if (z < z0) z0 = z;
      if (x > x1) x1 = x;
      if (y > y1) y1 = y;
      if (z > z1) z1 = z;
    }
    box.set([x0, y0, z0, x1, y1, z1], t * 6);
    centroid[3 * t] = (x0 + x1) / 2;
    centroid[3 * t + 1] = (y0 + y1) / 2;
    centroid[3 * t + 2] = (z0 + z1) / 2;
  }
  const order = new Uint32Array(triangles);
  for (let t = 0; t < triangles; t++) order[t] = t;
  const capacity = Math.max(1, 2 * Math.ceil(triangles / (LEAF / 2)) + 1);
  const bounds = new Float32Array(capacity * 6);
  const left = new Int32Array(capacity).fill(-1);
  const start = new Uint32Array(capacity);
  const count = new Uint32Array(capacity);
  let nodes = 1;
  start[0] = 0;
  count[0] = triangles;
  const stack = [0];
  while (stack.length) {
    const node = stack.pop() as number;
    const s = start[node] as number;
    const n = count[node] as number;
    // Node bounds, and the centroids' extent to choose the split.
    let b0 = Number.POSITIVE_INFINITY;
    let b1 = b0;
    let b2 = b0;
    let b3 = Number.NEGATIVE_INFINITY;
    let b4 = b3;
    let b5 = b3;
    let c0 = b0;
    let c1 = b0;
    let c2 = b0;
    let c3 = b3;
    let c4 = b3;
    let c5 = b3;
    for (let i = s; i < s + n; i++) {
      const t = order[i] as number;
      const o = t * 6;
      b0 = Math.min(b0, box[o] as number);
      b1 = Math.min(b1, box[o + 1] as number);
      b2 = Math.min(b2, box[o + 2] as number);
      b3 = Math.max(b3, box[o + 3] as number);
      b4 = Math.max(b4, box[o + 4] as number);
      b5 = Math.max(b5, box[o + 5] as number);
      const cx = centroid[3 * t] as number;
      const cy = centroid[3 * t + 1] as number;
      const cz = centroid[3 * t + 2] as number;
      c0 = Math.min(c0, cx);
      c1 = Math.min(c1, cy);
      c2 = Math.min(c2, cz);
      c3 = Math.max(c3, cx);
      c4 = Math.max(c4, cy);
      c5 = Math.max(c5, cz);
    }
    bounds.set([b0, b1, b2, b3, b4, b5], node * 6);
    if (n <= LEAF || nodes + 2 > capacity) continue;
    const ex = c3 - c0;
    const ey = c4 - c1;
    const ez = c5 - c2;
    const axis = ex >= ey && ex >= ez ? 0 : ey >= ez ? 1 : 2;
    const mid = axis === 0 ? (c0 + c3) / 2 : axis === 1 ? (c1 + c4) / 2 : (c2 + c5) / 2;
    // Partition in place around the middle of the centroids' extent.
    let i = s;
    let j = s + n - 1;
    while (i <= j) {
      if ((centroid[3 * (order[i] as number) + axis] as number) < mid) i++;
      else {
        const swap = order[i] as number;
        order[i] = order[j] as number;
        order[j] = swap;
        j--;
      }
    }
    let split = i - s;
    // All on one side (identical centroids): halve the run instead.
    if (split === 0 || split === n) split = n >> 1;
    const l = nodes;
    nodes += 2;
    left[node] = l;
    start[l] = s;
    count[l] = split;
    start[l + 1] = s + split;
    count[l + 1] = n - split;
    stack.push(l, l + 1);
  }
  return { bounds, left, start, count, order, nodes };
}

export interface BVHHit {
  /** Distance along the ray, in the geometry's units. */
  t: number;
  faceIndex: number;
}

/** Every triangle the ray crosses (both sides), nearest first, within `far`. */
export function raycastBVH(
  bvh: TriangleBVH,
  positions: ArrayLike<number>,
  index: ArrayLike<number> | null,
  origin: Vector3,
  direction: Vector3,
  far = Number.POSITIVE_INFINITY,
): BVHHit[] {
  const hits: BVHHit[] = [];
  const ox = origin.x;
  const oy = origin.y;
  const oz = origin.z;
  const dx = direction.x;
  const dy = direction.y;
  const dz = direction.z;
  const ix = 1 / dx;
  const iy = 1 / dy;
  const iz = 1 / dz;
  const stack = [0];
  while (stack.length) {
    const node = stack.pop() as number;
    const o = node * 6;
    // Slab test.
    let t0 = (bounds(bvh, o, ix < 0 ? 3 : 0) - ox) * ix;
    let t1 = (bounds(bvh, o, ix < 0 ? 0 : 3) - ox) * ix;
    const ty0 = (bounds(bvh, o, iy < 0 ? 4 : 1) - oy) * iy;
    const ty1 = (bounds(bvh, o, iy < 0 ? 1 : 4) - oy) * iy;
    if (t0 > ty1 || ty0 > t1) continue;
    if (ty0 > t0) t0 = ty0;
    if (ty1 < t1) t1 = ty1;
    const tz0 = (bounds(bvh, o, iz < 0 ? 5 : 2) - oz) * iz;
    const tz1 = (bounds(bvh, o, iz < 0 ? 2 : 5) - oz) * iz;
    if (t0 > tz1 || tz0 > t1) continue;
    if (tz0 > t0) t0 = tz0;
    if (tz1 < t1) t1 = tz1;
    if (t1 < 0 || t0 > far) continue;
    const l = bvh.left[node] as number;
    if (l >= 0) {
      stack.push(l, l + 1);
      continue;
    }
    const s = bvh.start[node] as number;
    const e = s + (bvh.count[node] as number);
    for (let i = s; i < e; i++) {
      const tri = bvh.order[i] as number;
      const a = corner(index, tri, 0) * 3;
      const b = corner(index, tri, 1) * 3;
      const c = corner(index, tri, 2) * 3;
      // Möller–Trumbore, both faces.
      const ax = positions[a] as number;
      const ay = positions[a + 1] as number;
      const az = positions[a + 2] as number;
      const e1x = (positions[b] as number) - ax;
      const e1y = (positions[b + 1] as number) - ay;
      const e1z = (positions[b + 2] as number) - az;
      const e2x = (positions[c] as number) - ax;
      const e2y = (positions[c + 1] as number) - ay;
      const e2z = (positions[c + 2] as number) - az;
      const px = dy * e2z - dz * e2y;
      const py = dz * e2x - dx * e2z;
      const pz = dx * e2y - dy * e2x;
      const det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const inv = 1 / det;
      const sx = ox - ax;
      const sy = oy - ay;
      const sz = oz - az;
      const u = (sx * px + sy * py + sz * pz) * inv;
      if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y;
      const qy = sz * e1x - sx * e1z;
      const qz = sx * e1y - sy * e1x;
      const v = (dx * qx + dy * qy + dz * qz) * inv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
      if (t >= 0 && t <= far) hits.push({ t, faceIndex: tri });
    }
  }
  return hits.sort((p, q) => p.t - q.t);
}

function bounds(bvh: TriangleBVH, offset: number, k: number): number {
  return bvh.bounds[offset + k] as number;
}

const trees = new WeakMap<BufferGeometry, TriangleBVH>();

/** The geometry's BVH, built on first use (and dropped with the geometry). */
export function geometryBVH(geometry: BufferGeometry): TriangleBVH {
  let bvh = trees.get(geometry);
  if (!bvh) {
    bvh = buildBVH(geometry.getAttribute("position").array, geometry.index?.array ?? null);
    trees.set(geometry, bvh);
  }
  return bvh;
}

/** Builds the BVH now (when picking is wired), so the first click does not pay for it. */
export function prepareRaycast(geometry: BufferGeometry): void {
  geometryBVH(geometry);
}

const inverse = new Matrix4();
const localRay = new Ray();

/**
 * A `Mesh.raycast` through the BVH: the nearest triangle the ray crosses that
 * the material's clipping planes keep (a section hides what it cuts away).
 */
export function bvhRaycast(this: Mesh, raycaster: Raycaster, intersects: unknown[]): void {
  const geometry = this.geometry;
  if (!geometry.getAttribute("position")) return;
  const bvh = geometryBVH(geometry);
  inverse.copy(this.matrixWorld).invert();
  localRay.copy(raycaster.ray).applyMatrix4(inverse);
  const positions = geometry.getAttribute("position").array;
  const index = geometry.index?.array ?? null;
  const planes = (this.material as Material).clippingPlanes ?? null;
  for (const hit of raycastBVH(bvh, positions, index, localRay.origin, localRay.direction)) {
    const point = localRay.at(hit.t, new Vector3()).applyMatrix4(this.matrixWorld);
    const distance = raycaster.ray.origin.distanceTo(point);
    if (distance < raycaster.near || distance > raycaster.far) continue;
    if (planes?.some((plane) => plane.distanceToPoint(point) < 0)) continue;
    const a = corner(index, hit.faceIndex, 0);
    const b = corner(index, hit.faceIndex, 1);
    const c = corner(index, hit.faceIndex, 2);
    intersects.push({
      distance,
      point,
      object: this,
      faceIndex: hit.faceIndex,
      face: { a, b, c, normal: triangleNormal(positions, index, hit.faceIndex), materialIndex: 0 },
    });
    return;
  }
}

/** The unit normal of triangle `faceIndex`, in the geometry's frame (counter-clockwise front). */
export function triangleNormal(
  positions: ArrayLike<number>,
  index: ArrayLike<number> | null,
  faceIndex: number,
): Vector3 {
  const a = corner(index, faceIndex, 0) * 3;
  const b = corner(index, faceIndex, 1) * 3;
  const c = corner(index, faceIndex, 2) * 3;
  const ab = new Vector3(
    (positions[b] as number) - (positions[a] as number),
    (positions[b + 1] as number) - (positions[a + 1] as number),
    (positions[b + 2] as number) - (positions[a + 2] as number),
  );
  const ac = new Vector3(
    (positions[c] as number) - (positions[a] as number),
    (positions[c + 1] as number) - (positions[a + 1] as number),
    (positions[c + 2] as number) - (positions[a + 2] as number),
  );
  return ab.cross(ac).normalize();
}
