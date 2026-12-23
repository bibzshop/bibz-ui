/**
 * The 3D family without WebGL: geometry helpers of the model viewer, the print
 * material's parameters, and the parameter panel's behaviour.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { BoxGeometry, Color, Matrix4, PerspectiveCamera, Sphere, TorusKnotGeometry, Vector3 } from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ColorPicker, parseColor } from "@/registry/base/ui/color-picker";
import { NumberField } from "@/registry/base/ui/number-field";
import { NumberField as BaseUiNumberField } from "@/registry/base/ui/number-field.base-ui";
import { NumberField as UiSdkNumberField } from "@/registry/base/ui/number-field.ui-sdk";
import { createSwatchCache, MaterialSwatch, SWATCH_OUTLINE } from "@/registry/three/ui/material-swatch";
import {
  creaseNormals,
  dimensionMarks,
  explodeOffsets,
  formatMillimetres,
  type ModelPart,
  modelBounds,
  partBounds,
  sectionCapPose,
  sectionPlane,
  sectionRange,
  syncCapColor,
  vertexColorSize,
  viewPose,
} from "@/registry/three/ui/model-viewer/model-geometry";
import { ModelViewer } from "@/registry/three/ui/model-viewer/model-viewer";
import {
  isModified,
  type NumberParameter,
  numberRange,
  type ParameterDef,
  ParameterPanel,
  parameterValue,
  snapParameter,
} from "@/registry/three/ui/parameter-panel";
import { applyPrintMaterial, createPrintMaterial, printMaterialKey } from "@/registry/three/ui/print-material";
import { RELEASES } from "../apps/site/src/changelog";

const root = join(import.meta.dirname, "..");
// A plain .mjs script, loaded by path so the typechecker needs no declarations for it.
const { thinDependencies } = await import(/* @vite-ignore */ join(root, "scripts/registry-split.mjs"));

afterEach(cleanup);

/** A unit cube's 8 corners, from (x, y, z). */
function cube(id: string, x = 0, y = 0, z = 0): ModelPart {
  const positions = new Float32Array(24);
  for (let i = 0; i < 8; i++) positions.set([x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1)], i * 3);
  return { id, positions };
}

describe("model geometry", () => {
  it("bounds a part, with its transform", () => {
    const part = cube("a");
    expect(partBounds(part).max.toArray()).toEqual([1, 1, 1]);
    const moved = { ...part, transform: new Matrix4().makeTranslation(10, 0, 0).elements };
    expect(partBounds(moved).min.toArray()).toEqual([10, 0, 0]);
    expect(modelBounds([part, { ...cube("b", 5), visible: false }]).max.x).toBe(1);
  });

  it("explodes parts away from the centre", () => {
    const offsets = explodeOffsets([cube("a", -2), cube("b", 2)], 1);
    expect(offsets.get("a")?.x).toBeCloseTo(-2);
    expect(offsets.get("b")?.x).toBeCloseTo(2);
    expect(explodeOffsets([cube("a")], 0).size).toBe(0);
  });

  it("frames from the front along −Y, Z up", () => {
    const pose = viewPose(modelBounds([cube("a")]), "front", 30);
    expect(pose.position.y).toBeLessThan(pose.target.y);
    expect(Math.abs(pose.position.x - pose.target.x)).toBeLessThan(1e-6);
  });

  it("keeps the side of a section", () => {
    const below = sectionPlane({ axis: "z", offset: 5 });
    expect(below.distanceToPoint(new Vector3(0, 0, 4))).toBeGreaterThan(0);
    expect(below.distanceToPoint(new Vector3(0, 0, 6))).toBeLessThan(0);
    const above = sectionPlane({ axis: "z", offset: 5, flip: true });
    expect(above.distanceToPoint(new Vector3(0, 0, 6))).toBeGreaterThan(0);
  });

  it("measures the bounding box", () => {
    const marks = dimensionMarks(modelBounds([cube("a"), cube("b", 79, 49, 29)]));
    expect(marks.labels.map((l) => l.text)).toEqual(["80 mm", "50 mm", "30 mm"]);
    expect(marks.lines).toHaveLength(18);
    expect(formatMillimetres(12.345)).toBe("12.3 mm");
    expect(formatMillimetres(256.4)).toBe("256 mm");
  });
});

