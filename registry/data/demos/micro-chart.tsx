import * as React from "react";
import {
  DeltaChip,
  Donut,
  Heatmap,
  Meter,
  ProgressRing,
  Rings,
  SparkBars,
  Sparkline,
} from "@/registry/data/ui/micro-chart";

export const layout = "padded";

const REVENUE = [42, 45, 44, 51, 49, 58, 63, 61, 70, 74, 72, 81];
const SIGNUPS = [120, 98, 135, 160, 142, 171, 190, 205, 188, 230];
const CHANNELS = [
  { label: "Organic", value: 4210 },
  { label: "Paid search", value: 2380 },
  { label: "Referral", value: 1240 },
  { label: "Email", value: 860 },
];

/** Requests per hour over a week: busy office hours, a quiet weekend. */
const HEAT = Array.from({ length: 7 }, (_, d) =>
  Array.from({ length: 24 }, (_, h) => {
    const work = h >= 8 && h <= 19 ? 1 : 0.15;
    const weekend = d >= 5 ? 0.35 : 1;
    return Math.round(work * weekend * (40 + ((d * 7 + h * 13) % 30)) * (h === 14 ? 1.6 : 1));
  }),
);

function Tile({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 rounded-(--card-radius) border border-line bg-card p-4 shadow-raised surface-card">
      <span className="text-xs text-muted-foreground">{title}</span>
      {children}
    </div>
  );
}

export default function MicroChartDemo() {
  const [active, setActive] = React.useState<number | null>(null);
  const shown = active == null ? null : CHANNELS[active];
  return (
    <div className="grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Tile title="Revenue · 12 weeks">
        <div className="flex items-end justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">€81k</span>
          <DeltaChip value={12.5} />
        </div>
        <Sparkline values={REVENUE} variant="area" tone="success" className="h-10 w-full" />
      </Tile>
      <Tile title="Sign-ups · 10 days">
        <div className="flex items-end justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">230</span>
          <DeltaChip value={22.3} />
        </div>
        <SparkBars values={SIGNUPS} className="h-10 w-full" />
      </Tile>
      <Tile title="Storage">
        <div className="flex items-center justify-between text-sm">
          <span className="tabular-nums">412 / 500 GB</span>
          <span className="text-xs text-muted-foreground">82%</span>
        </div>
        <Meter value={82} thresholds={{ warning: 75, danger: 90 }} label="Storage used" />
        <Meter value={38} tone="info" size="sm" label="Backups" />
      </Tile>
      <Tile title="Traffic by channel">
        <div className="flex items-center gap-4">
          <Donut data={CHANNELS} size={84} active={active} onActiveChange={setActive}>
            <span className="text-sm font-semibold tabular-nums">
              {shown ? shown.value.toLocaleString("en") : "8,690"}
            </span>
            <span className="text-[0.6rem] text-muted-foreground">{shown?.label ?? "visits"}</span>
          </Donut>
          <ul className="flex flex-col gap-1 text-xs">
            {CHANNELS.map((c, i) => (
              <li
                key={c.label}
                className="flex items-center gap-1.5"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              >
                <span className="size-2 rounded-full" style={{ background: `var(--cat-${i + 1})` }} />
                {c.label}
              </li>
            ))}
          </ul>
        </div>
      </Tile>
      <Tile title="Goals this week">
        <div className="flex items-center gap-4">
          <Rings
            size={84}
            items={[
              { label: "Move", ratio: 0.82 },
              { label: "Exercise", ratio: 0.6 },
              { label: "Stand", ratio: 0.95 },
            ]}
          >
            <span className="text-sm font-semibold">3/3</span>
          </Rings>
          <div className="flex gap-3">
            <ProgressRing value={64}>64</ProgressRing>
            <ProgressRing value={91} thresholds={{ danger: 90 }}>
              91
            </ProgressRing>
            <ProgressRing value={0} max={0} label="No tasks" />
          </div>
        </div>
      </Tile>
      <Tile title="Deltas">
        <div className="flex flex-wrap gap-2">
          <DeltaChip value={4.2} />
          <DeltaChip value={-3.1} />
          <DeltaChip value={0} />
          <DeltaChip value={-12} invert label="Latency down 12%" />
          <DeltaChip value={8} variant="text" />
        </div>
      </Tile>
      <div className="sm:col-span-2 lg:col-span-3">
        <Tile title="Requests per hour · last 7 days">
          <Heatmap values={HEAT} />
        </Tile>
      </div>
    </div>
  );
}

export const variants = {
  "Inline in text": () => (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      Weekly active users <Sparkline values={[3, 4, 4, 6, 5, 7, 9]} /> <strong className="tabular-nums">9.1k</strong>
      <DeltaChip value={18} />
    </p>
  ),
  Tones: () => (
    <div className="flex flex-wrap items-center gap-4">
      {(["primary", "success", "warning", "destructive", "info", "chart-2", "muted"] as const).map((t) => (
        <span key={t} className="flex flex-col items-center gap-1">
          <Sparkline values={REVENUE} tone={t} variant="area" />
          <span className="text-[0.65rem] text-muted-foreground">{t}</span>
        </span>
      ))}
    </div>
  ),
  "Meter thresholds": () => (
    <div className="flex w-64 flex-col gap-3">
      {[40, 78, 96].map((v) => (
        <div key={v} className="flex items-center gap-2">
          <Meter value={v} thresholds={{ warning: 75, danger: 90 }} label={`CPU ${v}%`} />
          <span className="w-8 text-right text-xs tabular-nums">{v}%</span>
        </div>
      ))}
    </div>
  ),
};

export const props = [
  { name: "Sparkline.values", type: "number[]", description: "The series; two points at least." },
  { name: "Sparkline.variant", type: '"line" | "area"', default: '"line"' },
  {
    name: "tone",
    type: '"primary" | "success" | "warning" | "destructive" | "info" | "muted" | "chart-1…5" | "current"',
    default: '"primary"',
    description: 'Ink of every chart; "current" inherits the text colour.',
  },
  { name: "label", type: "string", description: "What a screen reader hears; built from the data by default." },
  { name: "SparkBars.highlight", type: '"last" | "max" | "all" | number', default: '"last"' },
  {
    name: "Meter.thresholds",
    type: "{ warning?: number; danger?: number }",
    description: "Warning, then destructive ink past these values (also on ProgressRing).",
  },
  { name: "ProgressRing.value / max / size / thickness", type: "number", default: "— / 100 / 36 / 4" },
  { name: "Rings.items", type: "{ label, ratio, tone? }[]", description: "Up to three, outermost first." },
  {
    name: "Donut.data",
    type: "{ label, value, color? }[]",
    description: "Slices; colours default to the categorical slots. `active` / `onActiveChange` for hover.",
  },
  { name: "DeltaChip.value", type: "number", description: "Signed change; `invert` when down is good." },
  {
    name: "Heatmap.values",
    type: "number[][]",
    description: "Rows × columns (day × hour by default); `rowLabels`, `columnLabels`, `describe`.",
  },
];
