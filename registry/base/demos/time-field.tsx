import * as React from "react";

import { TimeField } from "@/registry/base/ui/time-field";
import type { ComponentEffect } from "@/registry/core/lib/utils";

const quickPresets = ["09:00", "12:30", "14:00", "18:00"];

export default function TimeFieldDemo() {
  const [value, setValue] = React.useState("09:30");
  return (
    <div className="grid w-full max-w-xs gap-2">
      <span className="text-sm font-medium">Standup starts</span>
      <TimeField value={value} onChange={setValue} label="Standup starts" presets={quickPresets} />
      <span className="text-xs text-muted-foreground text-pretty">
        Type the digits, step with the arrows, or click to pick from the list.
      </span>
    </div>
  );
}

export const variants = {
  Effects: () => {
    const [times, setTimes] = React.useState<Record<string, string>>({
      glass: "09:30",
      afterglow: "14:00",
    });
    const effects: { effect: ComponentEffect; label: string }[] = [
      { effect: "glass", label: "Glass" },
      { effect: "afterglow", label: "Afterglow" },
    ];
    return (
      <div className="rounded-(--card-radius) border border-line bg-surface-sunken/70 p-5">
        <div className="flex flex-wrap items-center gap-4">
          {effects.map(({ effect, label }) => (
            <div key={effect} className="grid gap-1.5">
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
      </div>
    );
  },
  Format12h: () => {
    const [value, setValue] = React.useState("14:30");
    return (
      <div className="flex items-center gap-3 text-sm">
        <TimeField value={value} onChange={setValue} format="12h" presets={quickPresets} label="Meeting time" />
        <span className="text-xs text-muted-foreground tabular-nums">Stored as {value || "nothing"}</span>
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
    description: "Display format; 12h adds an AM/PM segment (A and P set it).",
  },
  {
    name: "presets",
    type: "string[]",
    description: 'Quick-pick HH:MM pills rendered inside the popover (e.g. ["09:00", "14:00"]).',
  },
  { name: "showNow", type: "boolean", default: "true", description: 'Show a "Now" button in the popover.' },
  {
    name: "effect",
    type: '"none" | "glass" | "afterglow"',
    default: '"none"',
    description: "Optional frosted glass surface or interaction-only hairline afterglow on the field and popover.",
  },
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "picker", type: "boolean", default: "true", description: "Off: the segments only, no list to open." },
  { name: "label", type: "string", default: '"Time"' },
  { name: "disabledHint", type: "string", description: "Tooltip while disabled." },
  { name: "hoursLabel / minutesLabel", type: "string", default: '"Hours" / "Minutes"' },
];
