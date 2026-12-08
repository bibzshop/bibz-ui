import * as React from "react";
import "@/registry/data/ui/dashboard/dashboard.css";
import { Button } from "@/registry/base/ui/button";
import { Check, LayoutDashboard } from "@/registry/core/lib/icons";
import { DashboardGrid } from "@/registry/data/ui/dashboard/dashboard-grid";
import type { DashboardGridLayout, DashboardWidget, WidgetData } from "@/registry/data/ui/dashboard/types";
import { type TileState, WidgetTile } from "@/registry/data/ui/dashboard/widget-tile";

export const layout = "fullscreen";

/** Pinned so relative times and "now" markers read the same on every visit. */
const NOW = new Date("2026-12-08T10:40:00");
const iso = (h: number, m = 0, day = 8) => new Date(2026, 11, day, h, m).toISOString();
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

const HEAT_DAYS = Array.from({ length: 16 * 7 }, (_, i) => {
  const d = new Date(2026, 11, 8 - (16 * 7 - 1) + i, 12);
  const weekend = d.getDay() === 0 || d.getDay() === 6;
  return { date: isoDay(d), value: weekend ? (i * 7) % 3 : (i * 13) % 9 };
});

const WIDGETS: DashboardWidget[] = [
  { key: "revenue", title: "Revenue", kind: "stat", size: "sm", href: "#revenue" },
  { key: "signups", title: "Sign-ups", kind: "stat", size: "sm", accent: "var(--chart-4)" },
  { key: "goals", title: "Quarter goals", kind: "progress", size: "md" },
  { key: "traffic", title: "Traffic", kind: "chart", size: "md" },
  { key: "inbox", title: "Needs you", kind: "list", size: "md", accent: "var(--info)" },
  { key: "today", title: "Today", kind: "timeline", size: "lg" },
  { key: "streak", title: "Commits", kind: "heatmap", size: "md", accent: "var(--success)" },
  { key: "quote", title: "Quote of the day", kind: "spotlight", size: "md" },
];

const DATA: Record<string, WidgetData> = {
  revenue: {
    items: [
      {
        label: "This month",
        value: 48_250,
        format: "currency",
        currency: "EUR",
        delta: 12.4,
        trend: [31, 33, 32, 36, 38, 37, 41, 44, 43, 46, 48],
      },
    ],
  },
  signups: {
    items: [
      { label: "This week", value: 1_284, delta: -3.2, trend: [180, 210, 190, 205, 170, 160, 169] },
      { label: "Activation", value: 0.62, format: "percent", tone: "success" },
    ],
  },
  goals: {
    items: [
      {
        label: "ARR",
        value: 820,
        max: 1000,
        hint: "€820k of €1M",
        segments: [
          { label: "New", value: 520 },
          { label: "Expansion", value: 300 },
        ],
      },
      { label: "NPS responses", value: 312, max: 400 },
      { label: "Churn budget", value: 3.1, max: 4, tone: "warning", hint: "3.1% of 4%" },
    ],
    legend: ["2 of 3 on track", "Quarter ends in 23 days"],
  },
  traffic: {
    type: "area",
    x: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    series: [
      { label: "Visitors", values: [4200, 4800, 5100, 4700, 5600, 3900, 3500] },
      { label: "Returning", values: [2100, 2300, 2500, 2400, 2900, 1800, 1600] },
    ],
  },
  inbox: {
    items: [
      { id: "1", title: "Review PR #482: billing exports", subtitle: "Tom Becker", tone: "warning", at: iso(9, 12) },
      {
        id: "2",
        title: "Invoice INV-2291 overdue",
        subtitle: "Acme Corp · €4,200",
        tone: "destructive",
        at: iso(8, 2, 7),
      },
      { id: "3", title: "Mei asked for a design review", subtitle: "Onboarding checklist", at: iso(10, 5) },
      { id: "4", title: "Release 4.2 notes ready", subtitle: "Changelog", tone: "success", at: iso(16, 30, 6) },
    ],
    total: 9,
  },
  today: {
    from: iso(8),
    to: iso(19),
    now: NOW.toISOString(),
    gaps: true,
    blocks: [
      { id: "a", title: "Stand-up", start: iso(9, 30), end: iso(9, 45) },
      { id: "b", title: "Design review", start: iso(10, 30), end: iso(11, 30), tone: "info" },
      { id: "c", title: "Lunch", start: iso(12, 30), end: iso(13, 30), tone: "success" },
      { id: "d", title: "Sprint planning", start: iso(14), end: iso(16) },
      { id: "e", title: "Customer call", start: iso(15, 30), end: iso(16, 15), tone: "warning" },
    ],
    kicker: "Tomorrow: 9:30 Stand-up",
  },
  streak: {
    days: HEAT_DAYS,
    unit: "commits",
    legend: ["Best streak: 12 days", "Busiest: Wednesdays"],
  },
  quote: {
    kicker: "Engineering",
    title: "Make it work, make it right, make it fast.",
    body: "Kent Beck",
    quote: true,
  },
};

