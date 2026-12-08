import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { DitherGauge } from "@/registry/fx/ui/dither-gauge";

export default function DitherGaugeDemo() {
  const [value, setValue] = useState(0.42);
  return (
    <div className="flex w-full max-w-sm flex-col gap-3">
      <div className="flex items-baseline justify-between text-sm">
        <span>Monthly budget</span>
        <span className="font-mono text-muted-foreground tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <DitherGauge value={value} label="Monthly budget" />
      <div className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setValue((v) => Math.max(0, v - 0.15))}>
          −15%
        </Button>
        <Button size="sm" variant="outline" onClick={() => setValue((v) => Math.min(1, v + 0.15))}>
          +15%
        </Button>
      </div>
    </div>
  );
}

export const variants = {
  Levels: () => (
    <div className="flex w-full max-w-sm flex-col gap-3">
      {[0.08, 0.35, 0.7, 1].map((v) => (
        <DitherGauge key={v} value={v} label={`${v * 100}%`} frozen />
      ))}
    </div>
  ),
  Solid: () => (
    <div className="w-full max-w-sm">
      <DitherGauge value={0.6} label="Solid" dither={false} frozen />
    </div>
  ),
};

export const props = [
  { name: "value", type: "number", description: "0–1." },
  { name: "label", type: "string", description: "What it measures (accessible name)." },
  { name: "valueText", type: "string", default: "the percentage", description: "Spoken value." },
  { name: "dither", type: "boolean", default: "true", description: "Dithered cells or solid ones." },
  { name: "frozen", type: "boolean", default: "false", description: "No glide to a new value." },
];
