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

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import {
  Bell,
  Bot,
  Check,
  Copy,
  Database,
  Filter,
  Globe,
  Layers,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Webhook,
  Zap,
} from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeAction,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeStatus,
  FlowNodeTitle,
  FlowNodeToolbar,
} from "@/registry/flow/ui/flow/flow-node";

type IconTone = NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;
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
type PipelineEdgeType = Edge<FlowEdgeData, "flow">;

const ICONS: Record<IconKey, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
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
  { value: "error", label: "Error" },
];

const STATUS_BADGE: Record<FlowNodeStatus, { label: string; className: string }> = {
  idle: { label: "Idle", className: "bg-muted text-muted-foreground" },
  pending: { label: "Queued", className: "bg-warning/15 text-warning-ink" },
  running: { label: "Running", className: "bg-primary/15 text-primary" },
  success: { label: "Done", className: "bg-success/15 text-success" },
  error: { label: "Failed", className: "bg-destructive/15 text-destructive" },
};

function PipelineNode({ id, data }: NodeProps<PipelineNodeType>) {
  const Icon = ICONS[data.icon];
  const statusPill = STATUS_BADGE[data.status];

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

      <FlowNode status={data.status} index={data.index} className="w-56">
        {data.hasInput ? <FlowHandle type="target" position={Position.Left} /> : null}
        <FlowNodeHeader>
          <FlowNodeIcon tone={data.tone}>
            <Icon />
          </FlowNodeIcon>
          <div className="min-w-0 flex-1">
            <FlowNodeTitle>{data.title}</FlowNodeTitle>
            <FlowNodeDescription>{data.description}</FlowNodeDescription>
          </div>
          <FlowNodeAction>
            <Badge
              variant="outline"
              className={cn("border-transparent font-mono text-[0.625rem]", statusPill.className)}
            >
              {statusPill.label}
            </Badge>
          </FlowNodeAction>
        </FlowNodeHeader>
        <FlowNodeContent>
          <p className="text-xs leading-relaxed text-muted-foreground">{data.detail}</p>
        </FlowNodeContent>
        <FlowNodeFooter className="justify-between font-mono text-[0.6875rem]">
          <span>{data.badge}</span>
          <span>{data.meta}</span>
        </FlowNodeFooter>
        {data.hasOutput ? <FlowHandle type="source" position={Position.Right} /> : null}
      </FlowNode>
    </>
  );
}

const NODE_TYPES: NodeTypes = { pipeline: PipelineNode };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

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
    position: { x: 300, y: 110 },
    data: {
      title: "AI Enricher",
      description: "Classify & score lead",
      detail: "Select this node or switch status above to inspect every ring state.",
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
    position: { x: 590, y: 16 },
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
    position: { x: 590, y: 168 },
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
    position: { x: 590, y: 320 },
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

const INITIAL_EDGES: PipelineEdgeType[] = [
  {
    id: "e-trigger-enricher",
    source: "trigger",
    target: FEATURED_ID,
    type: "flow",
    data: { status: "success" },
  },
  {
    id: "e-enricher-filter",
    source: FEATURED_ID,
    target: "filter",
    type: "flow",
    data: { status: "active", pulse: true },
  },
  {
    id: "e-enricher-warehouse",
    source: FEATURED_ID,
    target: "warehouse",
    type: "flow",
    data: { status: "idle" },
  },
  {
    id: "e-enricher-alerts",
    source: FEATURED_ID,
    target: "alerts",
    type: "flow",
    data: { status: "error" },
  },
];

export default function FlowNodeDemo() {
  const [featuredStatus, setFeaturedStatus] = useState<FlowNodeStatus>("running");
  const [nodes, setNodes, onNodesChange] = useNodesState<PipelineNodeType>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<PipelineEdgeType>(INITIAL_EDGES);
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
          current.map((edge) => {
            if (edge.id !== "e-enricher-filter") return edge;
            const edgeStatus =
              status === "running"
                ? "active"
                : status === "success"
                  ? "success"
                  : status === "error"
                    ? "error"
                    : "idle";
            return {
              ...edge,
              data: { ...edge.data, status: edgeStatus, pulse: status === "running" },
            };
          }),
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
          data: {
            ...source.data,
            title: `${source.data.title} (${suffix})`,
            status: "idle",
            index: 0,
          },
        };
        return [...current, clone];
      });
    },
    [setNodes],
  );

  const handleReset = useCallback(
    (nodeId: string) => {
      setNodeStatus(nodeId, "idle");
    },
    [setNodeStatus],
  );

  const interactiveNodes = nodes.map((node) => ({
    ...node,
    data: {
      ...node.data,
      onRun: handleRun,
      onDuplicate: handleDuplicate,
      onReset: handleReset,
    },
  }));

  return (
    <div className="h-[460px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        nodes={interactiveNodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        controls
      >
        <FlowPanel position="top-left" className="flex flex-wrap items-center gap-1 p-1.5">
          <span className="px-1.5 text-xs font-medium text-muted-foreground">AI Enricher</span>
          {STATUSES.map((item) => (
            <Button
              key={item.value}
              size="xs"
              variant={featuredStatus === item.value ? "default" : "ghost"}
              onClick={() => setNodeStatus(FEATURED_ID, item.value)}
            >
              {item.label}
            </Button>
          ))}
        </FlowPanel>
      </Flow>
    </div>
  );
}

export const layout = "padded";

const ICON_TONES: {
  tone: IconTone;
  title: string;
  description: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}[] = [
  { tone: "primary", title: "Agent", description: 'tone="primary"', icon: Bot },
  { tone: "muted", title: "Cache", description: 'tone="muted"', icon: Layers },
  { tone: "success", title: "Verified", description: 'tone="success"', icon: Check },
  { tone: "warning", title: "Trigger", description: 'tone="warning"', icon: Zap },
  { tone: "info", title: "HTTP", description: 'tone="info"', icon: Globe },
  { tone: "destructive", title: "Guard", description: 'tone="destructive"', icon: ShieldAlert },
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
              <FlowNodeDescription className="font-mono">{item.description}</FlowNodeDescription>
            </div>
          </FlowNodeHeader>
        </FlowNode>
      ))}
    </div>
  );
}

export const variants = {
  "Icon tones": IconTones,
};

export const props = [
  {
    name: "status",
    type: '"idle" | "pending" | "running" | "success" | "error"',
    default: '"idle"',
    description: "FlowNode: drives the running comet ring, success flash, error shake and corner badge.",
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
    default: '"primary"',
    description: "FlowNodeIcon: semantic surface and foreground tint for the node glyph.",
  },
  {
    name: "position / offset",
    type: "Position / number",
    default: "Position.Top / 10",
    description: "FlowNodeToolbar: placement of the floating action bar shown when the node is selected.",
  },
];
