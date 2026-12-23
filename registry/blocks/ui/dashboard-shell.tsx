"use client";

/**
 * DashboardShell — a finished dashboard: a `sidebar` with the views, a top bar with the period, and
 * three views. The overview is a line of figures; the one you choose is drawn large under it,
 * against the period before. The others follow revenue from its source to the plan (`sankey-chart`)
 * and the uptime of each service (`status-bars`).
 *
 *   <DashboardShell contained data={snapshots} sources={flow} uptime={health} onPeriodChange={load} />
 *
 * With nothing it shows sample figures. Once it has `data` (or is `loading`), a view you give no `sources` or
 * `uptime` for is left out.
 *
 * Props: `data` (metrics per period), `sources` (`{ nodes, links, title?, formatValue? }`), `uptime`
 * (`{ services, title?, status?, sla? }`), `period` / `defaultPeriod`, `defaultView`, `defaultMetric`,
 * `chartMode` (the page's render by default; `plain`, `dot`, `dither`… to pin one), `loading`, `onExport`, `locale`, `currency`.
 * `sidebarAppearance` sets the sidebar's design and modes; the toggle hides when it cannot fold.
 */
import * as React from "react";
import { CartesianGrid, ComposedChart, Line, XAxis, YAxis } from "recharts";

import { SelectionMark } from "@/registry/base/lib/selection-mark";
import { IconButton } from "@/registry/base/ui/icon-button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Separator } from "@/registry/base/ui/separator";
import {
  Sidebar,
  type SidebarAppearance,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  SidebarTriggerGroup,
} from "@/registry/base/ui/sidebar";
import { Skeleton } from "@/registry/base/ui/skeleton";
import { StatCardDelta } from "@/registry/base/ui/stat-card";
import { Activity, BarChart3, Download, GitBranch, LayoutDashboard } from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  ChartArea,
  type ChartConfig,
  ChartContainer,
  type ChartMode,
  ChartPatternDefs,
  ChartTooltip,
  ChartTooltipContent,
  chartWash,
  useChartCurve,
} from "@/registry/data/ui/chart";
import { SankeyChart, type SankeyLink, type SankeyNode } from "@/registry/data/ui/sankey-chart";
import { type ServiceStatus, StatusBars, StatusBarsGroup, type StatusDay } from "@/registry/data/ui/status-bars";
import { NumberTicker } from "@/registry/motion/ui/number-ticker";

// ── Types ────────────────────────────────────────────────────────────────────

export type DashboardPeriod = "7d" | "30d" | "90d" | "12m";
export type DashboardView = "overview" | "sources" | "uptime";

export interface DashboardPoint {
  /** The day, the week or the month, as written on the axis. */
  readonly label: string;
  readonly value: number;
  /** The same moment of the period before, drawn as a dashed line. */
  readonly previous?: number;
}

export interface DashboardMetric {
  readonly id: string;
  readonly label: string;
  readonly value: number;
  /** Change against the period before, in percent. */
  readonly delta?: number;
  /** For a number that is better when it falls: latency, churn. */
  readonly lowerIsBetter?: boolean;
  readonly format?: "number" | "currency" | "percent" | "milliseconds";
  readonly points: readonly DashboardPoint[];
}

/** The Sources view: where the revenue comes from, up to the plan. */
export interface DashboardSources {
  readonly nodes: readonly SankeyNode[];
  readonly links: readonly SankeyLink[];
  readonly title?: string;
  readonly formatValue?: (value: number) => string;
}

/** The Uptime view: one line of days per service. */
export interface DashboardUptime {
  readonly services: readonly { readonly name: string; readonly days: readonly StatusDay[] }[];
  /** The banner's sentence. Default: the one of `status`. */
  readonly title?: string;
  /** Default `"operational"`. */
  readonly status?: ServiceStatus;
  /** Of all the services, 0 to 100. */
  readonly sla?: number;
}

