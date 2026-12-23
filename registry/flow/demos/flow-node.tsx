"use client";

import "@/registry/flow/ui/flow/flow.css";

import {
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/registry/base/ui/toggle-group";
import {
  Bell,
  Bot,
  Check,
  Clock,
  Copy,
  Database,
  Ellipsis,
  Filter,
  Flag,
  Globe,
  Layers,
  Mail,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Webhook,
  Zap,
} from "@/registry/core/lib/icons";
import { Flow, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeAction,
  FlowNodeBadge,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeSize,
  type FlowNodeStatus,
  FlowNodeTitle,
  FlowNodeToolbar,
  type FlowNodeVariant,
} from "@/registry/flow/ui/flow/flow-node";

export const layout = "padded";

type IconTone = NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;
type IconComponent = React.ComponentType<React.SVGProps<SVGSVGElement>>;
type FlowEdgeItem = Edge<FlowEdgeData, "flow">;

const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

/* ── default: an interactive pipeline ───────────────────────────────────── */

type IconKey = "webhook" | "sparkles" | "filter" | "database" | "bell";

type PipelineNodeData = {
  title: string;
  description: string;
  detail: string;
  meta: string;
  badge: string;
  icon: IconKey;
  tone: IconTone;
  status: FlowNodeStatus;
  index: number;
  hasInput?: boolean;
  hasOutput?: boolean;
  onRun?: (id: string) => void;
  onDuplicate?: (id: string) => void;
  onReset?: (id: string) => void;
};

type PipelineNodeType = Node<PipelineNodeData, "pipeline">;

const ICONS: Record<IconKey, IconComponent> = {
  webhook: Webhook,
  sparkles: Sparkles,
  filter: Filter,
  database: Database,
  bell: Bell,
};

const STATUSES: { value: FlowNodeStatus; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "pending", label: "Pending" },
  { value: "running", label: "Running" },
  { value: "success", label: "Success" },
  { value: "warning", label: "Warning" },
  { value: "error", label: "Error" },
  { value: "disabled", label: "Disabled" },
];

const STATUS_BADGE: Record<FlowNodeStatus, { label: string; tone: IconTone }> = {
  idle: { label: "Idle", tone: "muted" },
  pending: { label: "Queued", tone: "warning" },
  running: { label: "Running", tone: "primary" },
  success: { label: "Done", tone: "success" },
  warning: { label: "Slow", tone: "warning" },
  error: { label: "Failed", tone: "destructive" },
  disabled: { label: "Off", tone: "muted" },
};

function PipelineNode({ id, data }: NodeProps<PipelineNodeType>) {
  const Icon = ICONS[data.icon];
  const pill = STATUS_BADGE[data.status];

  return (
    <>
      <FlowNodeToolbar>
        <Button variant="ghost" size="xs" onClick={() => data.onRun?.(id)} disabled={data.status === "running"}>
          <Play />
          Run
        </Button>
        <Button variant="ghost" size="xs" onClick={() => data.onDuplicate?.(id)}>
          <Copy />
          Duplicate
        </Button>
        <Button variant="ghost" size="xs" onClick={() => data.onReset?.(id)}>
          <RotateCcw />
          Reset
        </Button>
      </FlowNodeToolbar>

      <FlowNode status={data.status} index={data.index} className="w-60">
        {data.hasInput ? <FlowHandle type="target" position={Position.Left} /> : null}
        <FlowNodeHeader>
          <FlowNodeIcon tone={data.tone}>
            <Icon />
          </FlowNodeIcon>
          <div className="min-w-0 flex-1">
            <FlowNodeTitle>{data.title}</FlowNodeTitle>
            <FlowNodeDescription>{data.description}</FlowNodeDescription>
          </div>
          <FlowNodeBadge tone={pill.tone}>{pill.label}</FlowNodeBadge>
        </FlowNodeHeader>
        <FlowNodeContent>
          <p className="text-xs leading-relaxed text-muted-foreground">{data.detail}</p>
        </FlowNodeContent>
        <FlowNodeFooter className="justify-between font-mono text-2xs">
          <span>{data.badge}</span>
          <span>{data.meta}</span>
        </FlowNodeFooter>
        {data.hasOutput ? <FlowHandle type="source" position={Position.Right} /> : null}
      </FlowNode>
    </>
  );
}