describe("print material", () => {
  it("maps finishes onto MeshPhysicalMaterial and keeps its shader defines", () => {
    const m = createPrintMaterial({ finish: "translucent", color: "#1aa7a0" });
    expect(m.transmission).toBeGreaterThan(0);
    expect(m.defines).toMatchObject({ STANDARD: "", PHYSICAL: "" });
    applyPrintMaterial(m, { finish: "carbon" });
    expect(m.transmission).toBe(0);
    expect(m.defines).toMatchObject({ PHYSICAL: "", PRINT_CARBON: "" });
    applyPrintMaterial(m, { finish: "silk", layerHeight: 0.12 });
    expect(m.anisotropy).toBeGreaterThan(0);
    expect((m.userData.print as { uLayerHeight: { value: number } }).uLayerHeight.value).toBe(0.12);
    m.dispose();
  });

  it("gives the same key to the same look", () => {
    expect(printMaterialKey({ color: "#fff", finish: "matte" })).toBe(printMaterialKey({ color: "#fff" }));
    expect(printMaterialKey({ finish: "silk" })).not.toBe(printMaterialKey({ finish: "glossy" }));
  });
});

const PARAMS: ParameterDef[] = [
  { key: "length", label: "Length", unit: "mm", min: 10, max: 100, step: 1, default: 50 },
  { key: "wall", label: "Wall", unit: "mm", min: 0.8, max: 4, step: 0.1, default: 2, group: "Shell" },
];