export interface DashboardShellProps extends React.ComponentProps<"div"> {
  /** The name at the top of the sidebar. */
  readonly brand?: string;
  /** The metrics of each period, in reading order (four fit on a line). */
  readonly data?: Partial<Record<DashboardPeriod, readonly DashboardMetric[]>> | undefined;
  /** The Sources view; without it, no such view next to your `data`. */
  readonly sources?: DashboardSources | undefined;
  /** The Uptime view; without it, no such view next to your `data`. */
  readonly uptime?: DashboardUptime | undefined;
  readonly period?: DashboardPeriod;
  /** Default `"30d"`. */
  readonly defaultPeriod?: DashboardPeriod;
  readonly onPeriodChange?: (period: DashboardPeriod) => void;
  /** Default `"overview"`. */
  readonly defaultView?: DashboardView;
  /** The metric drawn first. Default: the first one. */
  readonly defaultMetric?: string;
  /** What the charts are drawn with. The page's render by default. */
  readonly chartMode?: ChartMode | undefined;
  readonly loading?: boolean;
  /** Adds an export button to the top bar. */
  readonly onExport?: (period: DashboardPeriod) => void;
  /** Language of the numbers. Default `"en-US"`. */
  readonly locale?: string;
  /** Default `"USD"`. */
  readonly currency?: string;
  /** Keeps the sidebar inside this box rather than the viewport. */
  readonly contained?: boolean;
  /** The sidebar's design, collapse, hover and mobile modes (controlled). Default: folds to icons. */
  readonly sidebarAppearance?: Partial<SidebarAppearance>;
  readonly onSidebarAppearanceChange?: (appearance: SidebarAppearance) => void;
  /** Material of the panels. Default `"inherit"`. */
  readonly effect?: EffectProp;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

const LAST_DAY = Date.UTC(2026, 11, 9);
const SPANS: Record<DashboardPeriod, { points: number; days: number; format: Intl.DateTimeFormatOptions }> = {
  "7d": { points: 7, days: 1, format: { weekday: "short" } },
  "30d": { points: 30, days: 1, format: { month: "short", day: "numeric" } },
  "90d": { points: 13, days: 7, format: { month: "short", day: "numeric" } },
  "12m": { points: 12, days: 30.4, format: { month: "short" } },
};

/** A believable curve: a slope, a weekly beat and a little noise, always the same. */
function curve(period: DashboardPeriod, from: number, to: number, swing: number): DashboardPoint[] {
  const { points, days, format } = SPANS[period];
  const label = new Intl.DateTimeFormat("en-US", { ...format, timeZone: "UTC" });
  return Array.from({ length: points }, (_, index) => {
    const at = index / (points - 1);
    const beat = Math.sin(index * 0.9) * 0.6 + Math.sin(index * 2.3 + 1) * 0.4;
    const value = from + (to - from) * at + beat * swing;
    return {
      label: label.format(LAST_DAY - (points - 1 - index) * days * 86_400_000),
      value,
      previous: from * 0.9 + (to - from) * 0.55 * at + Math.sin(index * 1.1 + 2) * swing * 0.7,
    };
  });
}

type Fixture = readonly [value: number, delta: number, from: number, to: number, swing: number];
const FIXTURES: Record<DashboardPeriod, Record<"revenue" | "customers" | "conversion" | "latency", Fixture>> = {
  "7d": {
    revenue: [84_250, 6.4, 11_200, 13_100, 1_300],
    customers: [1_842, 9.2, 236, 284, 22],
    conversion: [0.048, 0.5, 0.045, 0.049, 0.002],
    latency: [138, -11.4, 152, 134, 7],
  },
  "30d": {
    revenue: [342_900, 14.8, 9_400, 13_100, 1_100],
    customers: [6_418, 12.1, 182, 251, 21],
    conversion: [0.052, 0.9, 0.047, 0.054, 0.0024],
    latency: [141, -8.2, 158, 136, 8],
  },
  "90d": {
    revenue: [986_400, 22.3, 61_000, 90_500, 5_200],
    customers: [14_260, 18.7, 890, 1_310, 74],
    conversion: [0.055, 1.4, 0.046, 0.057, 0.002],
    latency: [144, -14.6, 171, 137, 8],
  },
  "12m": {
    revenue: [3_680_000, 41.2, 218_000, 402_000, 16_000],
    customers: [41_890, 36.4, 2_350, 4_620, 190],
    conversion: [0.059, 2.1, 0.043, 0.061, 0.0018],
    latency: [146, -21, 196, 138, 7],
  },
};

const PERIODS: readonly { readonly value: DashboardPeriod; readonly label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "12m", label: "Last 12 months" },
];

