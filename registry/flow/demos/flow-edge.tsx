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
import {
  FlowEdge,
  type FlowEdgeDash,
  type FlowEdgeData,
  type FlowEdgeMarker,
  type FlowEdgePathType,
  type FlowEdgeType,
} from "@/registry/flow/ui/flow/flow-edge";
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

/** A small pill with a port on each side — for the rows of edge samples. */
type PortNode = Node<{ label: string }, "port">;

function PortNodeCard({ data }: NodeProps<PortNode>) {
  return (
    <FlowNode variant="pill" size="sm" statusBadge={false}>
      <FlowHandle type="target" position={Position.Left} size="sm" />
      <FlowNodeHeader>
        <FlowNodeTitle className="font-mono">{data.label}</FlowNodeTitle>
      </FlowNodeHeader>
      <FlowHandle type="source" position={Position.Right} size="sm" />
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { endpoint: EndpointNodeCard, port: PortNodeCard };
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
    data: { title: "Core API", description: "v2.4 healthy", icon: "api", tone: "success", index: 2, hasTarget: true },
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
      particles: 2,
      current: true,
      label: "stream · 42/s",
      markerEnd: "arrow",
      deletable: true,
      editable: true,
    },
  },
  {
    id: "e-ok",
    source: "worker",
    target: "api",
    type: "flow",
    data: { path: "smoothstep", status: "success", pulse: true, label: "200 OK", markerEnd: "arrow", deletable: true },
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
      dash: "dashed",
      label: "retry",
      markerStart: "arrow",
      deletable: true,
    },
  },
  {
    id: "e-fallback",
    source: "queue",
    target: "fallback",
    type: "flow",
    data: { path: "straight", status: "warning", dash: "dotted", label: "fallback", markerEnd: "dot", deletable: true },
  },
];

const PATH_TYPES: readonly FlowEdgePathType[] = ["bezier", "simplebezier", "smoothstep", "step", "straight"];
const DASHES: readonly FlowEdgeDash[] = ["solid", "dashed", "dotted"];

const CONNECTION_LINE_TYPE: Record<FlowEdgePathType, ConnectionLineType> = {
  bezier: ConnectionLineType.Bezier,
  simplebezier: ConnectionLineType.SimpleBezier,
  smoothstep: ConnectionLineType.SmoothStep,
  step: ConnectionLineType.Step,
  straight: ConnectionLineType.Straight,
};

export default function FlowEdgeDemo() {
  const [nodes, , onNodesChange] = useNodesState<EndpointNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(INITIAL_EDGES);
  const [path, setPath] = useState<FlowEdgePathType | null>(null);
  const [dash, setDash] = useState<FlowEdgeDash | null>(null);
  const [floating, setFloating] = useState(false);
  const [moving, setMoving] = useState(true);

  const patchAll = useCallback(
    (patch: Partial<FlowEdgeData>) =>
      setEdges((eds) => eds.map((edge) => ({ ...edge, data: { ...edge.data, ...patch } }))),
    [setEdges],
  );

  const reset = () => {
    setPath(null);
    setDash(null);
    setFloating(false);
    setMoving(true);
    setEdges(INITIAL_EDGES);
  };

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge<FlowEdgeType>(
          {
            ...connection,
            type: "flow",
            data: {
              path: path ?? "bezier",
              dash: dash ?? "solid",
              floating,
              status: "active",
              pulse: true,
              enter: true,
              markerEnd: "arrow",
              label: "new",
              editable: true,
              deletable: true,
            },
          },
          eds,
        ),
      ),
    [dash, floating, path, setEdges],
  );

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<EndpointNode, FlowEdgeType>
        id="flow-edge-showcase"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        connectionLineType={path ? CONNECTION_LINE_TYPE[path] : ConnectionLineType.Bezier}
        fitView
      >
        <FlowPanel position="top-left" className="flex max-w-[calc(100%-1.5rem)] flex-col gap-1.5 p-2">
          <div role="group" aria-label="Edge path" className="flex flex-wrap items-center gap-0.5">
            {PATH_TYPES.map((type) => (
              <Button
                key={type}
                size="xs"
                variant={path === type ? "secondary" : "ghost"}
                aria-pressed={path === type}
                onClick={() => {
                  setPath(type);
                  patchAll({ path: type });
                }}
              >
                {type}
              </Button>
            ))}
            <Button
              size="xs"
              variant={floating ? "secondary" : "ghost"}
              aria-pressed={floating}
              onClick={() => {
                setFloating(!floating);
                patchAll({ floating: !floating });
              }}
            >
              floating
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <div role="group" aria-label="Stroke" className="flex items-center gap-0.5">
              {DASHES.map((d) => (
                <Button
                  key={d}
                  size="xs"
                  variant={dash === d ? "secondary" : "ghost"}
                  aria-pressed={dash === d}
                  onClick={() => {
                    setDash(d);
                    patchAll({ dash: d });
                  }}
                >
                  {d}
                </Button>
              ))}
            </div>
            <span aria-hidden className="mx-0.5 h-4 w-px bg-border" />
            <Button
              size="xs"
              variant={moving ? "default" : "outline"}
              aria-pressed={moving}
              onClick={() => {
                setMoving(!moving);
                patchAll({ pulse: !moving, current: !moving, particles: moving ? 0 : undefined });
              }}
            >
              <Activity />
              Motion
            </Button>
            <Button size="xs" variant="ghost" onClick={reset}>
              <RotateCcw />
              Reset
            </Button>
          </div>
          <p className="px-0.5 text-xs text-muted-foreground">
            Hover an edge for its delete button · click the first label to rename it.
          </p>
        </FlowPanel>
        <FlowControls />
      </Flow>
    </div>
  );
}