const PIPELINE_TYPES: NodeTypes = { pipeline: PipelineNode };

const FEATURED_ID = "enricher";

const INITIAL_NODES: PipelineNodeType[] = [
  {
    id: "trigger",
    type: "pipeline",
    position: { x: 20, y: 120 },
    data: {
      title: "Webhook Trigger",
      description: "POST /events/signup",
      detail: "Validates HMAC signature and parses JSON body.",
      badge: "200 OK",
      meta: "14 ms",
      icon: "webhook",
      tone: "success",
      status: "success",
      index: 0,
      hasOutput: true,
    },
  },
  {
    id: FEATURED_ID,
    type: "pipeline",
    selected: true,
    position: { x: 320, y: 110 },
    data: {
      title: "AI Enricher",
      description: "Classify & score lead",
      detail: "Select this node or switch status above to inspect every state.",
      badge: "featured",
      meta: "420 tok",
      icon: "sparkles",
      tone: "primary",
      status: "running",
      index: 1,
      hasInput: true,
      hasOutput: true,
    },
  },
  {
    id: "filter",
    type: "pipeline",
    position: { x: 630, y: 0 },
    data: {
      title: "Segment Router",
      description: "score >= 0.8",
      detail: "Awaiting payload before evaluating branch predicates.",
      badge: "3 rules",
      meta: "idle",
      icon: "filter",
      tone: "info",
      status: "idle",
      index: 2,
      hasInput: true,
    },
  },
  {
    id: "warehouse",
    type: "pipeline",
    position: { x: 630, y: 168 },
    data: {
      title: "Warehouse Sync",
      description: "analytics.leads",
      detail: "Batches enriched records into the next write window.",
      badge: "batch #42",
      meta: "queued",
      icon: "database",
      tone: "warning",
      status: "pending",
      index: 3,
      hasInput: true,
    },
  },
  {
    id: "alerts",
    type: "pipeline",
    position: { x: 630, y: 336 },
    data: {
      title: "Pager Alert",
      description: "Fallback webhook",
      detail: "Upstream rate limit exceeded during retry attempt 3.",
      badge: "HTTP 429",
      meta: "retry 3/3",
      icon: "bell",
      tone: "destructive",
      status: "error",
      index: 4,
      hasInput: true,
    },
  },
];

const INITIAL_EDGES: FlowEdgeItem[] = [
  { id: "e-trigger-enricher", source: "trigger", target: FEATURED_ID, type: "flow", data: { status: "success" } },
  {
    id: "e-enricher-filter",
    source: FEATURED_ID,
    target: "filter",
    type: "flow",
    data: { status: "active", pulse: true },
  },
  { id: "e-enricher-warehouse", source: FEATURED_ID, target: "warehouse", type: "flow", data: { status: "idle" } },
  { id: "e-enricher-alerts", source: FEATURED_ID, target: "alerts", type: "flow", data: { status: "error" } },
];

const EDGE_STATUS: Partial<Record<FlowNodeStatus, FlowEdgeData["status"]>> = {
  running: "active",
  success: "success",
  warning: "warning",
  error: "error",
  disabled: "muted",
};

