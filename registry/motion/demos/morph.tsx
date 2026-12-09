import * as React from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Morph } from "@/registry/motion/ui/morph";

// Circle, rounded square, star, blob — all in a 100 × 100 box.
const SHAPES = [
  "M50 10 A40 40 0 1 1 49.99 10 Z",
  "M30 12 H70 Q88 12 88 30 V70 Q88 88 70 88 H30 Q12 88 12 70 V30 Q12 12 30 12 Z",
  "M50 6 L61 37 L94 38 L68 58 L77 90 L50 71 L23 90 L32 58 L6 38 L39 37 Z",
  "M52 8 C72 6 92 22 90 46 C88 70 74 92 50 90 C26 88 10 72 12 48 C14 26 32 10 52 8 Z",
];

export default function MorphDemo() {
  return <Morph shapes={SHAPES} className="size-40 text-primary" />;
}

function Driven() {
  const [index, setIndex] = React.useState("0");
  return (
    <div className="flex flex-col items-center gap-6">
      <Morph shapes={SHAPES} index={Number(index)} className="size-32 text-foreground" />
      <SegmentedControl
        label="Shape"
        value={index}
        onValueChange={setIndex}
        options={[
          { value: "0", label: "Circle" },
          { value: "1", label: "Square" },
          { value: "2", label: "Star" },
          { value: "3", label: "Blob" },
        ]}
      />
    </div>
  );
}

export const variants = { "Driven by index": Driven };

export const props = [
  { name: "shapes", type: "string[]", description: "Path `d` strings in the same viewBox." },
  { name: "viewBox", type: "string", default: '"0 0 100 100"' },
  { name: "index", type: "number", description: "Show this shape (morphing to it); omit to cycle." },
  { name: "interval", type: "number", default: "1400", description: "ms a shape holds while cycling." },
  { name: "duration", type: "number", description: "ms of a morph. Default: the style's slower duration × 2." },
  { name: "precision", type: "number", default: "0.33", description: "Resampling density of Anime.js morphTo." },
];
