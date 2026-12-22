import { MaterialSwatch, type SwatchShape } from "@/registry/three/ui/material-swatch";
import type { PrintFinish, PrintMaterialProps } from "@/registry/three/ui/print-material";

const FILAMENTS: { name: string; brand: string; material: PrintMaterialProps }[] = [
  ["PLA Basic Orange", "#e8762c", "matte"],
  ["PLA Basic Blue", "#2c6be8", "matte"],
  ["PLA Basic Jade", "#1baf7a", "matte"],
  ["PLA Basic Black", "#1f1f23", "matte"],
  ["PLA Basic White", "#f2f2ee", "matte"],
  ["PLA Basic Red", "#d23b3b", "matte"],
  ["PETG HF Clear", "#d8ecf2", "translucent"],
  ["PETG HF Smoke", "#5d6670", "translucent"],
  ["PETG Translucent Teal", "#1aa7a0", "translucent"],
  ["PLA Silk Gold", "#d4a533", "silk"],
  ["PLA Silk Copper", "#c06a3a", "silk"],
  ["PLA Silk Violet", "#7a5cff", "silk"],
  ["PLA-CF Black", "#2a2a2e", "carbon"],
  ["PETG-CF Indigo", "#2d3566", "carbon"],
  ["PLA Metal Iron Grey", "#7c7f86", "metallic"],
  ["PLA Metal Cobalt", "#3b5bd6", "metallic"],
  ["PETG Glossy Yellow", "#f2c230", "glossy"],
  ["PETG Glossy Pink", "#e87ba4", "glossy"],
].map(([name, color, finish]) => ({
  name: name as string,
  brand: (finish as string).replace(/^./, (c) => c.toUpperCase()),
  material: { color, finish: finish as PrintFinish },
}));

/** A filament library: eighteen swatches, one shared renderer, each look drawn once. */
export default function MaterialSwatchDemo() {
  return (
    <ul className="mx-auto grid w-full max-w-2xl grid-cols-1 gap-x-4 sm:grid-cols-2">
      {FILAMENTS.map((f) => (
        <li key={f.name} className="flex items-center gap-2.5 border-b border-line-subtle py-1.5">
          <MaterialSwatch material={f.material} size={32} label={f.name} />
          <span className="min-w-0 flex-1 truncate text-sm">{f.name}</span>
          <span className="text-xs text-muted-foreground">{f.brand}</span>
        </li>
      ))}
    </ul>
  );
}

const SHAPES: SwatchShape[] = ["sphere", "cube", "wall"];

export const variants = {
  Shapes: () => (
    <div className="flex flex-col gap-3">
      {(["silk", "translucent", "carbon"] as PrintFinish[]).map((finish) => (
        <div key={finish} className="flex items-center gap-3">
          {SHAPES.map((shape) => (
            <MaterialSwatch
              key={shape}
              shape={shape}
              size={72}
              material={{ color: finish === "carbon" ? "#2a2a2e" : "#1aa7a0", finish }}
              label={`${finish} ${shape}`}
            />
          ))}
          <span className="text-xs text-muted-foreground">{finish}</span>
        </div>
      ))}
    </div>
  ),
  "Sixty in a grid": () => (
    <div className="grid grid-cols-10 gap-1">
      {Array.from({ length: 60 }, (_, i) => (
        <MaterialSwatch
          key={i}
          size={36}
          shape={i % 3 === 0 ? "cube" : "sphere"}
          material={{ color: `hsl(${(i * 37) % 360} 65% 52%)`, finish: (["matte", "glossy", "silk"] as const)[i % 3] }}
        />
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "material",
    type: "PrintMaterialProps",
    description: "The look: colour, finish, layer height (see print-material).",
  },
  { name: "shape", type: '"sphere" | "cube" | "wall"', default: '"sphere"', description: "The test shape." },
  { name: "size", type: "number", default: "40", description: "Width and height in CSS px." },
  { name: "label", type: "string", description: "Accessible name; without it the swatch is decorative." },
];

export const layout = "padded";
