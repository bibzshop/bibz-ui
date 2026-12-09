import * as React from "react";

import { TimeField } from "@/registry/base/ui/time-field";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const quickPresets = ["09:00", "12:30", "14:00", "18:00"];

export default function TimeFieldDemo() {
  const [value, setValue] = React.useState("09:30");
  return (
    <div className="flex flex-col items-start gap-2 text-sm">
      <div className="flex items-center gap-3">
        <TimeField value={value} onChange={setValue} label="Start time" presets={quickPresets} />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">{value || "No time"}</span>
      </div>
      <span className="text-xs text-muted-foreground">
        Scroll wheel or Arrow Up/Down on a segment, type digits, or pick from the dial.
      </span>
    </div>
  );
}

export const variants = {
  Effects: () => {
    const [times, setTimes] = React.useState<Record<string, string>>({
      glass: "09:30",
      afterglow: "14:00",
      dither: "16:45",
      grainient: "19:15",
      dot: "08:00",
    });
    const effects: { effect: ComponentEffect; label: string }[] = [
      { effect: "glass", label: "Glass" },
      { effect: "afterglow", label: "Afterglow" },
      { effect: "dither", label: "Dither" },
      { effect: "grainient", label: "Grainient" },
      { effect: "dot", label: "Dot" },
    ];
    return (
      <div className="flex flex-wrap items-center gap-4">
        {effects.map(({ effect, label }) => (
          <div key={effect} className="grid gap-1">
            <span className="text-xs font-medium text-muted-foreground">{label}</span>
            <TimeField
              label={label}
              effect={effect}
              presets={quickPresets}
              value={times[effect] ?? "09:00"}
              onChange={(next) => setTimes((prev) => ({ ...prev, [effect]: next }))}
            />
          </div>
        ))}
      </div>
    );
  },
  Format12h: () => {
    const [value, setValue] = React.useState("14:30");
    return (
      <div className="flex items-center gap-3 text-sm">
        <TimeField value={value} onChange={setValue} format="12h" presets={quickPresets} label="Meeting time" />
        <span className="font-mono text-xs text-muted-foreground tabular-nums">Canonical: {value || "—"}</span>
      </div>
    );
  },
  Disabled: () => <TimeField value="" onChange={() => {}} disabled disabledHint="Pick a date first" />,
};

export const props = [
  { name: "value", type: "string", description: 'Canonical 24-hour "HH:MM", or "" for no time.' },
  { name: "onChange", type: "(value: string) => void" },
  {
    name: "format",
    type: '"24h" | "12h"',
    default: '"24h"',
    description: "Display format; 12h adds a spring AM/PM toggle.",
  },
  {
    name: "presets",
    type: "string[]",
    description: 'Quick-pick HH:MM pills rendered inside the popover (e.g. ["09:00", "14:00"]).',
  },
  { name: "showNow", type: "boolean", default: "true", description: 'Show a "Now" button in the popover.' },
  {
    name: "effect",
    type: '"none" | "glass" | "dither" | "afterglow" | "grainient" | "shimmer" | "dot"',
    default: '"none"',
    description: "Material surface modifier applied to the field and dial popover.",
  },
  { name: "label", type: "string", default: '"Time"' },
  { name: "disabledHint", type: "string", description: "Tooltip while disabled." },
  { name: "hoursLabel / minutesLabel", type: "string", default: '"Hours" / "Minutes"' },
];
