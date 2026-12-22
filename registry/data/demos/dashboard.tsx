import * as React from "react";
import "@/registry/data/ui/dashboard/dashboard.css";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Check, CircleCheck, CircleX, Ellipsis, GitBranch, LayoutDashboard, Rocket } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { DashboardGrid, type DashboardInteraction } from "@/registry/data/ui/dashboard/dashboard-grid";
import {
  DashboardTile,
  DashboardTileActions,
  DashboardTileContent,
  DashboardTileDescription,
  DashboardTileFooter,
  DashboardTileHeader,
  DashboardTileTitle,
} from "@/registry/data/ui/dashboard/dashboard-tile";
import type { DashboardGridLayout, DashboardWidget, WidgetData } from "@/registry/data/ui/dashboard/types";
import { type TileState, WidgetTile, type WidgetTileVariant } from "@/registry/data/ui/dashboard/widget-tile";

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
  { key: "revenue", title: "Revenue", description: "December, all plans", kind: "stat", size: "sm", href: "#revenue" },
  { key: "signups", title: "Sign-ups", description: "Week 49", kind: "stat", size: "sm", accent: "var(--chart-4)" },
  { key: "goals", title: "Quarter goals", description: "Q4 · 23 days left", kind: "progress", size: "md" },
  { key: "traffic", title: "Traffic", description: "Visitors per day", kind: "chart", size: "md" },
  { key: "inbox", title: "Needs you", description: "16 open items", kind: "list", size: "md", accent: "var(--info)" },
  {
    key: "streak",
    title: "Commits",
    description: "Last 16 weeks",
    kind: "heatmap",
    size: "md",
    accent: "var(--success)",
  },
  { key: "today", title: "Today", kind: "timeline", size: "lg" },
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
      { label: "Error rate", value: 0.0042, format: "percent", decimals: 2, delta: -18, lowerIsBetter: true },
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
      { id: "5", title: "Renewal call with Globex", subtitle: "Thursday · Sales", tone: "info", at: iso(7, 45) },
      { id: "6", title: "Security review: SSO rollout", subtitle: "Platform team", tone: "warning", at: iso(18, 5, 7) },
      { id: "7", title: "Onboarding survey results", subtitle: "Research · 142 answers", at: iso(14, 20, 6) },
      { id: "8", title: "Refund request #1187", subtitle: "Support · €89", tone: "destructive", at: iso(10, 1) },
      { id: "9", title: "Pricing page copy review", subtitle: "Marketing", at: iso(11, 30, 5) },
      { id: "10", title: "Q1 roadmap draft shared", subtitle: "Product", tone: "success", at: iso(9, 0, 5) },
      { id: "11", title: "Contract redlines from Initech", subtitle: "Legal", tone: "warning", at: iso(16, 10, 4) },
      { id: "12", title: "New teammate: Sam joins Design", subtitle: "People", at: iso(9, 30, 4) },
      {
        id: "13",
        title: "Status page incident closed",
        subtitle: "Platform · 14 min",
        tone: "success",
        at: iso(22, 5, 3),
      },
      { id: "14", title: "Budget sync moved to Friday", subtitle: "Finance", tone: "info", at: iso(12, 0, 3) },
    ],
    total: 16,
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

/** The board as first shown; a widget missing from a breakpoint takes the first free spot. */
const LAYOUT: DashboardGridLayout = {
  lg: [
    { i: "revenue", x: 0, y: 0, w: 4, h: 3 },
    { i: "signups", x: 4, y: 0, w: 4, h: 3 },
    { i: "quote", x: 8, y: 0, w: 4, h: 3 },
    { i: "traffic", x: 0, y: 3, w: 8, h: 5 },
    { i: "inbox", x: 8, y: 3, w: 4, h: 9 },
    { i: "goals", x: 0, y: 8, w: 4, h: 4 },
    { i: "streak", x: 4, y: 8, w: 4, h: 4 },
    { i: "today", x: 0, y: 12, w: 12, h: 3 },
  ],
  md: [
    { i: "revenue", x: 0, y: 0, w: 4, h: 3 },
    { i: "signups", x: 4, y: 0, w: 4, h: 3 },
    { i: "traffic", x: 0, y: 3, w: 5, h: 5 },
    { i: "inbox", x: 5, y: 3, w: 3, h: 9 },
    { i: "goals", x: 0, y: 8, w: 5, h: 4 },
    { i: "streak", x: 0, y: 12, w: 4, h: 4 },
    { i: "quote", x: 4, y: 12, w: 4, h: 4 },
    { i: "today", x: 0, y: 16, w: 8, h: 3 },
  ],
};

const READY: Record<string, TileState> = Object.fromEntries(
  Object.entries(DATA).map(([k, data]) => [k, { status: "ready", data }]),
);

