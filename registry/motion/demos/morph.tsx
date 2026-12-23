import * as React from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Morph } from "@/registry/motion/ui/morph";

/** A closed shape around the centre of a 100 × 100 box, its radius given for each angle. */
function shape(radius: (angle: number) => number, turn = 0): string {
  const points = Array.from({ length: 144 }, (_, i) => {
    const a = (i / 144) * Math.PI * 2;
    const r = radius(a);
    return `${(50 + r * Math.cos(a + turn)).toFixed(2)} ${(50 + r * Math.sin(a + turn)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

const SHAPES = [
  shape(() => 40),
  shape((a) => 38 + 6 * Math.cos(a * 8)),
  shape((a) => 31 + 13 * Math.abs(Math.cos(a * 2)), Math.PI / 4),
  shape((a) => 40 / (Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5) ** 0.2),
  shape((a) => 41 - 13 * Math.abs(Math.sin(a * 6)) ** 0.8),
];
const NAMES = ["Coin", "Biscuit", "Clover", "Pillow", "Sun"];

export default function MorphDemo() {
  const [index, setIndex] = React.useState("1");
  return (
    <div className="flex flex-col items-center gap-8">
      <Morph shapes={SHAPES} index={Number(index)} className="size-72 text-primary" />
      <SegmentedControl
        label="Shape"
        value={index}
        onValueChange={setIndex}
        options={NAMES.map((label, i) => ({ value: `${i}`, label }))}
      />
    </div>
  );
}

export const variants = {
  "On its own": () => <Morph shapes={SHAPES} interval={900} className="size-40 text-primary" />,
};

export const props = [
  { name: "shapes", type: "string[]", description: "Path `d` strings in the same viewBox." },
  { name: "viewBox", type: "string", default: '"0 0 100 100"' },
  { name: "index", type: "number", description: "Show this shape (morphing to it); omit to cycle." },
  { name: "interval", type: "number", default: "1400", description: "ms a shape holds while cycling." },
  { name: "duration", type: "number", description: "ms of a morph. Default: the style's slower duration × 1.4." },
  { name: "precision", type: "number", default: "0.33", description: "Resampling density of Anime.js morphTo." },
];
