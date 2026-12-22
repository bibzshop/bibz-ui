"use client";
/**
 * Flow agent builder — an AI agent workflow editor, LangGraph / n8n-like: a
 * chat trigger, a triage agent that routes by intent to a refund agent (with
 * its own model and tools, behind a human approval), a docs search or a
 * hand-off. Palette, inspector, right-click menu, undo, typed ports (a model
 * only into a model port), and a test run that streams the agents' answers.
 * The fixtures at the top are the only data; pass your graph and your runner.
 *
 *   <FlowAgentBuilder nodes={graph.nodes} edges={graph.edges} execute={callAgent} onPublish={save} />
 */
import { type ReactFlowJsonObject, useNodesStore, useReactFlow } from "@xyflow/react";
import * as React from "react";

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Bot, Play, Rocket } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { FlowEditor, FlowEditorCanvas, FlowEditorToolbar } from "@/registry/flow/ui/flow/editor/flow-editor";
import { useFlowEditor } from "@/registry/flow/ui/flow/editor/flow-editor-context";
import { FlowInspector } from "@/registry/flow/ui/flow/editor/flow-inspector";
import { FlowPalette } from "@/registry/flow/ui/flow/editor/flow-palette";
import { FlowRunPanel } from "@/registry/flow/ui/flow/editor/flow-run-panel";
import type { FlowExecutor } from "@/registry/flow/ui/flow/editor/use-flow-run";
import type { FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import type { FlowKindNodeType } from "@/registry/flow/ui/flow/kinds/flow-kinds";

// ── Data ────────────────────────────────────────────────────────────────────

const n = (id: string, type: string, x: number, y: number, data: FlowKindNodeType["data"] = {}): FlowKindNodeType => ({
  id,
  type,
  position: { x, y },
  data,
});

const e = (source: string, target: string, sourceHandle?: string, targetHandle?: string): FlowEdgeType => ({
  id: `${source}-${sourceHandle ?? "out"}-${target}-${targetHandle ?? "in"}`,
  source,
  target,
  sourceHandle,
  targetHandle,
  type: "flow",
  data: targetHandle && targetHandle !== "in" ? { dash: "dashed" } : {},
});

const NODES: FlowKindNodeType[] = [
  n("chat", "trigger", 0, 60, { label: "Chat message", params: { source: "event", event: "chat.message" } }),
  n("triage", "agent", 290, 10, {
    label: "Triage agent",
    params: {
      prompt: "Read the message and name the intent: refund, question or other.",
      streaming: false,
      maxSteps: 2,
    },
  }),
  n("sonnet", "model", 210, 300, { label: "Claude Sonnet", params: { provider: "anthropic", model: "claude-sonnet" } }),
  n("history", "memory", 420, 300, { label: "Conversation", params: { store: "redis", size: 20 } }),
  n("intent", "switch", 590, 20, {
    label: "Intent",
    params: { field: "{{ $json.intent }}", cases: ["refund", "question"], fallback: true },
  }),
  n("refunder", "agent", 900, -330, {
    label: "Refund agent",
    params: { prompt: "Check the order, then refund within policy. Explain the decision.", streaming: true },
  }),
  n("haiku", "model", 680, -90, { label: "Claude Haiku", params: { provider: "anthropic", model: "claude-haiku" } }),
  n("lookup", "tool", 890, -90, { label: "Look up order", params: { name: "lookup_order" } }),
  n("refund", "tool", 1100, -90, { label: "Issue refund", params: { name: "issue_refund" } }),
  n("signoff", "approval", 1210, -330, {
    label: "Refund over €100",
    params: { approvers: ["finance@acme.dev"], timeout: "4h" },
  }),
  n("docs", "http", 900, 90, {
    label: "Search docs",
    params: { method: "POST", url: "https://search.acme.dev/v1/query", auth: "bearer" },
  }),
  n("human", "subflow", 900, 310, { label: "Hand to a human", params: { flow: "open-support-ticket", wait: false } }),
  n("reply", "output", 1520, 40, { label: "Reply", params: { format: "text" } }),
];

const EDGES: FlowEdgeType[] = [
  e("chat", "triage"),
  e("sonnet", "triage", "model", "model"),
  e("history", "triage", "memory", "memory"),
  e("triage", "intent"),
  e("intent", "refunder", "case:refund"),
  e("intent", "docs", "case:question"),
  e("intent", "human", "default"),
  e("haiku", "refunder", "model", "model"),
  e("lookup", "refunder", "tool", "tools"),
  e("refund", "refunder", "tool", "tools"),
  e("refunder", "signoff"),
  e("signoff", "reply", "approved"),
  e("signoff", "reply", "rejected"),
  e("docs", "reply"),
  e("human", "reply"),
];

// ── Header ──────────────────────────────────────────────────────────────────

function Header({
  name,
  onPublish,
}: {
  name: string;
  onPublish?: (graph: ReactFlowJsonObject<FlowKindNodeType, FlowEdgeType>) => void;
}) {
  const { run, history } = useFlowEditor();
  const { toObject } = useReactFlow<FlowKindNodeType, FlowEdgeType>();
  const [published, setPublished] = React.useState(false);
  const dirty = history.canUndo;
  return (
    <header className="flex items-center gap-3 border-b bg-surface-base surface-base px-4 py-2.5">
      <span
        aria-hidden
        className="grid size-8 place-items-center rounded-(--button-radius) bg-primary/12 text-primary [&_svg]:size-4"
      >
        <Bot />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-sm font-medium type-display">{name}</h2>
        <p className="truncate text-xs text-muted-foreground">Answers refunds and questions</p>
      </div>
      <Badge variant={published && !dirty ? "default" : "outline"} className="max-sm:hidden">
        {published && !dirty ? "Live" : "Draft"}
      </Badge>
      <Button variant="outline" size="sm" disabled={run.running} onClick={run.start}>
        <Play />
        <span className="max-sm:sr-only">{run.running ? "Running…" : "Test run"}</span>
      </Button>
      <Button
        size="sm"
        onClick={() => {
          onPublish?.(toObject());
          history.clear();
          setPublished(true);
        }}
      >
        <Rocket />
        Publish
      </Button>
    </header>
  );
}

/** The run is started from the header: the panel shows once there is one to follow. */
function RunPanel() {
  const { run } = useFlowEditor();
  return run.outcome === "idle" ? null : <FlowRunPanel position="bottom-center" />;
}

/** The settings of what is selected; nothing selected, the canvas has the room. */
function Inspector() {
  const selected = useNodesStore((s) => s.nodes.some((node) => node.selected));
  return selected ? <FlowInspector /> : null;
}

// ── Block ───────────────────────────────────────────────────────────────────

export interface FlowAgentBuilderProps {
  name?: string;
  nodes?: FlowKindNodeType[];
  edges?: FlowEdgeType[];
  /** Runs one node (call your model, your tools). Default: a simulation. */
  execute?: FlowExecutor;
  onPublish?: (graph: ReactFlowJsonObject<FlowKindNodeType, FlowEdgeType>) => void;
  className?: string;
}

export function FlowAgentBuilder({
  name = "Support agent",
  nodes = NODES,
  edges = EDGES,
  execute,
  onPublish,
  className,
}: FlowAgentBuilderProps) {
  const phone = useIsMobile();
  return (
    <FlowEditor
      execute={execute}
      className={cn(
        "h-[clamp(30rem,calc(100dvh-6rem),46rem)] flex-col rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Header name={name} onPublish={onPublish} />
      <div className="flex min-h-0 flex-1">
        <FlowPalette categories={["ai", "trigger", "logic", "action", "human", "io"]} compact className="w-56" />
        <FlowEditorCanvas
          defaultNodes={nodes}
          defaultEdges={edges}
          fitView
          fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
        >
          <FlowEditorToolbar />
          <RunPanel />
        </FlowEditorCanvas>
        <Inspector />
      </div>
    </FlowEditor>
  );
}
