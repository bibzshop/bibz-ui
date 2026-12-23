/**
 * Parts for the 3D demos, made from three.js geometries the way an app would
 * hand them over: flat arrays, Z up, millimetres, standing on z = 0.
 */
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Matrix4,
  Path,
  Shape,
  TorusKnotGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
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

export interface VaseShape {
  height: number;
  /** Radius of the foot, mm. */
  radius: number;
  /** How far the belly swells, as a share of the radius. */
  belly: number;
  flutes: number;
  /** Depth of a flute, mm. */
  depth: number;
  /** Turns of the flutes from foot to lip, in degrees. */
  twist: number;
}

export const VASE: VaseShape = { height: 90, radius: 21, belly: 0.55, flutes: 14, depth: 2.4, twist: 150 };

/** A fluted, twisted vase: curves where layers and finishes show. Open at the top, 1.6 mm walls. */
export function vasePart(material: PrintMaterialProps = {}, shape: Partial<VaseShape> = {}): ModelPart {
  const { height, radius, belly, flutes, depth, twist } = { ...VASE, ...shape };
  const [COLS, ROWS] = [VASE_COLS, VASE_ROWS];
  const wall = 1.6;
  const turn = (twist * Math.PI) / 180;
  const at = (t: number) => radius * (1 + belly * Math.sin(Math.PI * Math.min(1, t * 1.12)) ** 1.4 - 0.28 * t ** 2);
  // Rings from the foot up the outside, over the lip, and down the inside.
  const rings: { t: number; inset: number }[] = [];
  for (let i = 0; i <= ROWS; i++) rings.push({ t: i / ROWS, inset: 0 });
  for (let i = 1; i < 6; i++) rings.push({ t: 1, inset: (wall * i) / 6 });
  for (let i = ROWS; i >= 0; i -= 3) rings.push({ t: Math.max(i / ROWS, wall / height), inset: wall });
  const positions = new Float32Array((rings.length * COLS + 2 * (COLS + 1)) * 3);
  let v = 0;
  const ring = (t: number, inset: number) => {
    // Flutes fade in from the foot and out at the lip.
    const swell = depth * Math.sin(Math.PI * t) ** 0.6;
    const base = at(t) - inset;
    for (let c = 0; c < COLS; c++) {
      const a = (c / COLS) * Math.PI * 2;
      const r = base + swell * Math.cos(flutes * (a + turn * t));
      positions[v++] = COS[c]! * r;
      positions[v++] = SIN[c]! * r;
      positions[v++] = t * height;
    }
  };
  for (const { t, inset } of rings) ring(t, inset);
  // The foot, under and inside: their own vertices, so their edge stays sharp.
  for (const [t, inset] of [
    [0, 0],
    [wall / height, wall],
  ] as const) {
    positions.set([0, 0, t * height], v);
    v += 3;
    ring(t, inset);
  }
  vaseIndices ??= indexVase(rings.length);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setIndex(new BufferAttribute(vaseIndices, 1));
  geometry.computeVertexNormals();
  const normals = geometry.getAttribute("normal").array as Float32Array;
  return { id: "vase", name: "Vase", positions, normals, indices: vaseIndices, material };
}

const VASE_COLS = 224;
const VASE_ROWS = 48;
const COS = Array.from({ length: VASE_COLS }, (_, c) => Math.cos((c / VASE_COLS) * Math.PI * 2));
const SIN = Array.from({ length: VASE_COLS }, (_, c) => Math.sin((c / VASE_COLS) * Math.PI * 2));
let vaseIndices: Uint32Array | undefined;

/** Every vase has the same triangles: made once, so a slider moves vertices only. */
function indexVase(rings: number): Uint32Array {
  const indices: number[] = [];
  const next = (c: number) => (c + 1) % VASE_COLS;
  for (let row = 1; row < rings; row++)
    for (let c = 0; c < VASE_COLS; c++) {
      const [p, q] = [row * VASE_COLS + c, row * VASE_COLS + next(c)];
      indices.push(p - VASE_COLS, q - VASE_COLS, q, p - VASE_COLS, q, p);
    }
  for (const inside of [0, 1]) {
    const centre = rings * VASE_COLS + inside * (VASE_COLS + 1);
    for (let c = 0; c < VASE_COLS; c++) {
      const [p, q] = [centre + 1 + c, centre + 1 + next(c)];
      indices.push(centre, inside ? p : q, inside ? q : p);
    }
  }
  return Uint32Array.from(indices);
}