export default function DashboardDemo() {
  const [editing, setEditing] = React.useState(false);
  const [widgets, setWidgets] = React.useState(WIDGETS);
  const [saved, setSaved] = React.useState<DashboardGridLayout>(LAYOUT);
  const [run, setRun] = React.useState(0);
  const reset = () => {
    setWidgets(WIDGETS);
    setSaved(LAYOUT);
    setRun((r) => r + 1);
  };
  return (
    <div className="flex h-full flex-col gap-5 overflow-y-auto p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 className="type-display m-0 text-lg">Good morning, Mei</h2>
          <p className="m-0 text-sm text-muted-foreground">
            {editing
              ? "Drag a tile by its header, resize it from its edges, or use the arrow keys on its grip."
              : "Here is what moved since yesterday."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {editing ? (
            <Button variant="ghost" size="sm" onClick={reset}>
              Reset
            </Button>
          ) : null}
          <Button variant={editing ? "default" : "outline"} size="sm" onClick={() => setEditing((e) => !e)}>
            {editing ? <Check /> : <LayoutDashboard />} {editing ? "Done" : "Customize"}
          </Button>
        </div>
      </div>
      <DashboardGrid
        key={run}
        widgets={widgets}
        tiles={READY}
        defaultLayout={saved}
        onLayoutChange={setSaved}
        interaction="free"
        editing={editing}
        onRemove={(key) => setWidgets((all) => all.filter((w) => w.key !== key))}
        now={NOW}
      />
    </div>
  );
}

/** A smaller board for the interaction variants. */
const SMALL: DashboardWidget[] = [
  { key: "revenue", title: "Revenue", description: "December", kind: "stat", size: "sm" },
  { key: "inbox", title: "Needs you", description: "Scroll inside the tile", kind: "list", size: "md" },
  { key: "goals", title: "Quarter goals", kind: "progress", size: "md" },
];

function Board({
  interaction,
  hint,
  variant,
  density,
}: {
  readonly interaction: DashboardInteraction;
  readonly hint: string;
  readonly variant?: WidgetTileVariant;
  readonly density?: "compact" | "comfortable";
}) {
  return (
    <div className="flex w-full flex-col gap-3">
      <p className="m-0 text-sm text-muted-foreground">{hint}</p>
      <DashboardGrid
        widgets={SMALL}
        tiles={READY}
        interaction={interaction}
        variant={variant}
        density={density}
        now={NOW}
      />
    </div>
  );
}

/* ── custom content: any children in a tile, built from the parts ─────────── */

const DEPLOYS = Array.from({ length: 24 }, (_, i) => {
  const services = ["api", "web", "worker", "billing", "search", "auth"];
  const failed = i % 7 === 3;
  return {
    id: `d${i}`,
    service: services[i % services.length]!,
    branch: i % 4 === 0 ? "release/4.2" : "main",
    sha: ((i + 7) * 2_654_435_761).toString(16).slice(-7),
    ago: i < 2 ? `${(i + 1) * 4} min` : i < 12 ? `${i - 1} h` : `${Math.floor(i / 6)} d`,
    failed,
  };
});

const CUSTOM: DashboardWidget[] = [
  { key: "deploys", title: "Deploys", kind: "custom", size: "md", rows: 6 },
  { key: "release", title: "Release 4.2", kind: "custom", size: "sm", rows: 6 },
  { key: "note", title: "On call", kind: "custom", size: "sm", rows: 4 },
];

function CustomTile({ widget }: { readonly widget: DashboardWidget }) {
  if (widget.key === "deploys") {
    return (
      <DashboardTile>
        <DashboardTileHeader>
          <DashboardTileTitle>Deploys</DashboardTileTitle>
          <DashboardTileDescription>24 in the last 5 days</DashboardTileDescription>
          <DashboardTileActions>
            <Button variant="ghost" size="icon-xs" aria-label="More">
              <Ellipsis />
            </Button>
          </DashboardTileActions>
        </DashboardTileHeader>
        <DashboardTileContent>
          <ul className="-mx-2 flex flex-col">
            {DEPLOYS.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-md px-2 py-1.5 hover:bg-accent">
                {d.failed ? (
                  <CircleX className="size-4 shrink-0 text-destructive" />
                ) : (
                  <CircleCheck className="size-4 shrink-0 text-success" />
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{d.service}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <GitBranch className="size-3" />
                    <span className="truncate">{d.branch}</span>
                    <span className="font-mono text-subtle-foreground">{d.sha}</span>
                  </span>
                </span>
                <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{d.ago}</span>
              </li>
            ))}
          </ul>
        </DashboardTileContent>
        <DashboardTileFooter>
          <span className="flex-1">2 failed this week</span>
          <Button variant="ghost" size="xs" className="-mr-2">
            View all
          </Button>
        </DashboardTileFooter>
      </DashboardTile>
    );
  }
  if (widget.key === "release") {
    return (
      <DashboardTile variant="inset">
        <DashboardTileHeader>
          <DashboardTileTitle>Release 4.2</DashboardTileTitle>
          <DashboardTileDescription>Ships Thursday</DashboardTileDescription>
          <DashboardTileActions>
            <Badge variant="success">On track</Badge>
          </DashboardTileActions>
        </DashboardTileHeader>
        <DashboardTileContent>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm">
            {[
              ["Freeze branch", true],
              ["QA sign-off", true],
              ["Migration dry run", true],
              ["Changelog and docs", false],
              ["Staged rollout 10 %", false],
              ["Full rollout", false],
            ].map(([label, done]) => (
              <li key={label as string} className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 shrink-0 items-center justify-center rounded-full border",
                    done ? "border-primary bg-primary text-primary-foreground" : "border-line-strong",
                  )}
                >
                  {done ? <Check className="size-3" /> : null}
                </span>
                <span className={done ? "text-muted-foreground line-through" : undefined}>{label}</span>
              </li>
            ))}
          </ol>
        </DashboardTileContent>
      </DashboardTile>
    );
  }
  return (
    <DashboardTile>
      <DashboardTileHeader>
        <DashboardTileTitle>On call</DashboardTileTitle>
        <DashboardTileDescription>Platform rotation</DashboardTileDescription>
      </DashboardTileHeader>
      <DashboardTileContent className="justify-center gap-1">
        <span className="type-display text-2xl">Tom Becker</span>
        <span className="text-sm text-muted-foreground">Until Friday, 18:00 · then Mei Tanaka</span>
      </DashboardTileContent>
      <DashboardTileFooter>
        <Rocket className="size-3.5" /> No incident for 12 days
      </DashboardTileFooter>
    </DashboardTile>
  );
}

