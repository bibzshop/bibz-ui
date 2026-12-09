import * as React from "react";

import { NumberScrubber } from "@/registry/base/ui/number-scrubber";
import type { ComponentEffect } from "@/registry/core/lib/utils";

export default function NumberScrubberDemo() {
  const [width, setWidth] = React.useState(320);
  const [opacity, setOpacity] = React.useState(85);
  const [duration, setDuration] = React.useState(240);

  return (
    <div className="grid w-72 gap-2.5">
      <NumberScrubber label="Width" value={width} onValueChange={setWidth} min={64} max={640} step={4} unit="px" />
      <NumberScrubber label="Opacity" value={opacity} onValueChange={setOpacity} min={0} max={100} unit="%" />
      <NumberScrubber
        label="Duration"
        value={duration}
        onValueChange={setDuration}
        min={50}
        max={1000}
        step={10}
        unit="ms"
      />
      <p className="text-xs text-muted-foreground">
        Drag horizontally to scrub (Shift 10×, Alt 0.1×). Click the number to type.
      </p>
    </div>
  );
}

export const variants = {
  Effects: () => {
    const effects: { effect: ComponentEffect; label: string; initial: number }[] = [
      { effect: "glass", label: "Glass", initial: 72 },
      { effect: "afterglow", label: "Afterglow", initial: 64 },
      { effect: "dither", label: "Dither", initial: 48 },
      { effect: "grainient", label: "Grainient", initial: 88 },
      { effect: "dot", label: "Dot", initial: 35 },
    ];
    return (
      <div className="grid w-72 gap-2.5">
        {effects.map(({ effect, label, initial }) => (
          <NumberScrubber
            key={effect}
            label={label}
            effect={effect}
            defaultValue={initial}
            min={0}
            max={100}
            unit="%"
          />
        ))}
      </div>
    );
  },
  WithPrefixAndUnits: () => (
    <div className="grid w-72 gap-2.5">
      <NumberScrubber label="Budget" defaultValue={1250} min={0} max={5000} step={25} prefix="€" />
      <NumberScrubber label="Scale" defaultValue={1.25} min={0.5} max={3} step={0.05} precision={2} suffix="×" />
      <NumberScrubber label="Rotation" defaultValue={15} min={-180} max={180} step={1} unit="deg" />
    </div>
  ),
  Unbounded: () => (
    <div className="grid w-72 gap-2.5">
      <NumberScrubber label="Offset X" defaultValue={0} step={1} unit="px" />
      <NumberScrubber label="Spring Mass" defaultValue={1.2} step={0.1} precision={1} />
    </div>
  ),
  Disabled: () => (
    <div className="w-72">
      <NumberScrubber label="Locked" defaultValue={60} min={0} max={100} unit="%" disabled />
    </div>
  ),
};

export const props = [
  { name: "value / defaultValue / onValueChange", type: "number", default: "0" },
  { name: "min / max", type: "number", description: "Bounds for scrubbing and typing; enables the progress fill." },
  { name: "step", type: "number", default: "1", description: "Base increment (Shift = 10×, Alt = 0.1×)." },
  { name: "sensitivity", type: "number", default: "4", description: "Pointer pixels per step while scrubbing." },
  { name: "label", type: "string", description: "Inline label and drag handle inside the field." },
  { name: "prefix / suffix / unit", type: "ReactNode / string", description: "Adornments around the tabular number." },
  { name: "precision", type: "number", description: "Decimal places shown; defaults to step precision." },
  {
    name: "showProgress",
    type: "boolean",
    default: "true",
    description: "Show hairline fill bar when min and max are set.",
  },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"' },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to the scrubber.",
  },
  { name: "disabled", type: "boolean", default: "false" },
];
