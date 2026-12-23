import * as React from "react";
import { Matrix4 } from "three";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { MaterialSwatch } from "@/registry/three/ui/material-swatch";
import { ModelViewer, ModelViewerCanvas } from "@/registry/three/ui/model-viewer/model-viewer";
import type { PrintMaterialProps } from "@/registry/three/ui/print-material";
import { vasePart } from "./fixtures";

const FILAMENTS: { name: string; material: PrintMaterialProps }[] = [
  { name: "Silk copper", material: { color: "#c8693a", finish: "silk" } },
  { name: "Matte oat", material: { color: "#e4d9c3", finish: "matte" } },
  { name: "Glossy cherry", material: { color: "#c4262e", finish: "glossy" } },
  { name: "Clear teal", material: { color: "#25b3a6", finish: "translucent" } },
  { name: "Carbon black", material: { color: "#33333a", finish: "carbon" } },
  { name: "Cobalt metal", material: { color: "#3b5bd6", finish: "metallic" } },
];

/** One vase, six filaments: the same light tells them apart. */
export default function PrintMaterialDemo() {
  const [chosen, setChosen] = React.useState(0);
  const vase = React.useMemo(() => vasePart(), []);
  const { name, material } = FILAMENTS[chosen] as (typeof FILAMENTS)[number];
  const parts = React.useMemo(() => [{ ...vase, material: { ...material, layerHeight: 0.6 } }], [vase, material]);
  return (
    <div className="flex w-full flex-col items-center gap-6">
      <ModelViewer parts={parts} className="h-[min(30rem,60vh)] w-full">
        <ModelViewerCanvas />
      </ModelViewer>
      <div role="radiogroup" aria-label="Filament" className="flex gap-1 sm:gap-3">
        {FILAMENTS.map((f, i) => (
          <button
            key={f.name}
            type="button"
            role="radio"
            aria-checked={i === chosen}
            aria-label={f.name}
            onClick={() => setChosen(i)}
            className="group/swatch flex rounded-full p-1.5 outline-none focus-visible:ring-2 focus-visible:ring-ring aria-checked:ring-2 aria-checked:ring-foreground"
          >
            <MaterialSwatch
              material={f.material}
              size={40}
              className="transition-transform duration-(--motion-fast) group-hover/swatch:scale-108 group-active/swatch:scale-94"
            />
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-muted-foreground">
        {name}
      </p>
    </div>
  );
}

function AxisDemo() {
  const [axis, setAxis] = React.useState<"0.1" | "0.2" | "0.3">("0.2");
  const vase = React.useMemo(() => vasePart(), []);
  const parts = React.useMemo(
    // A 13 mm vase: a few pixels per layer.
    () => [
      {
        ...vase,
        transform: new Matrix4().makeScale(0.15, 0.15, 0.15).elements,
        material: { color: "#1baf7a", layerHeight: Number(axis), layerStrength: 0.8 },
      },
    ],
    [vase, axis],
  );
  return (
    <div className="flex w-full flex-col gap-2">
      <SegmentedControl
        label="Layer height"
        size="sm"
        value={axis}
        onValueChange={setAxis}
        options={[
          { value: "0.1", label: "0.1 mm" },
          { value: "0.2", label: "0.2 mm" },
          { value: "0.3", label: "0.3 mm" },
        ]}
      />
      <ModelViewer parts={parts} view="front" defaultOverlays={{ grid: false }} className="h-80">
        <ModelViewerCanvas />
      </ModelViewer>
    </div>
  );
}

export const variants = { "Layer lines up close": AxisDemo };

export const props = [
  {
    name: "color",
    type: "ColorRepresentation",
    default: '"#b8b8bc"',
    description: "Filament colour (hex, rgb(), hsl(), a name).",
  },
  {
    name: "finish",
    type: "matte | glossy | silk | translucent | carbon | metallic",
    default: '"matte"',
    description: "Roughness, clearcoat, sheen, anisotropy along the layers, transmission or a carbon grain.",
  },
  {
    name: "layerHeight",
    type: "number",
    default: "0.2",
    description: "Layer lines every this many mm along Z; 0 for none.",
  },
  { name: "layerStrength", type: "number", default: "0.5", description: "How deep the layer lines read, 0–1." },
  { name: "opacity", type: "number", default: "1", description: "Below 1 the material is blended." },
  {
    name: "vertexColors",
    type: "boolean",
    default: "false",
    description: "Colour from the geometry's colour attribute instead of `color`; finish and layer lines stay.",
  },
  {
    name: "vertexAlpha",
    type: "boolean",
    default: "false",
    description: "The colour attribute is rgba: blend by its alpha.",
  },
  { name: "doubleSided", type: "boolean", default: "false", description: "Render back faces too." },
];

export const layout = "padded";
