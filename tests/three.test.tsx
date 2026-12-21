/**
 * The 3D family without WebGL: geometry helpers of the model viewer, the print
 * material's parameters, and the parameter panel's behaviour.
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Matrix4, Sphere, Vector3 } from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dimensionMarks,
  explodeOffsets,
  formatMillimetres,
  type ModelPart,
  modelBounds,
  partBounds,
  viewPose,
} from "@/registry/three/ui/model-viewer/model-geometry";
import { sectionPlane } from "@/registry/three/ui/model-viewer/model-viewer-scene";
import { type ParameterDef, ParameterPanel, isModified } from "@/registry/three/ui/parameter-panel";
import { applyPrintMaterial, createPrintMaterial, printMaterialKey } from "@/registry/three/ui/print-material";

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
    const sphere = modelBounds([cube("a")]).getBoundingSphere(new Sphere());
    const pose = viewPose(sphere, "front", 30);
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