export default function FlowNodeDemo() {
  const [featuredStatus, setFeaturedStatus] = useState<FlowNodeStatus>("running");
  const [nodes, setNodes, onNodesChange] = useNodesState<PipelineNodeType>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeItem>(INITIAL_EDGES);
  const timersRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const copyCountRef = useRef(0);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const timer of timers) clearTimeout(timer);
      timers.clear();
    };
  }, []);

  const setNodeStatus = useCallback(
    (nodeId: string, status: FlowNodeStatus) => {
      if (nodeId === FEATURED_ID) setFeaturedStatus(status);
      setNodes((current) =>
        current.map((node) => (node.id === nodeId ? { ...node, data: { ...node.data, status } } : node)),
      );
      if (nodeId === FEATURED_ID) {
        setEdges((current) =>
          current.map((edge) =>
            edge.id === "e-enricher-filter"
              ? {
                  ...edge,
                  data: { ...edge.data, status: EDGE_STATUS[status] ?? "idle", pulse: status === "running" },
                }
              : edge,
          ),
        );
      }
    },
    [setEdges, setNodes],
  );

  const handleRun = useCallback(
    (nodeId: string) => {
      setNodeStatus(nodeId, "running");
      const timer = setTimeout(() => {
        timersRef.current.delete(timer);
        setNodeStatus(nodeId, "success");
      }, 1400);
      timersRef.current.add(timer);
    },
    [setNodeStatus],
  );

  const handleDuplicate = useCallback(
    (nodeId: string) => {
      copyCountRef.current += 1;
      const suffix = copyCountRef.current;
      setNodes((current) => {
        const source = current.find((n) => n.id === nodeId);
        if (!source) return current;
        const clone: PipelineNodeType = {
          ...source,
          id: `${source.id}-copy-${suffix}`,
          selected: false,
          position: { x: source.position.x + 32, y: source.position.y + 32 },
          data: { ...source.data, title: `${source.data.title} (${suffix})`, status: "idle", index: 0 },
        };
        return [...current, clone];
      });
    },
    [setNodes],
  );

  const interactiveNodes = nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      onRun: handleRun,
      onDuplicate: handleDuplicate,
      onReset: (id: string) => setNodeStatus(id, "idle"),
    },
  }));

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        id="flow-node-pipeline"
        nodes={interactiveNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={PIPELINE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        controls
      >
        <FlowPanel position="top-left" className="flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 p-1.5">
          <span className="px-1.5 text-xs font-medium text-muted-foreground">AI Enricher</span>
          <ToggleGroup
            type="single"
            size="sm"
            aria-label="Status of AI Enricher"
            value={featuredStatus}
            onValueChange={(next) => next && setNodeStatus(FEATURED_ID, next as FlowNodeStatus)}
            className="max-w-full overflow-x-auto [scrollbar-width:none]"
          >
            {STATUSES.map((item) => (
              <ToggleGroupItem key={item.value} value={item.value} className="px-2 text-xs">
                {item.label}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </FlowPanel>
      </Flow>
    </div>
  );
}

/* ── shapes: a flowchart with every variant ─────────────────────────────── */

type ShapeData = {
  variant: FlowNodeVariant;
  size?: FlowNodeSize;
  title: string;
  description?: string;
  icon?: IconComponent;
  tone?: IconTone;
  /** Sides with a target, then sides with a source. */
  in?: Position[];
  out?: { side: Position; id?: string }[];
  index: number;
};

type ShapeNode = Node<ShapeData, "shape">;

function ShapeNodeView({ data }: NodeProps<ShapeNode>) {
  const Icon = data.icon;
  return (
    <FlowNode
      variant={data.variant}
      size={data.size}
      index={data.index}
      className={data.variant === "note" ? "w-52" : undefined}
    >
      {data.in?.map((side) => (
        <FlowHandle key={`in-${side}`} type="target" position={side} />
      ))}
      <FlowNodeHeader>
        {Icon ? (
          <FlowNodeIcon tone={data.tone ?? "primary"}>
            <Icon />
          </FlowNodeIcon>
        ) : null}
        <div className="min-w-0">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          {data.description ? <FlowNodeDescription>{data.description}</FlowNodeDescription> : null}
        </div>
      </FlowNodeHeader>
      {data.out?.map((port) => (
        <FlowHandle key={`out-${port.side}`} id={port.id} type="source" position={port.side} />
      ))}
    </FlowNode>
  );
}

const SHAPE_TYPES: NodeTypes = { shape: ShapeNodeView };

const SHAPE_NODES: ShapeNode[] = [
  {
    id: "start",
    type: "shape",
    position: { x: 160, y: 0 },
    data: { variant: "start", title: "Order placed", icon: Play, out: [{ side: Position.Bottom }], index: 0 },
  },
  {
    id: "fetch",
    type: "shape",
    position: { x: 112, y: 90 },
    data: {
      variant: "card",
      title: "Fetch order",
      description: "orders.get(id)",
      icon: Database,
      tone: "info",
      in: [Position.Top],
      out: [{ side: Position.Bottom }],
      index: 1,
    },
  },
  {
    id: "stock",
    type: "shape",
    position: { x: 152, y: 200 },
    data: {
      variant: "diamond",
      title: "In stock?",
      in: [Position.Top],
      out: [
        { side: Position.Bottom, id: "yes" },
        { side: Position.Right, id: "no" },
      ],
      index: 2,
    },
  },
  {
    id: "retry",
    type: "shape",
    position: { x: 420, y: 216 },
    data: {
      variant: "circle",
      title: "Restock",
      icon: RefreshCw,
      tone: "warning",
      in: [Position.Left],
      out: [{ side: Position.Top }],
      index: 3,
    },
  },
  {
    id: "reserve",
    type: "shape",
    position: { x: 136, y: 410 },
    data: {
      variant: "compact",
      title: "Reserve items",
      icon: Layers,
      tone: "success",
      in: [Position.Top],
      out: [{ side: Position.Bottom }],
      index: 4,
    },
  },
  {
    id: "notify",
    type: "shape",
    position: { x: 150, y: 500 },
    data: {
      variant: "pill",
      title: "Email buyer",
      icon: Mail,
      in: [Position.Top],
      out: [{ side: Position.Bottom }],
      index: 5,
    },
  },
  {
    id: "end",
    type: "shape",
    position: { x: 172, y: 580 },
    data: { variant: "end", title: "Done", icon: Flag, in: [Position.Top], index: 6 },
  },
  {
    id: "note",
    type: "shape",
    position: { x: 400, y: 420 },
    data: {
      variant: "note",
      title: "Restock loops back to the fetch once the supplier confirms.",
      index: 7,
    },
  },
];

const step = (id: string, source: string, target: string, data: FlowEdgeData = {}, sourceHandle?: string) => ({
  id,
  source,
  target,
  sourceHandle,
  type: "flow" as const,
  data: { path: "smoothstep" as const, markerEnd: "arrow" as const, ...data },
});

const SHAPE_EDGES: FlowEdgeItem[] = [
  step("s1", "start", "fetch"),
  step("s2", "fetch", "stock"),
  step("s3", "stock", "reserve", { label: "yes", status: "success" }, "yes"),
  step("s4", "stock", "retry", { label: "no", status: "warning" }, "no"),
  step("s5", "retry", "fetch", { dash: "dashed" }),
  step("s6", "reserve", "notify"),
  step("s7", "notify", "end"),
];

function ShapesVariant() {
  return (
    <div className="h-[520px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<ShapeNode, FlowEdgeItem>
        id="flow-node-shapes"
        defaultNodes={SHAPE_NODES}
        defaultEdges={SHAPE_EDGES}
        nodeTypes={SHAPE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "24px" }}
      />
    </div>
  );
}

/* ── sizes ──────────────────────────────────────────────────────────────── */

const SIZES: readonly FlowNodeSize[] = ["sm", "md", "lg"];

const SIZE_NODES: ShapeNode[] = SIZES.flatMap((size, i) => [
  {
    id: `card-${size}`,
    type: "shape",
    position: { x: i * 290, y: 0 },
    data: {
      variant: "card",
      size,
      title: `size="${size}"`,
      description: "Card",
      icon: Bot,
      in: [Position.Left],
      out: [{ side: Position.Right }],
      index: i,
    },
  },
  {
    id: `circle-${size}`,
    type: "shape",
    position: { x: i * 290 + 40, y: 130 },
    data: { variant: "circle", size, title: size, icon: Zap, tone: "info", in: [Position.Left], index: i + 3 },
  },
  {
    id: `pill-${size}`,
    type: "shape",
    position: { x: i * 290, y: 300 },
    data: { variant: "pill", size, title: `Pill ${size}`, icon: Clock, tone: "muted", index: i + 6 },
  },
]);

function SizesVariant() {
  return (
    <div className="h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<ShapeNode, FlowEdgeItem>
        id="flow-node-sizes"
        defaultNodes={SIZE_NODES}
        defaultEdges={[]}
        nodeTypes={SHAPE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "24px" }}
      />
    </div>
  );
}

/* ── statuses ───────────────────────────────────────────────────────────── */

type StatusNode = Node<{ status: FlowNodeStatus; index: number }, "status">;

function StatusNodeView({ data }: NodeProps<StatusNode>) {
  const pill = STATUS_BADGE[data.status];
  return (
    <FlowNode status={data.status} index={data.index} className="w-52">
      <FlowHandle type="target" position={Position.Left} />
      <FlowNodeHeader>
        <FlowNodeIcon tone={pill.tone}>
          <Sparkles />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle className="font-mono">{data.status}</FlowNodeTitle>
          <FlowNodeDescription>{pill.label}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowHandle type="source" position={Position.Right} />
    </FlowNode>
  );
}

const STATUS_TYPES: NodeTypes = { status: StatusNodeView };

const STATUS_NODES: StatusNode[] = STATUSES.map(({ value }, i) => ({
  id: `st-${value}`,
  type: "status",
  selected: value === "idle",
  position: { x: (i % 2) * 250, y: Math.floor(i / 2) * 90 },
  data: { status: value, index: i },
}));

function StatusesVariant() {
  return (
    <div className="h-[400px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<StatusNode, FlowEdgeItem>
        id="flow-node-statuses"
        defaultNodes={STATUS_NODES}
        defaultEdges={[]}
        nodeTypes={STATUS_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "32px" }}
      >
        <FlowPanel position="top-left" variant="plain" className="text-xs text-muted-foreground">
          <code className="font-mono">idle</code> is selected · Tab to a node for the focus ring.
        </FlowPanel>
      </Flow>
    </div>
  );
}