describe("parameter panel", () => {
  it("marks modified values and resets them all", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    const { container } = render(
      <ParameterPanel parameters={PARAMS} values={{ length: 70 }} onChange={onChange} onCommit={onCommit} />,
    );
    expect(container.querySelectorAll("[data-slot=parameter-field][data-modified]")).toHaveLength(1);
    fireEvent.click(screen.getByText(/Reset \(1\)/));
    expect(onChange).toHaveBeenLastCalledWith({ length: 50, wall: 2 }, null);
    expect(onCommit).toHaveBeenLastCalledWith({ length: 50, wall: 2 }, null);
  });

  it("commits a typed value, clamped and snapped to the step", () => {
    const onCommit = vi.fn();
    render(<ParameterPanel parameters={PARAMS} values={{}} onCommit={onCommit} />);
    const input = screen.getByLabelText("Wall", { selector: "input" });
    fireEvent.change(input, { target: { value: "2,46" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenLastCalledWith({ length: 50, wall: 2.5 }, "wall");
    fireEvent.change(input, { target: { value: "99" } });
    fireEvent.blur(input);
    expect(onCommit).toHaveBeenLastCalledWith({ length: 50, wall: 4 }, "wall");
  });

  it("applies a preset through onChange and onCommit", () => {
    const onCommit = vi.fn();
    render(
      <ParameterPanel
        parameters={PARAMS}
        values={{}}
        onCommit={onCommit}
        presets={[{ name: "Thick", values: { wall: 3.5 } }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Custom/ }));
    fireEvent.click(screen.getByRole("button", { name: "Thick" }));
    expect(onCommit).toHaveBeenLastCalledWith({ length: 50, wall: 3.5 }, null);
    expect(isModified(PARAMS[1] as ParameterDef, 2.00001)).toBe(false);
  });
});

describe("review fixes (AT9)", () => {
  it("A1: puts a section cap under the part as it stands, far from the origin", () => {
    // a 20 mm cube centred on its own origin, moved to (100, 80, 10), then exploded by (5, 0, 0)
    const local = new Sphere(new Vector3(), Math.sqrt(300));
    const world = new Matrix4().makeTranslation(105, 80, 10);
    const pose = sectionCapPose(local, world, sectionPlane({ axis: "z", offset: 10 }));
    expect(pose.position.toArray()).toEqual([105, 80, 10]);
    expect(pose.size).toBeGreaterThanOrEqual(2 * Math.sqrt(300));
    const scaled = sectionCapPose(local, new Matrix4().makeScale(3, 3, 3), sectionPlane({ axis: "x", offset: 2 }));
    expect(scaled.position.toArray()).toEqual([2, 0, 0]);
    expect(scaled.size).toBeGreaterThanOrEqual(6 * Math.sqrt(300));
  });

  it("A2: keeps the 3D stack as optional peers, installed by the items that use it", () => {
    const pkg = JSON.parse(readFileSync(join(root, "packages/ui/package.json"), "utf8"));
    for (const name of ["three", "@react-three/fiber", "@react-three/drei", "@types/three"]) {
      expect(pkg.dependencies[name], name).toBeUndefined();
      expect(pkg.peerDependencies[name], name).toMatch(/^\^/);
      expect(pkg.peerDependenciesMeta[name]?.optional, name).toBe(true);
    }
    const peers = new Set(["three", "@react-three/fiber", "@react-three/drei", "@types/three"]);
    expect(thinDependencies(["three@0.186.1", "class-variance-authority@0.7.1"], "1.14.0", peers)).toEqual([
      "@bibzshop/ui@^1.14.0",
      "three@0.186.1",
    ]);
    expect(thinDependencies(["clsx@2.1.1"], "1.14.0", peers)).toEqual(["@bibzshop/ui@^1.14.0"]);
  });

  it("A3: a cap follows its part's colour", () => {
    const part = new Color("#ff0000");
    const cap = new Color();
    syncCapColor(cap, part);
    part.set("#0000ff");
    syncCapColor(cap, part);
    expect(cap.r).toBe(0);
    expect(cap.b).toBeGreaterThan(0);
  });

  it("A4: resets a field to an off-grid default exactly", () => {
    const onCommit = vi.fn();
    const param: ParameterDef = { key: "gap", label: "Gap", min: 0, max: 2, step: 0.5, default: 0.2 };
    render(<ParameterPanel parameters={[param]} values={{ gap: 1 }} onCommit={onCommit} />);
    fireEvent.click(screen.getByLabelText("Reset Gap"));
    expect(onCommit).toHaveBeenLastCalledWith({ gap: 0.2 }, "gap");
    expect(isModified(param, 0.2)).toBe(false);
  });

  it("A5: snaps on the grid of min, with min's decimals", () => {
    const p: NumberParameter = { key: "c", label: "C", min: 0.05, max: 1, step: 0.1, default: 0.25 };
    expect(snapParameter(p, 0.15)).toBe(0.15);
    expect(snapParameter(p, 0.19)).toBe(0.15);
    expect(numberRange(p).decimals).toBe(2);
  });

  it("A6: draws nothing before it knows whether WebGL is there", () => {
    const html = renderToStaticMarkup(<ModelViewer parts={[]} />);
    expect(html).toContain('data-renderer="pending"');
    expect(html).not.toContain("unavailable");
  });

  it("A7: an rgba colour per vertex makes the part blend", () => {
    const part = { positions: new Float32Array(9), colors: new Float32Array(12) };
    expect(vertexColorSize(part)).toBe(4);
    expect(vertexColorSize({ ...part, colors: new Float32Array(9) })).toBe(3);
    const m = createPrintMaterial({ color: "#ff0000", vertexColors: true, vertexAlpha: true });
    expect(m.transparent).toBe(true);
    expect(m.color.getHex()).toBe(0xffffff);
    applyPrintMaterial(m, { vertexColors: true });
    expect(m.transparent).toBe(false);
    m.dispose();
  });

  it("keeps an exploded assembly on the bed", () => {
    const parts = [cube("base"), cube("lid", 0, 0, 4)];
    const offsets = explodeOffsets(parts, 1);
    expect(modelBounds(parts, offsets).min.z).toBeCloseTo(0);
    expect(offsets.get("lid")!.z - offsets.get("base")!.z).toBeCloseTo(4);
  });

  it("A8: the section range follows the exploded parts", () => {
    const parts = [cube("a"), cube("b", 9)];
    expect(sectionRange(parts, undefined, "x")).toEqual([0, 10]);
    expect(sectionRange(parts, explodeOffsets(parts, 1), "x")[1]).toBeCloseTo(14.5);
  });

  it("A9: swaps min > max and disables a non-finite parameter, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const swapped: NumberParameter = { key: "swap", label: "Swap", min: 10, max: 0, default: 5 };
    expect(numberRange(swapped)).toMatchObject({ min: 0, max: 10, usable: true });
    expect(snapParameter(swapped, 50)).toBe(10);
    const broken: NumberParameter = { key: "nan", label: "Broken", min: 0, max: Number.NaN, default: 1 };
    expect(numberRange(broken).usable).toBe(false);
    expect(warn).toHaveBeenCalledTimes(2);
    expect(parameterValue(swapped, Number.NaN)).toBe(5);
    render(<ParameterPanel parameters={[broken]} values={{}} />);
    const input = screen.getByLabelText("Broken", { selector: "input" }) as HTMLInputElement;
    expect(input.disabled).toBe(true);
    expect(input.value).toBe("–");
    warn.mockRestore();
  });

  it("A10: never evicts a swatch image that is on screen", async () => {
    const revoked: string[] = [];
    const cache = createSwatchCache(2, (url) => revoked.push(url));
    await cache.get("shown", async () => "url:shown");
    cache.retain("shown");
    for (const k of ["a", "b", "c"]) await cache.get(k, async () => `url:${k}`);
    await Promise.resolve();
    expect(revoked).not.toContain("url:shown");
    expect(revoked).toContain("url:a");
    cache.release("shown");
    await cache.get("d", async () => "url:d");
    await Promise.resolve();
    expect(revoked).toContain("url:shown");
  });

  it("A11: the 1.14.0 release names the icons it adds", () => {
    const release = RELEASES.find((r) => r.version === "1.14.0");
    const refs = release?.changes.flatMap((c) => c.ref?.split(" · ") ?? []) ?? [];
    expect(refs).toEqual(expect.arrayContaining(["icons", "model-viewer", "print-material", "material-swatch"]));
  });
});

describe("parameter panel: switches, text and choices", () => {
  const PARAMS: ParameterDef[] = [
    { key: "lid", label: "Lid", type: "bool", default: true },
    { key: "text", label: "Engraving", type: "text", default: "M3" },
    {
      key: "closure",
      label: "Closure",
      type: "select",
      options: ["press", { value: "snap", label: "Snap" }],
      default: "press",
    },
  ];

  it("commits a switch at once", () => {
    const onCommit = vi.fn();
    render(<ParameterPanel parameters={PARAMS} values={{}} onCommit={onCommit} />);
    fireEvent.click(screen.getByRole("switch"));
    expect(onCommit).toHaveBeenLastCalledWith({ lid: false, text: "M3", closure: "press" }, "lid");
  });

  it("sends text live and commits it on Enter", () => {
    const onChange = vi.fn();
    const onCommit = vi.fn();
    render(<ParameterPanel parameters={PARAMS} values={{}} onChange={onChange} onCommit={onCommit} />);
    const input = screen.getByLabelText("Engraving");
    fireEvent.change(input, { target: { value: "M4" } });
    expect(onChange).toHaveBeenLastCalledWith({ lid: true, text: "M4", closure: "press" }, "text");
    expect(onCommit).not.toHaveBeenCalled();
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onCommit).toHaveBeenLastCalledWith({ lid: true, text: "M4", closure: "press" }, "text");
  });

  it("commits a choice and reads an unknown one as the default", () => {
    const onCommit = vi.fn();
    const { container } = render(
      <ParameterPanel parameters={PARAMS} values={{ closure: "glue" }} onCommit={onCommit} />,
    );
    expect(container.querySelector("[data-slot=parameter-field][data-modified]")).toBeNull();
    fireEvent.change(screen.getByLabelText("Closure"), { target: { value: "snap" } });
    expect(onCommit).toHaveBeenLastCalledWith({ lid: true, text: "M3", closure: "snap" }, "closure");
    expect(isModified(PARAMS[2] as ParameterDef, "snap")).toBe(true);
  });
});

