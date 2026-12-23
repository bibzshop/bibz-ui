"use client";
/**
 * Flow automation builder — a Zapier-like automation, top to bottom: a
 * trigger, then steps, a filter that splits into paths, and a "+" at the end
 * of each path that adds the step you pick and re-lays the column out.
 * An on/off switch, an inspector for the selected step, a test run. The
 * fixtures at the top are the only data.
 *
 *   <FlowAutomationBuilder steps={zap.nodes} links={zap.edges} onToggle={setLive} />
 */
import { type Node, type NodeProps, type NodeTypes, Position, useNodesStore, useReactFlow } from "@xyflow/react";
import * as React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/registry/base/ui/dropdown-menu";
import { Switch } from "@/registry/base/ui/switch";
import { Zap } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { FlowEditor, FlowEditorCanvas, FlowEditorToolbar } from "@/registry/flow/ui/flow/editor/flow-editor";
import { FlowInspector } from "@/registry/flow/ui/flow/editor/flow-inspector";
import { FlowRunPanel } from "@/registry/flow/ui/flow/editor/flow-run-panel";
import type { FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { useFlowLayout } from "@/registry/flow/ui/flow/flow-layout";
import { FlowPlaceholderNode } from "@/registry/flow/ui/flow/flow-nodes";
import { FLOW_KIND_NODE_TYPES } from "@/registry/flow/ui/flow/kinds/flow-kind-node";
import {
  createFlowKindNode,
  FLOW_KINDS,
  type FlowKindNodeType,
  flowId,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";

// ── Data ────────────────────────────────────────────────────────────────────

const STEP_KINDS = ["http", "code", "condition", "delay", "approval", "database", "agent", "subflow"];

const step = (id: string, type: string, data: FlowKindNodeType["data"] = {}): FlowKindNodeType => ({
  id,
  type,
  position: { x: 0, y: 0 },
  data,
});

const link = (source: string, target: string, sourceHandle?: string): FlowEdgeType => ({
  id: `${source}-${sourceHandle ?? "out"}-${target}`,
  source,
  target,
  sourceHandle,
  type: "flow",
  data: { path: "smoothstep" },
});

const STEPS: Node[] = [
  step("order", "trigger", {
    label: "New shop order",
    params: { source: "webhook", method: "POST", path: "/shop/orders" },
  }),
  step("format", "code", {
    label: "Format the order",
    params: { language: "javascript", code: "return { total: order.total_price, email: order.customer.email };" },
  }),
  step("big", "condition", { label: "Total over $200?", params: { expression: "{{ $json.total }} > 200" } }),
  step("wait", "delay", { label: "Let it arrive", params: { amount: 3, unit: "days" } }),
  step("slack", "http", {
    label: "Post to #sales",
    params: { method: "POST", url: "https://hooks.slack.com/services/T0/B0", auth: "none" },
  }),
  step("review", "http", {
    label: "Ask for a review",
    params: { method: "POST", url: "https://api.mailer.dev/send", auth: "bearer" },
  }),
];

const LINKS: FlowEdgeType[] = [
  link("order", "format"),
  link("format", "big"),
  link("big", "wait", "false"),
  link("big", "slack", "true"),
  link("wait", "review"),
];

/** A "+" after each step nothing follows. */
function withAddSlots(nodes: Node[], edges: FlowEdgeType[]) {
  const ends = nodes.filter((n) => !edges.some((e) => e.source === n.id));
  return {
    nodes: [
      ...nodes,
      ...ends.map(
        (n): Node => ({ id: `add-${n.id}`, type: "add", position: { x: 0, y: 0 }, selectable: false, data: {} }),
      ),
    ],
    edges: [
      ...edges,
      ...ends.map(
        (n): FlowEdgeType => ({
          id: `slot-${n.id}`,
          source: n.id,
          target: `add-${n.id}`,
          type: "flow",
          data: { path: "smoothstep", dash: "dashed", status: "muted" },
        }),
      ),
    ],
  };
}

// ── Nodes ───────────────────────────────────────────────────────────────────

/** The "+" slot: pick a step, it takes the slot's place and the slot moves after it. */
function AddStep({ id, positionAbsoluteX, positionAbsoluteY }: NodeProps) {
  const { getEdges, setNodes, setEdges } = useReactFlow();
  const add = (kind: string) => {
    const into = getEdges().find((e) => e.target === id);
    if (!into) return;
    const node = { ...createFlowKindNode(kind, { x: positionAbsoluteX, y: positionAbsoluteY }), selected: true };
    setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), node]);
    setEdges((es) => [
      ...es.map((e) =>
        e.id === into.id ? { ...e, id: flowId("link"), target: node.id, data: { path: "smoothstep" as const } } : e,
      ),
      { ...into, id: flowId("slot"), source: node.id, sourceHandle: null },
    ]);
  };
  return (
    <DropdownMenu>
      {/* The menu's trigger is the visible "+" itself (FlowPlaceholderNode hands its props and ref to its button). */}
      <DropdownMenuTrigger asChild>
        <FlowPlaceholderNode label="Add a step" variant="circle" size="sm" targetPosition={Position.Top} />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="center" className="w-52">
        <DropdownMenuLabel>Add a step</DropdownMenuLabel>
        {STEP_KINDS.map((kind) => {
          const spec = FLOW_KINDS[kind];
          if (!spec) return null;
          return (
            <DropdownMenuItem key={kind} onSelect={() => add(kind)}>
              <spec.icon />
              {spec.label}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

const NODE_TYPES: NodeTypes = { ...FLOW_KIND_NODE_TYPES, add: AddStep };

/** A column taller than the canvas opens on its first steps, big enough to read, and scrolls down from there. */
const FIT = { padding: { top: "76px", bottom: "76px", x: "32px" }, minZoom: 0.8, maxZoom: 1 } as const;

/** Re-lays the column out whenever a step comes or goes. */
function Column() {
  useFlowLayout({ engine: "dagre", direction: "TB", spacing: 48, rankSpacing: 44, fitView: FIT });
  return null;
}

/** The settings of what is selected; nothing selected, the canvas has the room. */
function Inspector() {
  const selected = useNodesStore((s) => s.nodes.some((node) => node.selected));
  return selected ? <FlowInspector /> : null;
}

// ── Block ───────────────────────────────────────────────────────────────────

export interface FlowAutomationBuilderProps {
  name?: string;
  steps?: Node[];
  links?: FlowEdgeType[];
  /** Starts on. */
  defaultLive?: boolean;
  onToggle?: (live: boolean) => void;
  className?: string;
}

export function FlowAutomationBuilder({
  name = "Thank big customers",
  steps = STEPS,
  links = LINKS,
  defaultLive = true,
  onToggle,
  className,
}: FlowAutomationBuilderProps) {
  const graph = React.useMemo(() => withAddSlots(steps, links), [steps, links]);
  const [live, setLive] = React.useState(defaultLive);
  return (
    <FlowEditor
      direction="TB"
      className={cn(
        "h-[clamp(30rem,calc(100dvh-6rem),46rem)] flex-col rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <header className="flex items-center gap-3 border-b border-line bg-surface-base surface-base px-4 py-2.5">
        <span
          aria-hidden
          className="grid size-8 place-items-center rounded-(--button-radius) bg-warning/15 text-warning [&_svg]:size-4"
        >
          <Zap />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="type-display truncate text-base">{name}</h2>
          <p className="truncate text-xs text-muted-foreground">
            {live ? "Runs on every new order" : "Paused: nothing runs"}
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {live ? "On" : "Off"}
          <Switch
            checked={live}
            onCheckedChange={(on) => {
              setLive(on);
              onToggle?.(on);
            }}
            aria-label="Automation on"
          />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <FlowEditorCanvas
          defaultNodes={graph.nodes}
          defaultEdges={graph.edges}
          nodeTypes={NODE_TYPES}
          background="dots"
          fitView
          fitViewOptions={FIT}
        >
          <Column />
          <FlowEditorToolbar />
          <FlowRunPanel position="bottom-right" />
        </FlowEditorCanvas>
        <Inspector />
      </div>
    </FlowEditor>
  );
}
