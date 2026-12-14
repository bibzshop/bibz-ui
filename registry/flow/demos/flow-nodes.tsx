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
import { useCallback, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import {
  Code2,
  Cpu,
  Database,
  Filter,
  Layers,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Tag,
  Zap,
} from "@/registry/core/lib/icons";
import { Flow, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeData } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";
import {
  FlowAnnotationNode,
  type FlowDataField,
  FlowDataNode,
  FlowGroupNode,
  FlowPlaceholderNode,
} from "@/registry/flow/ui/flow/flow-nodes";

type StepIconKey = "filter" | "cpu" | "code" | "shield" | "sparkles" | "layers" | "tag";
type Tone = NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;

const STEP_ICONS: Record<StepIconKey, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  filter: Filter,
  cpu: Cpu,
  code: Code2,
  shield: ShieldCheck,
  sparkles: Sparkles,
  layers: Layers,
  tag: Tag,
};

type SchemaIconKey = "zap" | "database" | "code" | "layers";

const SCHEMA_ICONS: Record<SchemaIconKey, React.ComponentType<React.SVGProps<SVGSVGElement>>> = {
  zap: Zap,
  database: Database,
  code: Code2,
  layers: Layers,
};

type GroupNodeData = {
  label: string;
  badge: string;
};

type SchemaNodeData = {
  title: string;
  description: string;
  icon: SchemaIconKey;
  tone: Tone;
  status?: FlowNodeStatus;
  fields: readonly FlowDataField[];
  footer?: string;
  index?: number;
};

type StepNodeData = {
  title: string;
  description: string;
  icon: StepIconKey;
  tone: Tone;
  status: FlowNodeStatus;
  index?: number;
};

type AnnotationNodeData = {
  kicker: string;
  body: string;
  index?: number;
};

type PlaceholderNodeData = {
  label: string;
  onAdd?: () => void;
};

type GroupNode = Node<GroupNodeData, "groupZone">;
type SchemaNode = Node<SchemaNodeData, "schema">;
type StepNode = Node<StepNodeData, "step">;
type NoteNode = Node<AnnotationNodeData, "note">;
type SlotNode = Node<PlaceholderNodeData, "slot">;
type ShowcaseNode = GroupNode | SchemaNode | StepNode | NoteNode | SlotNode;
type ShowcaseEdge = Edge<FlowEdgeData, "flow">;

function GroupZoneNode({ data, selected }: NodeProps<GroupNode>) {
  return <FlowGroupNode label={data.label} badge={data.badge} selected={selected} minWidth={380} minHeight={150} />;
}

function SchemaDataNode({ data }: NodeProps<SchemaNode>) {
  const Icon = SCHEMA_ICONS[data.icon];
  return (
    <FlowDataNode
      title={data.title}
      description={data.description}
      icon={<Icon />}
      tone={data.tone}
      status={data.status}
      fields={data.fields}
      footer={data.footer}
      index={data.index}
    />
  );
}

function TransformStepNode({ data }: NodeProps<StepNode>) {
  const Icon = STEP_ICONS[data.icon];
  return (
    <FlowNode status={data.status} index={data.index} className="w-48">
      <FlowHandle type="target" position={Position.Left} />
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0 flex-1">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowHandle type="source" position={Position.Right} />
    </FlowNode>
  );
}

function EditorialNoteNode({ data }: NodeProps<NoteNode>) {
  return (
    <FlowAnnotationNode kicker={data.kicker} index={data.index}>
      {data.body}
    </FlowAnnotationNode>
  );
}

function AddStepSlotNode({ data }: NodeProps<SlotNode>) {
  return <FlowPlaceholderNode label={data.label} onClick={data.onAdd} />;
}

const NODE_TYPES: NodeTypes = {
  groupZone: GroupZoneNode,
  schema: SchemaDataNode,
  step: TransformStepNode,
  note: EditorialNoteNode,
  slot: AddStepSlotNode,
};

const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const USER_EVENT_FIELDS: readonly FlowDataField[] = [
  { id: "email", label: "email", type: "string", direction: "out" },
  { id: "plan", label: "plan", type: "enum", direction: "out" },
  { id: "score", label: "score", type: "number", direction: "out" },
];

const CRM_RECORD_FIELDS: readonly FlowDataField[] = [
  { id: "email", label: "email", type: "string", direction: "in" },
  { id: "plan", label: "plan", type: "enum", direction: "in" },
  { id: "score", label: "score", type: "number", direction: "in" },
];

