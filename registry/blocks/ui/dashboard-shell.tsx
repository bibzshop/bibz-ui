"use client";

/**
 * DashboardShell — a complete analytics & operations dashboard frame with a
 * collapsible `Sidebar`, top header carrying a period picker and live `ChartMode`
 * toggle (`Default` / `Dot` / `Dither`), animated KPI `StatCard`s with `NumberTicker`,
 * Recharts `ChartContainer` (`ChartPatternDefs`, `DotBarShape`, `DotArea`) responding
 * dynamically to the active chart mode, plus tabs for `SankeyChart` traffic/revenue
 * attribution and `StatusBars` service reliability.
 *
 *   <DashboardShell contained defaultChartMode="dot" />
 *
 * `sidebarAppearance` sets the sidebar's design and modes (`{ design: "flyout" }`);
 * the toggle and its separator hide when the sidebar cannot fold.
 */
import * as React from "react";
import { AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/registry/base/ui/card";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/registry/base/ui/select";
import { Separator } from "@/registry/base/ui/separator";
import {
  Sidebar,
  type SidebarAppearance,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
  SidebarTriggerGroup,
} from "@/registry/base/ui/sidebar";
import {
  StatCard,
  StatCardDelta,
  StatCardHeader,
  StatCardHelper,
  StatCardLabel,
  StatCardValue,
} from "@/registry/base/ui/stat-card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/base/ui/tabs";
import {
  Activity,
  BarChart3,
  Calendar,
  Download,
  Flame,
  GitBranch,
  Layers,
  LayoutDashboard,
  Server,
  Settings,
  ShieldCheck,
  TrendingUp,
  Users,
} from "@/registry/core/lib/icons";
import { cn, type EffectProp, effectClass, effectProps } from "@/registry/core/lib/utils";
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  type ChartMode,
  ChartPatternDefs,
  ChartTooltip,
  ChartTooltipContent,
  chartFill,
  DotArea,
  DotBarShape,
} from "@/registry/data/ui/chart";
import { SankeyChart, type SankeyLink, type SankeyNode } from "@/registry/data/ui/sankey-chart";
import { StatusBars, StatusBarsGroup, type StatusDay } from "@/registry/data/ui/status-bars";
import { NumberTicker } from "@/registry/motion/ui/number-ticker";

// ── Types ────────────────────────────────────────────────────────────────────

export type DashboardPeriod = "7d" | "30d" | "90d" | "12m";
export type DashboardTab = "overview" | "flow" | "uptime";

export interface DashboardShellProps extends React.ComponentProps<"div"> {
  /** Workspace brand label shown at the top of the sidebar. */
  readonly brand?: string;
  /** Header page title. Default `"Executive Overview"`. */
  readonly heading?: string;
  /** Initial date window. Default `"30d"`. */
  readonly defaultPeriod?: DashboardPeriod;
  /** Initial chart visual mode. Default `"default"`. */
  readonly defaultChartMode?: ChartMode;
  /** Initial active analytics panel. Default `"overview"`. */
  readonly defaultTab?: DashboardTab;
  /** Keep the sidebar contained inside its parent box (useful for previews). */
  readonly contained?: boolean;
  /** The sidebar's design, collapse mode, hover and mobile modes (controlled). Default: folds to icons. */
  readonly sidebarAppearance?: Partial<SidebarAppearance>;
  readonly onSidebarAppearanceChange?: (appearance: SidebarAppearance) => void;
  /** Material effect modifier applied to dashboard cards & tiles. Default `"inherit"`. */
  readonly effect?: EffectProp;
  /** Called whenever the user toggles chart mode. */
  readonly onChartModeChange?: (mode: ChartMode) => void;
  /** Called whenever the user changes the reporting period. */
  readonly onPeriodChange?: (period: DashboardPeriod) => void;
}

// ── Fixtures ─────────────────────────────────────────────────────────────────