/* ── slots ──────────────────────────────────────────────────────────────── */

type SlotsNode = Node<Record<string, never>, "slots">;

function SlotsNodeView() {
  return (
    <>
      <FlowNodeToolbar>
        <Button variant="ghost" size="xs">
          <Play />
          Test
        </Button>
        <Button variant="ghost" size="xs">
          <Copy />
          Copy
        </Button>
      </FlowNodeToolbar>
      <FlowNode status="success" className="w-72">
        <FlowHandle type="target" position={Position.Left} />
        <FlowNodeHeader>
          <FlowNodeIcon tone="info">
            <Globe />
          </FlowNodeIcon>
          <div className="min-w-0 flex-1">
            <FlowNodeTitle>HTTP request</FlowNodeTitle>
            <FlowNodeDescription>api.example.com</FlowNodeDescription>
          </div>
          <FlowNodeBadge tone="info">GET</FlowNodeBadge>
          <FlowNodeAction>
            <Button variant="ghost" size="icon-xs" aria-label="More actions">
              <Ellipsis />
            </Button>
          </FlowNodeAction>
        </FlowNodeHeader>
        <FlowNodeContent className="gap-1.5 text-xs">
          {[
            ["url", "/v1/orders/{id}"],
            ["timeout", "10 s"],
            ["retries", "3"],
          ].map(([key, value]) => (
            <div key={key} className="flex justify-between gap-4">
              <span className="text-muted-foreground">{key}</span>
              <span className="truncate font-mono">{value}</span>
            </div>
          ))}
        </FlowNodeContent>
        <FlowNodeFooter className="justify-between">
          <div className="flex gap-1">
            <FlowNodeBadge tone="success">
              <Check />
              200
            </FlowNodeBadge>
            <FlowNodeBadge>json</FlowNodeBadge>
          </div>
          <span className="font-mono text-2xs">84 ms</span>
        </FlowNodeFooter>
        <FlowHandle type="source" position={Position.Right} />
      </FlowNode>
    </>
  );
}

