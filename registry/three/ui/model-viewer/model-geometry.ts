/**
 * The model viewer's geometry, without React or WebGL: parts as given by the
 * app (Z up, millimetres), their bounds, explode offsets, camera poses for the
 * preset views, and the conversion to a three.js `BufferGeometry`.
 */
import { Box3, BufferAttribute, BufferGeometry, type Color, Matrix4, Plane, Sphere, Vector3 } from "three";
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
export function framingSphere(content: Box3, bed?: ModelBed): Sphere {
  if (!content.isEmpty()) return content.getBoundingSphere(new Sphere());
  if (bed) {
    const [x0, y0, x1, y1] = bedRect(bed);
    return new Box3(new Vector3(x0, y0, 0), new Vector3(x1, y1, (bed.z ?? 0) * 0.25)).getBoundingSphere(new Sphere());
  }
  return new Sphere(new Vector3(), 50);
}

/** Camera position and target that frame `sphere` from `view`, for a vertical field of view in degrees. */
export function viewPose(
  sphere: Sphere,
  view: ModelView,
  fov: number,
  aspect = 1,
): { position: Vector3; target: Vector3; distance: number } {
  const vFov = (fov * Math.PI) / 180;
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const radius = Math.max(sphere.radius, 1e-3);
  const distance = (radius / Math.sin(Math.min(vFov, hFov) / 2)) * 1.08;
  const dir = new Vector3(...VIEW_DIRECTIONS[view]).normalize();
  const target = sphere.center.clone();
  return { position: target.clone().addScaledVector(dir, distance), target, distance };
}

/** 4 when the part's colours carry alpha (r, g, b, a per vertex), 3 otherwise, 0 without colours. */
export function vertexColorSize(part: Pick<ModelPart, "positions" | "colors">): 0 | 3 | 4 {
  if (!part.colors) return 0;
  return part.colors.length === (part.positions.length / 3) * 4 ? 4 : 3;
}

/** A three.js geometry over the part's arrays (no copy); dispose it when the part goes. */
export function toBufferGeometry(
  part: Pick<ModelPart, "positions" | "indices" | "normals" | "colors">,
): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(part.positions, 3));
  if (part.indices) geometry.setIndex(new BufferAttribute(part.indices, 1));
  if (part.normals && part.normals.length === part.positions.length)
    geometry.setAttribute("normal", new BufferAttribute(part.normals, 3));
  else geometry.computeVertexNormals();
  if (part.colors) {
    geometry.setAttribute("color", new BufferAttribute(part.colors, vertexColorSize(part)));
  }
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** "80 mm", "12.5 mm": one decimal below 100. */
export function formatMillimetres(value: number): string {
  const v = Math.abs(value) < 100 ? Math.round(value * 10) / 10 : Math.round(value);
  return `${v} mm`;
}

export interface DimensionMarks {
  /** Pairs of points (x, y, z) for `LineSegments`: x along the front, y along the right, z up the front-right corner. */
  lines: number[];
  labels: { position: Vector3; text: string }[];
}

/** The three measures of a bounding box, set a little away from it. */
export function dimensionMarks(box: Box3): DimensionMarks {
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
      { position: mid(...xs), text: formatMillimetres(size.x) },
      { position: mid(...ys), text: formatMillimetres(size.y) },
      { position: mid(...zs), text: formatMillimetres(size.z) },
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
