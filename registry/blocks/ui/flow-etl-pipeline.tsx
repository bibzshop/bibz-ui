"use client";
/**
 * Flow ETL pipeline — a nightly extract-transform-load job as an editable
 * graph: sources in an Extract stage, a join, a validity check that sends bad
 * rows to quarantine and a normalisation in Transform, the warehouse in Load. Stages are groups that take the state of their steps while the job
 * runs; the run reports row counts on every node. Palette, inspector, menu,
 * undo. The fixtures at the top are the only data (`ROWS` is the fake run).
 *
 *   <FlowEtlPipeline nodes={job.nodes} edges={job.edges} execute={runStep} />
 */
import { type Node, type NodeProps, type NodeTypes, useNodesStore } from "@xyflow/react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Badge } from "@/registry/base/ui/badge";
import { CalendarClock, Database } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { FlowEditor, FlowEditorCanvas, FlowEditorToolbar } from "@/registry/flow/ui/flow/editor/flow-editor";
import { FlowInspector } from "@/registry/flow/ui/flow/editor/flow-inspector";
import { FlowPalette } from "@/registry/flow/ui/flow/editor/flow-palette";
import { FlowRunPanel } from "@/registry/flow/ui/flow/editor/flow-run-panel";
import { type FlowExecutor, simulateFlowNode } from "@/registry/flow/ui/flow/editor/use-flow-run";
import type { FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import type { FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";
import { FlowGroupNode } from "@/registry/flow/ui/flow/flow-nodes";
import { FLOW_KIND_NODE_TYPES } from "@/registry/flow/ui/flow/kinds/flow-kind-node";
import { type FlowKindNodeType, useFlowRunStates } from "@/registry/flow/ui/flow/kinds/flow-kinds";

// ── Data ────────────────────────────────────────────────────────────────────

type StageNode = Node<{ label: string }, "stage">;

const stage = (id: string, label: string, x: number, width: number): StageNode => ({
  id,
  type: "stage",
  position: { x, y: 0 },
  style: { width, height: 480 },
  data: { label },
  zIndex: -1,
});

const n = (
  id: string,
  type: string,
  parentId: string | undefined,
  x: number,
  y: number,
  data: FlowKindNodeType["data"] = {},
): FlowKindNodeType => ({ id, type, parentId, position: { x, y }, data });

const NODES: Node[] = [
  n("nightly", "trigger", undefined, -310, 200, {
    label: "Nightly",
    params: { source: "schedule", cron: "0 2 * * *" },
  }),
  stage("extract", "Extract", 0, 330),
  n("orders", "database", "extract", 36, 56, {
    label: "Orders",
    params: { engine: "postgres", operation: "select", query: "select * from orders\nwhere updated_at > :since" },
  }),
  n("charges", "http", "extract", 36, 280, {
    label: "Stripe charges",
    params: { method: "GET", url: "https://api.stripe.com/v1/charges", auth: "bearer" },
  }),
  stage("transform", "Transform", 380, 650),
  n("join", "merge", "transform", 36, 150, { label: "Join on customer", params: { inputs: 2, mode: "by key" } }),
  n("valid", "condition", "transform", 350, 40, {
    label: "Valid row?",
    params: { expression: "{{ $json.amount }} > 0 && {{ $json.email }}" },
  }),
  n("normalise", "code", "transform", 350, 270, {
    label: "Normalise currency",
    params: { language: "python", code: "row['amount_eur'] = fx(row['amount'], row['currency'])\nreturn row" },
  }),
  stage("load", "Load", 1080, 330),
  n("warehouse", "database", "load", 36, 56, {
    label: "Warehouse",
    params: { engine: "postgres", operation: "upsert", query: "insert into fact_orders …\non conflict (id) do update" },
  }),
  n("quarantine", "database", "load", 36, 280, {
    label: "Quarantine",
    params: { engine: "postgres", operation: "insert", query: "insert into bad_rows …" },
  }),
];

const e = (source: string, target: string, sourceHandle?: string, targetHandle?: string): FlowEdgeType => ({
  id: `${source}-${sourceHandle ?? "out"}-${target}-${targetHandle ?? "in"}`,
  source,
  target,
  sourceHandle,
  targetHandle,
  type: "flow",
  data: { path: "smoothstep" },
});

const EDGES: FlowEdgeType[] = [
  e("nightly", "orders"),
  e("nightly", "charges"),
  e("orders", "join", undefined, "in-1"),
  e("charges", "join", undefined, "in-2"),
  e("join", "valid"),
  e("valid", "normalise", "true"),
  e("valid", "quarantine", "false"),
  e("normalise", "warehouse"),
];

/** What the fake run reports per step: a note and how long it takes. */
const ROWS: Record<string, { note: string; ms: number }> = {
  nightly: { note: "since 2026-12-09 02:00", ms: 200 },
  orders: { note: "48,210 rows · 1.2 s", ms: 1100 },
  charges: { note: "47,980 charges · 9 pages", ms: 1500 },
  join: { note: "48,102 matched · 108 orphans", ms: 600 },
  valid: { note: "47,655 valid · 447 rejected", ms: 400 },
  normalise: { note: "47,655 rows · EUR", ms: 800 },
  warehouse: { note: "47,655 upserted", ms: 1200 },
  quarantine: { note: "447 rows set aside", ms: 300 },
};

/** The fixtures' run: every branch of the check is taken (good rows and bad rows). */
const runStep: FlowExecutor = async (ctx) => {
  const fake = ROWS[ctx.node.id];
  if (!fake) return simulateFlowNode(ctx);
  await ctx.wait(fake.ms);
  return { note: fake.note, output: { rows: Number.parseInt(fake.note.replace(/,/g, ""), 10) || undefined } };
};

// ── Nodes ───────────────────────────────────────────────────────────────────

const RANK: FlowNodeStatus[] = ["error", "running", "warning", "pending", "success", "disabled", "idle"];

/** A stage frame that wears the most telling state of its steps. */
function Stage({ id, data, selected }: NodeProps<StageNode>) {
  const run = useFlowRunStates();
  const children = useNodesStore((s) =>
    s.nodes
      .filter((c) => c.parentId === id)
      .map((c) => c.id)
      .join(","),
  );
  const states = children ? children.split(",").map((c) => run[c]?.status ?? "idle") : [];
  const status = RANK.find((s) => states.includes(s)) ?? "idle";
  const done = states.length > 0 && states.every((s) => s === "success");
  return (
    <FlowGroupNode
      label={data.label}
      badge={done ? "done" : `${states.length} steps`}
      status={done ? "success" : status === "success" ? "running" : status}
      selected={selected}
      minWidth={260}
      minHeight={300}
    />
  );
}

const NODE_TYPES: NodeTypes = { ...FLOW_KIND_NODE_TYPES, stage: Stage };

/** The settings of what is selected; nothing selected, the canvas has the room. */
function Inspector() {
  const selected = useNodesStore((s) => s.nodes.some((node) => node.selected));
  return selected ? <FlowInspector /> : null;
}

// ── Block ───────────────────────────────────────────────────────────────────

export interface FlowEtlPipelineProps {
  name?: string;
  nodes?: Node[];
  edges?: FlowEdgeType[];
  /** Runs one step. Default: the fixtures' fake run. */
  execute?: FlowExecutor;
  className?: string;
}

export function FlowEtlPipeline({
  name = "Orders → warehouse",
  nodes = NODES,
  edges = EDGES,
  execute = runStep,
  className,
}: FlowEtlPipelineProps) {
  const phone = useIsMobile();
  return (
    <FlowEditor
      execute={execute}
      className={cn(
        "h-[clamp(30rem,calc(100dvh-6rem),46rem)] flex-col rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <header className="flex items-center gap-3 border-b bg-surface-base surface-base px-4 py-2.5">
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-(--button-radius) bg-success/15 text-success [&_svg]:size-4"
        >
          <Database />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-medium type-display">{name}</h2>
          <p className="truncate text-xs text-muted-foreground">47,655 rows loaded last night</p>
        </div>
        <Badge variant="outline" className="gap-1">
          <CalendarClock aria-hidden />
          Every night, 2:00
        </Badge>
      </header>
      <div className="flex min-h-0 flex-1">
        <FlowPalette categories={["data", "action", "logic", "trigger", "io"]} compact className="w-56" />
        <FlowEditorCanvas
          defaultNodes={nodes}
          defaultEdges={edges}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
          acyclic
        >
          <FlowEditorToolbar />
          <FlowRunPanel position="bottom-center" />
        </FlowEditorCanvas>
        <Inspector />
      </div>
    </FlowEditor>
  );
}