/* ── rows of samples ────────────────────────────────────────────────────── */

type Row = { label: string; data: FlowEdgeData; to?: string };

/** Two port nodes per row, joined by an edge with the row's `data`. */
function rows(prefix: string, items: readonly Row[], spread = 300): { nodes: PortNode[]; edges: FlowEdgeType[] } {
  const nodes: PortNode[] = [];
  const edges: FlowEdgeType[] = [];
  items.forEach((row, i) => {
    const y = i * 64;
    const tilt = row.data.path && row.data.path !== "straight" ? 28 : 0;
    nodes.push(
      { id: `${prefix}-a${i}`, type: "port", position: { x: 0, y }, data: { label: row.label } },
      {
        id: `${prefix}-b${i}`,
        type: "port",
        position: { x: spread, y: y + tilt },
        data: { label: row.to ?? "target" },
      },
    );
    edges.push({
      id: `${prefix}-e${i}`,
      source: `${prefix}-a${i}`,
      target: `${prefix}-b${i}`,
      type: "flow",
      data: row.data,
    });
  });
  return { nodes, edges };
}

function SampleCanvas({ id, items, height = 360 }: { id: string; items: readonly Row[]; height?: number }) {
  const { nodes, edges } = rows(id, items);
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border" style={{ height }}>
      <Flow<PortNode, FlowEdgeType>
        id={id}
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "24px" }}
      />
    </div>
  );
}

const PATH_ROWS: readonly Row[] = [
  ...PATH_TYPES.map((p) => ({ label: p, data: { path: p, markerEnd: "arrow" as const } })),
];

function FloatingVariant() {
  const nodes: PortNode[] = [
    { id: "hub", type: "port", position: { x: 200, y: 140 }, data: { label: "hub" } },
    { id: "n", type: "port", position: { x: 200, y: 0 }, data: { label: "north" } },
    { id: "e", type: "port", position: { x: 420, y: 160 }, data: { label: "east" } },
    { id: "s", type: "port", position: { x: 180, y: 290 }, data: { label: "south" } },
    { id: "w", type: "port", position: { x: -40, y: 110 }, data: { label: "west" } },
  ];
  const edges: FlowEdgeType[] = ["n", "e", "s", "w"].map((to, i) => ({
    id: `f-${to}`,
    source: "hub",
    target: to,
    type: "flow",
    data: { floating: true, path: "straight", markerEnd: "arrow", status: i === 0 ? "active" : "idle", pulse: i === 0 },
  }));
  return (
    <div className="h-[360px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PortNode, FlowEdgeType>
        id="flow-edge-floating"
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
      >
        <FlowPanel position="top-left" className="px-2.5 py-1 text-xs text-muted-foreground">
          <code className="font-mono">floating</code> — drag a node: the ends follow the borders.
        </FlowPanel>
      </Flow>
    </div>
  );
}

const MARKERS: readonly FlowEdgeMarker[] = ["arrow", "arrow-open", "dot", "diamond", "bar"];

const MARKER_ROWS: readonly Row[] = [
  ...MARKERS.map((m) => ({ label: m, data: { path: "straight" as const, markerEnd: m } })),
  { label: "both ends", data: { path: "straight", markerStart: "diamond", markerEnd: "arrow", status: "active" } },
];

const TONE_ROWS: readonly Row[] = [
  { label: "idle", data: { path: "smoothstep", status: "idle", markerEnd: "arrow" } },
  { label: "active", data: { path: "smoothstep", status: "active", markerEnd: "arrow", current: false } },
  { label: "success", data: { path: "smoothstep", status: "success", markerEnd: "arrow" } },
  { label: "warning", data: { path: "smoothstep", status: "warning", markerEnd: "arrow", dash: "dashed" } },
  { label: "error", data: { path: "smoothstep", status: "error", markerEnd: "bar", dash: "dashed" } },
  { label: "muted", data: { path: "smoothstep", status: "muted", dash: "dotted" } },
  { label: "gradient", data: { path: "bezier", gradient: true, markerEnd: "arrow" } },
  {
    label: "gradient",
    to: "success",
    data: { path: "bezier", gradient: { from: "warning", to: "success" }, markerEnd: "arrow", markerStart: "dot" },
  },
];