const READY: Record<string, TileState> = Object.fromEntries(
  Object.entries(DATA).map(([k, data]) => [k, { status: "ready", data }]),
);

export default function DashboardDemo() {
  const [editing, setEditing] = React.useState(false);
  const [widgets, setWidgets] = React.useState(WIDGETS);
  const [saved, setSaved] = React.useState<DashboardGridLayout>({});
  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-6">
      <div className="flex items-center justify-between">
        <h2 className="type-display text-lg">Good morning</h2>
        <Button variant={editing ? "default" : "outline"} size="sm" onClick={() => setEditing((e) => !e)}>
          {editing ? <Check /> : <LayoutDashboard />} {editing ? "Done" : "Customize"}
        </Button>
      </div>
      <DashboardGrid
        widgets={widgets}
        tiles={READY}
        defaultLayout={saved}
        onLayoutChange={setSaved}
        editing={editing}
        onRemove={(key) => setWidgets((all) => all.filter((w) => w.key !== key))}
        now={NOW}
      />
    </div>
  );
}

const tile = (w: DashboardWidget, state: TileState) => (
  <div className="h-64 w-80">
    <WidgetTile widget={w} state={state} now={NOW} />
  </div>
);

export const variants = {
  "Tile states": () => (
    <div className="flex flex-wrap gap-4 p-6">
      {tile({ key: "l", title: "Loading", kind: "list", size: "md" }, { status: "loading" })}
      {tile(
        { key: "e", title: "Empty", kind: "list", size: "md" },
        { status: "empty", message: "Inbox zero. Enjoy it." },
      )}
      {tile({ key: "x", title: "Error", kind: "stat", size: "sm" }, { status: "error", timedOut: true })}
      {tile(
        { key: "r", title: "Rings", kind: "progress", size: "sm" },
        {
          status: "ready",
          data: {
            display: "ring",
            items: [
              { label: "Move", value: 420, max: 600 },
              { label: "Exercise", value: 24, max: 30, tone: "success" },
              { label: "Stand", value: 9, max: 12, tone: "info" },
            ],
          },
        },
      )}
    </div>
  ),
};

export const props = [
  { name: "widgets", type: "DashboardWidget[]", description: "`{ key, title, kind, size, href?, accent? }`." },
  {
    name: "tiles",
    type: "Record<key, TileState>",
    description: "`loading`, `ready` with the kind's payload, `empty` with a message, or `error`.",
  },
  { name: "custom", type: "Record<key, ReactNode>", description: 'Bodies of `kind: "custom"` widgets.' },
  { name: "defaultLayout", type: "DashboardGridLayout", description: "Saved `{ i, x, y, w, h }` per breakpoint." },
  { name: "onLayoutChange", type: "(layout) => void", description: "After a drag or resize, to persist." },
  { name: "editing", type: "boolean", default: "false", description: "Drag and resize on." },
  { name: "onRemove / onRetry / onReroll", type: "(key) => void" },
  { name: "now", type: "Date", description: "Pinned clock for relative times." },
];