const tile = (w: DashboardWidget, state: TileState, variant?: WidgetTileVariant) => (
  <div key={w.key} className="h-64 w-80">
    <WidgetTile widget={w} state={state} now={NOW} variant={variant} />
  </div>
);

const GOALS: TileState = { status: "ready", data: DATA.goals! };

export const variants = {
  Static: () => <Board interaction="static" hint="View only: nothing moves, lists still scroll." />,
  "Drag only": () => (
    <Board interaction="reorder" hint="Drag a tile by its header to reorder; sizes stay as they are." />
  ),
  Resizable: () => <Board interaction="resize" hint="Resize from the corner or the edges; tiles stay in place." />,
  Free: () => <Board interaction="free" hint="Drag and resize." />,
  "Compact, inset": () => (
    <Board interaction="static" variant="inset" density="compact" hint={'variant="inset" density="compact"'} />
  ),
  "Custom content": () => (
    <div className="flex w-full flex-col gap-3">
      <p className="m-0 text-sm text-muted-foreground">
        Any children, composed from the tile parts; the deploy list scrolls inside its tile.
      </p>
      <DashboardGrid widgets={CUSTOM} interaction="reorder" renderTile={(w) => <CustomTile widget={w} />} />
    </div>
  ),
  "Tile surfaces": () => (
    <div className="flex flex-wrap gap-4">
      {(["card", "elevated", "inset", "plain"] as const).map((v) =>
        tile({ key: `v-${v}`, title: v, description: `variant="${v}"`, kind: "progress", size: "md" }, GOALS, v),
      )}
    </div>
  ),
  "Tile states": () => (
    <div className="flex flex-wrap gap-4">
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
  {
    name: "widgets",
    type: "DashboardWidget[]",
    description: "`{ key, title, description?, kind, size, href?, accent? }`.",
  },
  {
    name: "tiles",
    type: "Record<key, TileState>",
    description: "`loading`, `ready` with the kind's payload, `empty` with a message, or `error`.",
  },
  {
    name: "StatItem.decimals / lowerIsBetter",
    type: "number / boolean",
    description: "Digits after the point; a drop in green (errors, latency, churn).",
  },
  {
    name: "interaction",
    type: '"static" | "reorder" | "resize" | "free"',
    default: '"static"',
    description: 'View only, drag only, resize only, or both. `"free"` when only `editing` is set.',
  },
  {
    name: "editing",
    type: "boolean",
    description: '`false` locks the grid (a Customize toggle); `true` alone means `interaction="free"`.',
  },
  {
    name: "dragFrom",
    type: '"header" | "tile"',
    default: '"header"',
    description: "Where a drag starts. From the header, a tile's body stays scrollable and clickable.",
  },
  {
    name: "variant",
    type: '"card" | "elevated" | "inset" | "plain"',
    default: '"card"',
    description: "Tile surface (`default` and `flat` still accepted).",
  },
  { name: "density", type: '"comfortable" | "compact"', default: '"comfortable"', description: "Tile spacing." },
  {
    name: "renderTile",
    type: "(widget, state) => ReactNode",
    description:
      "Any tile, from `DashboardTile` + `Header` / `Title` / `Description` / `Actions` / `Content` / `Footer`.",
  },
  { name: "custom", type: "Record<key, ReactNode>", description: 'Bodies of `kind: "custom"` widgets.' },
  { name: "defaultLayout", type: "DashboardGridLayout", description: "Saved `{ i, x, y, w, h }` per breakpoint." },
  { name: "onLayoutChange", type: "(layout) => void", description: "After a drag or resize, to persist." },
  { name: "onRemove / onRetry / onReroll", type: "(key) => void", description: "Remove shows while editable." },
  { name: "now", type: "Date", description: "Pinned clock for relative times." },
];
