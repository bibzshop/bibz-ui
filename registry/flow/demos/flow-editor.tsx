"use client";

import "@/registry/flow/ui/flow/flow.css";

import { FlowEditor, FlowEditorCanvas, FlowEditorToolbar } from "@/registry/flow/ui/flow/editor/flow-editor";
import { FlowInspector } from "@/registry/flow/ui/flow/editor/flow-inspector";
import { FlowPalette } from "@/registry/flow/ui/flow/editor/flow-palette";
import { FlowRunPanel } from "@/registry/flow/ui/flow/editor/flow-run-panel";
import type { FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import type { FlowKindNodeType } from "@/registry/flow/ui/flow/kinds/flow-kinds";

const NODES: FlowKindNodeType[] = [
  {
    id: "order",
    type: "trigger",
    position: { x: 180, y: 0 },
    data: { label: "New order", params: { source: "event", event: "order.created" } },
  },
  {
    id: "customer",
    type: "http",
    position: { x: 160, y: 130 },
    data: { label: "Fetch customer", params: { method: "GET", url: "https://api.shop.dev/customers/{{id}}" } },
  },
  {
    id: "vip",
    type: "condition",
    position: { x: 160, y: 320 },
    data: { label: "VIP customer?", params: { expression: "{{ $json.orders }} > 10" } },
  },
  {
    id: "gift",
    type: "code",
    position: { x: -80, y: 520 },
    data: { label: "Add a gift" },
  },
  {
    id: "wait",
    type: "delay",
    position: { x: 400, y: 540 },
    data: { label: "Wait a day", params: { amount: 1, unit: "days" } },
  },
  { id: "done", type: "output", position: { x: 190, y: 760 }, data: { label: "Done" } },
];

const EDGES: FlowEdgeType[] = [
  { id: "e1", source: "order", target: "customer", type: "flow" },
  { id: "e2", source: "customer", target: "vip", type: "flow" },
  { id: "e3", source: "vip", sourceHandle: "true", target: "gift", type: "flow" },
  { id: "e4", source: "vip", sourceHandle: "false", target: "wait", type: "flow" },
  { id: "e5", source: "gift", target: "done", type: "flow" },
  { id: "e6", source: "wait", target: "done", type: "flow" },
];

export default function FlowEditorDemo() {
  return (
    <FlowEditor direction="TB" className="h-[680px] rounded-(--card-radius) border">
      <FlowPalette />
      <FlowEditorCanvas defaultNodes={NODES} defaultEdges={EDGES} fitView controls snap>
        <FlowEditorToolbar />
        <FlowRunPanel />
      </FlowEditorCanvas>
      <FlowInspector />
    </FlowEditor>
  );
}

export const layout = "padded";

const AGENT_NODES: FlowKindNodeType[] = [
  {
    id: "chat",
    type: "trigger",
    position: { x: 0, y: 0 },
    data: { label: "Chat message", params: { source: "event", event: "chat.message" } },
  },
  { id: "agent", type: "agent", position: { x: 340, y: -40 }, data: { label: "Assistant" } },
  { id: "model", type: "model", position: { x: 260, y: 260 }, data: {} },
  {
    id: "search",
    type: "tool",
    position: { x: 480, y: 260 },
    data: { label: "Search docs", params: { name: "search_docs" } },
  },
  { id: "reply", type: "output", position: { x: 720, y: 20 }, data: { label: "Reply", params: { format: "text" } } },
];

const AGENT_EDGES: FlowEdgeType[] = [
  { id: "a1", source: "chat", target: "agent", type: "flow" },
  {
    id: "a2",
    source: "model",
    sourceHandle: "model",
    target: "agent",
    targetHandle: "model",
    type: "flow",
    data: { dash: "dashed" },
  },
  {
    id: "a3",
    source: "search",
    sourceHandle: "tool",
    target: "agent",
    targetHandle: "tools",
    type: "flow",
    data: { dash: "dashed" },
  },
  { id: "a4", source: "agent", target: "reply", type: "flow" },
];

/* No sidebars: the canvas, its menu (right-click), the keyboard and a run. */
function CanvasOnly() {
  return (
    <FlowEditor className="h-[520px] rounded-(--card-radius) border" speed={1.5}>
      <FlowEditorCanvas defaultNodes={AGENT_NODES} defaultEdges={AGENT_EDGES} fitView>
        <FlowEditorToolbar position="bottom-left" />
        <FlowRunPanel log={false} position="top-right" />
      </FlowEditorCanvas>
    </FlowEditor>
  );
}

export const variants = { "Canvas only": CanvasOnly };

export const props = [
  {
    name: "kinds / direction / editable",
    type: "Record<string, FlowKindSpec> / 'LR' | 'TB' / boolean",
    default: "FLOW_KINDS / 'LR' / true",
    description: "FlowEditor: the catalogue the palette, nodes and inspector share.",
  },
  {
    name: "execute / speed",
    type: "(ctx) => Promise<FlowRunResult | undefined> / number",
    default: "simulateFlowNode / 1",
    description:
      "FlowEditor: runs one node (ctx: node, params, input, signal, wait, stream, report); return status, output, branches, note.",
  },
  {
    name: "historyLimit / shortcuts",
    type: "number / boolean",
    default: "100 / true",
    description: "FlowEditor: undo depth; ⌘Z ⇧⌘Z ⌘C ⌘X ⌘V ⌘D ⌘A, D to disable, ⌘↵ to run.",
  },
  {
    name: "menu / acyclic",
    type: "boolean / boolean",
    default: "true / false",
    description: "FlowEditorCanvas (plus every Flow prop): the right-click menu; refuse edges that close a loop.",
  },
  {
    name: "categories / kinds / search / compact",
    type: "FlowKindCategory[] / string[] / boolean / boolean",
    description: "FlowPalette: which kinds to list, with or without search and descriptions.",
  },
  {
    name: "empty",
    type: "ReactNode",
    description: "FlowInspector: what shows with nothing selected (default: a hint and the shortcuts).",
  },
  {
    name: "log",
    type: "boolean",
    default: "true",
    description: "FlowRunPanel: show the step log under the run controls.",
  },
  {
    name: "useFlowEditor()",
    type: "{ history, clipboard, run, addNode }",
    description: "Everything the parts use, for a toolbar or a shortcut of your own.",
  },
];
