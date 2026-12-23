import * as React from "react";

import { DurationField } from "@/registry/base/ui/duration-field";

export default function DurationFieldDemo() {
  const [ms, setMs] = React.useState(900_000);
  return (
    <div className="grid w-fit gap-2">
      <span className="text-sm leading-none font-medium">Request timeout</span>
      <DurationField label="Request timeout" value={ms} onValueChange={setMs} storage="ms" units={["s", "min", "h"]} />
      <span className="text-sm text-muted-foreground tabular-nums">Stored as {ms.toLocaleString("en-US")} ms.</span>
    </div>
  );
}

export const variants = {
  "Zero label": () => {
    const [minutes, setMinutes] = React.useState(0);
    return (
      <DurationField
        label="Keep history"
        value={minutes}
        onValueChange={setMinutes}
        storage="min"
        units={["h", "d"]}
        zeroLabel="Forever"
      />
    );
  },
  "One unit": () => {
    const [s, setS] = React.useState(30);
    return <DurationField label="Delay" value={s} onValueChange={setS} storage="s" units={["s"]} />;
  },
};

export const props = [
  {
    name: "size",
    type: '"sm" | "default" | "lg"',
    default: '"default"',
    description: "32, 36 or 40 px: the height every field and Button share.",
  },
  { name: "label", type: "string", description: "Required accessible name." },
  { name: "value / onValueChange", type: "number / (value: number) => void", description: "In storage units." },
  { name: "storage", type: '"ms" | "s" | "min" | "h" | "d"' },
  { name: "units", type: "DurationFieldUnit[]", description: "Display units offered." },
  { name: "min / max", type: "number", description: "In storage units." },
  { name: "zeroLabel", type: "string" },
  { name: "unitLabels", type: "Partial<Record<DurationFieldUnit, string>>" },
];
