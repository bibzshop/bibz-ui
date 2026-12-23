"use client";

import "@/registry/flow/ui/flow/flow.css";

import { type EdgeTypes, type Node, type NodeProps, type NodeTypes, Position } from "@xyflow/react";
import elkWorkerUrl from "elkjs/lib/elk-worker.min.js?url";
import type * as React from "react";

import {
  Bell,
  Boxes,
  ChartLine,
  CreditCard,
  Database,
  Mail,
  Package,
  Route,
  ShieldCheck,
  ShoppingCart,
} from "@/registry/core/lib/icons";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls, type FlowLayoutProps } from "@/registry/flow/ui/flow/flow-layout";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";
import { FlowGroupNode } from "@/registry/flow/ui/flow/flow-nodes";

export const layout = "padded";

const ICONS = {
  cart: ShoppingCart,
  card: CreditCard,
  shield: ShieldCheck,
  box: Package,
  boxes: Boxes,
  route: Route,
  mail: Mail,
  bell: Bell,
  chart: ChartLine,
  db: Database,
};

type Tone = NonNullable<React.ComponentProps<typeof FlowNodeIcon>["tone"]>;
type ServiceData = { title: string; description: string; icon: keyof typeof ICONS; tone: Tone; index: number };
type ServiceNode = Node<ServiceData, "service">;
type ZoneNode = Node<{ label: string }, "zone">;

function Service({ data, sourcePosition = Position.Bottom, targetPosition = Position.Top }: NodeProps<ServiceNode>) {
  const Icon = ICONS[data.icon];
  return (
    <FlowNode index={data.index} className="w-52">
      <FlowHandle type="target" position={targetPosition} />
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowHandle type="source" position={sourcePosition} />
    </FlowNode>
  );
}

function Zone({ data, selected }: NodeProps<ZoneNode>) {
  return <FlowGroupNode label={data.label} selected={selected} resizable={false} />;
}

const NODE_TYPES: NodeTypes = { service: Service, zone: Zone };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const SERVICES: [string, string, string, keyof typeof ICONS, Tone, string?][] = [
  ["checkout", "Checkout API", "POST /orders", "cart", "primary"],
  ["orders", "Order service", "orders.created", "db", "info", "core"],
  ["payments", "Payments", "Stripe · 3DS", "card", "success", "core"],
  ["fraud", "Fraud check", "risk score < 0.7", "shield", "warning", "core"],
  ["inventory", "Inventory", "reserve stock", "boxes", "info", "fulfil"],
  ["picking", "Picking", "wave planner", "box", "muted", "fulfil"],
  ["shipping", "Shipping", "label · carrier", "route", "primary", "fulfil"],
  ["email", "Receipt email", "Postmark", "mail", "muted"],
  ["push", "Push", "APNs · FCM", "bell", "muted"],
  ["analytics", "Analytics", "events → warehouse", "chart", "muted"],
];

const LINKS: [string, string, string?][] = [
  ["checkout", "orders", "order"],
  ["orders", "fraud"],
  ["orders", "payments"],
  ["fraud", "payments", "score"],
  ["payments", "inventory", "paid"],
  ["inventory", "picking"],
  ["picking", "shipping"],
  ["payments", "email"],
  ["shipping", "push", "shipped"],
  ["shipping", "analytics"],
  ["payments", "analytics"],
];

function graph(groups: boolean) {
  const zones: ZoneNode[] = groups
    ? [
        { id: "core", type: "zone", position: { x: 0, y: 0 }, data: { label: "Order core" } },
        { id: "fulfil", type: "zone", position: { x: 0, y: 0 }, data: { label: "Fulfilment" } },
      ]
    : [];
  const services: ServiceNode[] = SERVICES.map(([id, title, description, icon, tone, zone], index) => ({
    id,
    type: "service",
    position: { x: 0, y: 0 },
    data: { title, description, icon, tone, index },
    ...(groups && zone ? { parentId: zone, extent: "parent" as const } : {}),
  }));
  const edges: FlowEdgeType[] = LINKS.map(([source, target, label]) => ({
    id: `${source}-${target}`,
    source,
    target,
    type: "flow",
    data: { label, path: "smoothstep" },
  }));
  return { nodes: [...zones, ...services] as Node[], edges };
}

function LayoutDemo({
  id,
  groups = false,
  height = 560,
  controls,
  ...options
}: FlowLayoutProps & {
  id: string;
  groups?: boolean;
  height?: number;
  controls?: React.ComponentProps<typeof FlowLayoutControls>;
}) {
  const { nodes, edges } = graph(groups);
  return (
    <div className="w-full overflow-hidden rounded-(--card-radius) border" style={{ height }}>
      <Flow
        id={id}
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        minZoom={0.2}
        fitView
      >
        <FlowLayout {...options}>
          <FlowLayoutControls {...controls} />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}

export default function FlowLayoutDemo() {
  return <LayoutDemo id="flow-layout" engine="dagre" direction="TB" height={680} />;
}

export const variants = {
  "Dagre · left to right": () => (
    <LayoutDemo
      id="flow-layout-dagre-lr"
      engine="dagre"
      direction="LR"
      height={320}
      controls={{ engines: ["dagre"] }}
    />
  ),
  "ELK · layered, groups as sub-flows": () => (
    <LayoutDemo id="flow-layout-elk-groups" engine="elk" direction="LR" groups controls={{ algorithms: ["layered"] }} />
  ),
  "ELK · tree, bottom to top": () => (
    <LayoutDemo id="flow-layout-elk-tree" engine="elk" algorithm="mrtree" direction="BT" />
  ),
  "ELK · force": () => (
    <LayoutDemo id="flow-layout-elk-force" engine="elk" algorithm="force" spacing={60} controls={{ directions: [] }} />
  ),
  "ELK · stress, in a web worker": () => (
    <LayoutDemo
      id="flow-layout-elk-worker"
      engine="elk"
      algorithm="stress"
      spacing={60}
      elkWorkerUrl={elkWorkerUrl}
      controls={{ directions: [] }}
    />
  ),
};

export const props = [
  {
    name: "engine",
    type: '"dagre" | "elk"',
    default: '"dagre"',
    description: "Layout engine, lazy-loaded on first run.",
  },
  {
    name: "direction",
    type: '"TB" | "LR" | "BT" | "RL"',
    default: '"TB"',
    description: "Flow direction; also sets each node's sourcePosition and targetPosition.",
  },
  {
    name: "algorithm",
    type: '"layered" | "mrtree" | "force" | "stress" | "radial" | "box" | "rectpacking"',
    default: '"layered"',
    description: "ELK algorithm. Groups (parentId) are laid out as sub-flows; only layered routes edges across them.",
  },
  { name: "spacing", type: "number", default: "40", description: "Gap between neighbouring nodes, px." },
  { name: "rankSpacing", type: "number", default: "spacing × 1.5", description: "Gap between layers, px." },
  {
    name: "elkWorkerUrl",
    type: "string",
    description: "URL of elkjs/lib/elk-worker.min.js: run ELK in a web worker instead of the main thread.",
  },
  {
    name: "auto / animate",
    type: "boolean",
    default: "true",
    description: "Lay out on measure and on change; move nodes with the style's tempo.",
  },
  {
    name: "fitView",
    type: "boolean | { padding, minZoom, maxZoom }",
    default: "true",
    description: "Fit the view after a layout, with the canvas's fitViewOptions or these.",
  },
  {
    name: "ignore / transform",
    type: "(node) => boolean / (nodes) => nodes",
    description: "Leave nodes out of the layout; adjust the result before it animates (lanes, pins).",
  },
];
