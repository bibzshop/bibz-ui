"use client";

import "@/registry/flow/ui/flow/flow.css";

import {
  addEdge,
  type Connection,
  type Edge,
  type EdgeTypes,
  type IsValidConnection,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import { useCallback } from "react";

import { Button } from "@/registry/base/ui/button";
import {
  Braces,
  Clock,
  GitBranch,
  Globe,
  RotateCcw,
  Send,
  SlidersHorizontal,
  Split,
  Zap,
} from "@/registry/core/lib/icons";
import { Flow, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import {
  FlowHandle,
  FlowHandleGroup,
  type FlowHandleShape,
  type FlowHandleTone,
  FlowLabeledHandle,
} from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

export const layout = "padded";

type FlowEdgeItem = Edge<FlowEdgeData, "flow">;
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

/* ── default: typed ports, validated by type ────────────────────────────── */

type PortType = "string" | "json" | "boolean";

/** Each port type has its own colour and shape, so a mismatch reads before it is tried. */
const PORT_LOOK: Record<PortType, { tone: FlowHandleTone; shape: FlowHandleShape }> = {
  json: { tone: "info", shape: "diamond" },
  string: { tone: "success", shape: "dot" },
  boolean: { tone: "warning", shape: "square" },
};

interface PortSpec {
  id: string;
  title: string;
  portType: PortType;
}

type TypedNodeData = {
  title: string;
  description: string;
  icon: "globe" | "braces" | "send";
  tone: NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;
  inputs?: readonly PortSpec[];
  outputs?: readonly PortSpec[];
  index: number;
};

type TypedNodeType = Node<TypedNodeData, "typed">;

const NODE_ICONS = { globe: Globe, braces: Braces, send: Send } as const;

function parsePortType(handleId: string | null | undefined): PortType | null {
  const kind = handleId?.split(":")[1];
  return kind === "string" || kind === "json" || kind === "boolean" ? kind : null;
}

function TypedPortsNode({ data }: NodeProps<TypedNodeType>) {
  const Icon = NODE_ICONS[data.icon];
  const port = (spec: PortSpec, type: "source" | "target") => (
    <FlowLabeledHandle
      key={spec.id}
      id={spec.id}
      type={type}
      position={type === "target" ? Position.Left : Position.Right}
      title={spec.title}
      hint={spec.portType}
      {...PORT_LOOK[spec.portType]}
      className="justify-between px-3 py-1.5"
    />
  );
  return (
    <FlowNode index={data.index} className="w-56">
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowNodeContent className="gap-0 divide-y divide-line-subtle px-0 py-1">
        {data.inputs?.map((spec) => port(spec, "target"))}
        {data.outputs?.map((spec) => port(spec, "source"))}
      </FlowNodeContent>
    </FlowNode>
  );
}

const TYPED_TYPES: NodeTypes = { typed: TypedPortsNode };

const INITIAL_NODES: TypedNodeType[] = [
  {
    id: "request",
    type: "typed",
    position: { x: 20, y: 120 },
    data: {
      title: "HTTP Request",
      description: "GET /v1/customers",
      icon: "globe",
      tone: "info",
      index: 0,
      outputs: [
        { id: "out:json:body", title: "body", portType: "json" },
        { id: "out:string:url", title: "url", portType: "string" },
        { id: "out:boolean:ok", title: "ok", portType: "boolean" },
      ],
    },
  },
  {
    id: "parser",
    type: "typed",
    position: { x: 320, y: 95 },
    data: {
      title: "JSON Parser",
      description: "Extract fields",
      icon: "braces",
      tone: "primary",
      index: 1,
      inputs: [
        { id: "in:json:payload", title: "payload", portType: "json" },
        { id: "in:boolean:strict", title: "strict", portType: "boolean" },
      ],
      outputs: [
        { id: "out:json:record", title: "record", portType: "json" },
        { id: "out:string:summary", title: "summary", portType: "string" },
      ],
    },
  },
  {
    id: "dispatch",
    type: "typed",
    position: { x: 620, y: 120 },
    data: {
      title: "Dispatch",
      description: "Notify downstream",
      icon: "send",
      tone: "success",
      index: 2,
      inputs: [
        { id: "in:json:data", title: "data", portType: "json" },
        { id: "in:string:message", title: "message", portType: "string" },
        { id: "in:boolean:enabled", title: "enabled", portType: "boolean" },
      ],
    },
  },
];

const INITIAL_EDGES: FlowEdgeItem[] = [
  {
    id: "e-body-payload",
    source: "request",
    sourceHandle: "out:json:body",
    target: "parser",
    targetHandle: "in:json:payload",
    type: "flow",
    data: { label: "json", status: "active", pulse: true, deletable: true },
  },
  {
    id: "e-summary-message",
    source: "parser",
    sourceHandle: "out:string:summary",
    target: "dispatch",
    targetHandle: "in:string:message",
    type: "flow",
    data: { label: "string", status: "success", deletable: true },
  },
];

export default function FlowHandleDemo() {
  const [nodes, , onNodesChange] = useNodesState<TypedNodeType>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeItem>(INITIAL_EDGES);

  const isValidConnection = useCallback<IsValidConnection<FlowEdgeItem>>((connection) => {
    if (connection.source === connection.target) return false;
    const sourceType = parsePortType(connection.sourceHandle);
    return sourceType !== null && sourceType === parsePortType(connection.targetHandle);
  }, []);

  const onConnect = useCallback(
    (connection: Connection) => {
      if (!isValidConnection(connection)) return;
      const portType = parsePortType(connection.sourceHandle) ?? "json";
      setEdges((current) =>
        addEdge<FlowEdgeItem>(
          {
            ...connection,
            id: `e-${connection.source}-${connection.sourceHandle}-${connection.target}-${connection.targetHandle}`,
            type: "flow",
            data: { label: portType, status: "active", pulse: true, enter: true, deletable: true },
          },
          current,
        ),
      );
    },
    [isValidConnection, setEdges],
  );

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        id="flow-handle-typed"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        nodeTypes={TYPED_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        controls
      >
        <FlowPanel
          position="top-left"
          className="flex max-w-md items-center gap-2 px-3 py-2 text-xs text-muted-foreground"
        >
          <span>
            json ◆, string ●, boolean ■. Drag an output to a matching input: a valid target turns green, a mismatch
            turns red.
          </span>
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Reset connections"
            onClick={() => setEdges(INITIAL_EDGES)}
            className="shrink-0"
          >
            <RotateCcw />
          </Button>
        </FlowPanel>
      </Flow>
    </div>
  );
}

/* ── shapes, sizes and tones ────────────────────────────────────────────── */

type SampleNode = Node<{ shape: FlowHandleShape; size: "sm" | "md" | "lg" }, "sample">;

function SampleNodeView({ data }: NodeProps<SampleNode>) {
  return (
    <FlowNode variant="compact" size="sm" className="w-32">
      {[Position.Top, Position.Right, Position.Bottom, Position.Left].map((side) => (
        <FlowHandle
          key={side}
          id={side}
          type={side === Position.Left || side === Position.Top ? "target" : "source"}
          position={side}
          shape={data.shape}
          size={data.size}
        />
      ))}
      <FlowNodeHeader className="justify-center">
        <FlowNodeTitle className="font-mono">
          {data.shape} · {data.size}
        </FlowNodeTitle>
      </FlowNodeHeader>
    </FlowNode>
  );
}

const SHAPES: readonly FlowHandleShape[] = ["dot", "square", "diamond", "bar"];
const HANDLE_SIZES = ["sm", "md", "lg"] as const;

const SAMPLE_NODES: SampleNode[] = SHAPES.flatMap((shape, row) =>
  HANDLE_SIZES.map((size, col) => ({
    id: `${shape}-${size}`,
    type: "sample",
    position: { x: col * 165, y: row * 64 },
    data: { shape, size },
  })),
);

const TONES: readonly FlowHandleTone[] = ["default", "primary", "success", "warning", "info", "destructive", "muted"];

type ToneNode = Node<Record<string, never>, "tones">;

function ToneNodeView() {
  return (
    <FlowNode className="h-56 w-48">
      <FlowNodeHeader>
        <FlowNodeIcon tone="muted">
          <SlidersHorizontal />
        </FlowNodeIcon>
        <div className="min-w-0">
          <FlowNodeTitle>Typed outputs</FlowNodeTitle>
          <FlowNodeDescription>tone + label, hover me</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowHandleGroup position={Position.Right} className="top-14">
        {TONES.map((tone) => (
          <FlowHandle key={tone} id={tone} type="source" tone={tone} label={tone} />
        ))}
      </FlowHandleGroup>
    </FlowNode>
  );
}

const SAMPLE_TYPES: NodeTypes = { sample: SampleNodeView, tones: ToneNodeView };

function ShapesVariant() {
  return (
    <div className="h-[360px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<SampleNode | ToneNode, FlowEdgeItem>
        id="flow-handle-shapes"
        defaultNodes={[...SAMPLE_NODES, { id: "tones", type: "tones", position: { x: 530, y: -10 }, data: {} }]}
        defaultEdges={[]}
        nodeTypes={SAMPLE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "16px" }}
      />
    </div>
  );
}

/* ── many ports ─────────────────────────────────────────────────────────── */

type HubNode = Node<{ variant: "card" | "circle" | "diamond"; title: string; ins: number; outs: number }, "hub">;

function HubNodeView({ data }: NodeProps<HubNode>) {
  const Icon = data.variant === "diamond" ? Split : data.variant === "circle" ? Zap : GitBranch;
  // On a round or rotated shape, keep the ports on its outline, not on its box.
  const span = data.variant === "diamond" ? "inset-y-[32%]" : data.variant === "circle" ? "inset-y-[18%]" : undefined;
  return (
    <FlowNode variant={data.variant} className={data.variant === "card" ? "h-40 w-44" : undefined}>
      <FlowHandleGroup position={Position.Left} className={span}>
        {Array.from({ length: data.ins }, (_, i) => (
          <FlowHandle key={`in-${i}`} id={`in-${i}`} type="target" size="sm" label={`in ${i + 1}`} />
        ))}
      </FlowHandleGroup>
      <FlowNodeHeader>
        <FlowNodeIcon tone="info">
          <Icon />
        </FlowNodeIcon>
        <FlowNodeTitle>{data.title}</FlowNodeTitle>
      </FlowNodeHeader>
      <FlowHandleGroup position={Position.Right} className={span}>
        {Array.from({ length: data.outs }, (_, i) => (
          <FlowHandle key={`out-${i}`} id={`out-${i}`} type="source" size="sm" shape="bar" tone="primary" />
        ))}
      </FlowHandleGroup>
    </FlowNode>
  );
}

const HUB_TYPES: NodeTypes = { hub: HubNodeView };

const HUB_NODES: HubNode[] = [
  { id: "fan-in", type: "hub", position: { x: 0, y: 30 }, data: { variant: "card", title: "Merge", ins: 5, outs: 1 } },
  {
    id: "router",
    type: "hub",
    position: { x: 280, y: 40 },
    data: { variant: "circle", title: "Route", ins: 1, outs: 4 },
  },
  {
    id: "split",
    type: "hub",
    position: { x: 520, y: 20 },
    data: { variant: "diamond", title: "Split", ins: 3, outs: 2 },
  },
];

const HUB_EDGES: FlowEdgeItem[] = [
  {
    id: "h1",
    source: "fan-in",
    sourceHandle: "out-0",
    target: "router",
    targetHandle: "in-0",
    type: "flow",
    data: { status: "active", pulse: true },
  },
  ...[0, 1, 2].map((i) => ({
    id: `h-r${i}`,
    source: "router",
    sourceHandle: `out-${i}`,
    target: "split",
    targetHandle: `in-${i}`,
    type: "flow" as const,
    data: { path: "smoothstep" as const },
  })),
];

function ManyPortsVariant() {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<HubNode, FlowEdgeItem>
        id="flow-handle-many"
        defaultNodes={HUB_NODES}
        defaultEdges={HUB_EDGES}
        nodeTypes={HUB_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        fitViewOptions={{ padding: "48px" }}
      >
        <FlowPanel position="top-left" variant="plain" className="text-xs text-muted-foreground">
          <code className="font-mono">FlowHandleGroup</code> spreads ports evenly on a side — hover a node for its
          labels.
        </FlowPanel>
      </Flow>
    </div>
  );
}

/* ── top and bottom ports ───────────────────────────────────────────────── */

type VerticalNodeData = {
  title: string;
  description: string;
  icon: "clock" | "sliders" | "zap";
  tone: NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;
  top?: boolean;
  bottom?: boolean;
  index: number;
};

type VerticalNodeType = Node<VerticalNodeData, "vertical">;

const VERTICAL_ICONS = { clock: Clock, sliders: SlidersHorizontal, zap: Zap } as const;

function VerticalPortNode({ data }: NodeProps<VerticalNodeType>) {
  const Icon = VERTICAL_ICONS[data.icon];
  return (
    <FlowNode index={data.index} className="w-52">
      {data.top ? <FlowHandle type="target" position={Position.Top} shape="bar" /> : null}
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      {data.bottom ? <FlowHandle type="source" position={Position.Bottom} shape="bar" /> : null}
    </FlowNode>
  );
}

const VERTICAL_NODE_TYPES: NodeTypes = { vertical: VerticalPortNode };

const VERTICAL_NODES: VerticalNodeType[] = [
  {
    id: "schedule",
    type: "vertical",
    position: { x: 140, y: 16 },
    data: {
      title: "Cron Schedule",
      description: "Every 15 minutes",
      icon: "clock",
      tone: "info",
      bottom: true,
      index: 0,
    },
  },
  {
    id: "transform",
    type: "vertical",
    position: { x: 140, y: 128 },
    data: {
      title: "Transform Batch",
      description: "Normalize & deduplicate",
      icon: "sliders",
      tone: "primary",
      top: true,
      bottom: true,
      index: 1,
    },
  },
  {
    id: "emit",
    type: "vertical",
    position: { x: 140, y: 240 },
    data: {
      title: "Publish Digest",
      description: "Deliver webhook event",
      icon: "zap",
      tone: "success",
      top: true,
      index: 2,
    },
  },
];

const VERTICAL_EDGES: FlowEdgeItem[] = [
  { id: "v-1", source: "schedule", target: "transform", type: "flow", data: { status: "active", pulse: true } },
  { id: "v-2", source: "transform", target: "emit", type: "flow", data: { status: "success" } },
];

function TopBottomPorts() {
  return (
    <div className="h-[360px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        id="flow-handle-vertical"
        defaultNodes={VERTICAL_NODES}
        defaultEdges={VERTICAL_EDGES}
        nodeTypes={VERTICAL_NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
      />
    </div>
  );
}

export const variants = {
  "Shapes, sizes & tones": ShapesVariant,
  "Many ports": ManyPortsVariant,
  "Top & bottom ports": TopBottomPorts,
};

export const props = [
  {
    name: "type",
    type: '"source" | "target"',
    description: "FlowHandle / FlowLabeledHandle: whether connections start from or end at this port.",
  },
  {
    name: "position",
    type: "Position",
    description: "FlowHandle: side of the node; optional inside a FlowHandleGroup, which supplies it.",
  },
  {
    name: "shape",
    type: '"dot" | "square" | "diamond" | "bar"',
    default: '"dot"',
    description: "FlowHandle: the port's shape. A square follows the style's smallest corner.",
  },
  {
    name: "tone",
    type: '"default" | "primary" | "success" | "warning" | "info" | "destructive" | "muted"',
    default: '"default"',
    description: "FlowHandle: a typed port's colour (outline and tinted fill), from the palette.",
  },
  {
    name: "size",
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "FlowHandle: 8, 10 or 13 px.",
  },
  {
    name: "label",
    type: "ReactNode",
    description:
      "FlowHandle: a tag outside the node, shown while the node is hovered or selected, or during a connection.",
  },
  {
    name: "position (group)",
    type: "Position",
    description: "FlowHandleGroup: the side its handles are spread evenly along.",
  },
  {
    name: "title / hint",
    type: "string / ReactNode",
    description: "FlowLabeledHandle: the port's visible name beside the handle, and a monospace hint after it.",
  },
  {
    name: "handleClassName / labelClassName",
    type: "string",
    description: "FlowLabeledHandle: classes for the inner FlowHandle and for the title.",
  },
];
