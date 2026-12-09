import "@/registry/flow/ui/flow/flow.css";

import {
  addEdge,
  type Connection,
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
import {
  Cpu,
  Database,
  GitBranch,
  Globe,
  Layers,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Webhook,
} from "@/registry/core/lib/icons";
import {
  Flow,
  type FlowBackground,
  FlowControls,
  FlowMiniMap,
  FlowPanel,
  FlowZoomSlider,
} from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeStatus, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

export const layout = "padded";

type NodeTone = "primary" | "muted" | "success" | "warning" | "info" | "destructive";
type IconKey = "webhook" | "router" | "llm" | "vector" | "dispatch" | "ingest" | "transform" | "publish";

type PipelineNodeData = {
  title: string;
  description: string;
  metric: string;
  icon: IconKey;
  tone: NodeTone;
  status: FlowNodeStatus;
  index: number;
  hasTarget?: boolean;
  hasSource?: boolean;
};

type PipelineNode = Node<PipelineNodeData, "pipeline">;

const ICONS = {
  webhook: Webhook,
  router: GitBranch,
  llm: Sparkles,
  vector: Database,
  dispatch: Send,
  ingest: Globe,
  transform: Cpu,
  publish: Layers,
} as const;

const STATUS_LABEL: Record<FlowNodeStatus, string> = {
  idle: "Ready",
  pending: "Queued",
  running: "Running…",
  success: "Done",
  error: "Failed",
};

function PipelineNodeCard({ data }: NodeProps<PipelineNode>) {
  const Icon = ICONS[data.icon];
  return (
    <FlowNode status={data.status} index={data.index} className="w-56">
      {data.hasTarget ? <FlowHandle type="target" position={Position.Left} /> : null}
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowNodeFooter className="justify-between font-mono text-[0.6875rem]">
        <span>{data.metric}</span>
        <span
          className={
            data.status === "running"
              ? "text-primary"
              : data.status === "success"
                ? "text-success"
                : data.status === "error"
                  ? "text-destructive"
                  : "text-muted-foreground"
          }
        >
          {STATUS_LABEL[data.status]}
        </span>
      </FlowNodeFooter>
      {data.hasSource ? <FlowHandle type="source" position={Position.Right} /> : null}
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { pipeline: PipelineNodeCard };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const INITIAL_NODES: PipelineNode[] = [
  {
    id: "webhook",
    type: "pipeline",
    position: { x: 20, y: 150 },
    data: {
      title: "Webhook Trigger",
      description: "POST /v1/events",
      metric: "14 ms",
      icon: "webhook",
      tone: "info",
      status: "idle",
      index: 0,
      hasSource: true,
    },
  },
  {
    id: "router",
    type: "pipeline",
    position: { x: 300, y: 150 },
    data: {
      title: "Prompt Router",
      description: "Intent classifier",
      metric: "99.2% conf",
      icon: "router",
      tone: "warning",
      status: "idle",
      index: 1,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "llm",
    type: "pipeline",
    position: { x: 600, y: 40 },
    data: {
      title: "LLM Agent",
      description: "sonnet-4 · temp 0.2",
      metric: "68 tok/s",
      icon: "llm",
      tone: "primary",
      status: "idle",
      index: 2,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "vector",
    type: "pipeline",
    position: { x: 600, y: 260 },
    data: {
      title: "Vector Lookup",
      description: "pgvector · top-6",
      metric: "6 chunks",
      icon: "vector",
      tone: "success",
      status: "idle",
      index: 3,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "dispatch",
    type: "pipeline",
    position: { x: 900, y: 150 },
    data: {
      title: "Dispatch Output",
      description: "Slack + webhook sink",
      metric: "200 OK",
      icon: "dispatch",
      tone: "muted",
      status: "idle",
      index: 4,
      hasTarget: true,
    },
  },
];

const INITIAL_EDGES: FlowEdgeType[] = [
  {
    id: "e-webhook-router",
    source: "webhook",
    target: "router",
    type: "flow",
    data: { label: "JSON", status: "idle", path: "bezier" },
  },
  {
    id: "e-router-llm",
    source: "router",
    target: "llm",
    type: "flow",
    data: { label: "prompt", status: "idle", path: "bezier" },
  },
  {
    id: "e-router-vector",
    source: "router",
    target: "vector",
    type: "flow",
    data: { label: "embed", status: "idle", path: "bezier" },
  },
  {
    id: "e-llm-dispatch",
    source: "llm",
    target: "dispatch",
    type: "flow",
    data: { label: "answer", status: "idle", path: "bezier" },
  },
  {
    id: "e-vector-dispatch",
    source: "vector",
    target: "dispatch",
    type: "flow",
    data: { label: "context", status: "idle", path: "bezier" },
  },
];

const BACKGROUNDS: readonly FlowBackground[] = ["dots", "lines", "cross"];

export default function FlowDemo() {
  const [nodes, setNodes, onNodesChange] = useNodesState<PipelineNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(INITIAL_EDGES);
  const [background, setBackground] = useState<FlowBackground>("dots");
  const [isRunning, setIsRunning] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) {
      clearTimeout(timer);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const setNodeStatuses = useCallback(
    (updates: Partial<Record<string, FlowNodeStatus>>) => {
      setNodes((current) =>
        current.map((node) => {
          const nextStatus = updates[node.id];
          return nextStatus ? { ...node, data: { ...node.data, status: nextStatus } } : node;
        }),
      );
    },
    [setNodes],
  );

  const setEdgeStates = useCallback(
    (updates: Partial<Record<string, { status: FlowEdgeStatus; pulse: boolean; current: boolean }>>) => {
      setEdges((current) =>
        current.map((edge) => {
          const next = updates[edge.id];
          return next ? { ...edge, data: { ...edge.data, ...next } } : edge;
        }),
      );
    },
    [setEdges],
  );

  const resetPipeline = useCallback(() => {
    clearTimers();
    setIsRunning(false);
    setNodes(INITIAL_NODES);
    setEdges(INITIAL_EDGES);
  }, [clearTimers, setEdges, setNodes]);

  const runPipeline = useCallback(() => {
    clearTimers();
    setIsRunning(true);

    setNodes((current) =>
      current.map((node) => ({
        ...node,
        data: { ...node.data, status: node.id === "webhook" ? "running" : "pending" },
      })),
    );
    setEdges((current) =>
      current.map((edge) => ({
        ...edge,
        data: { ...edge.data, status: "idle", pulse: false, current: false },
      })),
    );

    const schedule = (delayMs: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, delayMs));
    };

    const flowing = { status: "active", pulse: true, current: true } as const;
    const settled = { status: "success", pulse: false, current: false } as const;

    schedule(750, () => {
      setNodeStatuses({ webhook: "success", router: "running" });
      setEdgeStates({ "e-webhook-router": flowing });
    });

    schedule(1600, () => {
      setNodeStatuses({ router: "success", llm: "running", vector: "running" });
      setEdgeStates({
        "e-webhook-router": settled,
        "e-router-llm": flowing,
        "e-router-vector": flowing,
      });
    });

    schedule(2500, () => {
      setNodeStatuses({ vector: "success" });
      setEdgeStates({
        "e-router-vector": settled,
        "e-vector-dispatch": flowing,
      });
    });

    schedule(3150, () => {
      setNodeStatuses({ llm: "success", dispatch: "running" });
      setEdgeStates({
        "e-router-llm": settled,
        "e-llm-dispatch": flowing,
      });
    });

    schedule(4000, () => {
      setNodeStatuses({ dispatch: "success" });
      setEdgeStates({
        "e-llm-dispatch": settled,
        "e-vector-dispatch": settled,
      });
      setIsRunning(false);
    });
  }, [clearTimers, setEdgeStates, setEdges, setNodeStatuses, setNodes]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge<FlowEdgeType>(
          {
            ...connection,
            type: "flow",
            data: { status: "active", pulse: true, current: true, label: "linked", deletable: true },
          },
          eds,
        ),
      );
    },
    [setEdges],
  );

  return (
    <div className="h-[520px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-pipeline"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        background={background}
        fitView
      >
        <FlowPanel position="top-left" className="flex flex-wrap items-center gap-1 p-1.5">
          <Button size="sm" onClick={runPipeline} disabled={isRunning}>
            <Play />
            {isRunning ? "Running…" : "Run pipeline"}
          </Button>
          <Button size="sm" variant="ghost" onClick={resetPipeline}>
            <RotateCcw />
            Reset
          </Button>
          <span aria-hidden className="mx-0.5 h-5 w-px bg-border" />
          <div role="group" aria-label="Canvas grid pattern" className="flex items-center gap-0.5">
            {BACKGROUNDS.map((pattern) => (
              <Button
                key={pattern}
                size="xs"
                variant={background === pattern ? "secondary" : "ghost"}
                aria-pressed={background === pattern}
                onClick={() => setBackground(pattern)}
                className="capitalize"
              >
                {pattern}
              </Button>
            ))}
          </div>
        </FlowPanel>
        <FlowControls />
        <FlowMiniMap />
      </Flow>
    </div>
  );
}

const SLIDER_NODES: PipelineNode[] = [
  {
    id: "ingest",
    type: "pipeline",
    position: { x: 20, y: 110 },
    data: {
      title: "Event Ingest",
      description: "Kafka · events.raw",
      metric: "1.2k/s",
      icon: "ingest",
      tone: "info",
      status: "success",
      index: 0,
      hasSource: true,
    },
  },
  {
    id: "transform",
    type: "pipeline",
    position: { x: 310, y: 110 },
    data: {
      title: "Enrich & Filter",
      description: "Dedupe · schema v3",
      metric: "8 ms p95",
      icon: "transform",
      tone: "primary",
      status: "running",
      index: 1,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "publish",
    type: "pipeline",
    position: { x: 600, y: 110 },
    data: {
      title: "Warehouse Sink",
      description: "ClickHouse batch",
      metric: "Queued",
      icon: "publish",
      tone: "success",
      status: "pending",
      index: 2,
      hasTarget: true,
    },
  },
];

const SLIDER_EDGES: FlowEdgeType[] = [
  {
    id: "s-1",
    source: "ingest",
    target: "transform",
    type: "flow",
    data: { status: "active", pulse: true, current: true, label: "stream" },
  },
  {
    id: "s-2",
    source: "transform",
    target: "publish",
    type: "flow",
    data: { status: "idle", label: "batch" },
  },
];

const COMPACT_NODES: PipelineNode[] = [
  {
    id: "source",
    type: "pipeline",
    position: { x: 20, y: 80 },
    data: {
      title: "API Gateway",
      description: "Edge ingress",
      metric: "TLS 1.3",
      icon: "ingest",
      tone: "primary",
      status: "idle",
      index: 0,
      hasSource: true,
    },
  },
  {
    id: "store",
    type: "pipeline",
    position: { x: 310, y: 80 },
    data: {
      title: "Primary Store",
      description: "Read/write pool",
      metric: "4 ms",
      icon: "vector",
      tone: "success",
      status: "idle",
      index: 1,
      hasTarget: true,
    },
  },
];

const COMPACT_EDGES: FlowEdgeType[] = [
  {
    id: "c-1",
    source: "source",
    target: "store",
    type: "flow",
    data: { status: "active", pulse: true, path: "smoothstep" },
  },
];

function ZoomSliderVariant() {
  const [nodes, , onNodesChange] = useNodesState<PipelineNode>(SLIDER_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(SLIDER_EDGES);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) => addEdge<FlowEdgeType>({ ...connection, type: "flow", data: { status: "active" } }, eds));
    },
    [setEdges],
  );

  return (
    <div className="h-[360px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-zoom-slider"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        fitView
      >
        <FlowZoomSlider />
      </Flow>
    </div>
  );
}

