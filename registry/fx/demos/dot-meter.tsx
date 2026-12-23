import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { DotMeter, DotMeterGrid, DotMeterHeader, type DotMeterItem, DotMeterReadout } from "@/registry/fx/ui/dot-meter";

const LIMITS: readonly DotMeterItem[] = [
  { id: "tokens", label: "Tokens", value: 78, max: 100, tone: "chart-1", detail: "7.8M of 10M this month" },
  { id: "storage", label: "Storage", value: 44, max: 100, tone: "chart-2", detail: "44 GB of 100 GB" },
  { id: "bandwidth", label: "Bandwidth", value: 93, max: 100, tone: "auto", detail: "930 GB of 1 TB" },
];

/** Run a job: the dots pour in, and the colour says when it gets tight. */
export default function DotMeterDemo() {
  const [hours, setHours] = useState(46);
  return (
    <div className="w-full max-w-md">
      <DotMeter value={hours} max={100} tone="auto" columns={32} rows={6} size="lg" className="p-6">
        <DotMeterHeader title="Compute hours" />
        <DotMeterGrid />
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground tabular-nums">{100 - hours} hours left</p>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setHours((h) => Math.max(10, h - 18))}>
              Free 18
            </Button>
            <Button size="sm" onClick={() => setHours((h) => Math.min(100, h + 18))}>
              Run a job
            </Button>
          </div>
        </div>
      </DotMeter>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Several limits": () => (
    <DotMeter items={LIMITS} label="Workspace limits" columns={32} rows={2} className="w-full max-w-md" />
  ),
  "A readout of your own": () => (
    <DotMeter value={84} max={120} tone="primary" columns={24} rows={3} className="w-full max-w-md">
      <DotMeterHeader title="Build minutes" />
      <DotMeterGrid />
      <DotMeterReadout>
        {(hovered) =>
          hovered
            ? `${Math.round(((hovered.col + 1) / hovered.columns) * hovered.item.max)} of ${hovered.item.max} minutes`
            : "36 minutes left this cycle"
        }
      </DotMeterReadout>
    </DotMeter>
  ),
};

export const props = [
  { name: "value", type: "number", default: "0", description: "Current quota value in single-meter mode." },
  { name: "max", type: "number", default: "100", description: "Maximum quota value in single-meter mode." },
  {
    name: "items",
    type: "DotMeterItem[]",
    description: "Multi-goal stack: { id, label, value, max, tone?, detail? }[].",
  },
  {
    name: "tone",
    type: '"auto" | "primary" | "success" | "warning" | "destructive" | "chart-1" | "chart-2" | "chart-3" | "chart-4" | "chart-5"',
    default: '"primary"',
    description: "Semantic token colour, or auto for threshold-based status tones.",
  },
  { name: "columns", type: "number", default: "24", description: "Number of dot columns per band." },
  { name: "rows", type: "number", default: "4", description: "Number of dot rows per band (2 in multi-goal mode)." },
  { name: "size", type: '"sm" | "default" | "lg"', default: '"default"', description: "Dot diameter and grid pitch." },
  {
    name: "animated",
    type: "boolean",
    default: "true",
    description: "Dots pop in one after the other on mount and on growth.",
  },
  { name: "label", type: "string", description: "Header title for the meter." },
  { name: "detail", type: "string", description: "Secondary readout detail in single-meter mode." },
];