const MOTION_ROWS: readonly Row[] = [
  { label: "pulse", data: { path: "bezier", status: "active", pulse: true, current: false } },
  { label: "particles: 3", data: { path: "bezier", status: "active", particles: 3, current: false } },
  { label: "current", data: { path: "bezier", status: "success", current: true } },
  { label: "reverse", data: { path: "bezier", status: "warning", current: true, pulse: true, direction: "reverse" } },
  { label: "animated", data: { path: "bezier", status: "idle", dash: "dashed" } },
];

function MotionVariant() {
  const { nodes, edges } = rows("mo", MOTION_ROWS);
  const animated = edges.map((edge, i) => (i === MOTION_ROWS.length - 1 ? { ...edge, animated: true } : edge));
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PortNode, FlowEdgeType>
        id="flow-edge-motion"
        defaultNodes={nodes}
        defaultEdges={animated}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "24px" }}
      />
    </div>
  );
}

const EDIT_ROWS: readonly Row[] = [
  { label: "editable", data: { path: "smoothstep", label: "rename me", editable: true, markerEnd: "arrow" } },
  { label: "empty", data: { path: "smoothstep", editable: true, markerEnd: "arrow" } },
  { label: "deletable", data: { path: "smoothstep", label: "hover me", deletable: true, markerEnd: "arrow" } },
  {
    label: "both",
    data: { path: "smoothstep", label: "edit or remove", editable: true, deletable: true, status: "active" },
  },
];

function EditVariant() {
  const initial = rows("ed", EDIT_ROWS);
  const [edges, , onEdgesChange] = useEdgesState<FlowEdgeType>(initial.edges);
  const [nodes, , onNodesChange] = useNodesState<PortNode>(initial.nodes);
  return (
    <div className="h-[300px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PortNode, FlowEdgeType>
        id="flow-edge-edit"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "24px" }}
      />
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
  "Path types": () => <SampleCanvas id="flow-edge-paths" items={PATH_ROWS} height={340} />,
  "Floating ends": FloatingVariant,
  Markers: () => <SampleCanvas id="flow-edge-markers" items={MARKER_ROWS} height={380} />,
  "Tones, dashes & gradients": () => <SampleCanvas id="flow-edge-tones" items={TONE_ROWS} height={460} />,
  "Particles & current": MotionVariant,
  "Editable & deletable": EditVariant,
  "Draw-in entrance": DrawInEntranceVariant,
};

export const props = [
  {
    name: "path",
    type: '"bezier" | "simplebezier" | "smoothstep" | "step" | "straight"',
    default: '"bezier"',
    description: "Routing algorithm. Smoothstep corners take the style's radius (square on Bitmap and Brutalist).",
  },
  {
    name: "floating",
    type: "boolean",
    default: "false",
    description: "Attach both ends to the node borders, facing each other, instead of to the handles.",
  },
  {
    name: "status",
    type: '"idle" | "active" | "success" | "warning" | "error" | "muted"',
    default: '"idle"',
    description: "Tone shared by the stroke, markers, label, current and particles.",
  },
  {
    name: "dash",
    type: '"solid" | "dashed" | "dotted"',
    default: '"solid"',
    description: "Stroke pattern.",
  },
  {
    name: "markerStart / markerEnd",
    type: '"none" | "arrow" | "arrow-open" | "dot" | "diamond" | "bar"',
    default: '"none"',
    description: "Tone-aware markers drawn by the edge itself (React Flow's own markerStart/markerEnd still work).",
  },
  {
    name: "gradient",
    type: "boolean | { from: FlowTone; to: FlowTone }",
    default: "false",
    description: "Paint the stroke from one tone to another along the edge (true: primary → info).",
  },
  {
    name: "pulse / particles",
    type: "boolean / number",
    default: "false / 1",
    description:
      "Particles riding the path, evenly spaced; square pixels on a block trame. Hidden under reduced motion.",
  },
  {
    name: "pulseDuration",
    type: "number",
    default: "4 × --motion-duration-slower",
    description: "Travel time of one particle, in seconds.",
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
    description: "Travel direction for the current and the particles.",
  },
  {
    name: "enter / index",
    type: "boolean / number",
    default: "false / 0",
    description: "Draw a solid edge in on mount, staggered by index.",
  },
  {
    name: "label",
    type: "ReactNode",
    description: "Content of the label chip at the edge midpoint (the style's badge shape).",
  },
  {
    name: "editable / onLabelChange",
    type: "boolean / (id, label) => void",
    default: "false / updateEdgeData",
    description: "Rename the label in place: click it, Enter saves, Escape cancels.",
  },
  {
    name: "deletable / onDelete",
    type: "boolean / (id) => void",
    default: "false / deleteElements",
    description: "Reveal a remove button in the label chip on hover or selection.",
  },
];
