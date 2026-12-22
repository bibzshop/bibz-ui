"use client";
/**
 * Flow swimlanes — a cross-team process in lanes, one per actor: the layout
 * engine orders the steps left to right, then each step snaps into its lane
 * (steps of the same lane in the same column stack) and the lanes stretch to
 * the width of the process. Start and end events are pills, tasks are cards.
 * The fixtures at the top are the only data (`lanes`, `steps`, `links`).
 *
 *   <FlowSwimlanes lanes={actors} steps={process} links={handoffs} />
 */
import { type EdgeTypes, type Node, type NodeProps, type NodeTypes, Position } from "@xyflow/react";
import * as React from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { CircleDot, CircleStop, CreditCard, LifeBuoy, Package, ShoppingBag, User } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";
import { FlowNode, FlowNodeHeader, FlowNodeIcon, FlowNodeTitle } from "@/registry/flow/ui/flow/flow-node";

// ── Data ────────────────────────────────────────────────────────────────────

export type SwimLane = {
  id: string;
  label: string;
  icon?: React.ComponentType;
};

export type SwimStep = {
  id: string;
  lane: string;
  label: string;
  kind?: "start" | "task" | "end";
  icon?: React.ComponentType;
};

/** `[from, to, label?]`. */
export type SwimLink = [from: string, to: string, label?: string];

const LANES: SwimLane[] = [
  { id: "customer", label: "Customer", icon: User },
  { id: "store", label: "Storefront", icon: ShoppingBag },
  { id: "payments", label: "Payments", icon: CreditCard },
  { id: "warehouse", label: "Warehouse", icon: Package },
  { id: "support", label: "Support", icon: LifeBuoy },
];

const STEPS: SwimStep[] = [
  { id: "order", lane: "customer", label: "Places order", kind: "start" },
  { id: "validate", lane: "store", label: "Validate cart" },
  { id: "authorize", lane: "payments", label: "Authorize card" },
  { id: "declined", lane: "customer", label: "Retry payment" },
  { id: "reserve", lane: "warehouse", label: "Reserve stock" },
  { id: "confirm", lane: "store", label: "Send confirmation" },
  { id: "capture", lane: "payments", label: "Capture payment" },
  { id: "ship", lane: "warehouse", label: "Pack and ship" },
  { id: "receive", lane: "customer", label: "Receives parcel", kind: "end" },
  { id: "issue", lane: "support", label: "Damage reported" },
  { id: "refund", lane: "payments", label: "Partial refund", kind: "end" },
];

const LINKS: SwimLink[] = [
  ["order", "validate"],
  ["validate", "authorize"],
  ["authorize", "declined", "declined"],
  ["declined", "authorize"],
  ["authorize", "reserve", "ok"],
  ["reserve", "confirm"],
  ["reserve", "capture"],
  ["capture", "ship"],
  ["ship", "receive"],
  ["ship", "issue", "damaged"],
  ["issue", "refund"],
];

// ── Nodes ───────────────────────────────────────────────────────────────────

const LABEL_W = 116;
const PAD = 20;
const GAP = 16;

type LaneData = SwimLane & { index: number };
type LaneNode = Node<LaneData, "lane">;
type StepData = SwimStep & { index: number };
type StepNode = Node<StepData, "step">;

function Lane({ data }: NodeProps<LaneNode>) {
  const Icon = data.icon;
  return (
    <div
      data-slot="swimlane"
      className={cn(
        "flex h-full w-full border-y border-line-subtle",
        data.index % 2 === 1 && "bg-surface-base/50 surface-base",
      )}
    >
      <div className="flex w-29 shrink-0 items-center gap-2 border-r border-line-subtle px-3 text-sm font-medium text-muted-foreground select-none [&_svg]:size-3.5">
        {Icon ? <Icon aria-hidden /> : null}
        {data.label}
      </div>
    </div>
  );
}

