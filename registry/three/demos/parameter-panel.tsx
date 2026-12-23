import * as React from "react";
import { prefersReducedMotion } from "@/registry/fx/lib/fx-core/liveness";
import { ModelViewer, ModelViewerCanvas } from "@/registry/three/ui/model-viewer/model-viewer";
import {
  type ParameterDef,
  ParameterPanel,
  type ParameterPreset,
  type ParameterValues,
  parameterDefaults,
} from "@/registry/three/ui/parameter-panel";
import { blockPart, VASE, type VaseShape, vasePart } from "./fixtures";

const PARAMETERS: ParameterDef[] = [
  { key: "length", label: "Length", unit: "mm", min: 30, max: 200, step: 1, default: 80, description: "Outer length" },
  { key: "width", label: "Width", unit: "mm", min: 20, max: 150, step: 1, default: 50 },
  { key: "height", label: "Height", unit: "mm", min: 10, max: 100, step: 1, default: 30 },
  { key: "wall", label: "Wall", unit: "mm", min: 0.8, max: 5, step: 0.1, default: 2, description: "Wall thickness" },
  { key: "fillet", label: "Fillet", unit: "mm", min: 0, max: 8, step: 0.5, default: 4, group: "Edges" },
  { key: "chamfer", label: "Base chamfer", unit: "mm", min: 0, max: 2, step: 0.1, default: 0.6, group: "Edges" },
  {
    key: "clearance",
    label: "Clearance",
    unit: "mm",
    min: 0,
    max: 0.6,
    step: 0.05,
    default: 0.2,
    group: "Lid",
    description: "Gap between the lid's lip and the walls: 0.15 to 0.25 mm for PLA.",
  },
  { key: "lip", label: "Lip depth", unit: "mm", min: 1, max: 8, step: 0.5, default: 3, group: "Lid" },
  {
    key: "closure",
    label: "Closure",
    type: "select",
    options: [
      { value: "press", label: "Press fit" },
      { value: "snap", label: "Snap" },
      { value: "magnet", label: "Magnets" },
    ],
    default: "press",
    group: "Lid",
  },
  { key: "engrave", label: "Engrave the lid", type: "bool", default: true, group: "Lid" },
  { key: "text", label: "Engraving", type: "text", default: "VIS M3", maxLength: 24, group: "Lid" },
];

const VASE_PARAMETERS: ParameterDef[] = [
  { key: "height", label: "Height", unit: "mm", min: 50, max: 140, step: 1, default: VASE.height },
  { key: "radius", label: "Foot", unit: "mm", min: 12, max: 32, step: 0.5, default: VASE.radius },
  { key: "belly", label: "Belly", min: -0.2, max: 1, step: 0.01, default: VASE.belly },
  { key: "flutes", label: "Count", min: 3, max: 32, step: 1, default: VASE.flutes, group: "Flutes" },
  { key: "depth", label: "Depth", unit: "mm", min: 0, max: 6, step: 0.1, default: VASE.depth, group: "Flutes" },
  {
    key: "twist",
    label: "Twist",
    unit: "°",
    min: -360,
    max: 360,
    step: 5,
    default: VASE.twist,
    group: "Flutes",
    description: "How far a flute turns from the foot to the lip.",
  },
];

const VASE_PRESETS: ParameterPreset[] = [
  { name: "Tulip", values: { ...VASE } },
  { name: "Column", values: { height: 130, radius: 20, belly: 0.05, flutes: 18, depth: 1.6, twist: 0 } },
  { name: "Shell", values: { height: 70, radius: 18, belly: 0.95, flutes: 9, depth: 4.6, twist: -110 } },
  { name: "Drill", values: { height: 120, radius: 20, belly: 0.2, flutes: 4, depth: 5.4, twist: 330 } },
];