/** A welded box (8 shared corners, no normals), as a CAD kernel hands it over. */
function weldedBox(x = 2, y = 2, z = 2) {
  const g = new BoxGeometry(x, y, z);
  g.deleteAttribute("normal");
  g.deleteAttribute("uv");
  const m = mergeVertices(g);
  return {
    positions: m.getAttribute("position").array as Float32Array,
    indices: Uint32Array.from(m.index?.array ?? []),
  };
}

describe("Myne feedback (AT9)", () => {
  it("1: the viewer and the panel speak the labels they are given", () => {
    render(
      <ModelViewer
        parts={[cube("a")]}
        renderer="static"
        labels={{ figure: "Modèle 3D", unavailable: "Aperçu 3D indisponible", parts: (n) => `${n} pièce` }}
      />,
    );
    expect(screen.getByRole("figure", { name: "Modèle 3D" })).toBeTruthy();
    expect(screen.getByText("Aperçu 3D indisponible")).toBeTruthy();
    expect(screen.getByText(/1 pièce/)).toBeTruthy();
    cleanup();
    render(
      <ParameterPanel
        parameters={[{ key: "w", label: "Paroi", min: 0, max: 4, step: 0.1, default: 2 }]}
        values={{ w: 2.5 }}
        locale="fr-FR"
        labels={{
          title: "Paramètres",
          resetAll: (n) => `Réinitialiser (${n})`,
          resetField: (l) => `Réinitialiser ${l}`,
        }}
      />,
    );
    expect(screen.getByText("Paramètres")).toBeTruthy();
    expect(screen.getByText("Réinitialiser (1)")).toBeTruthy();
    expect(screen.getByLabelText("Réinitialiser Paroi")).toBeTruthy();
    expect((screen.getByLabelText("Paroi", { selector: "input" }) as HTMLInputElement).value).toBe("2,5");
    expect(formatMillimetres(12.5, "fr-FR")).toBe("12,5 mm");
  });

  it("2: splits normals at sharp edges and keeps them smooth on curves, fast at 500k triangles", () => {
    const box = weldedBox();
    expect(box.positions.length / 3).toBe(8);
    const split = creaseNormals(box.positions, box.indices, 30);
    expect(split.positions.length / 3).toBe(24);
    for (let i = 0; i < split.normals.length; i += 3) {
      const n = [split.normals[i], split.normals[i + 1], split.normals[i + 2]].map((v) => Math.abs(v as number));
      expect(Math.max(...n)).toBeCloseTo(1, 5);
    }
    expect(creaseNormals(box.positions, box.indices, 180).positions.length / 3).toBe(8);
    // A smooth torus knot keeps every vertex shared (~500k triangles).
    const knot = new TorusKnotGeometry(40, 12, 1000, 250);
    const positions = knot.getAttribute("position").array as Float32Array;
    const indices = Uint32Array.from(knot.index?.array ?? []);
    const t0 = performance.now();
    const smooth = creaseNormals(positions, indices, 30);
    const ms = performance.now() - t0;
    expect(indices.length / 3).toBe(500_000);
    expect(smooth.positions.length).toBeLessThan(positions.length * 1.05);
    expect(ms).toBeLessThan(3000);
    console.info(`creaseNormals: 500k triangles in ${Math.round(ms)} ms`);
  });

  it("4: frames the content tightly, for the view's aspect", () => {
    const box = modelBounds([cube("a", 0, 0, 0), { ...cube("b", 40, 0, 0) }]);
    for (const aspect of [0.6, 1, 2.2]) {
      const pose = viewPose(box, "iso", 30, aspect, 0.08);
      const camera = new PerspectiveCamera(30, aspect, 0.1, 1e5);
      camera.up.set(0, 0, 1);
      camera.position.copy(pose.position);
      camera.lookAt(pose.target);
      camera.updateMatrixWorld();
      let extent = 0;
      for (let i = 0; i < 8; i++) {
        const p = new Vector3(
          i & 1 ? box.max.x : box.min.x,
          i & 2 ? box.max.y : box.min.y,
          i & 4 ? box.max.z : box.min.z,
        );
        p.project(camera);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(0.84 + 1e-6);
        expect(Math.abs(p.y)).toBeLessThanOrEqual(0.84 + 1e-6);
        extent = Math.max(extent, Math.abs(p.x), Math.abs(p.y));
      }
      // tight: the content reaches the margin on one side
      expect(extent).toBeGreaterThan(0.8);
    }
  });

  it("3: a swatch is outlined in the style's strong line colour", () => {
    const { container } = render(<MaterialSwatch material={{ color: "#111111" }} />);
    expect(SWATCH_OUTLINE).toContain("var(--line-strong)");
    expect(container.querySelector("[data-slot=material-swatch-placeholder]")?.className).toContain("ring-line-strong");
  });

  it("5: NumberField names its input, on the three primitive libraries", () => {
    for (const Field of [NumberField, BaseUiNumberField, UiSdkNumberField]) {
      render(<Field aria-label="Quantity" defaultValue={2} />);
      const input = screen.getByLabelText("Quantity");
      expect(input.tagName).toBe("INPUT");
      cleanup();
    }
  });

  it("6: ColorPicker normalises hex to lowercase #rrggbb, without rewriting a controlled value", () => {
    expect(parseColor("#FF8800")).toBe("#ff8800");
    expect(parseColor("F80")).toBe("#ff8800");
    const onValueChange = vi.fn();
    const { container } = render(<ColorPicker value="#FF8800" onValueChange={onValueChange} name="c" />);
    expect((container.querySelector("input[name=c]") as HTMLInputElement).value).toBe("#ff8800");
    expect(onValueChange).not.toHaveBeenCalled();
  });
});
