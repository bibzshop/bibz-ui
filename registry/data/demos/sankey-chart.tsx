import * as React from "react";
import { SankeyChart, type SankeyLink, type SankeyNode } from "@/registry/data/ui/sankey-chart";

export const layout = "padded";

const FUNNEL_NODES: readonly SankeyNode[] = [
  { id: "organic", label: "Organic Search", tone: "cat-1", description: "Inbound SEO & docs" },
  { id: "referral", label: "Referrals", tone: "cat-3", description: "Partner & community links" },
  { id: "paid", label: "Paid Campaigns", tone: "cat-2", description: "Search & social ads" },
  { id: "signup", label: "Free Signup", tone: "chart-1", description: "Workspace created" },
  { id: "docs", label: "Docs Bounce", tone: "muted", description: "Exited before signup" },
  { id: "activated", label: "Activated", tone: "success", description: "First deploy in 48h" },
  { id: "churned", label: "Dormant", tone: "cat-8", description: "No activity after 14d" },
  { id: "pro", label: "Pro Plan", tone: "primary", description: "Self-serve upgrade" },
  { id: "enterprise", label: "Enterprise", tone: "cat-7", description: "Sales-assisted annual" },
];

const FUNNEL_LINKS: readonly SankeyLink[] = [
  { source: "organic", target: "signup", value: 420 },
  { source: "organic", target: "docs", value: 180 },
  { source: "referral", target: "signup", value: 240 },
  { source: "referral", target: "docs", value: 60 },
  { source: "paid", target: "signup", value: 190 },
  { source: "paid", target: "docs", value: 110 },
  { source: "signup", target: "activated", value: 610 },
  { source: "signup", target: "churned", value: 240 },
  { source: "activated", target: "pro", value: 430 },
  { source: "activated", target: "enterprise", value: 180 },
];

const BUDGET_NODES: readonly SankeyNode[] = [
  { id: "revenue", label: "Total Revenue", column: 0, tone: "chart-1" },
  { id: "cogs", label: "Infrastructure", column: 1, tone: "chart-2" },
  { id: "gross", label: "Gross Profit", column: 1, tone: "success" },
  { id: "rd", label: "R&D", column: 2, tone: "cat-1" },
  { id: "gtm", label: "Sales & Marketing", column: 2, tone: "cat-4" },
  { id: "net", label: "Operating Income", column: 2, tone: "cat-3" },
];

const BUDGET_LINKS: readonly SankeyLink[] = [
  { source: "revenue", target: "cogs", value: 240 },
  { source: "revenue", target: "gross", value: 760 },
  { source: "gross", target: "rd", value: 310 },
  { source: "gross", target: "gtm", value: 260 },
  { source: "gross", target: "net", value: 190 },
];

export default function SankeyChartDemo() {
  const [mode, setMode] = React.useState<"default" | "dot" | "dither">("default");
  const [selected, setSelected] = React.useState<string>("Hover or focus a node to trace upstream & downstream flow");

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{selected}</span>
        <div
          role="group"
          aria-label="Sankey fill mode"
          className="inline-flex h-7 items-center gap-0.5 rounded-(--button-radius) border border-line bg-muted p-0.5"
        >
          {(["default", "dot", "dither"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
              className={
                mode === m
                  ? "h-full rounded-xs bg-surface-raised px-2.5 text-xs font-medium text-foreground capitalize shadow-xs"
                  : "h-full rounded-xs px-2.5 text-xs text-muted-foreground capitalize hover:text-foreground"
              }
            >
              {m}
            </button>
          ))}
        </div>
      </div>
      <SankeyChart
        nodes={FUNNEL_NODES}
        links={FUNNEL_LINKS}
        mode={mode}
        height={320}
        formatValue={(n) => `${n.toLocaleString("en")} users`}
        valueSuffix=" users"
        title="Total visitors"
        onNodeClick={(node) => setSelected(`Selected node: ${node.label}`)}
        onLinkClick={(link) => setSelected(`Selected flow: ${link.source} → ${link.target} (${link.value} users)`)}
      />
    </div>
  );
}

export const variants = {
  Empty: () => <SankeyChart nodes={[]} links={[]} height={260} empty="No order came through this quarter" />,
  DotMode: () => (
    <SankeyChart
      nodes={FUNNEL_NODES}
      links={FUNNEL_LINKS}
      mode="dot"
      height={300}
      formatValue={(n) => `${n}k`}
      valueSuffix="k"
    />
  ),
  DitherMode: () => (
    <SankeyChart
      nodes={BUDGET_NODES}
      links={BUDGET_LINKS}
      mode="dither"
      height={260}
      formatValue={(n) => `$${n}k`}
      valuePrefix="$"
      valueSuffix="k"
      title="Revenue"
    />
  ),
  RevenueBreakdown: () => (
    <SankeyChart
      nodes={BUDGET_NODES}
      links={BUDGET_LINKS}
      height={260}
      formatValue={(n) => `$${n}k`}
      valuePrefix="$"
      valueSuffix="k"
      title="Revenue"
    />
  ),
  StaticNoAnimation: () => (
    <SankeyChart
      nodes={BUDGET_NODES}
      links={BUDGET_LINKS}
      animated={false}
      height={240}
      formatValue={(n) => `$${n}k`}
    />
  ),
};

export const props = [
  {
    name: "valuePrefix / valueSuffix",
    type: "ReactNode",
    description: "Text around the rolling readout value (`$`, `k`, ` users`).",
  },
  {
    name: "title",
    type: "ReactNode",
    default: '"Total flow"',
    description: "Readout title while nothing is hovered.",
  },
  {
    name: "nodes",
    type: "SankeyNode[]",
    description: "Nodes with `{ id, label, column?, tone?, value?, description? }`.",
  },
  {
    name: "links",
    type: "SankeyLink[]",
    description: "Directed weighted flows `{ source, target, value, label? }`.",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    default: "active effect",
    description: "Solid translucent ribbons, SVG dot-matrix or ordered dither pattern fills.",
  },
  {
    name: "formatValue",
    type: "(n: number) => string",
    description: "Formatter for node totals and link magnitudes.",
  },
  {
    name: "animated",
    type: "boolean",
    default: "true",
    description: "Animates a flow pulse glint along highlighted ribbons.",
  },
  {
    name: "height",
    type: "number",
    default: "320",
    description: "Diagram height in pixels.",
  },
  {
    name: "empty",
    type: "ReactNode",
    default: '"No flow to show yet"',
    description: "What stands in for the diagram when `nodes` is empty.",
  },
  {
    name: "onNodeClick",
    type: "(node: SankeyNode) => void",
    description: "Called when a node is clicked or activated with Enter/Space.",
  },
  {
    name: "onLinkClick",
    type: "(link: SankeyLink) => void",
    description: "Called when a flow ribbon is clicked.",
  },
];