const metric = (
  period: DashboardPeriod,
  id: keyof (typeof FIXTURES)["7d"],
  rest: Pick<DashboardMetric, "label" | "format" | "lowerIsBetter">,
): DashboardMetric => {
  const [value, delta, from, to, swing] = FIXTURES[period][id];
  return { id, value, delta, points: curve(period, from, to, swing), ...rest };
};

const metricsOf = (period: DashboardPeriod): readonly DashboardMetric[] => [
  metric(period, "revenue", { label: "Revenue", format: "currency" }),
  metric(period, "customers", { label: "New customers" }),
  metric(period, "conversion", { label: "Trials that pay", format: "percent" }),
  metric(period, "latency", { label: "Response time", format: "milliseconds", lowerIsBetter: true }),
];

export const DEFAULT_DASHBOARD_DATA: Record<DashboardPeriod, readonly DashboardMetric[]> = {
  "7d": metricsOf("7d"),
  "30d": metricsOf("30d"),
  "90d": metricsOf("90d"),
  "12m": metricsOf("12m"),
};

const SANKEY_NODES: readonly SankeyNode[] = [
  { id: "organic", label: "Search", column: 0, tone: "chart-1", description: "Docs and product pages" },
  {
    id: "direct",
    label: "Direct",
    column: 0,
    tone: "chart-2",
    description: "Typed the address",
  },
  { id: "partners", label: "Integrations", column: 0, tone: "chart-3", description: "Marketplaces and links" },
  { id: "trial", label: "Trial", column: 1, tone: "info", description: "14 days, no card" },
  { id: "self-serve", label: "Paid at once", column: 1, tone: "chart-4", description: "No trial" },
  { id: "pro", label: "Pro", column: 2, tone: "success", description: "$49 a seat" },
  { id: "enterprise", label: "Enterprise", column: 2, tone: "primary", description: "Yearly contracts" },
  { id: "churn", label: "Left", column: 2, tone: "muted", description: "Did not pay" },
];

const SANKEY_LINKS: readonly SankeyLink[] = [
  { source: "organic", target: "trial", value: 142 },
  { source: "organic", target: "self-serve", value: 68 },
  { source: "direct", target: "self-serve", value: 118 },
  { source: "direct", target: "trial", value: 54 },
  { source: "partners", target: "trial", value: 76 },
  { source: "partners", target: "self-serve", value: 32 },
  { source: "trial", target: "enterprise", value: 112 },
  { source: "trial", target: "pro", value: 94 },
  { source: "trial", target: "churn", value: 66 },
  { source: "self-serve", target: "pro", value: 174 },
  { source: "self-serve", target: "enterprise", value: 26 },
  { source: "self-serve", target: "churn", value: 18 },
];

function makeUptimeDays(total: number, overrides: Record<number, Partial<StatusDay>> = {}): readonly StatusDay[] {
  const start = Date.UTC(2026, 10, 10);
  return Array.from({ length: total }, (_, idx) => {
    const dt = new Date(start + idx * 86_400_000);
    const date = dt.toISOString().slice(0, 10);
    const base: StatusDay = {
      date,
      status: "operational",
      uptime: 100,
      responseTimeMs: 32 + ((idx * 7) % 14),
    };
    return { ...base, ...overrides[idx] };
  });
}

const API_DAYS = makeUptimeDays(30, {
  14: {
    status: "degraded",
    uptime: 99.32,
    responseTimeMs: 148,
    incidents: [
      {
        id: "inc-api-1",
        title: "Slow answers in Europe",
        status: "degraded",
        startedAt: "2026-11-24 14:12 UTC",
        duration: "19m",
        summary: "A cache started cold after a release.",
      },
    ],
  },
});

