import * as React from "react";
import { RotateCcw } from "@/registry/core/lib/icons";
import { RatioBalancer, type RatioSegment } from "@/registry/data/ui/ratio-balancer";

export const layout = "padded";

const INITIAL_BUDGET: readonly RatioSegment[] = [
  { id: "compute", label: "Compute & GPU", value: 42, tone: "cat-1", min: 5 },
  { id: "storage", label: "Object Storage", value: 24, tone: "cat-3", min: 5 },
  { id: "network", label: "CDN & Egress", value: 19, tone: "cat-2", min: 5 },
  { id: "observability", label: "Observability", value: 15, tone: "cat-4", min: 5 },
];

const SPRINT_HOURS: readonly RatioSegment[] = [
  { id: "product", label: "Product features", value: 20, tone: "chart-1", min: 4 },
  { id: "reliability", label: "Reliability & debt", value: 10, tone: "chart-2", min: 4 },
  { id: "reviews", label: "Reviews & support", value: 6, tone: "chart-4", min: 2 },
  { id: "research", label: "R&D spikes", value: 4, tone: "chart-5", min: 0 },
];

const LOCKED_PORTFOLIO: readonly RatioSegment[] = [
  { id: "treasury", label: "Treasury reserve", value: 25, tone: "cat-7", locked: true },
  { id: "equities", label: "Global equities", value: 45, tone: "cat-1", min: 10 },
  { id: "bonds", label: "Investment bonds", value: 20, tone: "cat-3", min: 5 },
  { id: "cash", label: "Liquid cash", value: 10, tone: "cat-4", min: 0 },
];

export default function RatioBalancerDemo() {
  const [mode, setMode] = React.useState<"default" | "dot" | "dither">("default");
  const [segments, setSegments] = React.useState<RatioSegment[]>(() => INITIAL_BUDGET.map((s) => ({ ...s })));

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">Cloud spend allocation · locked items stay pinned</span>
        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="Track fill mode"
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
          <button
            type="button"
            onClick={() => setSegments(INITIAL_BUDGET.map((s) => ({ ...s })))}
            className="inline-flex h-7 items-center gap-1.5 rounded-(--button-radius) border border-line bg-control-outline px-2.5 text-xs text-foreground transition-colors hover:bg-control-outline-hover"
          >
            <RotateCcw className="size-3" />
            Reset
          </button>
        </div>
      </div>

      <RatioBalancer segments={segments} onChange={setSegments} mode={mode} />
    </div>
  );
}

export const variants = {
  Compact: () => <RatioBalancer defaultSegments={INITIAL_BUDGET} compact />,
  DitherMode: () => <RatioBalancer defaultSegments={INITIAL_BUDGET} mode="dither" />,
  DotMode: () => <RatioBalancer defaultSegments={INITIAL_BUDGET} mode="dot" />,
  CustomTotalHours: () => (
    <RatioBalancer
      defaultSegments={SPRINT_HOURS}
      total={40}
      step={1}
      coarseStep={4}
      unit="h"
      label="Weekly sprint hours allocation"
    />
  ),
  WithLockedBaseline: () => (
    <RatioBalancer defaultSegments={LOCKED_PORTFOLIO} label="Portfolio allocation with locked reserve" />
  ),
};

export const props = [
  {
    name: "segments",
    type: "RatioSegment[]",
    description: "Controlled segments `{ id, label, value, tone?, locked?, min?, max? }`.",
  },
  {
    name: "defaultSegments",
    type: "RatioSegment[]",
    description: "Initial segments for uncontrolled usage.",
  },
  {
    name: "onChange",
    type: "(next: RatioSegment[]) => void",
    description: "Called whenever segment values or lock states change.",
  },
  {
    name: "total",
    type: "number",
    default: "100",
    description: "Target constant sum preserved across all adjustments.",
  },
  {
    name: "step",
    type: "number",
    default: "1",
    description: "Fine step increment used for numeric inputs and Shift + Arrow keys.",
  },
  {
    name: "unit",
    type: "string",
    default: '"%"',
    description: "Display unit suffix (e.g. `%`, `h`, `GB`).",
  },
  {
    name: "mode",
    type: '"default" | "dot" | "dither"',
    default: "active effect",
    description: "Solid, dot-matrix or dither fills on the allocation track.",
  },
  {
    name: "allowLock",
    type: "boolean",
    default: "true",
    description: "Enables per-segment lock buttons to pin values during rebalancing.",
  },
  {
    name: "showEqualize",
    type: "boolean",
    default: "true",
    description: "Shows a quick Equalize button to evenly distribute unlocked segments.",
  },
  {
    name: "compact",
    type: "boolean",
    default: "false",
    description: "Renders a compact inline pill legend instead of stacked input rows.",
  },
];
