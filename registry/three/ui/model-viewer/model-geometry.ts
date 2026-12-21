/**
 * The model viewer's geometry, without React or WebGL: parts as given by the
 * app (Z up, millimetres), their bounds, explode offsets, camera poses for the
 * preset views, and the conversion to a three.js `BufferGeometry`.
 */
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  type Color,
  Matrix4,
  type Object3D,
  Plane,
  type Sphere,
  Vector3,
} from "three";
import type { ModelAxis, ModelSection } from "@/registry/three/ui/model-viewer/model-viewer-context";
import type { PrintMaterialProps } from "@/registry/three/ui/print-material";

export interface ModelPart {
  id: string;
  /** Shown in the fallback, the dimensions and tooltips. */
  name?: string;
  /** x, y, z per vertex, in mm, Z up. */
  positions: Float32Array;
  /** Three per triangle. Without it, every three vertices make a triangle. */
  indices?: Uint32Array;
  /** x, y, z per vertex; computed when absent. */
  normals?: Float32Array;
  /**
   * r, g, b (0–1) per vertex, or r, g, b, a: replaces the material's colour (finish
   * and layer lines stay) for a heat map or flagged zones; with alpha the part blends.
   */
  colors?: Float32Array;
  material?: PrintMaterialProps;
  /** A 4×4 matrix, column-major (three.js `Matrix4.elements`). */
  transform?: ArrayLike<number>;
  /** Default `true`. */
  visible?: boolean;
  /** Drawn in the accent colour, like the selection. */
  highlighted?: boolean;
  /** Triangles (indices in the part's `indices` order) drawn in the accent colour: a face hovered or chosen. */
  highlightedFaces?: ArrayLike<number>;
  /** Without `normals`: smooth across edges gentler than this angle (degrees), sharp beyond. Default: the viewer's `creaseAngle`. */
  creaseAngle?: number;
}

/** A printer's bed in mm; `z` is the build height (for the build volume). */
export interface ModelBed {
  x: number;
  y: number;
  z?: number;
  /** Where (0, 0) is: the bed's centre (default) or its front-left corner. */
  origin?: "center" | "corner";
}

export type ModelView = "front" | "back" | "left" | "right" | "top" | "bottom" | "iso";

/** Where the camera looks from, Z up, front = −Y (the printer's front). */
export const VIEW_DIRECTIONS: Record<ModelView, readonly [number, number, number]> = {
  front: [0, -1, 0],
  back: [0, 1, 0],
  left: [-1, 0, 0],
  right: [1, 0, 0],
  top: [0, -0.0001, 1],
  bottom: [0, 0.0001, -1],
  iso: [1, -1.15, 0.9],
};

const boundsCache = new WeakMap<Float32Array, Map<string, Box3>>();

/** The part's bounds in the bed's frame, transform applied (cached per array and transform). */
export function partBounds(part: Pick<ModelPart, "positions" | "transform">): Box3 {
  const key = part.transform ? Array.from(part.transform).join(",") : "";
  let byTransform = boundsCache.get(part.positions);
  const hit = byTransform?.get(key);
  if (hit) return hit;
  const p = part.positions;
  const box = new Box3();
  if (!part.transform) {
    for (let i = 0; i + 2 < p.length; i += 3) {
      const x = p[i] as number;
      const y = p[i + 1] as number;
      const z = p[i + 2] as number;
      if (x < box.min.x) box.min.x = x;
      if (y < box.min.y) box.min.y = y;
      if (z < box.min.z) box.min.z = z;
      if (x > box.max.x) box.max.x = x;
      if (y > box.max.y) box.max.y = y;
      if (z > box.max.z) box.max.z = z;
    }
  } else {
    const m = new Matrix4().fromArray(Array.from(part.transform));
    const v = new Vector3();
    for (let i = 0; i + 2 < p.length; i += 3) box.expandByPoint(v.fromArray(p, i).applyMatrix4(m));
  }
  if (!byTransform) {
    byTransform = new Map();
    boundsCache.set(part.positions, byTransform);
  }
  if (byTransform.size > 8) byTransform.clear();
  byTransform.set(key, box);
  return box;
}

/** The union of the visible parts' bounds (empty box when nothing is visible). */
export function modelBounds(parts: readonly ModelPart[], offsets?: ReadonlyMap<string, Vector3>): Box3 {
  const box = new Box3();
  for (const part of parts) {
    if (part.visible === false || part.positions.length < 3) continue;
    const b = partBounds(part);
    const offset = offsets?.get(part.id);
    box.union(offset ? b.clone().translate(offset) : b);
  }
  return box;
}

