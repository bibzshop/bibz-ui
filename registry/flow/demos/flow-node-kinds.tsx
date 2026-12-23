"use client";

import "@/registry/flow/ui/flow/flow.css";

import type { EdgeTypes } from "@xyflow/react";

import { Flow } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FLOW_KIND_NODE_TYPES } from "@/registry/flow/ui/flow/kinds/flow-kind-node";
import { type FlowKindNodeType, FlowKinds } from "@/registry/flow/ui/flow/kinds/flow-kinds";

const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const node = (
  id: string,
  type: string,
  x: number,
  y: number,
  data: FlowKindNodeType["data"] = {},
): FlowKindNodeType => ({ id, type, position: { x, y }, data });

const edge = (
  source: string,
  target: string,
  sourceHandle?: string,
  targetHandle?: string,
  data: FlowEdgeType["data"] = {},
): FlowEdgeType => ({
  id: `${source}.${sourceHandle ?? "out"}-${target}.${targetHandle ?? "in"}`,
  source,
  target,
  sourceHandle,
  targetHandle,
  type: "flow",
  data,
});

/* Every kind of the catalogue, wired as one support-ticket workflow. */
const NODES: FlowKindNodeType[] = [
  node("trigger", "trigger", 0, 0, {
    label: "New ticket",
    params: { source: "webhook", method: "POST", path: "/hooks/ticket" },
  }),
  node("priority", "condition", 340, -10, {
    label: "High priority?",
    params: { expression: "{{ $json.priority }} === 'high'" },
  }),
  node("agent", "agent", 700, -220, { label: "Support agent" }),
  node("model", "model", 620, 120),
  node("tool", "tool", 830, 120, { params: { name: "search_docs", description: "Search the docs." } }),
  node("memory", "memory", 1040, 120),
  node("approval", "approval", 1060, -230, { label: "Refund sign-off" }),
  node("refund", "http", 1400, -280, {
    label: "Refund order",
    params: { method: "POST", url: "https://api.shop.dev/refunds", auth: "bearer", onError: true },
  }),
  node("route", "switch", 700, 300, { label: "Route by plan" }),
  node("wait", "delay", 1060, 280, { params: { amount: 2, unit: "hours" } }),
  node("enrich", "code", 1060, 400, { label: "Enrich ticket" }),
  node("escalate", "subflow", 1060, 640, { params: { flow: "escalate-to-team", wait: false } }),
  node("join", "merge", 1420, 300, { label: "Join", params: { inputs: 3, mode: "wait for all" } }),
  node("backlog", "input", 0, 640, { label: "Backlog import", params: { fields: ["id", "plan"] } }),
  node("batches", "loop", 340, 600, { label: "Each 50", params: { items: "{{ $json.tickets }}", batch: 50 } }),
  node("store", "database", 700, 760, {
    label: "Save tickets",
    params: { engine: "postgres", operation: "upsert", query: "insert into tickets …\non conflict (id) do update" },
  }),
  node("done", "output", 1780, 60, { label: "Reply" }),
];

const EDGES: FlowEdgeType[] = [
  edge("trigger", "priority"),
  edge("priority", "agent", "true"),
  edge("priority", "route", "false"),
  edge("model", "agent", "model", "model", { dash: "dashed" }),
  edge("tool", "agent", "tool", "tools", { dash: "dashed" }),
  edge("memory", "agent", "memory", "memory", { dash: "dashed" }),
  edge("agent", "approval"),
  edge("approval", "refund", "approved"),
  edge("approval", "done", "rejected"),
  edge("refund", "done"),
  edge("route", "wait", "case:free"),
  edge("route", "enrich", "case:pro"),
  edge("route", "escalate", "case:team"),
  edge("wait", "join", undefined, "in-1"),
  edge("enrich", "join", undefined, "in-2"),
  edge("batches", "join", "done", "in-3"),
  edge("join", "done"),
  edge("backlog", "batches"),
  edge("batches", "store", "each"),
];

export default function FlowNodeKindsDemo() {
  return (
    <div className="h-[640px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow
        defaultNodes={NODES}
        defaultEdges={EDGES}
        nodeTypes={FLOW_KIND_NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        // The whole graph is a map; its nodes are what this page shows.
        fitViewOptions={{ minZoom: 0.7 }}
        controls
      />
    </div>
  );
}

export const layout = "padded";

/* Top to bottom, read-only, with run states. */
const CHAIN: FlowKindNodeType[] = [
  node("t", "trigger", 0, 0, {
    label: "Every weekday",
    status: "success",
    params: { source: "schedule", cron: "0 9 * * 1-5" },
  }),
  node("q", "database", 0, 140, { label: "Overdue invoices", status: "success" }),
  node("c", "condition", 0, 360, {
    label: "Over €500?",
    status: "running",
    params: { expression: "{{ $json.amount }} > 500" },
  }),
  node("h", "http", -170, 560, {
    label: "Call the client",
    status: "pending",
    params: { method: "POST", url: "https://api.crm.dev/tasks" },
  }),
  node("m", "agent", 170, 560, { label: "Draft a reminder", status: "disabled", disabled: true }),
];

const CHAIN_EDGES: FlowEdgeType[] = [
  edge("t", "q", undefined, undefined, { status: "success" }),
  edge("q", "c", undefined, undefined, { status: "active", pulse: true }),
  edge("c", "h", "true"),
  edge("c", "m", "false", undefined, { status: "muted" }),
];

function TopToBottom() {
  return (
    <div className="h-[640px] w-full overflow-hidden rounded-(--card-radius) border">
      <FlowKinds direction="TB" editable={false}>
        <Flow
          defaultNodes={CHAIN}
          defaultEdges={CHAIN_EDGES}
          nodeTypes={FLOW_KIND_NODE_TYPES}
          edgeTypes={EDGE_TYPES}
          nodesConnectable={false}
          fitView
        />
      </FlowKinds>
    </div>
  );
}

export const variants = { "Top to bottom, read-only": TopToBottom };

export const props = [
  {
    name: "FLOW_KINDS",
    type: "Record<string, FlowKindSpec>",
    description:
      "The catalogue: trigger, http, condition, switch, loop, delay, merge, code, database, agent, model, tool, memory, approval, subflow, input, output.",
  },
  {
    name: "FLOW_KIND_NODE_TYPES / flowKindNodeTypes(kinds)",
    type: "NodeTypes",
    description: "Every kind drawn by FlowKindNode; pass it as `nodeTypes` (memoise the second).",
  },
  {
    name: "node.type / data",
    type: "string / { label?, description?, params?, disabled?, status? }",
    description:
      "The kind, then the title, subtitle, params (merged over the kind's defaults), off switch and a fixed state.",
  },
  {
    name: "kinds / direction / editable",
    type: "Record<string, FlowKindSpec> / 'LR' | 'TB' / boolean",
    default: "FLOW_KINDS / 'LR' / true",
    description: "FlowKinds: the catalogue, the main ports' axis, and whether inline fields are controls or text.",
  },
  {
    name: "defineFlowKind(spec)",
    type: "FlowKindSpec",
    description:
      "A kind of your own: label, category, icon (or iconFor), tone, variant, params, fields, inline, inputs(params), outputs(params), subtitle, badge, rows, preview.",
  },
  {
    name: "FlowPortSpec",
    type: "{ id, label?, type?, side?: 'main' | 'aux', max?, tone? }",
    description:
      "A port. Its type (flow, data, text, number, boolean, model, tool, memory, any) sets its look and what it accepts.",
  },
];
