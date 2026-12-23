import { useState } from "react";

import { LAKE, PEOPLE, STAIRS } from "@/registry/base/demos/shared/photos";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { DitherImage, type DitherImageMode } from "@/registry/fx/ui/dither-image";

type Look = DitherImageMode | "off";
const LOOKS: { value: Look; label: string }[] = [
  { value: "dot", label: "Dots" },
  { value: "halftone", label: "Halftone" },
  { value: "block", label: "Pixels" },
  { value: "off", label: "Photo" },
];
const CELL: Partial<Record<Look, number>> = { dot: 5, halftone: 5, block: 3 };

export default function DitherImageDemo() {
  const [look, setLook] = useState<Look>("dot");
  return (
    <div className="flex h-full min-h-[inherit] flex-col">
      <DitherImage
        src={LAKE}
        alt="A lake at first light, four ridges in the haze"
        active={look !== "off"}
        mode={look === "off" ? "dot" : look}
        cellSize={CELL[look] ?? 5}
        revealOnHover
        className="min-h-80 flex-1 rounded-none [&>img]:absolute"
      />
      <div className="flex justify-center p-4">
        <SegmentedControl label="Rendering" value={look} onValueChange={setLook} options={LOOKS} />
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Portraits: () => (
    <div className="grid w-full max-w-xl grid-cols-3 gap-3">
      <DitherImage src={PEOPLE.camille} alt="Camille" mode="dot" revealOnHover aspectRatio="4/5" />
      <DitherImage src={PEOPLE.idris} alt="Idris" mode="halftone" revealOnHover aspectRatio="4/5" />
      <DitherImage src={PEOPLE.ines} alt="Ines" mode="lines" revealOnHover aspectRatio="4/5" />
    </div>
  ),
  "Its own colours": () => (
    <div className="grid w-full max-w-xl grid-cols-2 gap-3">
      <DitherImage src={STAIRS} alt="A staircase in the sun" mode="block" tone="color" cellSize={3} aspectRatio="1/1" />
      <DitherImage src={STAIRS} alt="A staircase in the sun" mode="dot" tone="color" cellSize={6} aspectRatio="1/1" />
    </div>
  ),
  "On a lamp panel": () => (
    <DitherImage
      src={LAKE}
      alt="A lake at first light"
      mode="led"
      cellSize={7}
      levels={6}
      aspectRatio="16/9"
      className="w-full max-w-xl"
    />
  ),
};

export const props = [
  { name: "src", type: "string", description: "The picture." },
  { name: "alt", type: "string", description: "Alternative text of the `<img>`." },
  {
    name: "active",
    type: "boolean",
    default: "true",
    description: "Print it or leave it. Inside an EffectSurface it follows the surface.",
  },
  {
    name: "mode",
    type: '"dot" | "block" | "led" | "halftone" | "lines"',
    default: '"dot"',
    description: "How a cell draws its tone.",
  },
  {
    name: "tone",
    type: '"primary" | "foreground" | "duotone" | "color"',
    default: '"duotone"',
    description: "The inks: the accent, the text, both, or the picture's own colours.",
  },
  { name: "cellSize", type: "number", default: "4", description: "CSS pixels per cell." },
  {
    name: "contrast",
    type: "number",
    default: "1.15",
    description: "Contrast around the middle tone.",
  },
  { name: "levels", type: "number", default: "4", description: "Steps of `block` and `led`, 2 to 8." },
  {
    name: "revealOnHover",
    type: "boolean",
    default: "false",
    description: "The photo comes through the marks around the pointer.",
  },
  { name: "aspectRatio", type: "string", description: "Optional CSS aspect-ratio (e.g. '16/10', '4/3', '1/1')." },
];
