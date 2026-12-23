import * as React from "react";

import { DurationField } from "@/registry/base/ui/duration-field";

export default function DurationFieldDemo() {
  const [timeout, setTimeout] = React.useState(90_000);
  const [retention, setRetention] = React.useState(0);
  const [delay, setDelay] = React.useState(30);
  return (
    <div className="w-full max-w-md divide-y divide-line rounded-(--card-radius) border border-line bg-card px-4 shadow-(--card-shadow) surface-card">
      <Row label="Request timeout" hint={`Stored as ${timeout.toLocaleString("en-US")} ms`}>
        <DurationField
          label="Request timeout"
          value={timeout}
          onValueChange={setTimeout}
          storage="ms"
          units={["s", "min", "h"]}
        />
      </Row>
      <Row label="Keep logs" hint="0 keeps them for good">
        <DurationField
          label="Keep logs"
          value={retention}
          onValueChange={setRetention}
          storage="h"
          units={["h", "d"]}
          zeroLabel="Forever"
        />
      </Row>
      <Row label="Retry after" hint="Always in seconds">
        <DurationField label="Retry after" value={delay} onValueChange={setDelay} storage="s" units={["s"]} />
      </Row>
    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
      <div className="grid gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground tabular-nums">{hint}</span>
      </div>
      {children}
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
