import "@/registry/flow/ui/flow/flow.css";

import {
  addEdge,
  type Connection,
  ConnectionLineType,
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import { useCallback, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Activity, Cpu, Database, Globe, RefreshCw, RotateCcw, Zap } from "@/registry/core/lib/icons";
import { Flow, FlowControls, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgePathType, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

export const layout = "padded";

type EndpointTone = "primary" | "muted" | "success" | "warning" | "info" | "destructive";
type EndpointIcon = "gateway" | "worker" | "api" | "queue" | "fallback";

type EndpointNodeData = {
  title: string;
  description: string;
  icon: EndpointIcon;
  tone: EndpointTone;
  index: number;
  hasTarget?: boolean;
  hasSource?: boolean;
};

type EndpointNode = Node<EndpointNodeData, "endpoint">;

const ENDPOINT_ICONS = {
  gateway: Globe,
  worker: Zap,
  api: Cpu,
  queue: RefreshCw,
  fallback: Database,
} as const;

function EndpointNodeCard({ data }: NodeProps<EndpointNode>) {
  const Icon = ENDPOINT_ICONS[data.icon];
  return (
    <FlowNode index={data.index} className="min-w-44">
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
      {data.hasSource ? <FlowHandle type="source" position={Position.Right} /> : null}
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { endpoint: EndpointNodeCard };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const INITIAL_NODES: EndpointNode[] = [
  {
    id: "gateway",
    type: "endpoint",
    position: { x: 20, y: 155 },
    data: {
      title: "Edge Gateway",
      description: "POST /stream",
      icon: "gateway",
      tone: "primary",
      index: 0,
      hasSource: true,
    },
  },
  {
    id: "worker",
    type: "endpoint",
    position: { x: 330, y: 30 },
    data: {
      title: "Stream Worker",
      description: "Active consumer",
      icon: "worker",
      tone: "info",
      index: 1,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "api",
    type: "endpoint",
    position: { x: 650, y: 110 },
    data: {
      title: "Core API",
      description: "v2.4 healthy",
      icon: "api",
      tone: "success",
      index: 2,
      hasTarget: true,
    },
  },
  {
    id: "queue",
    type: "endpoint",
    position: { x: 330, y: 270 },
    data: {
      title: "Retry Queue",
      description: "Backoff · 3×",
      icon: "queue",
      tone: "destructive",
      index: 3,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "fallback",
    type: "endpoint",
    position: { x: 650, y: 215 },
    data: {
      title: "Cold Fallback",
      description: "Static snapshot",
      icon: "fallback",
      tone: "muted",
      index: 4,
      hasTarget: true,
    },
  },
];

const INITIAL_EDGES: FlowEdgeType[] = [
  {
    id: "e-stream",
    source: "gateway",
    target: "worker",
    type: "flow",
    data: {
      path: "bezier",
      status: "active",
      pulse: true,
      current: true,
      label: "stream · 42/s",
      deletable: true,
    },
  },
  {
    id: "e-ok",
    source: "worker",
    target: "api",
    type: "flow",
    data: {
      path: "smoothstep",
      status: "success",
      pulse: true,
      label: "200 OK",
      deletable: true,
    },
  },
  {
    id: "e-retry",
    source: "gateway",
    target: "queue",
    type: "flow",
    data: {
      path: "step",
      status: "error",
      direction: "reverse",
      current: true,
      label: "retry",
      deletable: true,
    },
  },
  {
    id: "e-fallback",
    source: "queue",
    target: "fallback",
    type: "flow",
    data: {
      path: "straight",
      status: "muted",
      enter: true,
      label: "fallback",
      deletable: true,
    },
  },
];

const PATH_TYPES: readonly FlowEdgePathType[] = ["bezier", "smoothstep", "step", "straight"];

const CONNECTION_LINE_TYPE: Record<FlowEdgePathType, ConnectionLineType> = {
  bezier: ConnectionLineType.Bezier,
  smoothstep: ConnectionLineType.SmoothStep,
  step: ConnectionLineType.Step,
  straight: ConnectionLineType.Straight,
};

export default function FlowEdgeDemo() {
  const [nodes, , onNodesChange] = useNodesState<EndpointNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(INITIAL_EDGES);
  const [pulseAll, setPulseAll] = useState<boolean | null>(null);
  const [currentAll, setCurrentAll] = useState<boolean | null>(null);
  const [pathOverride, setPathOverride] = useState<FlowEdgePathType | null>(null);

  const togglePulse = useCallback(() => {
    setPulseAll((prev) => {
      const next = prev === null ? true : !prev;
      setEdges((eds) => eds.map((edge) => ({ ...edge, data: { ...edge.data, pulse: next } })));
      return next;
    });
  }, [setEdges]);

  const toggleCurrent = useCallback(() => {
    setCurrentAll((prev) => {
      const next = prev === null ? true : !prev;
      setEdges((eds) => eds.map((edge) => ({ ...edge, data: { ...edge.data, current: next } })));
      return next;
    });
  }, [setEdges]);

  const selectPath = useCallback(
    (path: FlowEdgePathType) => {
      setPathOverride(path);
      setEdges((eds) => eds.map((edge) => ({ ...edge, data: { ...edge.data, path } })));
    },
    [setEdges],
  );

  const resetShowcase = useCallback(() => {
    setPulseAll(null);
    setCurrentAll(null);
    setPathOverride(null);
    setEdges(INITIAL_EDGES);
  }, [setEdges]);

  const onConnect = useCallback(
    (connection: Connection) => {
      setEdges((eds) =>
        addEdge<FlowEdgeType>(
          {
            ...connection,
            type: "flow",
            data: {
              path: pathOverride ?? "bezier",
              status: "active",
              pulse: pulseAll ?? true,
              current: currentAll ?? true,
              label: "custom",
              deletable: true,
            },
          },
          eds,
        ),
      );
    },
    [currentAll, pathOverride, pulseAll, setEdges],
  );

  return (
    <div className="h-[460px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<EndpointNode, FlowEdgeType>
        id="flow-edge-showcase"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        connectionLineType={pathOverride ? CONNECTION_LINE_TYPE[pathOverride] : ConnectionLineType.Bezier}
        fitView
      >
        <FlowPanel position="top-left" className="flex max-w-[calc(100%-1.5rem)] flex-col gap-1.5 p-2">
          <div className="flex flex-wrap items-center gap-1">
            <Button
              size="xs"
              variant={pulseAll === true ? "default" : "outline"}
              aria-pressed={pulseAll === true}
              onClick={togglePulse}
            >
              <Zap />
              Pulse
            </Button>
            <Button
              size="xs"
              variant={currentAll === true ? "default" : "outline"}
              aria-pressed={currentAll === true}
              onClick={toggleCurrent}
            >
              <Activity />
              Current
            </Button>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
            <div role="group" aria-label="Edge path algorithm" className="flex flex-wrap items-center gap-0.5">
              {PATH_TYPES.map((path) => (
                <Button
                  key={path}
                  size="xs"
                  variant={pathOverride === path ? "secondary" : "ghost"}
                  aria-pressed={pathOverride === path}
                  onClick={() => selectPath(path)}
                >
                  {path}
                </Button>
              ))}
            </div>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
            <Button size="xs" variant="ghost" onClick={resetShowcase} aria-label="Reset edges">
              <RotateCcw />
              Reset
            </Button>
          </div>
          <p className="px-0.5 text-xs text-muted-foreground">
            Click an edge to reveal its inline delete button · Drag between handles to preview{" "}
            <code className="font-mono text-foreground">FlowConnectionLine</code>.
          </p>
        </FlowPanel>
        <FlowControls />
      </Flow>
    </div>
  );
}

const ENTRANCE_NODES: EndpointNode[] = [
  {
    id: "n-0",
    type: "endpoint",
    position: { x: 20, y: 110 },
    data: { title: "Ingress", description: "Step 0", icon: "gateway", tone: "info", index: 0, hasSource: true },
  },
  {
    id: "n-1",
    type: "endpoint",
    position: { x: 290, y: 35 },
    data: {
      title: "Validate",
      description: "Step 1",
      icon: "worker",
      tone: "primary",
      index: 1,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "n-2",
    type: "endpoint",
    position: { x: 290, y: 185 },
    data: {
      title: "Enrich",
      description: "Step 2",
      icon: "fallback",
      tone: "warning",
      index: 2,
      hasTarget: true,
      hasSource: true,
    },
  },
  {
    id: "n-3",
    type: "endpoint",
    position: { x: 560, y: 110 },
    data: { title: "Commit", description: "Step 3", icon: "api", tone: "success", index: 3, hasTarget: true },
  },
];

const ENTRANCE_EDGES: FlowEdgeType[] = [
  {
    id: "en-0",
    source: "n-0",
    target: "n-1",
    type: "flow",
    data: { status: "active", enter: true, index: 0, label: "stagger 0" },
  },
  {
    id: "en-1",
    source: "n-0",
    target: "n-2",
    type: "flow",
    data: { status: "active", enter: true, index: 1, label: "stagger 1" },
  },
  {
    id: "en-2",
    source: "n-1",
    target: "n-3",
    type: "flow",
    data: { status: "success", enter: true, index: 2, label: "stagger 2" },
  },
  {
    id: "en-3",
    source: "n-2",
    target: "n-3",
    type: "flow",
    data: { status: "success", enter: true, index: 3, label: "stagger 3" },
  },
];

function DrawInEntranceVariant() {
  const [runKey, setRunKey] = useState(0);

  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<EndpointNode, FlowEdgeType>
        key={runKey}
        id={`flow-edge-entrance-${runKey}`}
        defaultNodes={ENTRANCE_NODES}
        defaultEdges={ENTRANCE_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
      >
        <FlowPanel position="top-left" className="p-1.5">
          <Button size="sm" variant="outline" onClick={() => setRunKey((k) => k + 1)}>
            <RotateCcw />
            Replay entrance
          </Button>
        </FlowPanel>
      </Flow>
    </div>
  );
}

export const variants = {
  "Draw-in entrance": DrawInEntranceVariant,
};

export const props = [
  {
    name: "path",
    type: '"bezier" | "smoothstep" | "step" | "straight"',
    default: '"bezier"',
    description: "Routing algorithm used to compute the SVG edge path.",
  },
  {
    name: "status",
    type: '"idle" | "active" | "success" | "error" | "muted"',
    default: '"idle"',
    description: "Semantic tone applied to the stroke, label pill, current and pulse.",
  },
  {
    name: "pulse",
    type: "boolean",
    default: "false",
    description: "Send a glowing SVG particle riding along the edge path.",
  },
  {
    name: "pulseDuration",
    type: "number",
    default: "4 × --motion-duration-slower",
    description: "Travel time of the pulse particle in seconds.",
  },
  {
    name: "current",
    type: "boolean",
    default: 'status === "active"',
    description: "Overlay a marching dashed current along the path.",
  },
  {
    name: "direction",
    type: '"forward" | "reverse"',
    default: '"forward"',
    description: "Travel direction for both the marching current and pulse particle.",
  },
  {
    name: "enter",
    type: "boolean",
    default: "false",
    description: "Draw the edge path in on mount, staggered by data.index.",
  },
  {
    name: "label",
    type: "ReactNode",
    description: "Content rendered inside the floating FlowEdgeLabel pill at the edge midpoint.",
  },
  {
    name: "deletable",
    type: "boolean",
    default: "false",
    description: "Reveal an inline remove button inside the label pill while the edge is selected.",
  },
];
