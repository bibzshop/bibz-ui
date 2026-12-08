import { useCallback, useState } from "react";

import {
  type DotColumn,
  DotBar,
  DotColumns,
  DotDigits,
  DotHeatmap,
  DotLegend,
  dotWeeks,
  Readout,
  StatCard,
} from "@/registry/fx/ui/dot-matrix";

const HOURS: DotColumn[] = [3, 1, 0, 0, 0, 1, 4, 9, 14, 12, 10, 8, 11, 13, 9, 7, 6, 8, 10, 12, 9, 6, 4, 2].map(
  (value, h) => ({ label: String(h), value, detail: `${String(h).padStart(2, "0")}:00 · ${value} sessions` }),
);

/** A deterministic pseudo-activity per day, so the heatmap is the same on every render. */
const activity = (date: string) => {
  const n = Number(date.replaceAll("-", ""));
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return day === 0 || day === 6 ? (n % 3 === 0 ? 1 : 0) : (n * 7919) % 9;
};
const WEEKS = dotWeeks("2026-06-01", "2026-11-30");

export default function DotMatrixDemo() {
  const [hour, setHour] = useState<DotColumn | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const onHover = useCallback((d: string | null) => setDay(d), []);
  return (
    <div className="grid w-full gap-4 lg:grid-cols-2">
      <StatCard
        kicker="Today"
        title="Sessions by hour"
        aside={<DotDigits text="148" dot={4} className="text-primary" />}
      >
        <DotColumns columns={HOURS} rows={8} labelEvery={3} onHover={setHour} />
        <Readout>{hour ? hour.detail : "Hover a column"}</Readout>
      </StatCard>
      <StatCard kicker="Quota" title="Storage" aside={<DotDigits text="62%" dot={4} className="text-primary" />}>
        <div className="flex flex-col gap-3 text-primary">
          <DotBar value={62} max={100} cells={32} />
          <DotBar value={18} max={100} cells={32} />
          <DotBar value={91} max={100} cells={32} />
        </div>
      </StatCard>
      <StatCard kicker="Six months" title="Activity" className="lg:col-span-2" aside={<DotLegend />}>
        <DotHeatmap weeks={WEEKS} valueOf={activity} onHover={onHover} />
        <Readout>{day ? `${day} · ${activity(day)} commits` : "Hover a day"}</Readout>
      </StatCard>
    </div>
  );
}

export const layout = "padded";

export const variants = {
  Digits: () => (
    <div className="flex flex-col gap-3 text-primary">
      <DotDigits text="12:45" dot={6} />
      <DotDigits text="-3,5%" dot={4} className="text-muted-foreground" />
    </div>
  ),
  "French calendar": () => (
    <DotHeatmap weeks={dotWeeks("2026-09-01", "2026-11-30")} valueOf={activity} onHover={() => {}} locale="fr" />
  ),
};

export const props = [
  { name: "DotDigits.text", type: "string", description: "Digits and , . - % / and space." },
  { name: "DotDigits.dot", type: "number", default: "4", description: "Cell pitch, px." },
  { name: "DotBar.value / max", type: "number", description: "Lit share of `cells` dots." },
  { name: "DotColumns.columns", type: "DotColumn[]", description: "{ label, value, detail } per column." },
  { name: "DotHeatmap.weeks", type: "(string | null)[][]", description: "Monday-first weeks from dotWeeks(from, to)." },
  { name: "DotHeatmap.locale", type: "string", default: '"en"', description: "Month and weekday labels." },
];
