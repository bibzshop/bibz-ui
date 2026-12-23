import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { DotMeter, DotMeterGrid, DotMeterHeader, type DotMeterItem, DotMeterReadout } from "@/registry/fx/ui/dot-meter";

const GOALS: readonly DotMeterItem[] = [
  { id: "tokens", label: "Tokens", value: 78, max: 100, tone: "chart-1", detail: "7.8M of 10M this month" },
  { id: "storage", label: "Storage", value: 44, max: 100, tone: "chart-2", detail: "44 GB of 100 GB" },
  { id: "bandwidth", label: "Bandwidth", value: 93, max: 100, tone: "auto", detail: "930 GB of 1 TB" },
];

export default function DotMeterDemo() {
  const [hours, setHours] = useState(62);
  return (
    <div className="grid w-full max-w-96 gap-3">
      <DotMeter
        value={hours}
        max={100}
        tone="auto"
        label="Compute hours"
        detail="Resets on January 1"
        columns={32}
        rows={5}
      />
      <DotMeter items={GOALS} label="Workspace limits" columns={32} rows={2} />
      <div className="flex justify-center gap-2 pt-1">
        <Button size="sm" variant="outline" onClick={() => setHours((h) => Math.max(8, h - 18))}>
          Free up 18 h
        </Button>
        <Button size="sm" variant="outline" onClick={() => setHours((h) => Math.min(100, h + 18))}>
          Run an 18 h job
        </Button>
      </div>
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Threshold tones": () => (
    <div className="grid w-full max-w-xl gap-3">
      <DotMeter value={38} max={100} tone="success" label="Disk" columns={24} rows={2} size="sm" />
      <DotMeter value={76} max={100} tone="warning" label="Memory" columns={24} rows={2} size="sm" />
      <DotMeter value={94} max={100} tone="destructive" label="Inodes" columns={24} rows={2} size="sm" />
    </div>
  ),
  "Multi-goal stack": () => <DotMeter items={GOALS} label="Team quotas" columns={24} rows={2} />,
  "Composable parts": () => (
    <DotMeter value={84} max={120} tone="primary" columns={24} rows={3} size="lg">
      <DotMeterHeader title="Build minutes" aside={<span className="text-sm font-medium tabular-nums">70%</span>} />
      <DotMeterGrid />
      <DotMeterReadout>
        {(hovered) =>
          hovered
            ? `${Math.round(((hovered.col + 1) / hovered.columns) * hovered.item.max)} of ${hovered.item.max} min`
            : "36 minutes left this cycle"
        }
      </DotMeterReadout>
    </DotMeter>
  ),
  "Large & static": () => (
    <DotMeter value={62} max={100} tone="chart-3" label="Snapshot" columns={18} rows={3} size="lg" animated={false} />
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