/** The shape drawn, on its way to `to` when it jumps (a preset, a reset). */
function useMorph(to: VaseShape, jump: boolean): VaseShape {
  const [shape, setShape] = React.useState(to);
  const at = React.useRef(to);
  React.useEffect(() => {
    const from = at.current;
    const settle = (next: VaseShape) => {
      at.current = next;
      setShape(next);
    };
    if (!jump || prefersReducedMotion()) return settle(to);
    let frame = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 420);
      const k = 1 - (1 - t) ** 4;
      const mix = (key: keyof VaseShape) => from[key] + (to[key] - from[key]) * k;
      // The number of flutes cannot glide: it changes while they are flat.
      const dip = from.flutes === to.flutes ? 1 : Math.abs(2 * k - 1);
      settle({
        height: mix("height"),
        radius: mix("radius"),
        belly: mix("belly"),
        twist: mix("twist"),
        depth: mix("depth") * dip,
        flutes: k < 0.5 ? from.flutes : to.flutes,
      });
      if (t < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [to, jump]);
  return shape;
}

/** A vase as six numbers: move one, or pick a preset, and it takes shape. */
export default function ParameterPanelDemo() {
  const [{ values, jump }, setState] = React.useState({ values: parameterDefaults(VASE_PARAMETERS), jump: false });
  const target = React.useMemo(() => ({ ...VASE, ...(values as Partial<VaseShape>) }), [values]);
  // The slider first, the vase when there is time.
  const shape = React.useDeferredValue(useMorph(target, jump));
  const parts = React.useMemo(
    () => [vasePart({ color: "#d9724a", finish: "matte", layerHeight: 0.6 }, shape)],
    [shape],
  );
  return (
    <div className="grid w-full items-stretch gap-4 md:grid-cols-[1fr_20rem]">
      <ModelViewer parts={parts} className="h-80 md:h-full">
        <ModelViewerCanvas />
      </ModelViewer>
      <ParameterPanel
        parameters={VASE_PARAMETERS}
        values={values}
        onChange={(next, key) => setState({ values: next, jump: key === null })}
        presets={VASE_PRESETS}
        title="Vase"
        className="rounded-(--card-radius) border bg-card surface-card"
      />
    </div>
  );
}

function Modified() {
  const [values, setValues] = React.useState<ParameterValues>({ length: 120, wall: 1.2, clearance: 0.3 });
  return (
    <ParameterPanel
      parameters={PARAMETERS.slice(0, 4).concat(PARAMETERS.slice(6))}
      values={values}
      onChange={setValues}
      className="w-full max-w-xs rounded-(--card-radius) border bg-card surface-card"
    />
  );
}

function WithViewer() {
  const parameters = PARAMETERS.slice(0, 3).concat(PARAMETERS[4] as ParameterDef);
  const [values, setValues] = React.useState<ParameterValues>(() => parameterDefaults(parameters));
  const parts = React.useMemo(
    () => [
      blockPart(
        Number(values.length ?? 80),
        Number(values.width ?? 50),
        Number(values.height ?? 30),
        Number(values.fillet ?? 4),
      ),
    ],
    [values],
  );
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <ModelViewer parts={parts} bed={{ x: 220, y: 220 }} defaultOverlays={{ dimensions: true }} className="h-72" />
      <ParameterPanel
        parameters={parameters}
        values={values}
        onChange={setValues}
        title="Block"
        className="rounded-(--card-radius) border bg-card surface-card"
      />
    </div>
  );
}

function French() {
  const [values, setValues] = React.useState<ParameterValues>({ length: 92.5, clearance: 0.15 });
  return (
    <ParameterPanel
      parameters={[
        { key: "length", label: "Longueur", unit: "mm", min: 30, max: 200, step: 0.5, default: 80 },
        {
          key: "clearance",
          label: "Jeu",
          unit: "mm",
          min: 0,
          max: 0.6,
          step: 0.05,
          default: 0.2,
          description: "Écart entre la lèvre du couvercle et les parois.",
        },
        { key: "engrave", label: "Graver le couvercle", type: "bool", default: true },
      ]}
      values={values}
      onChange={setValues}
      presets={[{ name: "Serré", values: { clearance: 0.1 } }]}
      onSavePreset={() => {}}
      locale="fr-FR"
      labels={{
        title: "Paramètres",
        resetAll: (n) => (n > 0 ? `Réinitialiser (${n})` : "Réinitialiser"),
        presets: "Jeux de valeurs",
        custom: "Personnalisé",
        noPresets: "Aucun jeu pour l'instant.",
        saveAs: "Enregistrer sous…",
        presetName: "Nom du jeu",
        save: "Enregistrer",
        resetField: (label) => `Réinitialiser ${label}`,
        resetTo: (value) => `Revenir à ${value}`,
        about: (label) => `À propos de ${label}`,
      }}
      className="w-full max-w-xs rounded-(--card-radius) border bg-card surface-card"
    />
  );
}

export const variants = {
  "Every kind of field": Modified,
  "Driving a model viewer": WithViewer,
  "French labels and digits": French,
};

export const props = [
  {
    name: "parameters",
    type: "ParameterDef[]",
    description:
      'Numbers `{ key, label, unit?, min, max, step?, default, description?, group? }`; `{ type: "bool", default }` (switch), `{ type: "text", default, placeholder?, maxLength? }`, `{ type: "select", options, default }`. `min > max` is swapped and a non-finite bound disables the field, with a console warning.',
  },
  {
    name: "values",
    type: "Record<string, number | boolean | string>",
    description: "Controlled; a missing or mistyped value reads as its default.",
  },
  { name: "onChange", type: "(values, key | null) => void", description: "Live, while a value moves." },
  {
    name: "onCommit",
    type: "(values, key | null) => void",
    description: "Once the gesture ends (slider released, field confirmed).",
  },
  {
    name: "presets",
    type: "{ id?, name, values }[]",
    description: "Named sets of values; the matching one is ticked.",
  },
  {
    name: "onApplyPreset",
    type: "(preset) => void",
    description: "Without it, a preset goes through onChange and onCommit.",
  },
  { name: "onSavePreset", type: "(name, values) => void", description: "Shows a name field under the presets." },
  { name: "title", type: "ReactNode", default: '"Parameters"', description: "The header's title." },
  {
    name: "labels",
    type: "Partial<ParameterPanelLabels>",
    description: "Every text, to translate (`PARAMETER_PANEL_LABELS`).",
  },
  {
    name: "locale",
    type: "string",
    default: '"en-US"',
    description: "Digits shown (`fr-FR` writes 2,5); a comma or a point are read either way.",
  },
];

export const layout = "padded";
