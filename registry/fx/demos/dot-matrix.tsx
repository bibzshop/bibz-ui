import { useState } from "react";

import {
  DotBar,
  type DotColumn,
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
const WEEKS = dotWeeks("2026-01-01", "2026-12-31");
const COMMITS = WEEKS.flat().reduce((sum, d) => sum + (d ? activity(d) : 0), 0);
const SESSIONS = HOURS.reduce((sum, h) => sum + h.value, 0);

const STORAGE = [
  { label: "Images", value: 62, detail: "62 GB" },
  { label: "Databases", value: 34, detail: "34 GB" },
  { label: "Backups", value: 18, detail: "18 GB" },
];

export default function DotMatrixDemo() {
  const [hour, setHour] = useState<DotColumn | null>(null);
  const [day, setDay] = useState<string | null>(null);
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4 lg:grid-cols-2">
      <StatCard title="Sessions today" aside={<DotDigits text={String(SESSIONS)} dot={4} className="text-primary" />}>
        <DotColumns columns={HOURS} rows={8} labelEvery={3} onHover={setHour} />
        <Readout className="mt-2">{hour ? hour.detail : "Peak at 08:00 · 14 sessions"}</Readout>
      </StatCard>
      <StatCard title="Storage" aside={<DotDigits text="114/200" dot={4} className="text-primary" />}>
        <div className="flex flex-col gap-5 pt-1">
          {STORAGE.map((row) => (
            <div key={row.label} className="flex flex-col gap-2">
              <div className="flex justify-between text-sm">
                <span>{row.label}</span>
                <span className="text-muted-foreground tabular-nums">{row.detail}</span>
              </div>
              <DotBar value={row.value} max={100} cells={40} className="h-auto w-full" />
            </div>
          ))}
        </div>
      </StatCard>
      <StatCard title="Commits" className="lg:col-span-2" aside={<DotLegend />}>
        <DotHeatmap weeks={WEEKS} valueOf={activity} onHover={setDay} pitch={15} label="Commits per day, 2026" />
        <Readout className="mt-2">
          {day ? `${day} · ${activity(day)} commits` : `${COMMITS.toLocaleString("en-US")} commits in 2026`}
        </Readout>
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