const EXTRA_TRANSFORMS: readonly { title: string; description: string; icon: StepIconKey; tone: Tone }[] = [
  { title: "Deduplicate", description: "By email hash", icon: "layers", tone: "info" },
  { title: "Fraud Check", description: "Risk threshold", icon: "shield", tone: "warning" },
  { title: "Tag Segment", description: "Assign cohort", icon: "tag", tone: "success" },
  { title: "Format JSON", description: "Strict schema", icon: "code", tone: "primary" },
];

function createInitialNodes(): ShowcaseNode[] {
  return [
    {
      id: "user-event",
      type: "schema",
      position: { x: 20, y: 20 },
      data: {
        title: "User Event",
        description: "analytics.track",
        icon: "zap",
        tone: "info",
        fields: USER_EVENT_FIELDS,
        footer: "3 output fields",
        index: 0,
      },
    },
    {
      id: "crm-record",
      type: "schema",
      position: { x: 350, y: 20 },
      data: {
        title: "CRM Record",
        description: "contacts.upsert",
        icon: "database",
        tone: "success",
        status: "success",
        fields: CRM_RECORD_FIELDS,
        footer: "3 mapped fields",
        index: 1,
      },
    },
    {
      id: "tip-note",
      type: "note",
      position: { x: 630, y: 38 },
      data: {
        kicker: "Tip",
        body: "Select the Enrichment stage frame to resize it, or click Add transform to append a live node.",
        index: 2,
      },
    },
    {
      id: "group-enrich",
      type: "groupZone",
      position: { x: 20, y: 270 },
      style: { width: 470, height: 150 },
      data: {
        label: "Enrichment stage",
        badge: "2 nodes",
      },
    },
    {
      id: "step-normalize",
      type: "step",
      parentId: "group-enrich",
      extent: "parent",
      position: { x: 20, y: 56 },
      data: {
        title: "Normalize",
        description: "Trim & lowercase",
        icon: "filter",
        tone: "muted",
        status: "success",
        index: 3,
      },
    },
    {
      id: "step-score",
      type: "step",
      parentId: "group-enrich",
      extent: "parent",
      position: { x: 256, y: 56 },
      data: {
        title: "Score Lead",
        description: "Intent model v3",
        icon: "cpu",
        tone: "primary",
        status: "running",
        index: 4,
      },
    },
    {
      id: "placeholder-slot",
      type: "slot",
      position: { x: 550, y: 326 },
      data: {
        label: "Add transform",
      },
    },
  ];
}

function createInitialEdges(): ShowcaseEdge[] {
  return [
    {
      id: "e-email",
      source: "user-event",
      sourceHandle: "email",
      target: "crm-record",
      targetHandle: "email",
      type: "flow",
      data: { status: "success" },
    },
    {
      id: "e-plan",
      source: "user-event",
      sourceHandle: "plan",
      target: "crm-record",
      targetHandle: "plan",
      type: "flow",
      data: { status: "active", pulse: true },
    },
    {
      id: "e-score",
      source: "user-event",
      sourceHandle: "score",
      target: "crm-record",
      targetHandle: "score",
      type: "flow",
      data: { status: "idle" },
    },
    {
      id: "e-normalize-score",
      source: "step-normalize",
      target: "step-score",
      type: "flow",
      data: { status: "active", pulse: true },
    },
    {
      id: "e-score-slot",
      source: "step-score",
      target: "placeholder-slot",
      type: "flow",
      data: { status: "muted" },
    },
  ];
}