function GridPatternsVariant() {
  return (
    <div className="grid w-full gap-4 md:grid-cols-2">
      <div className="h-[280px] overflow-hidden rounded-(--card-radius) border">
        <Flow<PipelineNode, FlowEdgeType>
          id="flow-grid-lines"
          defaultNodes={COMPACT_NODES}
          defaultEdges={COMPACT_EDGES}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          background="lines"
          fitView
        >
          <FlowPanel position="top-left" className="px-2.5 py-1 font-mono text-xs text-muted-foreground">
            background="lines"
          </FlowPanel>
        </Flow>
      </div>
      <div className="h-[280px] overflow-hidden rounded-(--card-radius) border">
        <Flow<PipelineNode, FlowEdgeType>
          id="flow-grid-cross"
          defaultNodes={COMPACT_NODES}
          defaultEdges={COMPACT_EDGES}
          nodeTypes={NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          background="cross"
          fitView
        >
          <FlowPanel position="top-left" className="px-2.5 py-1 font-mono text-xs text-muted-foreground">
            background="cross"
          </FlowPanel>
        </Flow>
      </div>
    </div>
  );
}

export const variants = {
  "Zoom slider": ZoomSliderVariant,
  "Line & cross grids": GridPatternsVariant,
};

export const props = [
  {
    name: "background",
    type: '"dots" | "lines" | "cross" | "none"',
    default: '"dots"',
    description: "Ground grid pattern rendered behind the canvas.",
  },
  {
    name: "controls",
    type: "boolean",
    default: "false",
    description: "Render the themed FlowControls overlay in the bottom-left corner.",
  },
  {
    name: "minimap",
    type: "boolean",
    default: "false",
    description: "Render the status-tinted FlowMiniMap in the bottom-right corner.",
  },
  {
    name: "connectionLineComponent",
    type: "ConnectionLineComponent",
    default: "FlowConnectionLine",
    description: "Custom preview line drawn while dragging a new connection from a handle.",
  },
  {
    name: "fitView",
    type: "boolean",
    default: "false",
    description: "Fit all nodes into the viewport on initial render using the Bibz motion preset.",
  },
];
