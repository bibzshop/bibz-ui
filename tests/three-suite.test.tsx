/**
 * The 3D family, 1.15.0: picking through the BVH, face highlight, the narrow
 * parameter panel, the section cap on a stale matrix, animation and the gizmo's maths.
 */
import { cleanup, render, screen } from "@testing-library/react";
import {
  BoxGeometry,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  Raycaster,
  Sphere,
  TorusKnotGeometry,
  Vector3,
} from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { afterEach, describe, expect, it } from "vitest";
import { buildBVH, bvhRaycast, raycastBVH } from "@/registry/three/ui/model-viewer/model-bvh";
import {
  coplanarFaces,
  highlightGeometry,
  placeSectionCap,
  sectionPlane,
} from "@/registry/three/ui/model-viewer/model-geometry";
import { transformFromPivot } from "@/registry/three/ui/model-viewer/model-viewer-gizmo";
import { applyTransforms, pickOf } from "@/registry/three/ui/model-viewer/model-viewer-scene";
import { ParameterPanel } from "@/registry/three/ui/parameter-panel";

afterEach(cleanup);

function knot() {
  const g = new TorusKnotGeometry(40, 12, 1000, 250);
  return { geometry: g, positions: g.getAttribute("position").array as Float32Array, index: g.index?.array ?? null };
}

/** Rays from a shell around the origin towards points near the centre. */
function rays(count: number, seed = 7) {
  let s = seed;
  const rnd = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  return Array.from({ length: count }, () => {
    const origin = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize().multiplyScalar(200);
    const target = new Vector3((rnd() - 0.5) * 60, (rnd() - 0.5) * 60, (rnd() - 0.5) * 30);
    return { origin, direction: target.sub(origin).normalize() };
  });
}

describe("1. picking", () => {
  it("finds the same triangle as three.js, fast at 500k triangles", () => {
    const { geometry, positions, index } = knot();
    const t0 = performance.now();
    const bvh = buildBVH(positions, index);
    const build = performance.now() - t0;
    const mesh = new Mesh(geometry, new MeshBasicMaterial());
    mesh.updateMatrixWorld();
    const sample = rays(200);
    // Ground truth on a few rays (three.js tests every triangle: slow).
    for (const { origin, direction } of sample.slice(0, 12)) {
      const raycaster = new Raycaster(origin, direction);
      const truth = raycaster.intersectObject(mesh, false)[0];
      const ours = raycastBVH(bvh, positions, index, origin, direction)[0];
      expect(ours?.faceIndex).toBe(truth?.faceIndex);
      if (truth && ours) expect(ours.t).toBeCloseTo(truth.distance, 3);
    }
    const t1 = performance.now();
    for (const { origin, direction } of sample) raycastBVH(bvh, positions, index, origin, direction);
    const perRay = (performance.now() - t1) / sample.length;
    expect(index ? index.length / 3 : 0).toBe(500_000);
    expect(build).toBeLessThan(3000);
    expect(perRay).toBeLessThan(2);
    console.info(`BVH: build ${Math.round(build)} ms, ${perRay.toFixed(3)} ms per ray at 500k triangles`);
  });

  it("skips what a section cuts away, and reports the pick in both frames", () => {
    const box = new BoxGeometry(20, 20, 20);
    const material = new MeshBasicMaterial();
    const mesh = new Mesh(box, material);
    const holder = new Group();
    holder.matrixAutoUpdate = false;
    holder.matrix.makeTranslation(100, 0, 0);
    const offset = new Group();
    offset.position.set(0, 0, 5);
    offset.add(holder);
    holder.add(mesh);
    offset.updateMatrixWorld(true);
    mesh.raycast = bvhRaycast;
    const raycaster = new Raycaster(new Vector3(100, 0, 100), new Vector3(0, 0, -1));
    const hits: { point: Vector3; faceIndex: number }[] = [];
    mesh.raycast(raycaster, hits as never);
    expect(hits[0]?.point.z).toBeCloseTo(15);
    // Keep below z = 8: the top is cut away, the ray meets the bottom face from inside.
    material.clippingPlanes = [sectionPlane({ axis: "z", offset: 8 })];
    const clipped: { point: Vector3; faceIndex: number }[] = [];
    mesh.raycast(raycaster, clipped as never);
    expect(clipped[0]?.point.z).toBeCloseTo(-5);
    const pick = pickOf("box", mesh, {
      point: hits[0]?.point,
      faceIndex: hits[0]?.faceIndex,
      nativeEvent: new MouseEvent("click"),
    } as never);
    expect(pick.point.map((v) => Math.round(v) + 0)).toEqual([100, 0, 15]);
    expect(pick.partPoint.map((v) => Math.round(v) + 0)).toEqual([0, 0, 10]);
    expect(pick.normal.map((v) => Math.round(v) + 0)).toEqual([0, 0, 1]);
    expect(pick.partNormal.map((v) => Math.round(v) + 0)).toEqual([0, 0, 1]);
  });

  it("finds a CAD face and draws it from the part's vertices", () => {
    const g = new BoxGeometry(10, 10, 10);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    const welded = mergeVertices(g);
    const part = {
      positions: welded.getAttribute("position").array as Float32Array,
      indices: Uint32Array.from(welded.index?.array ?? []),
    };
    const face = coplanarFaces(part, 0);
    expect(face).toHaveLength(2);
    const overlay = highlightGeometry(welded, face);
    expect(overlay.getAttribute("position")).toBe(welded.getAttribute("position"));
    expect(overlay.index?.count).toBe(6);
  });
});