export default function FlowNodesDemo() {
  const [nodes, setNodes, onNodesChange] = useNodesState<ShowcaseNode>(createInitialNodes());
  const [edges, setEdges, onEdgesChange] = useEdgesState<ShowcaseEdge>(createInitialEdges());
  const [addedCount, setAddedCount] = useState(0);
  const lastStepIdRef = useRef("step-score");
  const countRef = useRef(0);

  const handleAddTransform = useCallback(() => {
    const idx = countRef.current;
    const template = EXTRA_TRANSFORMS[idx % EXTRA_TRANSFORMS.length];
    if (!template) return;

    countRef.current += 1;
    const nextId = `step-extra-${countRef.current}`;
    const prevSourceId = lastStepIdRef.current;
    lastStepIdRef.current = nextId;
    setAddedCount(countRef.current);

    setNodes((current) => {
      const slot = current.find((n) => n.id === "placeholder-slot");
      const spawnX = slot ? slot.position.x : 550 + idx * 240;
      const spawnY = slot ? slot.position.y : 326;

      const spawned: StepNode = {
        id: nextId,
        type: "step",
        position: { x: spawnX, y: spawnY },
        data: {
          title: template.title,
          description: template.description,
          icon: template.icon,
          tone: template.tone,
          status: "idle",
          index: 0,
        },
      };

      return [
        ...current.map((n) => (n.id === "placeholder-slot" ? { ...n, position: { x: spawnX + 240, y: spawnY } } : n)),
        spawned,
      ];
    });

    setEdges((current) => [
      ...current.filter((e) => e.target !== "placeholder-slot"),
      {
        id: `e-${prevSourceId}-${nextId}`,
        source: prevSourceId,
        target: nextId,
        type: "flow",
        data: { status: "active", pulse: true, enter: true },
      },
      {
        id: `e-${nextId}-slot`,
        source: nextId,
        target: "placeholder-slot",
        type: "flow",
        data: { status: "muted", enter: true },
      },
    ]);
  }, [setEdges, setNodes]);

  const handleReset = useCallback(() => {
    countRef.current = 0;
    lastStepIdRef.current = "step-score";
    setAddedCount(0);
    setNodes(createInitialNodes());
    setEdges(createInitialEdges());
  }, [setEdges, setNodes]);

  const interactiveNodes = nodes.map((node) =>
    node.type === "slot" ? { ...node, data: { ...node.data, onAdd: handleAddTransform } } : node,
  );

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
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
        {addedCount > 0 ? (
          <FlowPanel position="top-right" className="flex items-center gap-1.5 px-2 py-1">
            <span className="font-mono text-xs text-muted-foreground">+{addedCount} added</span>
            <Button variant="ghost" size="xs" onClick={handleReset}>
              <RotateCcw />
              Reset
            </Button>
          </FlowPanel>
        ) : null}
      </Flow>
    </div>
  );
}

export const layout = "padded";

const ORDER_FIELDS: readonly FlowDataField[] = [
  { id: "customer_email", label: "customer_email", type: "string", direction: "out" },
  { id: "subtotal", label: "subtotal", type: "decimal", direction: "out" },
  { id: "created_at", label: "created_at", type: "timestamp", direction: "out" },
];

const INVOICE_FIELDS: readonly FlowDataField[] = [
  { id: "recipient", label: "recipient", type: "string", direction: "in" },
  { id: "amount_cents", label: "amount_cents", type: "int", direction: "in" },
  { id: "issued_on", label: "issued_on", type: "iso8601", direction: "in" },
];

const MAPPER_NODES: SchemaNode[] = [
  {
    id: "order-payload",
    type: "schema",
    position: { x: 24, y: 36 },
    data: {
      title: "Order Payload",
      description: "checkout.completed",
      icon: "code",
      tone: "primary",
      fields: ORDER_FIELDS,
      footer: "source schema",
      index: 0,
    },
  },
  {
    id: "invoice-row",
    type: "schema",
    position: { x: 400, y: 36 },
    data: {
      title: "Invoice Row",
      description: "billing.invoices",
      icon: "layers",
      tone: "success",
      fields: INVOICE_FIELDS,
      footer: "target table",
      index: 1,
    },
  },
];

const MAPPER_EDGES: ShowcaseEdge[] = [
  {
    id: "m-email",
    source: "order-payload",
    sourceHandle: "customer_email",
    target: "invoice-row",
    targetHandle: "recipient",
    type: "flow",
    data: { label: "lowercase()", status: "idle" },
  },
  {
    id: "m-amount",
    source: "order-payload",
    sourceHandle: "subtotal",
    target: "invoice-row",
    targetHandle: "amount_cents",
    type: "flow",
    data: { label: "× 100", status: "active", pulse: true },
  },
  {
    id: "m-date",
    source: "order-payload",
    sourceHandle: "created_at",
    target: "invoice-row",
    targetHandle: "issued_on",
    type: "flow",
    data: { label: "toISOString()", status: "success" },
  },
];

function SchemaMapper() {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        defaultNodes={MAPPER_NODES}
        defaultEdges={MAPPER_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
      />
    </div>
  );
}

type GalleryNode = Node<{ render: () => React.ReactNode }, "gallery">;

