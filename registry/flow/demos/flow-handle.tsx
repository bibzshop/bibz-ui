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
import { Braces, Clock, Globe, RotateCcw, Send, SlidersHorizontal, Zap } from "@/registry/core/lib/icons";
import { Flow, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle, FlowLabeledHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeContent,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

type PortType = "string" | "json" | "boolean";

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
type FlowEdgeItem = Edge<FlowEdgeData, "flow">;

const NODE_ICONS = {
  globe: Globe,
  braces: Braces,
  send: Send,
} as const;

function parsePortType(handleId: string | null | undefined): PortType | null {
  if (!handleId) return null;
  const parts = handleId.split(":");
  const kind = parts[1];
  if (kind === "string" || kind === "json" || kind === "boolean") return kind;
  return null;
}

function TypedPortsNode({ data }: NodeProps<TypedNodeType>) {
  const Icon = NODE_ICONS[data.icon];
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
        {data.inputs?.map((port) => (
          <FlowLabeledHandle
            key={port.id}
            id={port.id}
            type="target"
            position={Position.Left}
            title={port.title}
            hint={port.portType}
            className="justify-between px-3 py-1.5"
          />
        ))}
        {data.outputs?.map((port) => (
          <FlowLabeledHandle
            key={port.id}
            id={port.id}
            type="source"
            position={Position.Right}
            title={port.title}
            hint={port.portType}
            className="justify-between px-3 py-1.5"
          />
        ))}
      </FlowNodeContent>
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { typed: TypedPortsNode };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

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
    const targetType = parsePortType(connection.targetHandle);
    return sourceType !== null && sourceType === targetType;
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
    <div className="h-[440px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        controls
      >
        <FlowPanel
          position="top-left"
          className="flex max-w-md items-center gap-2 px-3 py-2 text-xs text-muted-foreground"
        >
          <span>Drag from any output handle to a matching type — valid targets glow green, mismatches turn red.</span>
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

export const layout = "padded";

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

const VERTICAL_ICONS = {
  clock: Clock,
  sliders: SlidersHorizontal,
  zap: Zap,
} as const;

function VerticalPortNode({ data }: NodeProps<VerticalNodeType>) {
  const Icon = VERTICAL_ICONS[data.icon];
  return (
    <FlowNode index={data.index} className="w-52">
      {data.top ? <FlowHandle type="target" position={Position.Top} /> : null}
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      {data.bottom ? <FlowHandle type="source" position={Position.Bottom} /> : null}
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
    description: "FlowHandle / FlowLabeledHandle: side of the node (Top, Right, Bottom, Left) and label alignment.",
  },
  {
    name: "title",
    type: "string",
    description: "FlowLabeledHandle: visible label rendered beside the handle dot.",
  },
  {
    name: "hint",
    type: "ReactNode",
    description: "FlowLabeledHandle: monospace type or metadata hint rendered after the title.",
  },
  {
    name: "handleClassName",
    type: "string",
    description: "FlowLabeledHandle: additional classes forwarded to the inner FlowHandle dot.",
  },
  {
    name: "labelClassName",
    type: "string",
    description: "FlowLabeledHandle: additional classes applied to the port title.",
  },
];