interface PeriodSnapshot {
  readonly label: string;
  readonly mrr: number;
  readonly mrrDelta: number;
  readonly activeUsers: number;
  readonly activeUsersDelta: number;
  readonly conversionRate: number;
  readonly conversionDelta: number;
  readonly apiLatencyMs: number;
  readonly latencyDelta: number;
  readonly series: readonly { readonly bucket: string; readonly revenue: number; readonly usage: number }[];
  readonly throughput: readonly { readonly bucket: string; readonly requests: number; readonly cached: number }[];
}

const PERIOD_DATA: Record<DashboardPeriod, PeriodSnapshot> = {
  "7d": {
    label: "Last 7 days",
    mrr: 84_250,
    mrrDelta: 6.4,
    activeUsers: 18_420,
    activeUsersDelta: 9.2,
    conversionRate: 0.048,
    conversionDelta: 0.5,
    apiLatencyMs: 38,
    latencyDelta: -11.4,
    series: [
      { bucket: "Mon", revenue: 11_200, usage: 8_400 },
      { bucket: "Tue", revenue: 12_800, usage: 9_600 },
      { bucket: "Wed", revenue: 13_450, usage: 10_200 },
      { bucket: "Thu", revenue: 11_900, usage: 9_100 },
      { bucket: "Fri", revenue: 14_600, usage: 11_300 },
      { bucket: "Sat", revenue: 10_100, usage: 7_800 },
      { bucket: "Sun", revenue: 10_200, usage: 7_500 },
    ],
    throughput: [
      { bucket: "Mon", requests: 420, cached: 310 },
      { bucket: "Tue", requests: 485, cached: 365 },
      { bucket: "Wed", requests: 510, cached: 392 },
      { bucket: "Thu", requests: 470, cached: 358 },
      { bucket: "Fri", requests: 560, cached: 438 },
      { bucket: "Sat", requests: 380, cached: 298 },
      { bucket: "Sun", requests: 395, cached: 312 },
    ],
  },
  "30d": {
    label: "Last 30 days",
    mrr: 342_900,
    mrrDelta: 14.8,
    activeUsers: 64_180,
    activeUsersDelta: 12.1,
    conversionRate: 0.052,
    conversionDelta: 0.9,
    apiLatencyMs: 41,
    latencyDelta: -8.2,
    series: [
      { bucket: "Wk 1", revenue: 76_400, usage: 54_200 },
      { bucket: "Wk 2", revenue: 82_100, usage: 61_800 },
      { bucket: "Wk 3", revenue: 88_900, usage: 67_500 },
      { bucket: "Wk 4", revenue: 95_500, usage: 74_100 },
    ],
    throughput: [
      { bucket: "Wk 1", requests: 1_840, cached: 1_320 },
      { bucket: "Wk 2", requests: 2_120, cached: 1_590 },
      { bucket: "Wk 3", requests: 2_380, cached: 1_840 },
      { bucket: "Wk 4", requests: 2_690, cached: 2_140 },
    ],
  },
  "90d": {
    label: "Last 90 days",
    mrr: 986_400,
    mrrDelta: 22.3,
    activeUsers: 142_600,
    activeUsersDelta: 18.7,
    conversionRate: 0.055,
    conversionDelta: 1.4,
    apiLatencyMs: 44,
    latencyDelta: -14.6,
    series: [
      { bucket: "Oct", revenue: 294_000, usage: 210_000 },
      { bucket: "Nov", revenue: 331_500, usage: 248_000 },
      { bucket: "Dec", revenue: 360_900, usage: 279_000 },
    ],
    throughput: [
      { bucket: "Oct", requests: 6_420, cached: 4_790 },
      { bucket: "Nov", requests: 7_310, cached: 5_640 },
      { bucket: "Dec", requests: 8_190, cached: 6_510 },
    ],
  },
  "12m": {
    label: "Last 12 months",
    mrr: 3_680_000,
    mrrDelta: 41.2,
    activeUsers: 418_900,
    activeUsersDelta: 36.4,
    conversionRate: 0.059,
    conversionDelta: 2.1,
    apiLatencyMs: 46,
    latencyDelta: -21.0,
    series: [
      { bucket: "Q1", revenue: 710_000, usage: 510_000 },
      { bucket: "Q2", revenue: 845_000, usage: 625_000 },
      { bucket: "Q3", revenue: 985_000, usage: 745_000 },
      { bucket: "Q4", revenue: 1_140_000, usage: 890_000 },
    ],
    throughput: [
      { bucket: "Q1", requests: 16_800, cached: 12_100 },
      { bucket: "Q2", requests: 19_400, cached: 14_500 },
      { bucket: "Q3", requests: 22_900, cached: 17_800 },
      { bucket: "Q4", requests: 27_200, cached: 21_900 },
    ],
  },
};

