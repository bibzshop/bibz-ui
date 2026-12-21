/**
 * Parts for the 3D demos, made from three.js geometries the way an app would
 * hand them over: flat arrays, Z up, millimetres, standing on z = 0.
 */
import {
  type BufferGeometry,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Shape,
  TorusKnotGeometry,
  Vector2,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { ModelPart } from "@/registry/three/ui/model-viewer/model-viewer";
import type { PrintMaterialProps } from "@/registry/three/ui/print-material";

function arrays(geometry: BufferGeometry, flip = false) {
  const positions = geometry.getAttribute("position").array as Float32Array;
  const normals = geometry.getAttribute("normal").array as Float32Array;
  const source = geometry.index?.array;
  const indices = source ? Uint32Array.from(source) : Uint32Array.from({ length: positions.length / 3 }, (_, i) => i);
  if (flip) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i + 1] as number;
      indices[i + 1] = indices[i + 2] as number;
      indices[i + 2] = a;
    }
    for (let i = 0; i < normals.length; i++) normals[i] = -(normals[i] as number);
  }
  return { positions, normals, indices };
}

/** Joins closed shells into one part (an outer skin and a reversed inner one make a hollow solid). */
function merge(...shells: { positions: Float32Array; normals: Float32Array; indices: Uint32Array }[]) {
  const total = shells.reduce((n, s) => n + s.positions.length, 0);
  const positions = new Float32Array(total);
  const normals = new Float32Array(total);
  const indices = new Uint32Array(shells.reduce((n, s) => n + s.indices.length, 0));
  let v = 0;
  let i = 0;
  for (const s of shells) {
    positions.set(s.positions, v);
    normals.set(s.normals, v);
    for (let k = 0; k < s.indices.length; k++) indices[i + k] = (s.indices[k] as number) + v / 3;
    v += s.positions.length;
    i += s.indices.length;
  }
  return { positions, normals, indices };
}

function placed(geometry: BufferGeometry, x: number, y: number, z: number, rotateX = false) {
  if (rotateX) geometry.rotateX(Math.PI / 2);
  geometry.translate(x, y, z);
  return geometry;
}

/** A hollow enclosure, its lid and a knob, laid out like a printed kit. */
export function enclosureParts(
  materials: Partial<Record<"box" | "lid" | "knob", PrintMaterialProps>> = {},
): ModelPart[] {
  const [L, W, H, wall] = [80, 50, 30, 2];
  const outer = arrays(placed(new RoundedBoxGeometry(L, W, H, 4, 3), 0, 0, H / 2));
  const inner = arrays(
    placed(new RoundedBoxGeometry(L - 2 * wall, W - 2 * wall, H - 2 * wall, 4, 1.5), 0, 0, H / 2),
    true,
  );
  const lid = arrays(placed(new RoundedBoxGeometry(L, W, 4, 4, 1.5), 0, 0, H + 6));
  const knob = arrays(placed(new CylinderGeometry(6, 7, 8, 48), 0, 0, H + 12, true));
  return [
    {
      id: "box",
      name: "Box",
      ...merge(outer, inner),
      material: { color: "#e8762c", finish: "matte", ...materials.box },
    },
    { id: "lid", name: "Lid", ...lid, material: { color: "#2c6be8", finish: "glossy", ...materials.lid } },
    { id: "knob", name: "Knob", ...knob, material: { color: "#d9d9de", finish: "silk", ...materials.knob } },
  ];
}

/** A turned vase: curves where layers and finishes show. */
export function vasePart(material: PrintMaterialProps): ModelPart {
  const profile: Vector2[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    profile.push(new Vector2(14 + 9 * Math.sin(t * Math.PI * 1.1) - 5 * t, t * 60));
  }
  profile.push(new Vector2(0.01, 60));
  profile.unshift(new Vector2(0.01, 0));
  const geometry = new LatheGeometry(profile, 96);
  geometry.rotateX(Math.PI / 2);
  return { id: "vase", name: "Vase", ...arrays(geometry), material };
}

/** A part with a value per vertex, coloured blue → red (a stress map, say). */
export function stressPart(): ModelPart {
  const geometry = new TorusKnotGeometry(22, 6, 360, 48);
  geometry.translate(0, 0, 34);
  const { positions, normals, indices } = arrays(geometry);
  const colors = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] as number;
    const z = positions[i + 2] as number;
    const t = Math.min(1, Math.max(0, 0.5 + 0.5 * Math.sin(x / 9) * Math.cos((z - 34) / 11)));
    colors[i] = 0.15 + 0.85 * t;
    colors[i + 1] = 0.35 + 0.5 * (1 - Math.abs(t - 0.5) * 2);
    colors[i + 2] = 0.95 - 0.85 * t;
  }
  return { id: "bracket", name: "Bracket", positions, normals, indices, colors, material: { finish: "matte" } };
}

/** About `triangles` triangles in one part. */
export function heavyPart(triangles = 500_000): ModelPart {
  const radial = 250;
  const tubular = Math.round(triangles / (2 * radial));
  const geometry = new TorusKnotGeometry(40, 12, tubular, radial, 3, 5);
  geometry.translate(0, 0, 60);
  return {
    id: "knot",
    name: `Knot (${((tubular * radial * 2) / 1000).toFixed(0)}k triangles)`,
    ...arrays(geometry),
    material: { color: "#7a5cff", finish: "silk" },
  };
}

/** Moves a part with a matrix, as an assembly would. */
export function translated(part: ModelPart, x: number, y: number, z: number): ModelPart {
  return { ...part, transform: new Matrix4().makeTranslation(x, y, z).elements };
}

/** A rounded block standing on the bed, rebuilt from its sizes. */
export function blockPart(length: number, width: number, height: number, radius: number): ModelPart {
  const r = Math.min(radius, length / 2, width / 2, height / 2) || 0.01;
  const geometry = placed(new RoundedBoxGeometry(length, width, height, 4, r), 0, 0, height / 2);
  return { id: "block", name: "Block", ...arrays(geometry), material: { color: "#2c6be8", finish: "matte" } };
}

/**
 * How a CAD kernel hands a part over: one welded mesh, no normals. A plate with
 * filleted corners (sharp top and bottom edges) and a boss.
 */
export function weldedParts(): ModelPart[] {
  const outline = new Shape();
  const [w, h, r] = [60, 40, 8];
  outline.moveTo(-w / 2 + r, -h / 2);
  outline.lineTo(w / 2 - r, -h / 2);
  outline.absarc(w / 2 - r, -h / 2 + r, r, -Math.PI / 2, 0, false);
  outline.lineTo(w / 2, h / 2 - r);
  outline.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2, false);
  outline.lineTo(-w / 2 + r, h / 2);
  outline.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI, false);
  outline.lineTo(-w / 2, -h / 2 + r);
  outline.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);
  const plate = new ExtrudeGeometry(outline, { depth: 8, bevelEnabled: false, curveSegments: 10 });
  const boss = new CylinderGeometry(9, 9, 14, 48);
  boss.rotateX(Math.PI / 2);
  boss.translate(12, 0, 15);
  const welded = (g: BufferGeometry) => {
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    const merged = mergeVertices(g, 1e-4);
    return {
      positions: merged.getAttribute("position").array as Float32Array,
      indices: Uint32Array.from(merged.index?.array ?? []),
    };
  };
  return [
    { id: "plate", name: "Plate", ...welded(plate), material: { color: "#d9d9de", finish: "matte" } },
    { id: "boss", name: "Boss", ...welded(boss), material: { color: "#e8762c", finish: "matte" } },
  ];
}
