import { MaterialSwatch, type SwatchShape } from "@/registry/three/ui/material-swatch";
import type { PrintFinish } from "@/registry/three/ui/print-material";

const FILAMENTS: [name: string, color: string, finish: PrintFinish][] = [
  ["Oat", "#e4d9c3", "matte"],
  ["Copper", "#c8693a", "silk"],
  ["Cherry", "#c4262e", "glossy"],
  ["Coral", "#f0705a", "matte"],
  ["Gold", "#d4a533", "silk"],
  ["Lemon", "#f2c230", "glossy"],
  ["Moss", "#6d7f3f", "matte"],
  ["Jade", "#1f9d78", "silk"],
  ["Lagoon", "#25b3a6", "translucent"],
  ["Ice", "#cfe8f0", "translucent"],
  ["Cobalt", "#3b5bd6", "metallic"],
  ["Violet", "#7a5cff", "silk"],
  ["Plum", "#6b2f57", "glossy"],
  ["Rose", "#e79ab0", "matte"],
  ["Iron", "#83868e", "metallic"],
  ["Slate", "#4a5260", "carbon"],
  ["Smoke", "#5d6670", "translucent"],
  ["Coal", "#2c2c31", "carbon"],
];

/** A filament shelf: eighteen looks from one shared renderer, each drawn once. */
export default function MaterialSwatchDemo() {
  return (
    <ul className="grid grid-cols-3 gap-x-6 gap-y-8 sm:grid-cols-6 sm:gap-x-10">
      {FILAMENTS.map(([name, color, finish]) => (
        <li key={name} className="flex flex-col items-center gap-2">
          <MaterialSwatch material={{ color, finish }} size={72} />
          <span className="text-sm text-muted-foreground">{name}</span>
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

export const layout = "center";
