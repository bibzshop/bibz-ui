import * as React from "react";
import { blockPart } from "./fixtures";
import { ModelViewer } from "@/registry/three/ui/model-viewer/model-viewer";
import {
  type ParameterDef,
  ParameterPanel,
  type ParameterPreset,
  type ParameterValues,
  parameterDefaults,
} from "@/registry/three/ui/parameter-panel";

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

const PRESETS: ParameterPreset[] = [
  { id: "small", name: "Small (cards)", values: { length: 95, width: 65, height: 24 } },
  { id: "tall", name: "Tall", values: { height: 80, wall: 2.4 } },
  { id: "tight", name: "Tight lid", values: { clearance: 0.1, lip: 4 } },
];

/** A box's parameters: drag, type, reset, apply or save a preset; commits show below. */
export default function ParameterPanelDemo() {
  const [values, setValues] = React.useState<ParameterValues>(() => parameterDefaults(PARAMETERS));
  const [presets, setPresets] = React.useState(PRESETS);
  const [commits, setCommits] = React.useState(0);
  return (
    <div className="flex w-full max-w-xs flex-col gap-2">
      <ParameterPanel
        parameters={PARAMETERS}
        values={values}
        onChange={setValues}
        onCommit={() => setCommits((n) => n + 1)}
        presets={presets}
        onSavePreset={(name, v) => setPresets((list) => [...list, { name, values: v }])}
        title="Box"
        className="rounded-(--card-radius) border bg-card surface-card"
      />
      <p className="px-1 text-xs text-muted-foreground tabular-nums">
        {commits} {commits === 1 ? "commit" : "commits"} · {values.length} × {values.width} × {values.height} mm
      </p>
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
  "Some values modified": Modified,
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

export const layout = "center";