const SLOTS_TYPES: NodeTypes = { slots: SlotsNodeView };

function SlotsVariant() {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<SlotsNode, FlowEdgeItem>
        id="flow-node-slots"
        defaultNodes={[{ id: "slots", type: "slots", position: { x: 0, y: 0 }, data: {}, selected: true }]}
        defaultEdges={[]}
        nodeTypes={SLOTS_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "72px", maxZoom: 1.1 }}
      />
    </div>
  );
}

/* ── icon tones, outside a canvas ───────────────────────────────────────── */

const ICON_TONES: { tone: IconTone; title: string; icon: IconComponent }[] = [
  { tone: "primary", title: "Agent", icon: Bot },
  { tone: "muted", title: "Cache", icon: Layers },
  { tone: "success", title: "Verified", icon: Check },
  { tone: "warning", title: "Trigger", icon: Zap },
  { tone: "info", title: "HTTP", icon: Globe },
  { tone: "destructive", title: "Guard", icon: ShieldAlert },
];

function IconTones() {
  return (
    <div className="grid gap-3 rounded-(--card-radius) border bg-surface-sunken p-4 sm:grid-cols-2 lg:grid-cols-3">
      {ICON_TONES.map((item, idx) => (
        <FlowNode key={item.tone} index={idx} className="min-w-0">
          <FlowNodeHeader>
            <FlowNodeIcon tone={item.tone}>
              <item.icon />
            </FlowNodeIcon>
            <div className="min-w-0 flex-1">
              <FlowNodeTitle>{item.title}</FlowNodeTitle>
              <FlowNodeDescription className="font-mono">tone="{item.tone}"</FlowNodeDescription>
            </div>
          </FlowNodeHeader>
        </FlowNode>
      ))}
    </div>
  );
}