function GalleryItem({ data }: NodeProps<GalleryNode>) {
  return <>{data.render()}</>;
}

const GALLERY_TYPES: NodeTypes = { gallery: GalleryItem };

const gallery = (id: string, x: number, y: number, render: () => React.ReactNode): GalleryNode => ({
  id,
  type: "gallery",
  position: { x, y },
  data: { render },
});

const STATE_FIELDS: readonly FlowDataField[] = [
  { id: "id", label: "id", type: "uuid", direction: "out", tone: "primary", shape: "square" },
  { id: "total", label: "total", type: "number", direction: "out", tone: "warning", shape: "square" },
  { id: "paid", label: "paid", type: "boolean", direction: "out", tone: "success", shape: "diamond" },
];

const GALLERY: GalleryNode[] = [
  gallery("ph-card", 0, 0, () => <FlowPlaceholderNode size="sm" />),
  gallery("ph-pill", 0, 70, () => <FlowPlaceholderNode variant="pill" label="Add branch" />),
  gallery("ph-circle", 70, 160, () => <FlowPlaceholderNode variant="circle" size="lg" label="Add a step" />),
  gallery("note", 260, 0, () => (
    <FlowAnnotationNode variant="note" kicker="Note" size="sm">
      Retries three times, then pages on-call.
    </FlowAnnotationNode>
  )),
  gallery("schema", 260, 130, () => (
    <FlowDataNode
      title="Invoice"
      description="billing.invoices"
      icon={<Layers />}
      badge="3 fields"
      size="sm"
      status="success"
      fields={STATE_FIELDS}
    />
  )),
  gallery("run", 540, 0, () => (
    <div className="h-36 w-60">
      <FlowGroupNode label="Running stage" icon={<Cpu />} badge="2/3" status="running" resizable={false} />
    </div>
  )),
  gallery("fail", 540, 170, () => (
    <div className="h-36 w-60">
      <FlowGroupNode label="Failed stage" icon={<ShieldCheck />} badge="1 error" status="error" resizable={false} />
    </div>
  )),
];

/** Placeholder shapes and sizes, a sticky note, typed ports, and group frames in run states. */
function ShapesAndStates() {
  return (
    <div className="h-[380px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow defaultNodes={GALLERY} nodeTypes={GALLERY_TYPES} fitView nodesConnectable={false} />
    </div>
  );
}

export const variants = {
  "Schema mapper": SchemaMapper,
  "Shapes and states": ShapesAndStates,
};

export const props = [
  {
    name: "label / targetPosition / sourcePosition",
    type: "string / Position | false",
    default: '"Add step" / Position.Left / false',
    description: "FlowPlaceholderNode: dashed invitation slot with optional handles and click handler.",
  },
  {
    name: "kicker / children",
    type: "ReactNode / ReactNode",
    description: "FlowAnnotationNode: lightweight editorial callout rendered directly on the canvas.",
  },
  {
    name: "label / badge / selected / resizable",
    type: "ReactNode / ReactNode / boolean / boolean",
    default: "selected=false, resizable=true",
    description: "FlowGroupNode: dashed zone container with themed resize handles when selected.",
  },
  {
    name: "title / fields / tone / badge / status / footer",
    type: "ReactNode / FlowDataField[] / Tone / ReactNode / FlowNodeStatus / ReactNode",
    description:
      "FlowDataNode: schema card generating aligned input, output or bidirectional field handles; every FlowNode variant and size applies.",
  },
  {
    name: "variant / size (placeholder)",
    type: "'card' | 'pill' | 'circle' / 'sm' | 'md' | 'lg'",
    default: "'card' / 'md'",
    description: "FlowPlaceholderNode: the slot's shape and size; a circle keeps the label for screen readers.",
  },
  {
    name: "variant (annotation)",
    type: "'callout' | 'note'",
    default: "'callout'",
    description: "FlowAnnotationNode: a dashed bubble, or the node's sticky-note surface.",
  },
  {
    name: "icon / actions / status (group)",
    type: "ReactNode / ReactNode / FlowNodeStatus",
    default: "status='idle'",
    description: "FlowGroupNode: header icon and buttons; the frame takes the run state of its steps.",
  },
  {
    name: "field.tone / field.shape",
    type: "FlowHandleTone / FlowHandleShape",
    description: "FlowDataField: a typed port's colour and shape.",
  },
];
