import * as React from "react";
import { Matrix4 } from "three";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Slider } from "@/registry/base/ui/slider";
import { ModelViewer, ModelViewerCanvas } from "@/registry/three/ui/model-viewer/model-viewer";
import { PRINT_FINISHES, type PrintFinish } from "@/registry/three/ui/print-material";
import { vasePart } from "./fixtures";

const COLORS = ["#e8762c", "#2c6be8", "#1baf7a", "#d9d9de", "#e34948", "#1f1f23"];

/** One vase, every finish: change the colour, the finish and the layer height live. */
export default function PrintMaterialDemo() {
  const [finish, setFinish] = React.useState<PrintFinish>("silk");
  const [color, setColor] = React.useState(COLORS[0] as string);
  const [layer, setLayer] = React.useState(0.2);
  const vase = React.useMemo(() => vasePart({}), []);
  const parts = React.useMemo(
    () => [{ ...vase, material: { color, finish, layerHeight: layer } }],
    [vase, color, finish, layer],
  );
  return (
    <div className="grid w-full gap-3 md:grid-cols-[1fr_15rem]">
      <ModelViewer parts={parts} view="front" defaultOverlays={{ grid: false }} className="h-96">
        <ModelViewerCanvas />
      </ModelViewer>
      <div className="flex flex-col gap-4 text-sm">
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Finish</p>
          <div className="flex flex-wrap gap-1">
            {PRINT_FINISHES.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={f.value === finish}
                onClick={() => setFinish(f.value)}
                className="h-7 rounded-(--button-radius) border border-line px-2 text-xs hover:bg-accent aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary"
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">Colour</p>
          <div className="flex gap-1.5">
            {COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={c}
                aria-pressed={c === color}
                onClick={() => setColor(c)}
                className="size-6 rounded-full border border-line ring-offset-2 ring-offset-background aria-pressed:ring-2 aria-pressed:ring-ring"
                style={{ background: c }}
              />
            ))}
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Layer height</span>
            <span className="font-mono tabular-nums">{layer.toFixed(2)} mm</span>
          </div>
          <Slider
            aria-label="Layer height"
            min={0}
            max={0.4}
            step={0.02}
            value={[layer]}
            onValueChange={([v = 0]) => setLayer(v)}
          />
        </div>
      </div>
    </div>
  );
}

function AxisDemo() {
  const [axis, setAxis] = React.useState<"0.1" | "0.2" | "0.3">("0.2");
  const vase = React.useMemo(() => vasePart({}), []);
  const parts = React.useMemo(
    // A 9 mm vase: a few pixels per layer.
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