export const variants = {
  "Shapes (flowchart)": ShapesVariant,
  Sizes: SizesVariant,
  Statuses: StatusesVariant,
  Slots: SlotsVariant,
  "Icon tones": IconTones,
};

export const props = [
  {
    name: "variant",
    type: '"card" | "compact" | "pill" | "circle" | "diamond" | "note" | "start" | "end"',
    default: '"card"',
    description:
      "FlowNode: the shape. Diamond is a decision (handles land on its vertices), note a sticky note, start/end the terminals.",
  },
  {
    name: "size",
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "FlowNode: density, type size, icon size and the extent of circles and diamonds.",
  },
  {
    name: "status",
    type: '"idle" | "pending" | "running" | "success" | "warning" | "error" | "disabled"',
    default: '"idle"',
    description: "FlowNode: running comet, success/warning flash, error shake, pending dashed border, disabled fade.",
  },
  {
    name: "statusBadge",
    type: "boolean",
    default: "true",
    description: "FlowNode: show the corner badge for running, success, warning, error and disabled.",
  },
  {
    name: "index",
    type: "number",
    default: "0",
    description: "FlowNode: position in the entrance stagger sequence.",
  },
  {
    name: "tone",
    type: '"primary" | "muted" | "success" | "warning" | "info" | "destructive"',
    default: '"primary" (icon) / "muted" (badge)',
    description: "FlowNodeIcon, FlowNodeBadge: semantic tint.",
  },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "FlowNodeIcon, FlowNodeTitle, FlowNodeDescription, FlowNodeBadge: render as the child element.",
  },
  {
    name: "position / offset",
    type: "Position / number",
    default: "Position.Top / 10",
    description: "FlowNodeToolbar: placement of the floating action bar shown when the node is selected.",
  },
];
