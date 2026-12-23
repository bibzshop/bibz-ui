"use client";
/**
 * Dashboard analytics — a web analytics overview on the dashboard grid: four
 * stat tiles with trends, a traffic chart, a channel bar chart (a custom tile
 * built on `chart`), top pages and goals; "Customize" turns on drag and
 * resize (or only one of them: `interaction`). The fixtures at the top are the
 * only data; pass yours through `data`.
 * Needs `dashboard.css` (see the dashboard item).
 *
 *   <DashboardAnalytics data={metrics} channels={byChannel} />
 */
import * as React from "react";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { Button } from "@/registry/base/ui/button";
import { Check, LayoutDashboard } from "@/registry/core/lib/icons";
import { cn, type EffectProp } from "@/registry/core/lib/utils";
import {
  ChartBar,
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/registry/data/ui/chart";
import { DashboardGrid, type DashboardInteraction } from "@/registry/data/ui/dashboard/dashboard-grid";
import type { DashboardGridLayout, DashboardWidget, WidgetData } from "@/registry/data/ui/dashboard/types";
import type { TileState, WidgetTileDensity, WidgetTileVariant } from "@/registry/data/ui/dashboard/widget-tile";

// ── Data ────────────────────────────────────────────────────────────────────

export interface AnalyticsChannel {
  channel: string;
  visits: number;
  conversions: number;
}

const DATA: Record<string, WidgetData> = {
  visitors: {
    items: [{ label: "Last 7 days", value: 48_920, delta: 8.1, trend: [5.9, 6.4, 7.1, 6.8, 7.6, 7.3, 7.8] }],
  },
  conversion: {
    items: [
      {
        label: "Visitors who sign up",
        value: 0.043,
        format: "percent",
        delta: 0.4,
        trend: [3.9, 4.0, 3.8, 4.1, 4.2, 4.1, 4.3],
      },
    ],
  },
  revenue: {
    items: [
      {
        label: "This month",
        value: 61_480,
        format: "currency",
        currency: "EUR",
        delta: 12.4,
        trend: [41, 44, 43, 47, 50, 53, 58, 61],
      },
    ],
  },
  bounce: {
    items: [
      {
        label: "Left after one page",
        value: 0.382,
        format: "percent",
        // No delta: a falling bounce is good news, and the chip would paint it red.
        trend: [41, 40.5, 41.2, 39.8, 39.1, 38.6, 38.2],
      },
    ],
  },
  traffic: {
    type: "area",
    x: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    series: [
      { label: "Visitors", values: [6900, 7400, 8100, 7800, 8600, 5100, 4900] },
      { label: "Returning", values: [2100, 2300, 2600, 2400, 2900, 1700, 1500] },
    ],
  },
  pages: {
    items: [
      { id: "1", title: "/pricing", subtitle: "12,840 views", meta: "+18%", tone: "success" },
      { id: "2", title: "/", subtitle: "11,202 views", meta: "+4%" },
      { id: "3", title: "/docs/getting-started", subtitle: "6,488 views", meta: "+9%", tone: "success" },
      { id: "4", title: "/blog/launch-week", subtitle: "4,975 views", meta: "−12%", tone: "warning" },
      { id: "5", title: "/changelog", subtitle: "2,311 views", meta: "+2%" },
    ],
    total: 214,
  },
  goals: {
    items: [
      { label: "Monthly sign-ups", value: 2_140, max: 3_000 },
      { label: "Trials converted", value: 182, max: 250 },
    ],
  },
};

const CHANNELS: AnalyticsChannel[] = [
  { channel: "Organic", visits: 18_400, conversions: 820 },
  { channel: "Direct", visits: 12_100, conversions: 610 },
  { channel: "Referral", visits: 7_300, conversions: 390 },
  { channel: "Social", visits: 6_200, conversions: 170 },
  { channel: "Email", visits: 4_900, conversions: 410 },
];

// ── Presentation ────────────────────────────────────────────────────────────

const WIDGETS: DashboardWidget[] = [
  { key: "visitors", title: "Visitors", kind: "stat", size: "sm" },
  { key: "conversion", title: "Conversion", kind: "stat", size: "sm" },
  { key: "revenue", title: "Revenue", kind: "stat", size: "sm" },
  { key: "bounce", title: "Bounce", kind: "stat", size: "sm" },
  {
    key: "traffic",
    title: "Traffic",
    description: "Visitors per day",
    kind: "chart",
    size: "lg",
    rows: 5,
  },
  { key: "channels", title: "Channels", description: "Visits", kind: "custom", size: "md", rows: 5 },
  {
    key: "pages",
    title: "Top pages",
    description: "By views",
    kind: "list",
    size: "md",
    rows: 5,
  },
  {
    key: "goals",
    title: "Goals",
    description: "This month",
    kind: "progress",
    size: "md",
    rows: 5,
  },
];

const channelChart = {
  visits: { label: "Visits", color: "var(--chart-1)" },
} satisfies ChartConfig;

function ChannelChart({ channels, effect }: { channels: AnalyticsChannel[]; effect?: EffectProp }) {
  return (
    <ChartContainer config={channelChart} effect={effect} className="aspect-auto h-full min-h-0 w-full">
      <BarChart data={channels} layout="vertical" margin={{ left: 4, right: 8 }} barCategoryGap="22%">
        <CartesianGrid horizontal={false} />
        <YAxis dataKey="channel" type="category" tickLine={false} axisLine={false} width={64} />
        <XAxis type="number" hide />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
        <Bar dataKey="visits" fill="var(--color-visits)" shape={<ChartBar />} />
      </BarChart>
    </ChartContainer>
  );
}

export interface DashboardAnalyticsProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  data?: Record<string, WidgetData>;
  channels?: AnalyticsChannel[];
  /** Every tile shows its skeleton. */
  loading?: boolean;
  /** Saved placements; changes go out through `onLayoutChange`. */
  layout?: DashboardGridLayout;
  onLayoutChange?: (layout: DashboardGridLayout) => void;
  /** What "Customize" unlocks: `free` (default), `reorder` or `resize`; `static` hides the button. */
  interaction?: DashboardInteraction;
  /** Tile surface: `card` (default), `elevated`, `inset` or `plain`. */
  variant?: WidgetTileVariant;
  /** Spacing density for all widget tiles. Default `"comfortable"`. */
  density?: WidgetTileDensity;
  /** Material effect modifier for tiles and charts. Default `"inherit"`. */
  effect?: EffectProp;
  className?: string;
}