const REVENUE_CHART_CONFIG = {
  revenue: { label: "Recurring revenue", color: "var(--chart-1)" },
  usage: { label: "Usage-based", color: "var(--chart-2)" },
} satisfies ChartConfig;

const THROUGHPUT_CHART_CONFIG = {
  requests: { label: "Total req (k)", color: "var(--chart-3)" },
  cached: { label: "Edge cached (k)", color: "var(--chart-4)" },
} satisfies ChartConfig;

const SANKEY_NODES: readonly SankeyNode[] = [
  { id: "organic", label: "Organic Search", column: 0, tone: "chart-1", description: "Docs & product landing pages" },
  {
    id: "direct",
    label: "Direct & CLI",
    column: 0,
    tone: "chart-2",
    description: "Returning workspaces & CLI installs",
  },
  { id: "partners", label: "Integrations", column: 0, tone: "chart-3", description: "Marketplace & referral traffic" },
  { id: "trial", label: "Workspace Trial", column: 1, tone: "info", description: "Activated 14-day sandboxes" },
  { id: "self-serve", label: "Self-Serve Team", column: 1, tone: "chart-4", description: "Instant card checkout" },
  { id: "pro", label: "Pro Tier", column: 2, tone: "success", description: "$49 / seat recurring" },
  { id: "enterprise", label: "Enterprise", column: 2, tone: "primary", description: "Annual custom contracts" },
  { id: "churn", label: "Unconverted", column: 2, tone: "muted", description: "Expired without upgrade" },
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
        title: "EU-West cache cold-start latency",
        status: "degraded",
        startedAt: "2026-11-24 14:12 UTC",
        duration: "19m",
        summary: "Mitigated by enabling single-flight request coalescing on catalog edge workers.",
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
        title: "GPU pool kernel upgrade",
        status: "maintenance",
        startedAt: "2026-12-02 03:00 UTC",
        duration: "25m",
        summary: "Rolling zero-drop drain completed across all inference shards.",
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

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, tab: "overview" as DashboardTab },
  { id: "flow", label: "Attribution Flow", icon: GitBranch, tab: "flow" as DashboardTab },
  { id: "uptime", label: "Service Uptime", icon: Activity, tab: "uptime" as DashboardTab, badge: "3" },
] as const;

const SECONDARY_NAV = [
  { id: "revenue", label: "Revenue & Billing", icon: TrendingUp },
  { id: "customers", label: "Active Teams", icon: Users },
  { id: "clusters", label: "Edge Clusters", icon: Server },
  { id: "security", label: "Audit & SLA", icon: ShieldCheck },
] as const;

// ── Component ────────────────────────────────────────────────────────────────

const SHELL_SIDEBAR: Partial<SidebarAppearance> = { collapsible: "icon" };

