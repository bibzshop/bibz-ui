import * as React from "react";
import {
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  RadialBar,
  RadialBarChart,
  XAxis,
  YAxis,
} from "recharts";
import {
  type ChartConfig,
  type ChartMode,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartPatternDefs,
  ChartTooltip,
  ChartTooltipContent,
  DotArea,
  DotBarShape,
  chartFill,
} from "@/registry/data/ui/chart";

export const layout = "padded";

const MONTHS = [
  { month: "Jan", desktop: 186, mobile: 80 },
  { month: "Feb", desktop: 305, mobile: 200 },
  { month: "Mar", desktop: 237, mobile: 120 },
  { month: "Apr", desktop: 173, mobile: 190 },
  { month: "May", desktop: 209, mobile: 130 },
  { month: "Jun", desktop: 264, mobile: 140 },
  { month: "Jul", desktop: 291, mobile: 178 },
  { month: "Aug", desktop: 318, mobile: 226 },
];

const visitors = {
  desktop: { label: "Desktop", color: "var(--chart-1)" },
  mobile: { label: "Mobile", color: "var(--chart-4)" },
} satisfies ChartConfig;

const MODES: readonly { value: ChartMode; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "dot", label: "Dot" },
  { value: "dither", label: "Dither" },
];

export default function ChartDemo() {
  const [mode, setMode] = React.useState<ChartMode>("default");

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-sm font-medium text-foreground">Traffic overview</span>
          <span className="text-xs text-muted-foreground">Switch mode to transform fills and grid treatment</span>
        </div>
        <div
          role="group"
          aria-label="Chart render mode"
          className="inline-flex h-8 items-center gap-0.5 rounded-(--button-radius) border border-line bg-muted p-0.5"
        >
          {MODES.map((m) => {
            const active = mode === m.value;
            return (
              <button
                key={m.value}
                type="button"
                aria-pressed={active}
                onClick={() => setMode(m.value)}
                className={
                  active
                    ? "h-full rounded-xs bg-surface-raised px-2.5 text-xs font-medium text-foreground shadow-xs"
                    : "h-full rounded-xs px-2.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                }
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </div>
      <ChartContainer config={visitors} mode={mode} className="aspect-auto h-72 w-full">
        <AreaChart data={MONTHS} margin={{ left: 12, right: 12 }}>
          <ChartPatternDefs />
          <CartesianGrid vertical={false} />
          <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
          <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
          <DotArea dataKey="mobile" type="natural" stackId="a" />
          <DotArea dataKey="desktop" type="natural" stackId="a" />
          <ChartLegend content={<ChartLegendContent />} />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

const BROWSERS = [
  { browser: "chrome", visitors: 275, fill: "var(--color-chrome)" },
  { browser: "safari", visitors: 200, fill: "var(--color-safari)" },
  { browser: "firefox", visitors: 187, fill: "var(--color-firefox)" },
  { browser: "edge", visitors: 173, fill: "var(--color-edge)" },
  { browser: "other", visitors: 90, fill: "var(--color-other)" },
];

const browsers = {
  visitors: { label: "Visitors" },
  chrome: { label: "Chrome", color: "var(--chart-1)" },
  safari: { label: "Safari", color: "var(--chart-2)" },
  firefox: { label: "Firefox", color: "var(--chart-3)" },
  edge: { label: "Edge", color: "var(--chart-4)" },
  other: { label: "Other", color: "var(--chart-5)" },
} satisfies ChartConfig;

const TELEMETRY = [
  { metric: "Latency", current: 86, baseline: 68 },
  { metric: "Throughput", current: 92, baseline: 74 },
  { metric: "Cache", current: 78, baseline: 82 },
  { metric: "Uptime", current: 98, baseline: 94 },
  { metric: "Security", current: 88, baseline: 79 },
  { metric: "Efficiency", current: 81, baseline: 70 },
];

const telemetryConfig = {
  current: { label: "Current", color: "var(--chart-1)" },
  baseline: { label: "Baseline", color: "var(--chart-2)" },
} satisfies ChartConfig;

const GAUGE_DATA = [{ name: "quota", value: 78, fill: "var(--color-quota)" }];
const gaugeConfig = {
  quota: { label: "Capacity", color: "var(--chart-1)" },
} satisfies ChartConfig;

export const variants = {
  Bar: () => (
    <ChartContainer config={visitors} mode="dither" className="aspect-auto h-64 w-full">
      <BarChart data={MONTHS}>
        <ChartPatternDefs />
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dashed" />} />
        <Bar dataKey="desktop" fill={chartFill("desktop", "dither")} stroke="var(--color-desktop)" radius={4} />
        <Bar dataKey="mobile" fill={chartFill("mobile", "dither")} stroke="var(--color-mobile)" radius={4} />
      </BarChart>
    </ChartContainer>
  ),
  DotMatrixBars: () => (
    <ChartContainer config={visitors} mode="dot" className="aspect-auto h-64 w-full">
      <BarChart data={MONTHS} barGap={6}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
        <Bar
          dataKey="desktop"
          fill="var(--color-desktop)"
          background={{ fill: "transparent" }}
          shape={<DotBarShape dotSize={4} dotGap={2.5} />}
        />
        <Bar
          dataKey="mobile"
          fill="var(--color-mobile)"
          background={{ fill: "transparent" }}
          shape={<DotBarShape dotSize={4} dotGap={2.5} />}
        />
      </BarChart>
    </ChartContainer>
  ),
  Line: () => (
    <ChartContainer config={visitors} className="aspect-auto h-64 w-full">
      <LineChart data={MONTHS} margin={{ left: 12, right: 12 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} width={32} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Line dataKey="desktop" type="monotone" stroke="var(--color-desktop)" strokeWidth={2} dot={false} />
        <Line dataKey="mobile" type="monotone" stroke="var(--color-mobile)" strokeWidth={2} dot={false} />
      </LineChart>
    </ChartContainer>
  ),
  Pie: () => (
    <ChartContainer config={browsers} className="mx-auto aspect-square h-64">
      <PieChart>
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
        <Pie data={BROWSERS} dataKey="visitors" nameKey="browser" innerRadius={60} strokeWidth={4} />
        <ChartLegend content={<ChartLegendContent nameKey="browser" />} />
      </PieChart>
    </ChartContainer>
  ),
  Radar: () => (
    <ChartContainer config={telemetryConfig} mode="dot" className="mx-auto aspect-square h-72">
      <RadarChart data={TELEMETRY}>
        <ChartPatternDefs />
        <PolarGrid />
        <PolarAngleAxis dataKey="metric" />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <Radar
          dataKey="baseline"
          fill={chartFill("baseline", "dot")}
          stroke="var(--color-baseline)"
          fillOpacity={0.7}
        />
        <Radar dataKey="current" fill={chartFill("current", "dot")} stroke="var(--color-current)" fillOpacity={0.9} />
        <ChartLegend content={<ChartLegendContent />} />
      </RadarChart>
    </ChartContainer>
  ),
  RadialGauge: () => (
    <div className="relative mx-auto flex h-64 w-64 items-center justify-center">
      <ChartContainer config={gaugeConfig} mode="dot" className="aspect-square h-64 w-64">
        <RadialBarChart data={GAUGE_DATA} startAngle={210} endAngle={-30} innerRadius={74} outerRadius={106}>
          <ChartPatternDefs />
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar
            dataKey="value"
            background
            cornerRadius={8}
            fill={chartFill("quota", "dot")}
            stroke="var(--color-quota)"
          />
        </RadialBarChart>
      </ChartContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums">78%</span>
        <span className="text-xs text-muted-foreground">Cluster capacity</span>
      </div>
    </div>
  ),
};

export const props = [
  {
    name: "config",
    type: "ChartConfig",
    description:
      "Series by key: `label`, `icon`, and `color` (or `theme: { light, dark }`) exposed as `--color-<key>`.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    default: '"default"',
    description: "Visual render mode exposed via `useChart()` and `data-chart-mode`.",
  },
  {
    name: "ChartPatternDefs",
    type: "component",
    description: "Renders SVG `<defs>` patterns (`chart-dot-<key>`, `chart-dither-<key>`) for each config series.",
  },
  {
    name: "chartFill",
    type: "(key: string, mode?: ChartMode) => string",
    description: "Returns the SVG pattern or CSS variable fill for a series under the active mode.",
  },
  {
    name: "DotBarShape",
    type: "component",
    description: "Custom Recharts `<Bar shape={<DotBarShape />} />` drawing discrete lit and ghost dot matrices.",
  },
  {
    name: "DotArea",
    type: "component",
    description:
      "Mode-aware Recharts `<Area />` companion switching between solid, dot-matrix, and Bayer dither fills.",
  },
  { name: "ChartTooltipContent.indicator", type: '"dot" | "line" | "dashed"', default: '"dot"' },
  { name: "ChartLegendContent.nameKey", type: "string", description: "Payload key that names each entry." },
];