/** A geometry as a CAD kernel hands it over: one welded mesh, the viewer finds its sharp edges. */
function welded(geometry: BufferGeometry) {
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const merged = mergeVertices(geometry, 1e-4);
  return {
    positions: merged.getAttribute("position").array as Float32Array,
    indices: Uint32Array.from(merged.index?.array ?? []),
  };
}

/** A closed profile (r, z) turned around the vertical axis. */
function turned(profile: [number, number][]) {
  const points = [...profile, profile[0] as [number, number]].map(([r, z]) => new Vector2(Math.max(r, 0.001), z));
  const geometry = new LatheGeometry(points, 128);
  geometry.rotateX(Math.PI / 2);
  return welded(geometry);
}

/** A camping lantern to print: six parts stacked on one axis, made to be pulled apart. */
export function lanternParts(): ModelPart[] {
  const outline = new Shape();
  for (let i = 0; i <= 360; i++) {
    const a = (i / 360) * Math.PI * 2;
    const r = 29.2 + 0.9 * Math.cos(a * 36);
    outline[i === 0 ? "moveTo" : "lineTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  outline.holes.push(new Path().absarc(0, 0, 25, 0, Math.PI * 2, true));
  const body = new ExtrudeGeometry(outline, {
    depth: 36,
    bevelSize: 0.8,
    bevelThickness: 1,
    bevelSegments: 3,
    curveSegments: 72,
  });
  body.translate(0, 0, 11);

  const leds = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    const r = i === 8 ? 0 : 14;
    const box = new BoxGeometry(5, 5, 1.6);
    box.rotateZ(a);
    box.translate(Math.cos(a) * r, Math.sin(a) * r, 51.8);
    return arrays(box);
  });

  const dome: [number, number][] = [];
  const arc = (r: number, h: number, z: number, from: number, to: number) => {
    for (let i = 0; i <= 32; i++) {
      const a = from + ((to - from) * i) / 32;
      dome.push([r * Math.cos(a) ** 0.72, z + h * Math.sin(a) ** 0.9]);
    }
  };
  arc(27, 34, 52, 0, Math.PI / 2 - 0.0001);
  arc(25, 32, 52, Math.PI / 2 - 0.0001, 0);

  const handle = new TubeGeometry(
    new CatmullRomCurve3(
      Array.from({ length: 25 }, (_, i) => {
        const a = (i / 24) * Math.PI;
        return new Vector3(Math.cos(a) * 33, 0, 44 + 52 * Math.sin(a) ** 0.8);
      }),
    ),
    120,
    1.5,
    20,
  );
  const pin = (x: number) => {
    const g = new CylinderGeometry(3, 3, 5, 32);
    g.rotateZ(Math.PI / 2);
    g.translate(x, 0, 44);
    return arrays(g);
  };

  return [
    {
      id: "foot",
      name: "Foot",
      ...turned([
        [0, 0],
        [27, 0],
        [30, 2.5],
        [30, 9],
        [29, 10],
        [15, 10],
        [15, 13],
        [13, 13],
        [13, 10],
        [0, 10],
      ]),
      material: { color: "#35353b", finish: "carbon" },
    },
    {
      id: "cell",
      name: "Battery",
      ...turned([
        [0, 10.5],
        [11.4, 10.5],
        [12, 11.2],
        [12, 38],
        [11.2, 38.8],
        [4, 38.8],
        [4, 41],
        [0, 41],
      ]),
      material: { color: "#f0b429", finish: "glossy", layerHeight: 0 },
    },
    { id: "body", name: "Body", ...welded(body), material: { color: "#e8582c", finish: "matte" } },
    {
      id: "board",
      name: "Light board",
      ...turned([
        [0, 49],
        [24.4, 49],
        [24.4, 51],
        [0, 51],
      ]),
      material: { color: "#17695c", finish: "glossy", layerHeight: 0 },
    },
    {
      id: "leds",
      name: "LEDs",
      ...leds.reduce((all, led) => merge(all, led)),
      material: { color: "#ffe9b8", finish: "glossy", layerHeight: 0 },
    },
    { id: "dome", name: "Dome", ...turned(dome), material: { color: "#fbf6ea", finish: "translucent" } },
    {
      id: "handle",
      name: "Handle",
      ...merge(arrays(handle), pin(-32), pin(32)),
      material: { color: "#c3c7cf", finish: "metallic", layerHeight: 0 },
    },
  ];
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
  return [
    { id: "plate", name: "Plate", ...welded(plate), material: { color: "#d9d9de", finish: "matte" } },
    { id: "boss", name: "Boss", ...welded(boss), material: { color: "#e8762c", finish: "matte" } },
  ];
}
