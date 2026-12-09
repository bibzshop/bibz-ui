import { useState } from "react";

import { DotMeter, DotMeterGrid, DotMeterHeader, DotMeterReadout, type DotMeterItem } from "@/registry/fx/ui/dot-meter";

const GOALS: readonly DotMeterItem[] = [
  { id: "tokens", label: "Inference tokens", value: 78, max: 100, tone: "chart-1", detail: "7.8M / 10M monthly" },
  { id: "storage", label: "Vector storage", value: 44, max: 100, tone: "chart-2", detail: "44 GB / 100 GB" },
  { id: "bandwidth", label: "Edge egress", value: 93, max: 100, tone: "auto", detail: "930 GB / 1 TB · near limit" },
];

export default function DotMeterDemo() {
  const [value, setValue] = useState(68);
  const [pourKey, setPourKey] = useState(0);

  return (
    <div className="grid w-full max-w-2xl gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setValue((v) => (v >= 95 ? 24 : Math.min(100, v + 18)))}
            className="rounded-(--button-radius) bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground press"
          >
            Adjust quota ({value}%)
          </button>
          <button
            type="button"
            onClick={() => setPourKey((k) => k + 1)}
            className="rounded-(--button-radius) border border-line bg-surface-raised px-3 py-1.5 text-xs font-medium text-foreground press hover:bg-accent"
          >
            Replay pour
          </button>
        </div>
        <span className="font-mono text-xs text-muted-foreground">tone="auto" · thresholds at 72% & 90%</span>
      </div>

      <DotMeter
        key={pourKey}
        value={value}
        max={100}
        tone="auto"
        label="Monthly compute quota"
        detail={`${value} of 100 GPU-hours consumed`}
        columns={28}
        rows={4}
      />

      <DotMeter items={GOALS} label="Workspace limits" columns={28} rows={2} />
    </div>
  );
}

export const layout = "center";

export const variants = {
  "Threshold tones": () => (
    <div className="grid w-full max-w-xl gap-3">
      <DotMeter value={38} max={100} tone="success" label="Healthy (38%)" columns={24} rows={2} size="sm" />
      <DotMeter value={76} max={100} tone="warning" label="Approaching cap (76%)" columns={24} rows={2} size="sm" />
      <DotMeter value={94} max={100} tone="destructive" label="Critical (94%)" columns={24} rows={2} size="sm" />
    </div>
  ),
  "Multi-goal stack": () => <DotMeter items={GOALS} label="Team quotas" columns={24} rows={2} />,
  "Composable parts": () => (
    <DotMeter value={84} max={120} tone="primary" columns={24} rows={3} size="lg">
      <DotMeterHeader
        title="Build minutes"
        aside={<span className="rounded-full bg-primary/15 px-2 py-0.5 font-mono text-xs text-primary">70%</span>}
      />
      <DotMeterGrid />
      <DotMeterReadout>
        {(hovered) =>
          hovered
            ? `Column ${hovered.col + 1}/${hovered.columns} · ${hovered.item.value} of ${hovered.item.max} min`
            : "84 / 120 minutes used this cycle"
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
  { name: "animated", type: "boolean", default: "true", description: "Staggered grain-pour entrance animation." },
  { name: "label", type: "string", description: "Header title for the meter." },
  { name: "detail", type: "string", description: "Secondary readout detail in single-meter mode." },
];
