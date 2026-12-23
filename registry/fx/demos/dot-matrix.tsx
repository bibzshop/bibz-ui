import { useEffect, useState } from "react";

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

const TRAINS = [
  { time: "18:04", to: "Lisbon", track: "7" },
  { time: "18:21", to: "Marseille", track: "12" },
  { time: "18:37", to: "Milan", track: "3" },
  { time: "18:52", to: "Zurich", track: "9" },
  { time: "19:10", to: "Vienna", track: "4" },
  { time: "19:26", to: "Prague", track: "11" },
];

/** A departure board: every few seconds the first train leaves and the lamps turn. */
export default function DotMatrixDemo() {
  const [gone, setGone] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => {
      if (!document.hidden) setGone((n) => n + 1);
    }, 3200);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="w-full max-w-2xl overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow) sm:p-8">
      <div className="grid gap-6 text-primary sm:gap-8">
        {[0, 1, 2, 3].map((row) => {
          const train = TRAINS[(gone + row) % TRAINS.length]!;
          return (
            <div key={row} className="flex items-center justify-between gap-4">
              <span className="sr-only">{`${train.time} ${train.to}, track ${train.track}`}</span>
              <DotDigits text={train.time} length={25} className="h-auto w-[23%]" />
              <DotDigits text={train.to} length={53} className="h-auto w-[49%]" />
              <DotDigits text={train.track.padStart(2, "0")} length={11} className="h-auto w-[10%]" />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const layout = "center";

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

function Sessions() {
  const [hour, setHour] = useState<DotColumn | null>(null);
  return (
    <StatCard
      title="Sessions today"
      aside={<DotDigits text={String(SESSIONS)} dot={4} className="text-primary" />}
      className="w-full max-w-lg"
    >
      <DotColumns columns={HOURS} rows={8} labelEvery={3} onHover={setHour} />
      <Readout className="mt-3">{hour ? hour.detail : "Peak at 08:00, 14 sessions"}</Readout>
    </StatCard>
  );
}

function Commits() {
  const [day, setDay] = useState<string | null>(null);
  return (
    <StatCard title="Commits" className="w-full" aside={<DotLegend />}>
      <DotHeatmap weeks={WEEKS} valueOf={activity} onHover={setDay} pitch={14} label="Commits per day, 2026" />
      <Readout className="mt-3">
        {day ? `${day}, ${activity(day)} commits` : `${COMMITS.toLocaleString("en-US")} commits in 2026`}
      </Readout>
    </StatCard>
  );
}

export const variants = {
  "A histogram": () => <Sessions />,
  "A year": () => <Commits />,
  Gauges: () => (
    <StatCard
      title="Storage"
      className="w-full max-w-lg"
      aside={<DotDigits text="114/200" dot={4} className="text-primary" />}
    >
      <div className="flex flex-col gap-6">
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
  ),
};

export const props = [
  { name: "DotDigits.text", type: "string", description: "Letters, digits, , . : - + % / $ and space." },
  { name: "DotDigits.dot", type: "number", default: "4", description: "Cell pitch, px." },
  { name: "DotDigits.length", type: "number", description: "Columns of lamps the board always has." },
  { name: "DotBar.value / max", type: "number", description: "Lit share of `cells` dots." },
  { name: "DotColumns.columns", type: "DotColumn[]", description: "{ label, value, detail } per column." },
  { name: "DotHeatmap.weeks", type: "(string | null)[][]", description: "Monday-first weeks from dotWeeks(from, to)." },
  { name: "DotHeatmap.locale", type: "string", default: '"en"', description: "Month and weekday labels." },
];