function Step({ data, sourcePosition = Position.Right, targetPosition = Position.Left }: NodeProps<StepNode>) {
  const kind = data.kind ?? "task";
  const Icon = data.icon;
  if (kind !== "task")
    return (
      <div
        data-slot="swimlane-event"
        style={{ "--stagger": data.index } as React.CSSProperties}
        className={cn(
          "flex animate-enter items-center gap-2 rounded-pill border-2 bg-card surface-card px-4 py-2 text-sm font-medium shadow-(--card-shadow) [&_svg]:size-4",
          kind === "start" ? "border-success text-success" : "border-foreground text-foreground",
        )}
      >
        {kind === "start" ? null : <FlowHandle type="target" position={targetPosition} isConnectable={false} />}
        {kind === "start" ? <CircleDot aria-hidden /> : <CircleStop aria-hidden />}
        <span className="text-card-foreground">{data.label}</span>
        {kind === "start" ? <FlowHandle type="source" position={sourcePosition} isConnectable={false} /> : null}
      </div>
    );
  return (
    <FlowNode index={data.index} className="w-38 min-w-0">
      <FlowHandle type="target" position={targetPosition} isConnectable={false} />
      <FlowNodeHeader className="justify-center py-2 text-center">
        {Icon ? (
          <FlowNodeIcon tone="muted" className="size-7">
            <Icon />
          </FlowNodeIcon>
        ) : null}
        <FlowNodeTitle>{data.label}</FlowNodeTitle>
      </FlowNodeHeader>
      <FlowHandle type="source" position={sourcePosition} isConnectable={false} />
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { lane: Lane, step: Step };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

/** Keeps the engine's columns, snaps each step into its lane and sizes the lanes. */
function intoLanes(nodes: Node[]): Node[] {
  const steps = nodes.filter((n) => n.type === "step") as StepNode[];
  const lanes = nodes.filter((n) => n.type === "lane") as LaneNode[];
  const size = (n: Node) => ({ w: n.measured?.width ?? 192, h: n.measured?.height ?? 48 });
  const x0 = Math.min(...steps.map((s) => s.position.x));
  const placed = new Map<string, { x: number; y: number }>();
  let top = 0;
  let right = 0;
  const laneBox = new Map<string, { y: number; h: number }>();
  for (const lane of lanes) {
    const own = steps.filter((s) => s.data.lane === lane.id).sort((a, b) => a.position.x - b.position.x);
    const rows: number[] = [];
    let height = 0;
    for (const s of own) {
      const { w, h } = size(s);
      const x = s.position.x - x0 + LABEL_W + PAD * 2;
      let row = rows.findIndex((end) => end + GAP <= x);
      if (row === -1) row = rows.push(0) - 1;
      rows[row] = x + w;
      right = Math.max(right, x + w);
      placed.set(s.id, { x, y: row });
      height = Math.max(height, (row + 1) * (h + GAP));
    }
    const h = Math.max(88, height - GAP + PAD * 2);
    laneBox.set(lane.id, { y: top, h });
    for (const s of own) {
      const p = placed.get(s.id);
      const lineH = size(s).h + GAP;
      if (p)
        placed.set(s.id, {
          x: p.x,
          y: top + PAD + p.y * lineH + (rows.length === 1 ? (h - PAD * 2 - size(s).h) / 2 : 0),
        });
    }
    top += h;
  }
  return nodes.map((n) => {
    if (n.type === "lane") {
      const box = laneBox.get(n.id);
      return box ? { ...n, position: { x: 0, y: box.y }, width: right + PAD * 2, height: box.h } : n;
    }
    const p = placed.get(n.id);
    return p ? { ...n, position: p } : n;
  });
}

export interface FlowSwimlanesProps {
  lanes?: SwimLane[];
  steps?: SwimStep[];
  links?: SwimLink[];
  className?: string;
}

export function FlowSwimlanes({ lanes = LANES, steps = STEPS, links = LINKS, className }: FlowSwimlanesProps) {
  const phone = useIsMobile();
  const { nodes, edges } = React.useMemo(() => {
    const nodes: Node[] = [
      ...lanes.map(
        (l, index): LaneNode => ({
          id: l.id,
          type: "lane",
          position: { x: 0, y: index * 120 },
          width: 960,
          height: 120,
          zIndex: -1,
          draggable: false,
          selectable: false,
          focusable: false,
          data: { ...l, index },
        }),
      ),
      ...steps.map(
        (s, index): StepNode => ({ id: s.id, type: "step", position: { x: 0, y: 0 }, data: { ...s, index } }),
      ),
    ];
    const edges: FlowEdgeType[] = links.map(([source, target, label]) => ({
      id: `${source}-${target}`,
      source,
      target,
      type: "flow",
      data: { label, path: "smoothstep", status: label === "declined" || label === "damaged" ? "error" : "idle" },
    }));
    return { nodes, edges };
  }, [lanes, steps, links]);

  return (
    <div
      className={cn(
        "h-[clamp(26rem,calc(100dvh-14rem),38rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-swimlanes"
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.15}
        fitView
        // On a phone it opens legible, on its first steps, and pans.
        fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
      >
        <FlowLayout
          engine="dagre"
          direction="LR"
          spacing={16}
          rankSpacing={32}
          ignore={(n) => n.type === "lane"}
          transform={intoLanes}
        >
          <FlowLayoutControls engines={[]} algorithms={[]} directions={[]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