const INFERENCE_DAYS = makeUptimeDays(30, {
  22: {
    status: "maintenance",
    uptime: 100,
    responseTimeMs: 42,
    incidents: [
      {
        id: "inc-inf-1",
        title: "Planned upgrade",
        status: "maintenance",
        startedAt: "2026-12-02 03:00 UTC",
        duration: "25m",
        summary: "No request was lost.",
      },
    ],
  },
});

const WEBHOOK_DAYS = makeUptimeDays(30, {
  8: {
    status: "degraded",
    uptime: 99.6,
    responseTimeMs: 192,
  },
  26: {
    status: "operational",
    uptime: 100,
    responseTimeMs: 29,
  },
});

const SAMPLE_SOURCES: DashboardSources = {
  nodes: SANKEY_NODES,
  links: SANKEY_LINKS,
  title: "Yearly revenue, from the first visit to the plan",
  formatValue: (value) => `$${value}k`,
};
const SAMPLE_UPTIME: DashboardUptime = {
  title: "Everything is working",
  sla: 99.94,
  services: [
    { name: "API", days: API_DAYS },
    { name: "Assistant", days: INFERENCE_DAYS },
    { name: "Webhooks", days: WEBHOOK_DAYS },
  ],
};

const VIEWS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "sources", label: "Sources", icon: GitBranch },
  { id: "uptime", label: "Uptime", icon: Activity },
] as const;

const SHELL_SIDEBAR: Partial<SidebarAppearance> = { collapsible: "icon" };

function formatOptions(format: DashboardMetric["format"], currency: string): Intl.NumberFormatOptions {
  if (format === "currency") return { style: "currency", currency, maximumFractionDigits: 0 };
  if (format === "percent") return { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 };
  if (format === "milliseconds") return { style: "unit", unit: "millisecond", maximumFractionDigits: 0 };
  return { maximumFractionDigits: 0 };
}

const PANEL = "overflow-hidden rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) surface-card";

// ── Views ────────────────────────────────────────────────────────────────────