export function DashboardAnalytics({
  title = "Analytics",
  description = "Last 7 days, all sites",
  data = DATA,
  channels = CHANNELS,
  loading = false,
  layout,
  onLayoutChange,
  interaction = "free",
  variant = "card",
  density = "comfortable",
  effect = "inherit",
  className,
}: DashboardAnalyticsProps) {
  const [editing, setEditing] = React.useState(false);
  const tiles = React.useMemo<Record<string, TileState>>(
    () =>
      loading
        ? Object.fromEntries(WIDGETS.map((w) => [w.key, { status: "loading" }]))
        : Object.fromEntries(Object.entries(data).map(([k, d]) => [k, { status: "ready", data: d }])),
    [data, loading],
  );
  return (
    <div data-slot="dashboard-analytics" className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="type-display m-0 truncate text-2xl leading-tight font-heading">{title}</h2>
          <p className="m-0 truncate text-sm text-muted-foreground">{description}</p>
        </div>
        {interaction === "static" ? null : (
          <Button variant={editing ? "default" : "outline"} size="sm" onClick={() => setEditing((e) => !e)}>
            {editing ? <Check /> : <LayoutDashboard />} {editing ? "Done" : "Customize"}
          </Button>
        )}
      </div>
      <DashboardGrid
        widgets={WIDGETS}
        tiles={tiles}
        custom={{ channels: <ChannelChart channels={channels} effect={effect} /> }}
        defaultLayout={layout}
        onLayoutChange={onLayoutChange}
        interaction={interaction}
        editing={editing}
        variant={variant}
        density={density}
        effect={effect}
      />
    </div>
  );
}