describe("2. parameter panel header", () => {
  it("shrinks to icons with tooltips in a narrow panel (container query)", () => {
    const { container } = render(
      <ParameterPanel
        parameters={[{ key: "w", label: "Paroi", min: 0, max: 4, step: 0.1, default: 2 }]}
        values={{ w: 3 }}
        presets={[{ name: "Serré", values: { w: 1 } }]}
        labels={{ resetAll: (n) => `Réinitialiser (${n})`, presets: "Jeux", custom: "Personnalisé" }}
      />,
    );
    expect(container.querySelector("[data-slot=parameter-panel]")?.className).toContain("@container/panel");
    expect(screen.getByRole("button", { name: "Réinitialiser (1)" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Jeux: Personnalisé" })).toBeTruthy();
    const label = container.querySelector("[data-slot=parameter-panel-reset] span.hidden");
    expect(label?.className).toContain("@sm/panel:inline");
  });
});

describe("3. section cap on the first frame", () => {
  it("places the cap from an up-to-date matrix even when three.js has not updated it yet", () => {
    const parent = new Group();
    const part = new Object3D();
    parent.add(part);
    parent.updateMatrixWorld(true);
    // Moved since the last render: matrixWorld is stale until three.js updates it.
    parent.position.set(150, 110, 0);
    const cap = new Object3D();
    placeSectionCap(cap, part, new Sphere(new Vector3(), 10), sectionPlane({ axis: "z", offset: 15 }));
    expect(cap.position.toArray()).toEqual([150, 110, 15]);
  });
});

describe("4. animation and gizmo", () => {
  it("moves parts by matrix without touching anything else", () => {
    const objects = new Map([
      ["a", new Object3D()],
      ["b", new Object3D()],
    ]);
    const m = new Matrix4().makeTranslation(1, 2, 3).toArray();
    expect(applyTransforms(objects, { a: m, missing: m, b: [1, 2] })).toBe(1);
    expect(objects.get("a")?.matrix.toArray()).toEqual(m);
    expect(objects.get("b")?.matrix.equals(new Matrix4())).toBe(true);
  });

  it("turns a gizmo pivot back into the part's transform", () => {
    const centre = new Vector3(5, 5, 5);
    const parent = new Matrix4().makeTranslation(0, 0, 10);
    const transform = new Matrix4().makeTranslation(20, 0, 0);
    // The pivot as the gizmo shows it: parent × transform × T(centre), then moved by +7 in y.
    const pivot = parent
      .clone()
      .multiply(transform)
      .multiply(new Matrix4().makeTranslation(5, 5, 5));
    pivot.premultiply(new Matrix4().makeTranslation(0, 7, 0));
    const next = transformFromPivot(pivot, parent, centre);
    expect(new Vector3().setFromMatrixPosition(next).toArray()).toEqual([20, 7, 0]);
  });
});
