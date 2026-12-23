import * as React from "react";

import { ThemeScope } from "@/registry/core/lib/theme-provider";
import {
  DeltaChip,
  Donut,
  Heatmap,
  Meter,
  ProgressRing,
  Rings,
  SparkBars,
  Sparkline,
  sliceColor,
} from "@/registry/data/ui/micro-chart";

export const layout = "padded";

const REVENUE = [42, 45, 44, 51, 49, 58, 63, 61, 70, 74, 72, 81];
const SIGNUPS = [120, 98, 135, 160, 142, 171, 190, 205, 188, 230];
const WEEKS = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8", "W9", "W10", "W11", "W12"];
const DAYS = ["D1", "D2", "D3", "D4", "D5", "D6", "D7", "D8", "D9", "D10"];
const CHURN = [4.9, 4.6, 4.8, 4.3, 4.1, 4.4, 3.9, 3.6, 3.8, 3.1];
const euro = (v: number) => `€${Math.round(v)}k`;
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
    <div className="flex min-w-0 flex-col gap-2 rounded-(--card-radius) bg-surface-raised p-4 shadow-[0_0_0_1px_var(--color-line)]">
      <span className="text-xs text-muted-foreground">{title}</span>
      {children}
    </div>
  );
}

export default function MicroChartDemo() {
  const [active, setActive] = React.useState<number | null>(null);
  const shown = active == null ? null : CHANNELS[active];
  return (
    <div className="mx-auto grid w-full max-w-4xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <Tile title="Revenue · 12 weeks">
        <div className="flex items-end justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">€81k</span>
          <DeltaChip value={12.5} />
        </div>
        <Sparkline values={REVENUE} variant="area" tone="auto" labels={WEEKS} format={euro} className="h-10 w-full" />
      </Tile>
      <Tile title="Sign-ups · 10 days">
        <div className="flex items-end justify-between gap-3">
          <span className="text-2xl font-semibold tabular-nums">230</span>
          <DeltaChip value={22.3} />
        </div>
        <Sparkline values={SIGNUPS} variant="bars" labels={DAYS} className="h-10 w-full" />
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
            <span className="text-2xs text-muted-foreground">{shown?.label ?? "visits"}</span>
          </Donut>
          <ul className="flex flex-col gap-1 text-xs">
            {CHANNELS.map((c, i) => (
              <li
                key={c.label}
                className="flex items-center gap-1.5"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
              >
                <span className="size-2 rounded-full" style={{ background: sliceColor(i, CHANNELS.length) }} />
                {c.label}
              </li>
            ))}
          </ul>
        </div>
      </Tile>
      <Tile title="Goals this week">
        <div className="flex flex-wrap items-center gap-4">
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
          <Heatmap values={HEAT} className="[--heatmap-cell:1.75rem]" />
        </Tile>
      </div>
    </div>
  );
}

function LiveSparkline() {
  const [values, setValues] = React.useState(REVENUE);
  React.useEffect(() => {
    const id = window.setInterval(
      () => setValues((vs) => [...vs.slice(1), Math.max(30, vs[vs.length - 1]! + Math.round(Math.random() * 16 - 7))]),
      1600,
    );
    return () => window.clearInterval(id);
  }, []);
  return (
    <Tile title="Live · tweens on every tick">
      <div className="flex items-end justify-between gap-3">
        <span className="text-2xl font-medium tracking-[-0.03em] tabular-nums">{euro(values[values.length - 1]!)}</span>
        <DeltaChip value={((values[values.length - 1]! - values[0]!) / values[0]!) * 100} />
      </div>
      <Sparkline values={values} variant="area" tone="auto" format={euro} className="h-12 w-full" />
    </Tile>
  );
}

export const variants = {
  Sparklines: () => (
    <div className="@container w-full">
      <div className="grid gap-4 @xl:grid-cols-3">
        <Tile title="Line · auto tone, up">
          <Sparkline values={REVENUE} tone="auto" labels={WEEKS} format={euro} className="h-10 w-full" />
        </Tile>
        <Tile title="Area · auto tone, down">
          <Sparkline
            values={CHURN}
            variant="area"
            tone="auto"
            labels={DAYS}
            format={(v) => `${v}%`}
            className="h-10 w-full"
          />
        </Tile>
        <Tile title="Bars · scrub to read">
          <Sparkline values={SIGNUPS} variant="bars" tone="chart-2" labels={DAYS} className="h-10 w-full" />
        </Tile>
      </div>
    </div>
  ),
  Live: () => (
    <div className="w-full max-w-sm">
      <LiveSparkline />
    </div>
  ),
  "Inline in text": () => (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      Weekly active users <Sparkline values={[3, 4, 4, 6, 5, 7, 9]} tone="auto" />{" "}
      <strong className="tabular-nums">9.1k</strong>
      <DeltaChip value={18} />
      <span className="text-muted-foreground">· deploys</span>
      <SparkBars values={[2, 4, 3, 6, 5, 8, 7]} highlight="max" />
    </p>
  ),
  Tones: () => (
    <div className="flex flex-wrap items-center gap-4">
      {(["primary", "success", "warning", "destructive", "info", "chart-2", "muted"] as const).map((t) => (
        <span key={t} className="flex flex-col items-center gap-1">
          <Sparkline values={REVENUE} tone={t} variant="area" />
          <span className="text-2xs text-muted-foreground">{t}</span>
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
  "In the style around them": () => (
    <div className="grid w-full gap-4 sm:grid-cols-3">
      {(["flat", "brutalist", "nothing"] as const).map((skin) => (
        <ThemeScope key={skin} theme={{ skin, mode: skin === "nothing" ? "dark" : "light" }} className="rounded-lg p-4">
          <Tile title={`Traffic · ${skin}`}>
            <div className="flex items-center justify-between gap-4">
              <Donut data={CHANNELS} size={84} label="Traffic by channel" />
              <Sparkline values={REVENUE} variant="area" labels={WEEKS} format={euro} className="h-14 min-w-0 flex-1" />
            </div>
            <Sparkline values={SIGNUPS} variant="bars" labels={DAYS} className="h-10 w-full" />
          </Tile>
        </ThemeScope>
      ))}
    </div>
  ),
};

export const props = [
  { name: "Sparkline.values", type: "number[]", description: "The series; two points at least." },
  { name: "Sparkline.variant", type: '"line" | "area" | "bars"', default: '"line"' },
  {
    name: "Sparkline.scrub / labels / format",
    type: "boolean / string[] / (v) => string",
    default: "true",
    description: "Pointer or finger scrubbing: dashed hairline, dot on the point, micro readout named by `labels`.",
  },
  {
    name: "tone",
    type: '"primary" | "success" | "warning" | "destructive" | "info" | "muted" | "chart-1…5" | "current" | "auto"',
    default: '"primary"',
    description:
      'Ink of every chart; "current" inherits the text colour; "auto" (Sparkline, SparkBars) reads the trend.',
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