function Overview({
  metrics,
  defaultMetric,
  chartMode,
  loading,
  locale,
  currency,
  effect,
}: {
  metrics: readonly DashboardMetric[];
  defaultMetric: string | undefined;
  chartMode: ChartMode | undefined;
  loading: boolean;
  locale: string;
  currency: string;
  effect: EffectProp;
}) {
  const [chosen, setChosen] = React.useState(defaultMetric ?? metrics[0]?.id);
  const curve = useChartCurve();
  const current = metrics.find((item) => item.id === chosen) ?? metrics[0];

  if (loading)
    return (
      <div role="status" className={PANEL}>
        <span className="sr-only">Loading the figures</span>
        <div className="grid grid-cols-2 gap-6 border-b border-line p-5 @3xl/dash:grid-cols-4">
          {[0, 1, 2, 3].map((index) => (
            <div key={index} className="space-y-3">
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-7 w-28" />
            </div>
          ))}
        </div>
        <Skeleton className="m-5 h-72" />
      </div>
    );
  if (!current)
    return <p className="py-24 text-center text-sm text-muted-foreground">Nothing was measured in this period.</p>;

  const options = formatOptions(current.format, currency);
  const full = new Intl.NumberFormat(locale, options);
  const short = new Intl.NumberFormat(locale, {
    ...options,
    ...(current.format === "percent" ? { maximumFractionDigits: 1 } : { notation: "compact" as const }),
  });
  const config = {
    value: { label: "This period", color: "var(--chart-1)" },
    previous: { label: "Period before", color: "var(--muted-foreground)" },
  } satisfies ChartConfig;

  return (
    <div {...effectProps(effect)} className={cn(PANEL, "flex flex-1 flex-col", effectClass(effect))}>
      <div
        role="group"
        aria-label="Figure drawn below"
        className="relative grid grid-cols-2 border-b border-line @3xl/dash:grid-cols-4"
      >
        <SelectionMark
          active="[aria-pressed=true]"
          className="z-1 before:absolute before:inset-x-0 before:bottom-0 before:h-(--underline-size) before:rounded-(--underline-radius) before:bg-(--underline-fill)"
        />
        {metrics.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={item.id === current.id}
            onClick={() => setChosen(item.id)}
            className="group/metric relative -ms-px -mt-px grid min-w-0 cursor-pointer content-start gap-2 border-s border-t border-line p-4 text-start transition-colors duration-fast outline-none hover:bg-accent/40 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset @3xl/dash:p-5"
          >
            <span className="truncate text-sm text-muted-foreground group-aria-pressed/metric:text-foreground">
              {item.label}
            </span>
            <span className="flex flex-col items-start gap-1 @3xl/dash:flex-row @3xl/dash:flex-wrap @3xl/dash:items-center @3xl/dash:gap-x-2">
              <NumberTicker
                value={item.value}
                locale={locale}
                format={formatOptions(item.format, currency)}
                trigger="mount"
                className="type-display text-2xl font-heading tabular-nums @3xl/dash:text-3xl"
              />
              {item.delta === undefined ? null : (
                <StatCardDelta value={item.delta} invert={item.lowerIsBetter ?? false} locale={locale} />
              )}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-4 @3xl/dash:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <h2 className="type-display text-base font-heading">{current.label}, day by day</h2>
          <ul className="flex gap-4 text-xs text-muted-foreground">
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="h-0.5 w-3 rounded-pill bg-chart-1" />
              This period
            </li>
            <li className="flex items-center gap-1.5">
              <span aria-hidden className="w-3 border-t border-dashed border-muted-foreground" />
              Period before
            </li>
          </ul>
        </div>
        <ChartContainer
          config={config}
          mode={chartMode}
          reveal="wipe"
          className="aspect-auto min-h-64 w-full flex-1 @3xl/dash:min-h-80"
          role="group"
          aria-label={`${current.label} over the period`}
        >
          <ComposedChart data={[...current.points]} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <ChartPatternDefs />
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={10} minTickGap={32} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={48}
              domain={[0, "auto"]}
              tickFormatter={(value: number) => short.format(value)}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  formatter={(value, name) => (
                    <span className="flex flex-1 items-center justify-between gap-4">
                      <span className="text-muted-foreground">
                        {name === "previous" ? config.previous.label : config.value.label}
                      </span>
                      <span className="font-medium tabular-nums">{full.format(Number(value))}</span>
                    </span>
                  )}
                />
              }
            />
            <ChartArea dataKey="value" fill={chartWash("value", chartMode)} fillOpacity={1} />
            <Line
              dataKey="previous"
              type={curve}
              stroke="var(--color-previous)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          </ComposedChart>
        </ChartContainer>
      </div>
    </div>
  );
}

function Sources({
  sources: { nodes, links, title = "Revenue, from its source to the plan", formatValue },
  chartMode,
  locale,
  effect,
}: {
  sources: DashboardSources;
  chartMode: ChartMode | undefined;
  locale: string;
  effect: EffectProp;
}) {
  return (
    <section {...effectProps(effect)} className={cn("space-y-4", effectClass(effect))}>
      <h2 className="type-display text-xl font-heading text-balance">{title}</h2>
      <SankeyChart
        nodes={nodes}
        links={links}
        mode={chartMode}
        formatValue={formatValue}
        height={360}
        locale={locale}
        label={title}
      />
    </section>
  );
}

function Uptime({ uptime: { services, ...group }, locale }: { uptime: DashboardUptime; locale: string }) {
  return (
    <StatusBarsGroup {...group} locale={locale}>
      {services.map((service) => (
        <StatusBars key={service.name} name={service.name} days={service.days} locale={locale} />
      ))}
    </StatusBarsGroup>
  );
}

// ── Shell ────────────────────────────────────────────────────────────────────