export function DashboardShell({
  brand = "Halden Telemetry",
  heading = "Executive Overview",
  defaultPeriod = "30d",
  defaultChartMode = "default",
  defaultTab = "overview",
  contained = false,
  sidebarAppearance,
  onSidebarAppearanceChange,
  effect = "inherit",
  onChartModeChange,
  onPeriodChange,
  className,
  ...props
}: DashboardShellProps) {
  const [period, setPeriodState] = React.useState<DashboardPeriod>(defaultPeriod);
  const [chartMode, setChartModeState] = React.useState<ChartMode>(defaultChartMode);
  const [activeTab, setActiveTab] = React.useState<DashboardTab>(defaultTab);
  const [activeNav, setActiveNav] = React.useState<string>(defaultTab);

  const setPeriod = (next: DashboardPeriod) => {
    setPeriodState(next);
    onPeriodChange?.(next);
  };

  const setChartMode = (next: ChartMode) => {
    setChartModeState(next);
    onChartModeChange?.(next);
  };

  const snapshot = PERIOD_DATA[period];
  const isPatternMode = chartMode !== "default";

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
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" tooltip={brand}>
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
                    <BarChart3 className="size-4" />
                  </span>
                  <div className="flex min-w-0 flex-col leading-tight">
                    <span className="truncate text-sm font-semibold">{brand}</span>
                    <span className="truncate text-[11px] text-muted-foreground">Live ops console</span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>

          <SidebarContent>
            <SidebarGroup>
              <SidebarGroupLabel>Views</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {NAV_ITEMS.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={activeNav === item.id}
                        tooltip={item.label}
                        onClick={() => {
                          setActiveNav(item.id);
                          setActiveTab(item.tab);
                        }}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                      {"badge" in item && item.badge ? <SidebarMenuBadge>{item.badge}</SidebarMenuBadge> : null}
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>

            <SidebarGroup>
              <SidebarGroupLabel>Streams</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {SECONDARY_NAV.map((item) => (
                    <SidebarMenuItem key={item.id}>
                      <SidebarMenuButton
                        isActive={activeNav === item.id}
                        tooltip={item.label}
                        onClick={() => setActiveNav(item.id)}
                      >
                        <item.icon />
                        <span>{item.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>

          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Dashboard settings">
                  <Settings />
                  <span>Workspace settings</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        <SidebarInset>
          {/* ── Top Header ─────────────────────────────────────────────── */}
          <header
            data-slot="dashboard-shell-header"
            className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface-raised/60 surface-raised px-3 py-2.5 sm:px-5"
          >
            <div className="flex items-center gap-2">
              <SidebarTriggerGroup>
                <SidebarTrigger className="-ms-1" />
                <Separator orientation="vertical" className="data-[orientation=vertical]:h-4" />
              </SidebarTriggerGroup>
              <div className="flex min-w-0 items-center gap-2">
                <h1 className="type-display m-0 truncate text-sm font-semibold tracking-tight sm:text-base">
                  {heading}
                </h1>
                <Badge variant="outline" className="hidden font-mono text-[11px] sm:inline-flex">
                  {snapshot.label}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <SegmentedControl
                label="Chart rendering mode"
                size="sm"
                value={chartMode}
                onValueChange={setChartMode}
                options={[
                  { value: "default", label: "Default" },
                  { value: "dot", label: "Dot" },
                  { value: "dither", label: "Dither" },
                ]}
              />

              <Select value={period} onValueChange={(v) => setPeriod(v as DashboardPeriod)}>
                <SelectTrigger size="sm" aria-label="Reporting period" className="h-7 w-40 text-xs">
                  <Calendar className="size-3.5 text-muted-foreground" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7d">Last 7 days</SelectItem>
                  <SelectItem value="30d">Last 30 days</SelectItem>
                  <SelectItem value="90d">Last 90 days</SelectItem>
                  <SelectItem value="12m">Last 12 months</SelectItem>
                </SelectContent>
              </Select>

              <Button type="button" variant="outline" size="sm" className="hidden h-7 text-xs md:inline-flex">
                <Download className="size-3.5" />
                Export CSV
              </Button>
            </div>
          </header>

          {/* ── Main Content ───────────────────────────────────────────── */}
          <div
            data-slot="dashboard-shell-content"
            className="@container/dash min-h-0 flex-1 overflow-y-auto p-4 sm:p-6"
          >
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
              {/* KPI Stat Cards */}
              <div className="grid gap-3.5 @lg/dash:grid-cols-2 @4xl/dash:grid-cols-4">
                <StatCard {...effectProps(effect)} className={effectClass(effect)}>
                  <StatCardHeader>
                    <StatCardLabel>Net Revenue</StatCardLabel>
                    <StatCardDelta value={snapshot.mrrDelta} />
                  </StatCardHeader>
                  <StatCardValue>
                    <NumberTicker
                      value={snapshot.mrr}
                      format={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}
                      trigger="mount"
                    />
                  </StatCardValue>
                  <StatCardHelper>{snapshot.label} recognized</StatCardHelper>
                </StatCard>

                <StatCard {...effectProps(effect)} className={effectClass(effect)}>
                  <StatCardHeader>
                    <StatCardLabel>Workspaces</StatCardLabel>
                    <StatCardDelta value={snapshot.activeUsersDelta} />
                  </StatCardHeader>
                  <StatCardValue>
                    <NumberTicker value={snapshot.activeUsers} trigger="mount" />
                  </StatCardValue>
                  <StatCardHelper>Across 14 global PoPs</StatCardHelper>
                </StatCard>

                <StatCard {...effectProps(effect)} className={effectClass(effect)}>
                  <StatCardHeader>
                    <StatCardLabel>Trial Conversion</StatCardLabel>
                    <StatCardDelta value={snapshot.conversionDelta} />
                  </StatCardHeader>
                  <StatCardValue>
                    <NumberTicker
                      value={snapshot.conversionRate}
                      format={{ style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 }}
                      trigger="mount"
                    />
                  </StatCardValue>
                  <StatCardHelper>14-day self-serve funnel</StatCardHelper>
                </StatCard>

                <StatCard {...effectProps(effect)} className={effectClass(effect)}>
                  <StatCardHeader>
                    <StatCardLabel>Edge P95 Latency</StatCardLabel>
                    <StatCardDelta value={snapshot.latencyDelta} invert />
                  </StatCardHeader>
                  <StatCardValue>
                    <NumberTicker value={snapshot.apiLatencyMs} trigger="mount" />
                    <span className="ml-1 text-base font-normal text-muted-foreground">ms</span>
                  </StatCardValue>
                  <StatCardHelper>Target SLO &lt; 120 ms</StatCardHelper>
                </StatCard>
              </div>

              {/* Panels Tabs */}
              <Tabs
                value={activeTab}
                onValueChange={(v) => {
                  const next = v as DashboardTab;
                  setActiveTab(next);
                  setActiveNav(next);
                }}
                className="gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <TabsList>
                    <TabsTrigger value="overview">
                      <Layers className="size-3.5" />
                      Revenue & Usage
                    </TabsTrigger>
                    <TabsTrigger value="flow">
                      <GitBranch className="size-3.5" />
                      Revenue Flow
                    </TabsTrigger>
                    <TabsTrigger value="uptime">
                      <Flame className="size-3.5" />
                      Service Uptime
                    </TabsTrigger>
                  </TabsList>

                  <span className="font-mono text-[11px] text-muted-foreground">
                    Mode: <strong className="text-foreground capitalize">{chartMode}</strong>
                  </span>
                </div>

                {/* Tab 1: Recharts Bar + Area synced to ChartMode */}
                <TabsContent value="overview" className="m-0">
                  <div className="grid gap-4 @3xl/dash:grid-cols-2">
                    <Card {...effectProps(effect)} className={effectClass(effect)}>
                      <CardHeader>
                        <CardTitle className="text-base">Revenue Mix</CardTitle>
                        <CardDescription>
                          Recurring vs usage-based billing ({snapshot.label.toLowerCase()})
                        </CardDescription>
                        <CardAction>
                          <Badge variant="secondary" className="font-mono text-[11px] capitalize">
                            {chartMode}
                          </Badge>
                        </CardAction>
                      </CardHeader>
                      <CardContent>
                        <ChartContainer config={REVENUE_CHART_CONFIG} mode={chartMode} className="h-64 w-full">
                          <BarChart data={[...snapshot.series]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <ChartPatternDefs />
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="bucket" tickLine={false} axisLine={false} tickMargin={8} />
                            <YAxis
                              tickLine={false}
                              axisLine={false}
                              width={44}
                              tickFormatter={(v: number) => (v >= 1000 ? `${Math.round(v / 1000)}k` : String(v))}
                            />
                            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <Bar
                              dataKey="revenue"
                              fill={chartFill("revenue", chartMode)}
                              radius={isPatternMode ? 0 : [4, 4, 0, 0]}
                              background={isPatternMode ? { fill: "transparent" } : undefined}
                              shape={
                                isPatternMode ? (
                                  <DotBarShape shape={chartMode === "dither" ? "square" : "circle"} />
                                ) : undefined
                              }
                            />
                            <Bar
                              dataKey="usage"
                              fill={chartFill("usage", chartMode)}
                              radius={isPatternMode ? 0 : [4, 4, 0, 0]}
                              background={isPatternMode ? { fill: "transparent" } : undefined}
                              shape={
                                isPatternMode ? (
                                  <DotBarShape shape={chartMode === "dither" ? "square" : "circle"} />
                                ) : undefined
                              }
                            />
                          </BarChart>
                        </ChartContainer>
                      </CardContent>
                    </Card>

                    <Card {...effectProps(effect)} className={effectClass(effect)}>
                      <CardHeader>
                        <CardTitle className="text-base">Edge Throughput</CardTitle>
                        <CardDescription>Total requests vs cache hits in thousands</CardDescription>
                        <CardAction>
                          <Badge variant="outline" className="font-mono text-[11px]">
                            78% hit ratio
                          </Badge>
                        </CardAction>
                      </CardHeader>
                      <CardContent>
                        <ChartContainer config={THROUGHPUT_CHART_CONFIG} mode={chartMode} className="h-64 w-full">
                          <AreaChart data={[...snapshot.throughput]} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <ChartPatternDefs />
                            <CartesianGrid vertical={false} />
                            <XAxis dataKey="bucket" tickLine={false} axisLine={false} tickMargin={8} />
                            <YAxis tickLine={false} axisLine={false} width={40} />
                            <ChartTooltip content={<ChartTooltipContent indicator="dot" />} />
                            <ChartLegend content={<ChartLegendContent />} />
                            <DotArea dataKey="requests" type="monotone" strokeWidth={2} />
                            <DotArea dataKey="cached" type="monotone" strokeWidth={2} />
                          </AreaChart>
                        </ChartContainer>
                      </CardContent>
                    </Card>
                  </div>
                </TabsContent>

                {/* Tab 2: Sankey Traffic / Revenue Flow */}
                <TabsContent value="flow" className="m-0">
                  <Card {...effectProps(effect)} className={effectClass(effect)}>
                    <CardHeader>
                      <CardTitle className="text-base">Acquisition to Revenue Flow</CardTitle>
                      <CardDescription>
                        Channel attribution through trial activation into paid tiers (in $k ARR)
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <SankeyChart
                        nodes={SANKEY_NODES}
                        links={SANKEY_LINKS}
                        mode={chartMode === "default" ? "default" : "dot"}
                        formatValue={(n) => `$${n}k`}
                        height={320}
                        label="Acquisition to revenue attribution flow"
                      />
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab 3: StatusBars Service Uptime */}
                <TabsContent value="uptime" className="m-0">
                  <StatusBarsGroup title="Core Infrastructure · 30-day telemetry" status="operational" sla={99.94}>
                    <StatusBars
                      name="Edge API Gateway"
                      description="eu-west-1 · us-east-1 · ap-southeast-1"
                      days={API_DAYS}
                    />
                    <StatusBars
                      name="AI Inference Cluster"
                      description="Dedicated H100 & edge router pool"
                      days={INFERENCE_DAYS}
                    />
                    <StatusBars
                      name="Webhook Delivery Bus"
                      description="Signed async event fanout"
                      days={WEBHOOK_DAYS}
                    />
                  </StatusBarsGroup>
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}