/**
 * Each part moved away from the assembly's centre by `factor` times its own
 * centre's distance to it, then the whole raised so its lowest point stays put.
 */
export function explodeOffsets(parts: readonly ModelPart[], factor: number): Map<string, Vector3> {
  const offsets = new Map<string, Vector3>();
  if (factor <= 0) return offsets;
  const assembled = modelBounds(parts);
  const centre = assembled.getCenter(new Vector3());
  for (const part of parts) {
    if (part.visible === false || part.positions.length < 3) continue;
    offsets.set(part.id, partBounds(part).getCenter(new Vector3()).sub(centre).multiplyScalar(factor));
  }
  // The assembly keeps its lowest point: no part sinks through the bed.
  const lift = assembled.min.z - modelBounds(parts, offsets).min.z;
  if (lift !== 0) for (const offset of offsets.values()) offset.z += lift;
  return offsets;
}

/** The bed's rectangle in mm: `[minX, minY, maxX, maxY]`. */
export function bedRect(bed: ModelBed): [number, number, number, number] {
  return bed.origin === "corner" ? [0, 0, bed.x, bed.y] : [-bed.x / 2, -bed.y / 2, bed.x / 2, bed.y / 2];
}

/** What the camera frames: the content, or the bed when there is none. */
export function framingBox(content: Box3, bed?: ModelBed): Box3 {
  if (!content.isEmpty()) return content.clone();
  if (bed) {
    const [x0, y0, x1, y1] = bedRect(bed);
    return new Box3(new Vector3(x0, y0, 0), new Vector3(x1, y1, (bed.z ?? 0) * 0.25));
  }
  return new Box3(new Vector3(-50, -50, 0), new Vector3(50, 50, 50));
}

/**
 * Camera position and target that frame `box` tightly from `view` (a preset
 * or a direction from the target to the camera, Z up): every corner of the box
 * fits the view, for a vertical field of view in degrees and the view's aspect,
 * with `margin` (a fraction of the view) kept free on each side.
 */
export function viewPose(
  box: Box3,
  view: ModelView | Vector3,
  fov: number,
  aspect = 1,
  margin = 0.08,
): { position: Vector3; target: Vector3; distance: number } {
  const back = (typeof view === "string" ? new Vector3(...VIEW_DIRECTIONS[view]) : view.clone()).normalize();
  const right = new Vector3(0, 0, 1).cross(back);
  if (right.lengthSq() < 1e-8) right.set(1, 0, 0);
  right.normalize();
  const up = back.clone().cross(right).normalize();
  const target = box.getCenter(new Vector3());
  const tanV = Math.tan((fov * Math.PI) / 360) * (1 - 2 * margin);
  const tanH = tanV * aspect;
  let distance = 1e-3;
  const corner = new Vector3();
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).sub(target);
    const z = corner.dot(back);
    distance = Math.max(distance, z + Math.abs(corner.dot(right)) / tanH, z + Math.abs(corner.dot(up)) / tanV);
  }
  return { position: target.clone().addScaledVector(back, distance), target, distance };
}

/** 4 when the part's colours carry alpha (r, g, b, a per vertex), 3 otherwise, 0 without colours. */
export function vertexColorSize(part: Pick<ModelPart, "positions" | "colors">): 0 | 3 | 4 {
  if (!part.colors) return 0;
  return part.colors.length === (part.positions.length / 3) * 4 ? 4 : 3;
}