export function DashboardShell({
  brand = "Halden",
  data: dataProp,
  sources: sourcesProp,
  uptime: uptimeProp,
  period: periodProp,
  defaultPeriod = "30d",
  onPeriodChange,
  defaultView = "overview",
  defaultMetric,
  chartMode,
  loading = false,
  onExport,
  locale = "en-US",
  currency = "USD",
  contained = false,
  sidebarAppearance,
  onSidebarAppearanceChange,
  effect = "inherit",
  className,
  ...props
}: DashboardShellProps) {
  const [innerPeriod, setInnerPeriod] = React.useState<DashboardPeriod>(defaultPeriod);
  const period = periodProp ?? innerPeriod;
  const setPeriod = (next: DashboardPeriod) => {
    if (periodProp === undefined) setInnerPeriod(next);
    onPeriodChange?.(next);
  };
  // Sample figures only ever stand together: never next to real ones, nor while those load.
  const sample = dataProp === undefined && !loading;
  const data = dataProp ?? DEFAULT_DASHBOARD_DATA;
  const sources = sourcesProp ?? (sample ? SAMPLE_SOURCES : undefined);
  const uptime = uptimeProp ?? (sample ? SAMPLE_UPTIME : undefined);
  const views = VIEWS.filter(({ id }) => (id === "sources" ? sources : id === "uptime" ? uptime : true));
  const [chosen, setView] = React.useState<DashboardView>(defaultView);
  const view = views.some((item) => item.id === chosen) ? chosen : "overview";

  return (
    <div data-slot="dashboard-shell" className={cn("h-full w-full", className)} {...props}>
      <SidebarProvider
        contained={contained}
        defaultAppearance={SHELL_SIDEBAR}
        appearance={sidebarAppearance}
        onAppearanceChange={onSidebarAppearanceChange}
        className={cn(contained && "relative h-full min-h-0 overflow-hidden")}
      >
        <Sidebar>
          <SidebarHeader>
            <div className="flex h-10 items-center gap-2.5 px-1.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-(--button-radius) bg-primary text-primary-foreground group-data-[collapsible=icon]:-ms-1">
                <BarChart3 aria-hidden className="size-4" />
              </span>
              <span className="truncate type-display text-sm font-heading group-data-[collapsible=icon]:hidden">
                {brand}
              </span>
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarGroup>
              <SidebarMenu>
                {views.map((item) => (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={view === item.id}
                      aria-current={view === item.id ? "page" : undefined}
                      tooltip={item.label}
                      onClick={() => setView(item.id)}
                    >
                      <item.icon />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
          <SidebarRail />
        </Sidebar>

        <SidebarInset className="min-w-0">
          <header
            data-slot="dashboard-shell-header"
            className="flex h-14 shrink-0 items-center gap-2 border-b border-line px-3 sm:px-4"
          >
            <SidebarTriggerGroup>
              <SidebarTrigger className="-ms-1" />
              <Separator orientation="vertical" className="me-1 data-[orientation=vertical]:h-4" />
            </SidebarTriggerGroup>
            <h1 className="min-w-0 flex-1 truncate type-display text-sm font-heading">
              {VIEWS.find((item) => item.id === view)?.label}
            </h1>
            {view === "overview" ? (
              <Select value={period} onValueChange={(next) => setPeriod(next as DashboardPeriod)}>
                <SelectTrigger size="sm" aria-label="Period" className="w-38">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="end">
                  {PERIODS.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
            {onExport ? (
              <IconButton label="Export as CSV" onClick={() => onExport(period)}>
                <Download />
              </IconButton>
            ) : null}
          </header>
          <div
            data-slot="dashboard-shell-content"
            className="@container/dash flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto p-4 sm:p-6"
          >
            {/* The panel takes the height the screen leaves it, up to a point. */}
            <div className="mx-auto flex max-h-[52rem] w-full max-w-7xl flex-1 flex-col">
              {view === "sources" && sources ? (
                <Sources sources={sources} chartMode={chartMode} locale={locale} effect={effect} />
              ) : view === "uptime" && uptime ? (
                <Uptime uptime={uptime} locale={locale} />
              ) : (
                <Overview
                  metrics={data[period] ?? []}
                  defaultMetric={defaultMetric}
                  chartMode={chartMode}
                  loading={loading}
                  locale={locale}
                  currency={currency}
                  effect={effect}
                />
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