/** A three.js geometry over the part's arrays (no copy); dispose it when the part goes. */
export function toBufferGeometry(
  part: Pick<ModelPart, "positions" | "indices" | "normals" | "colors">,
  options: { creaseAngle?: number } = {},
): BufferGeometry {
  const { creaseAngle = DEFAULT_CREASE_ANGLE } = options;
  const geometry = new BufferGeometry();
  const size = vertexColorSize(part);
  if (part.normals && part.normals.length === part.positions.length) {
    geometry.setAttribute("position", new BufferAttribute(part.positions, 3));
    if (part.indices) geometry.setIndex(new BufferAttribute(part.indices, 1));
    geometry.setAttribute("normal", new BufferAttribute(part.normals, 3));
    if (part.colors) geometry.setAttribute("color", new BufferAttribute(part.colors, size));
  } else if (part.indices && creaseAngle < 180) {
    // A welded CAD mesh: smooth across gentle angles, split at sharp edges.
    const split = creaseNormals(part.positions, part.indices, creaseAngle);
    geometry.setAttribute("position", new BufferAttribute(split.positions, 3));
    geometry.setIndex(new BufferAttribute(split.indices, 1));
    geometry.setAttribute("normal", new BufferAttribute(split.normals, 3));
    if (part.colors) geometry.setAttribute("color", new BufferAttribute(remap(part.colors, size, split.source), size));
  } else {
    geometry.setAttribute("position", new BufferAttribute(part.positions, 3));
    if (part.indices) geometry.setIndex(new BufferAttribute(part.indices, 1));
    geometry.computeVertexNormals();
    if (part.colors) geometry.setAttribute("color", new BufferAttribute(part.colors, size));
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** Normals of a welded mesh are smoothed across edges gentler than this, in degrees. */
export const DEFAULT_CREASE_ANGLE = 30;

function remap(values: Float32Array, size: number, source: Uint32Array): Float32Array {
  const out = new Float32Array(source.length * size);
  for (let i = 0; i < source.length; i++)
    for (let k = 0; k < size; k++) out[i * size + k] = values[(source[i] as number) * size + k] as number;
  return out;
}

/**
 * Vertex normals with a crease angle: each corner of a triangle averages (by
 * area) the faces around its vertex that turn less than `angle` from its own,
 * and a vertex is split where its corners disagree. Linear in the triangles
 * (one pass over each vertex's faces): 500,000 triangles take a fraction of a second.
 * `source[i]` is the input vertex a new vertex comes from (to carry colours over).
 */
export function creaseNormals(
  positions: Float32Array,
  indices: Uint32Array,
  angle = DEFAULT_CREASE_ANGLE,
): { positions: Float32Array; indices: Uint32Array; normals: Float32Array; source: Uint32Array } {
  const vertexCount = positions.length / 3;
  const triangles = Math.floor(indices.length / 3);
  // Face normals, area-weighted (fw) and unit (fu).
  const fw = new Float32Array(triangles * 3);
  const fu = new Float32Array(triangles * 3);
  for (let t = 0; t < triangles; t++) {
    const a = (indices[3 * t] as number) * 3;
    const b = (indices[3 * t + 1] as number) * 3;
    const c = (indices[3 * t + 2] as number) * 3;
    const ux = (positions[b] as number) - (positions[a] as number);
    const uy = (positions[b + 1] as number) - (positions[a + 1] as number);
    const uz = (positions[b + 2] as number) - (positions[a + 2] as number);
    const vx = (positions[c] as number) - (positions[a] as number);
    const vy = (positions[c + 1] as number) - (positions[a + 1] as number);
    const vz = (positions[c + 2] as number) - (positions[a + 2] as number);
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    fw[3 * t] = nx;
    fw[3 * t + 1] = ny;
    fw[3 * t + 2] = nz;
    fu[3 * t] = nx / len;
    fu[3 * t + 1] = ny / len;
    fu[3 * t + 2] = nz / len;
  }
  // The faces around each vertex (compressed rows).
  const start = new Uint32Array(vertexCount + 1);
  for (let i = 0; i < triangles * 3; i++) {
    const slot = (indices[i] as number) + 1;
    start[slot] = (start[slot] as number) + 1;
  }
  for (let v = 0; v < vertexCount; v++) start[v + 1] = (start[v + 1] as number) + (start[v] as number);
  const fill = start.slice(0, vertexCount);
  const around = new Uint32Array(triangles * 3);
  for (let i = 0; i < triangles * 3; i++) {
    const v = indices[i] as number;
    around[fill[v] as number] = Math.floor(i / 3);
    fill[v] = (fill[v] as number) + 1;
  }
  const limit = Math.cos((Math.min(Math.max(angle, 0), 180) * Math.PI) / 180) - 1e-6;
  const outPositions = new Float32Array(triangles * 9);
  const outNormals = new Float32Array(triangles * 9);
  const source = new Uint32Array(triangles * 3);
  const outIndices = new Uint32Array(triangles * 3);
  // Per input vertex, a linked list of the vertices made for it.
  const head = new Int32Array(vertexCount).fill(-1);
  const next = new Int32Array(triangles * 3);
  let made = 0;
  for (let i = 0; i < triangles * 3; i++) {
    const v = indices[i] as number;
    const t = Math.floor(i / 3);
    const tx = fu[3 * t] as number;
    const ty = fu[3 * t + 1] as number;
    const tz = fu[3 * t + 2] as number;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    for (let k = start[v] as number; k < (start[v + 1] as number); k++) {
      const f = around[k] as number;
      if (tx * (fu[3 * f] as number) + ty * (fu[3 * f + 1] as number) + tz * (fu[3 * f + 2] as number) < limit)
        continue;
      nx += fw[3 * f] as number;
      ny += fw[3 * f + 1] as number;
      nz += fw[3 * f + 2] as number;
    }
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;
    let found = -1;
    for (let n = head[v] as number; n >= 0; n = next[n] as number) {
      if (
        nx * (outNormals[3 * n] as number) +
          ny * (outNormals[3 * n + 1] as number) +
          nz * (outNormals[3 * n + 2] as number) >
        0.99999
      ) {
        found = n;
        break;
      }
    }
    if (found < 0) {
      found = made++;
      outPositions[3 * found] = positions[3 * v] as number;
      outPositions[3 * found + 1] = positions[3 * v + 1] as number;
      outPositions[3 * found + 2] = positions[3 * v + 2] as number;
      outNormals[3 * found] = nx;
      outNormals[3 * found + 1] = ny;
      outNormals[3 * found + 2] = nz;
      source[found] = v;
      next[found] = head[v] as number;
      head[v] = found;
    }
    outIndices[i] = found;
  }
  return {
    positions: outPositions.slice(0, made * 3),
    normals: outNormals.slice(0, made * 3),
    source: source.slice(0, made),
    indices: outIndices,
  };
}

/** "80 mm", "12.5 mm" (in `locale`'s digits: "12,5 mm" in French): one decimal below 100. */
export function formatMillimetres(value: number, locale = "en-US"): string {
  const digits = Math.abs(value) < 100 ? 1 : 0;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits, useGrouping: false }).format(value)} mm`;
}

export interface DimensionMarks {
  /** Pairs of points (x, y, z) for `LineSegments`: x along the front, y along the right, z up the front-right corner. */
  lines: number[];
  labels: { position: Vector3; text: string }[];
}

/** The three measures of a bounding box, set a little away from it. */
export function dimensionMarks(box: Box3, format: (mm: number) => string = formatMillimetres): DimensionMarks {
  if (box.isEmpty()) return { lines: [], labels: [] };
  const { min, max } = box;
  const size = box.getSize(new Vector3());
  const gap = Math.max(size.x, size.y, size.z) * 0.06 + 2;
  const xs = [new Vector3(min.x, min.y - gap, min.z), new Vector3(max.x, min.y - gap, min.z)] as const;
  const ys = [new Vector3(max.x + gap, min.y, min.z), new Vector3(max.x + gap, max.y, min.z)] as const;
  const zs = [new Vector3(max.x + gap, min.y - gap, min.z), new Vector3(max.x + gap, min.y - gap, max.z)] as const;
  const mid = (a: Vector3, b: Vector3) => a.clone().add(b).multiplyScalar(0.5);
  return {
    lines: [xs, ys, zs].flatMap(([a, b]) => [a.x, a.y, a.z, b.x, b.y, b.z]),
    labels: [
      { position: mid(...xs), text: format(size.x) },
      { position: mid(...ys), text: format(size.y) },
      { position: mid(...zs), text: format(size.z) },
    ],
  };
}

const AXES = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) } as const;

/** The clipping plane of a section: keeps `axis ≤ offset`, or `≥` when flipped. */
export function sectionPlane(section: ModelSection): Plane {
  const normal = AXES[section.axis].clone().multiplyScalar(section.flip ? 1 : -1);
  return new Plane(normal, section.flip ? -section.offset : section.offset);
}

/**
 * Where a part's cap goes, in world space: the centre of the part's bounding
 * sphere as it stands (`matrixWorld`: transform and explode), projected on the
 * plane; `size` covers the sphere's widest cut.
 */
export function sectionCapPose(local: Sphere, matrixWorld: Matrix4, plane: Plane): { position: Vector3; size: number } {
  const centre = local.center.clone().applyMatrix4(matrixWorld);
  return {
    position: plane.projectPoint(centre, new Vector3()),
    size: 2.1 * local.radius * matrixWorld.getMaxScaleOnAxis(),
  };
}

/**
 * Puts a cap mesh (a unit plane, at the scene's root) on the plane under
 * `part`. The part's world matrix is brought up to date first: the frame that
 * turns a section on (or the first frame of a scene) runs before three.js
 * updates matrices, and a stale one would leave the cut looking hollow.
 */
export function placeSectionCap(cap: Object3D, part: Object3D, local: Sphere, plane: Plane): void {
  part.updateWorldMatrix(true, false);
  const pose = sectionCapPose(local, part.matrixWorld, plane);
  cap.position.copy(pose.position);
  cap.scale.setScalar(pose.size);
  cap.lookAt(pose.position.add(plane.normal));
}

/** A cut face reads a little darker than the part's surface. */
export function syncCapColor(cap: Color, part: Color): Color {
  return cap.copy(part).multiplyScalar(0.72);
}

/** The section slider's range on `axis`: the visible parts as they stand (exploded or not). */
export function sectionRange(
  parts: readonly ModelPart[],
  offsets: ReadonlyMap<string, Vector3> | undefined,
  axis: ModelAxis,
): [number, number] {
  const box = modelBounds(parts, offsets);
  return box.isEmpty() ? [0, 1] : [box.min[axis], box.max[axis]];
}

/** A geometry of some of `geometry`'s triangles, sharing its vertex buffers (cheap to rebuild on hover). */
export function highlightGeometry(geometry: BufferGeometry, faces: ArrayLike<number>): BufferGeometry {
  const overlay = new BufferGeometry();
  overlay.setAttribute("position", geometry.getAttribute("position"));
  const source = geometry.index?.array;
  const triangles = Math.floor((source ? source.length : geometry.getAttribute("position").count) / 3);
  const index: number[] = [];
  for (let i = 0; i < faces.length; i++) {
    const f = faces[i] as number;
    if (f < 0 || f >= triangles) continue;
    for (let k = 0; k < 3; k++) index.push(source ? (source[3 * f + k] as number) : 3 * f + k);
  }
  overlay.setIndex(index);
  return overlay;
}

/**
 * The flat face around triangle `faceIndex`: the triangles reachable from it
 * across shared edges whose normals stay within `tolerance` degrees of its
 * own (a CAD face, for "lay this face on the bed" or "load this face").
 * Edges are matched by position (to 1 µm), so welded and unwelded meshes work alike.
 */
export function coplanarFaces(
  part: Pick<ModelPart, "positions" | "indices">,
  faceIndex: number,
  tolerance = 1,
): Uint32Array {
  const { positions, indices } = part;
  const triangles = Math.floor((indices ? indices.length : positions.length / 3) / 3);
  if (faceIndex < 0 || faceIndex >= triangles) return new Uint32Array();
  const vertexOf = (t: number, k: number) => (indices ? (indices[3 * t + k] as number) : 3 * t + k);
  // One id per distinct position.
  const ids = new Map<string, number>();
  const idOf = new Uint32Array(positions.length / 3);
  for (let v = 0; v < idOf.length; v++) {
    const key = `${Math.round((positions[3 * v] as number) * 1000)},${Math.round((positions[3 * v + 1] as number) * 1000)},${Math.round((positions[3 * v + 2] as number) * 1000)}`;
    let id = ids.get(key);
    if (id === undefined) {
      id = ids.size;
      ids.set(key, id);
    }
    idOf[v] = id;
  }
  // Triangles by edge (a pair of position ids).
  const byEdge = new Map<string, number[]>();
  const edgeKey = (a: number, b: number) => (a < b ? `${a}:${b}` : `${b}:${a}`);
  for (let t = 0; t < triangles; t++)
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(idOf[vertexOf(t, k)] as number, idOf[vertexOf(t, (k + 1) % 3)] as number);
      const list = byEdge.get(key);
      if (list) list.push(t);
      else byEdge.set(key, [t]);
    }
  const normal = (t: number) => {
    const p = (k: number) => new Vector3().fromArray(positions, vertexOf(t, k) * 3);
    const a = p(0);
    return p(1).sub(a).cross(p(2).sub(a)).normalize();
  };
  const reference = normal(faceIndex);
  const limit = Math.cos((tolerance * Math.PI) / 180);
  const seen = new Uint8Array(triangles);
  const out: number[] = [];
  const queue = [faceIndex];
  seen[faceIndex] = 1;
  while (queue.length) {
    const t = queue.pop() as number;
    out.push(t);
    for (let k = 0; k < 3; k++) {
      const key = edgeKey(idOf[vertexOf(t, k)] as number, idOf[vertexOf(t, (k + 1) % 3)] as number);
      for (const n of byEdge.get(key) ?? []) {
        if (seen[n]) continue;
        seen[n] = 1;
        if (normal(n).dot(reference) >= limit) queue.push(n);
      }
    }
  }
  return Uint32Array.from(out.sort((p, q) => p - q));
}
