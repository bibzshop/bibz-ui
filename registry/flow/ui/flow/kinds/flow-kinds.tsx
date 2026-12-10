/**
 * Flow kinds — the catalogue of workflow node kinds and the context that
 * serves it. A kind is a spec (`FlowKindSpec`): label, category, icon, tone,
 * default params, the fields an inspector edits, the rows a node shows, its
 * ports (from its params: a switch has one output per case). `FLOW_KINDS`
 * holds seventeen: trigger, http, condition, switch, loop, delay, merge, code,
 * database, agent, model, tool, memory, approval, subflow, input, output.
 *
 * `<FlowKinds kinds direction editable>` hands a catalogue (yours, or
 * `{ ...FLOW_KINDS, mine: defineFlowKind(…) }`) to the nodes, the palette and
 * the inspector below it. `createFlowKindNode(kind, position)` makes a node.
 * `FlowRunStateContext` holds a `FlowRunStore`: how a runner (`useFlowRun` in
 * `flow-editor`) tells the nodes their live state without touching the graph;
 * a node re-renders only when its own entry changes.
 */
"use client";

import type { Node, XYPosition } from "@xyflow/react";
import * as React from "react";

import {
  Bot,
  CalendarClock,
  Code2,
  Cpu,
  Database,
  GitBranch,
  GitMerge,
  Globe,
  Hourglass,
  LogIn,
  LogOut,
  type LucideIcon,
  MemoryStick,
  MousePointerClick,
  Radio,
  Repeat,
  Split,
  UserCheck,
  Webhook,
  Workflow,
  Wrench,
} from "@/registry/core/lib/icons";
import type { FlowNodeStatus, FlowNodeVariant } from "@/registry/flow/ui/flow/flow-node";
import type { FlowPortSpec } from "@/registry/flow/ui/flow/kinds/flow-ports";

/* ── data ───────────────────────────────────────────────────────────────── */

export type FlowParamValue = string | number | boolean | string[];
export type FlowParams = Record<string, FlowParamValue | undefined>;

export type FlowKindData = {
  /** Replaces the kind's label as the node title. */
  label?: string;
  /** Replaces the kind's subtitle. */
  description?: string;
  params?: FlowParams;
  /** Skipped by a run, drawn greyed out. */
  disabled?: boolean;
  /** A fixed state (a run overrides it). */
  status?: FlowNodeStatus;
} & Record<string, unknown>;

export type FlowKindNodeType = Node<FlowKindData>;

export type FlowKindTone = "primary" | "muted" | "success" | "warning" | "info" | "destructive";
export type FlowKindCategory = "trigger" | "action" | "logic" | "data" | "ai" | "human" | "io";

export const FLOW_KIND_CATEGORIES: Record<FlowKindCategory, string> = {
  trigger: "Triggers",
  action: "Actions",
  logic: "Logic",
  data: "Data",
  ai: "AI",
  human: "Human",
  io: "Input & output",
};

export type FlowParamOption = string | { value: string; label: string };

export interface FlowParamField {
  key: string;
  label: string;
  type: "text" | "textarea" | "code" | "number" | "select" | "switch" | "list";
  options?: readonly FlowParamOption[];
  placeholder?: string;
  description?: string;
  min?: number;
  max?: number;
  step?: number;
  /** Show the field only when this holds. */
  when?: (params: FlowParams) => boolean;
}

export interface FlowParamRow {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}

/** What a runner says about a node while it runs (`FlowRunStateContext`). */
export interface FlowNodeRunState {
  status: FlowNodeStatus;
  /** A short result line for the footer ("200 OK · 412 ms"). */
  note?: string;
  /** Text streamed so far (an agent's answer). */
  stream?: string;
  output?: unknown;
}

export interface FlowKindSpec {
  kind: string;
  label: string;
  description: string;
  category: FlowKindCategory;
  icon: LucideIcon;
  /** An icon that follows the params (a trigger's source). */
  iconFor?: (params: FlowParams) => LucideIcon | undefined;
  tone: FlowKindTone;
  /** The `FlowNode` shape. Default `"card"`. */
  variant?: FlowNodeVariant;
  /** Default params of a new node. */
  params: FlowParams;
  /** What the inspector edits. */
  fields: readonly FlowParamField[];
  /** Field keys edited inside the node itself. */
  inline?: readonly string[];
  inputs: (params: FlowParams) => FlowPortSpec[];
  outputs: (params: FlowParams) => FlowPortSpec[];
  /** The line under the title. */
  subtitle?: (params: FlowParams) => string | undefined;
  /** A tag at the end of the header. */
  badge?: (params: FlowParams) => string | undefined;
  /** Read-only rows in the body. */
  rows?: (params: FlowParams) => FlowParamRow[];
  /** A preview of a long param (code, a query, a prompt). */
  preview?: (params: FlowParams) => string | undefined;
}

/** Identity, typed: `defineFlowKind({ kind: "slack", … })`. */
const defineFlowKind = (spec: FlowKindSpec): FlowKindSpec => spec;

/* ── the catalogue ──────────────────────────────────────────────────────── */

const IN: FlowPortSpec[] = [{ id: "in" }];
const OUT: FlowPortSpec[] = [{ id: "out" }];
const none = (): FlowPortSpec[] => [];
const one = (ports: FlowPortSpec[]) => () => ports;
const str = (v: FlowParamValue | undefined, fallback = "") => (v === undefined ? fallback : String(v));
const list = (v: FlowParamValue | undefined): string[] => (Array.isArray(v) ? v : []);

const TRIGGER_ICON: Record<string, LucideIcon> = {
  webhook: Webhook,
  schedule: CalendarClock,
  event: Radio,
  manual: MousePointerClick,
};

const FLOW_KINDS: Record<string, FlowKindSpec> = {
  trigger: defineFlowKind({
    kind: "trigger",
    label: "Trigger",
    description: "Starts the workflow: a webhook, a schedule, an event or a click.",
    category: "trigger",
    icon: Webhook,
    iconFor: (p) => TRIGGER_ICON[str(p.source)],
    tone: "primary",
    params: { source: "webhook", method: "POST", path: "/hooks/new", cron: "0 9 * * 1-5", event: "order.created" },
    fields: [
      { key: "source", label: "Source", type: "select", options: ["webhook", "schedule", "event", "manual"] },
      {
        key: "method",
        label: "Method",
        type: "select",
        options: ["GET", "POST", "PUT"],
        when: (p) => p.source === "webhook",
      },
      { key: "path", label: "Path", type: "text", placeholder: "/hooks/…", when: (p) => p.source === "webhook" },
      {
        key: "cron",
        label: "Cron",
        type: "text",
        placeholder: "0 9 * * 1-5",
        when: (p) => p.source === "schedule",
      },
      { key: "event", label: "Event", type: "text", placeholder: "order.created", when: (p) => p.source === "event" },
    ],
    inputs: none,
    outputs: one(OUT),
    subtitle: (p) =>
      p.source === "webhook"
        ? `${str(p.method)} ${str(p.path)}`
        : p.source === "schedule"
          ? str(p.cron)
          : p.source === "event"
            ? str(p.event)
            : "On click",
    badge: (p) => str(p.source),
  }),
  http: defineFlowKind({
    kind: "http",
    label: "HTTP request",
    description: "Calls an API and passes the response on.",
    category: "action",
    icon: Globe,
    tone: "info",
    params: { method: "GET", url: "https://api.example.com/v1/items", auth: "none", onError: false },
    fields: [
      { key: "method", label: "Method", type: "select", options: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
      { key: "url", label: "URL", type: "text", placeholder: "https://…" },
      { key: "auth", label: "Auth", type: "select", options: ["none", "bearer", "basic", "oauth2"] },
      { key: "onError", label: "Error output", type: "switch", description: "Route failures to their own branch." },
    ],
    inline: ["method", "url"],
    inputs: one(IN),
    outputs: (p) =>
      p.onError
        ? [
            { id: "out", label: "success" },
            { id: "error", label: "error", tone: "destructive" },
          ]
        : OUT,
    badge: (p) => (p.auth && p.auth !== "none" ? str(p.auth) : undefined),
  }),
  condition: defineFlowKind({
    kind: "condition",
    label: "If / else",
    description: "Sends items down the true or the false branch.",
    category: "logic",
    icon: GitBranch,
    tone: "warning",
    params: { expression: "{{ $json.total }} > 100" },
    fields: [{ key: "expression", label: "Condition", type: "text", placeholder: "{{ $json.x }} === true" }],
    inline: ["expression"],
    inputs: one(IN),
    outputs: one([
      { id: "true", label: "true", tone: "success" },
      { id: "false", label: "false", tone: "destructive" },
    ]),
  }),
  switch: defineFlowKind({
    kind: "switch",
    label: "Switch",
    description: "Routes each item to the branch whose case matches.",
    category: "logic",
    icon: Split,
    tone: "warning",
    params: { field: "{{ $json.plan }}", cases: ["free", "pro", "team"], fallback: true },
    fields: [
      { key: "field", label: "Value", type: "text" },
      { key: "cases", label: "Cases", type: "list", description: "One output per case." },
      { key: "fallback", label: "Default branch", type: "switch" },
    ],
    inputs: one(IN),
    outputs: (p) => [
      ...list(p.cases).map((c) => ({ id: `case:${c}`, label: c })),
      ...(p.fallback ? [{ id: "default", label: "default", tone: "muted" as const }] : []),
    ],
    rows: (p) => [{ label: "on", value: str(p.field), mono: true }],
  }),
  loop: defineFlowKind({
    kind: "loop",
    label: "Loop",
    description: "Runs the branch once per item, in batches, then continues.",
    category: "logic",
    icon: Repeat,
    tone: "warning",
    params: { items: "{{ $json.rows }}", batch: 10 },
    fields: [
      { key: "items", label: "Items", type: "text" },
      { key: "batch", label: "Batch size", type: "number", min: 1, max: 1000 },
    ],
    inputs: one(IN),
    outputs: one([
      { id: "each", label: "each batch", tone: "primary" },
      { id: "done", label: "done" },
    ]),
    rows: (p) => [{ label: "over", value: str(p.items), mono: true }],
    badge: (p) => `× ${str(p.batch, "1")}`,
  }),
  delay: defineFlowKind({
    kind: "delay",
    label: "Wait",
    description: "Pauses the run for a while, or until a date.",
    category: "logic",
    icon: Hourglass,
    tone: "muted",
    variant: "compact",
    params: { amount: 5, unit: "minutes" },
    fields: [
      { key: "amount", label: "Amount", type: "number", min: 0 },
      { key: "unit", label: "Unit", type: "select", options: ["seconds", "minutes", "hours", "days"] },
    ],
    inputs: one(IN),
    outputs: one(OUT),
    subtitle: (p) => `${str(p.amount)} ${str(p.unit)}`,
  }),
  merge: defineFlowKind({
    kind: "merge",
    label: "Merge",
    description: "Waits for its inputs and joins them into one stream.",
    category: "logic",
    icon: GitMerge,
    tone: "warning",
    params: { inputs: 2, mode: "append" },
    fields: [
      { key: "inputs", label: "Inputs", type: "number", min: 2, max: 6 },
      { key: "mode", label: "Mode", type: "select", options: ["append", "by key", "wait for all"] },
    ],
    inputs: (p) =>
      Array.from({ length: Math.min(6, Math.max(2, Number(p.inputs) || 2)) }, (_, i) => ({
        id: `in-${i + 1}`,
        label: `input ${i + 1}`,
        max: 1,
      })),
    outputs: one(OUT),
    subtitle: (p) => str(p.mode),
  }),
  code: defineFlowKind({
    kind: "code",
    label: "Code",
    description: "Runs your JavaScript or Python on the items.",
    category: "action",
    icon: Code2,
    tone: "info",
    params: {
      language: "javascript",
      code: "return items.map((item) => ({\n  ...item,\n  email: item.email.toLowerCase(),\n}));",
    },
    fields: [
      { key: "language", label: "Language", type: "select", options: ["javascript", "python"] },
      { key: "code", label: "Code", type: "code" },
    ],
    inputs: one(IN),
    outputs: one(OUT),
    badge: (p) => (p.language === "python" ? "py" : "js"),
    preview: (p) => str(p.code),
  }),
  database: defineFlowKind({
    kind: "database",
    label: "Database",
    description: "Reads or writes rows with a query.",
    category: "data",
    icon: Database,
    tone: "success",
    params: { engine: "postgres", operation: "select", query: "select id, email, plan\nfrom users\nwhere active" },
    fields: [
      { key: "engine", label: "Engine", type: "select", options: ["postgres", "mysql", "sqlite", "mongodb"] },
      { key: "operation", label: "Operation", type: "select", options: ["select", "insert", "upsert", "delete"] },
      { key: "query", label: "Query", type: "code" },
    ],
    inputs: one(IN),
    outputs: one(OUT),
    subtitle: (p) => `${str(p.operation)} · ${str(p.engine)}`,
    preview: (p) => str(p.query),
  }),
  agent: defineFlowKind({
    kind: "agent",
    label: "AI agent",
    description: "An LLM that reasons, calls its tools and answers.",
    category: "ai",
    icon: Bot,
    tone: "primary",
    params: { prompt: "You are a support agent. Answer from the docs, cite sources.", streaming: true, maxSteps: 6 },
    fields: [
      { key: "prompt", label: "System prompt", type: "textarea" },
      { key: "maxSteps", label: "Max steps", type: "number", min: 1, max: 50 },
      { key: "streaming", label: "Stream the answer", type: "switch" },
    ],
    inputs: one([
      { id: "in" },
      { id: "model", label: "Model", type: "model", side: "aux", max: 1 },
      { id: "tools", label: "Tools", type: "tool", side: "aux" },
      { id: "memory", label: "Memory", type: "memory", side: "aux", max: 1 },
    ]),
    outputs: one(OUT),
    preview: (p) => str(p.prompt),
    badge: (p) => (p.streaming ? "stream" : undefined),
  }),
  model: defineFlowKind({
    kind: "model",
    label: "Chat model",
    description: "The LLM an agent thinks with.",
    category: "ai",
    icon: Cpu,
    tone: "primary",
    variant: "compact",
    params: { provider: "anthropic", model: "claude-sonnet", temperature: 0.2 },
    fields: [
      { key: "provider", label: "Provider", type: "select", options: ["anthropic", "openai", "mistral", "ollama"] },
      { key: "model", label: "Model", type: "text" },
      { key: "temperature", label: "Temperature", type: "number", min: 0, max: 2, step: 0.1 },
    ],
    inputs: none,
    outputs: one([{ id: "model", type: "model", side: "aux" }]),
    subtitle: (p) => str(p.model),
  }),
  tool: defineFlowKind({
    kind: "tool",
    label: "Tool",
    description: "A function an agent may call.",
    category: "ai",
    icon: Wrench,
    tone: "warning",
    variant: "compact",
    params: { name: "search_docs", description: "Search the product docs." },
    fields: [
      { key: "name", label: "Name", type: "text" },
      { key: "description", label: "Description", type: "textarea" },
    ],
    inputs: none,
    outputs: one([{ id: "tool", type: "tool", side: "aux" }]),
    subtitle: (p) => str(p.name),
  }),
  memory: defineFlowKind({
    kind: "memory",
    label: "Memory",
    description: "What an agent remembers between turns.",
    category: "ai",
    icon: MemoryStick,
    tone: "success",
    variant: "compact",
    params: { store: "window", size: 10 },
    fields: [
      { key: "store", label: "Store", type: "select", options: ["window", "redis", "postgres"] },
      { key: "size", label: "Messages kept", type: "number", min: 1 },
    ],
    inputs: none,
    outputs: one([{ id: "memory", type: "memory", side: "aux" }]),
    subtitle: (p) => `${str(p.store)} · ${str(p.size)}`,
  }),
  approval: defineFlowKind({
    kind: "approval",
    label: "Approval",
    description: "Holds the run until a person approves or rejects.",
    category: "human",
    icon: UserCheck,
    tone: "destructive",
    params: { approvers: ["ops@acme.dev"], timeout: "24h", message: "Approve this refund?" },
    fields: [
      { key: "approvers", label: "Approvers", type: "list" },
      { key: "message", label: "Message", type: "textarea" },
      { key: "timeout", label: "Timeout", type: "text", placeholder: "24h" },
    ],
    inputs: one(IN),
    outputs: one([
      { id: "approved", label: "approved", tone: "success" },
      { id: "rejected", label: "rejected", tone: "destructive" },
    ]),
    rows: (p) => [
      { label: "to", value: list(p.approvers).join(", ") || "—" },
      { label: "timeout", value: str(p.timeout), mono: true },
    ],
  }),
  subflow: defineFlowKind({
    kind: "subflow",
    label: "Sub-flow",
    description: "Runs another workflow and waits for its result.",
    category: "action",
    icon: Workflow,
    tone: "info",
    params: { flow: "enrich-contact", wait: true },
    fields: [
      { key: "flow", label: "Workflow", type: "text" },
      { key: "wait", label: "Wait for the result", type: "switch" },
    ],
    inputs: one(IN),
    outputs: one(OUT),
    subtitle: (p) => str(p.flow),
    badge: (p) => (p.wait ? undefined : "async"),
  }),
  input: defineFlowKind({
    kind: "input",
    label: "Input",
    description: "The fields the workflow is called with.",
    category: "io",
    icon: LogIn,
    tone: "primary",
    variant: "start",
    params: { fields: ["email", "plan"] },
    fields: [{ key: "fields", label: "Fields", type: "list" }],
    inputs: none,
    outputs: one(OUT),
    subtitle: (p) => list(p.fields).join(", "),
  }),
  output: defineFlowKind({
    kind: "output",
    label: "Output",
    description: "What the workflow returns.",
    category: "io",
    icon: LogOut,
    tone: "muted",
    variant: "end",
    params: { format: "json" },
    fields: [{ key: "format", label: "Format", type: "select", options: ["json", "text", "file"] }],
    inputs: one(IN),
    outputs: none,
    subtitle: (p) => str(p.format),
  }),
};

/* ── context ────────────────────────────────────────────────────────────── */

export type FlowKindsDirection = "LR" | "TB";

export interface FlowKindsValue {
  kinds: Record<string, FlowKindSpec>;
  /** Main ports left → right, or top → bottom. */
  direction: FlowKindsDirection;
  /** Inline fields render as controls (`true`) or as text. */
  editable: boolean;
}

const FlowKindsContext = React.createContext<FlowKindsValue>({ kinds: FLOW_KINDS, direction: "LR", editable: true });

export interface FlowKindsProps extends Partial<FlowKindsValue> {
  children?: React.ReactNode;
}

/** Hands a catalogue, a direction and the edit mode to the kind nodes, palette and inspector inside. */
function FlowKinds({ kinds = FLOW_KINDS, direction = "LR", editable = true, children }: FlowKindsProps) {
  const value = React.useMemo(() => ({ kinds, direction, editable }), [kinds, direction, editable]);
  return <FlowKindsContext value={value}>{children}</FlowKindsContext>;
}

function useFlowKinds() {
  return React.useContext(FlowKindsContext);
}

/** A record keyed by id that components subscribe to; an entry keeps its identity until it changes. */
export interface FlowStore<T> {
  get: (id: string) => T | undefined;
  all: () => Readonly<Record<string, T>>;
  set: (
    next: Readonly<Record<string, T>> | ((prev: Readonly<Record<string, T>>) => Readonly<Record<string, T>>),
  ) => void;
  subscribe: (listener: () => void) => () => void;
}

function createFlowStore<T>(): FlowStore<T> {
  let state: Readonly<Record<string, T>> = {};
  const listeners = new Set<() => void>();
  return {
    get: (id) => state[id],
    all: () => state,
    set: (next) => {
      const value = typeof next === "function" ? next(state) : next;
      if (value === state) return;
      state = value;
      for (const listener of listeners) listener();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export type FlowRunStore = FlowStore<FlowNodeRunState>;

/** Per node id, the live state a runner reports. Empty outside a runner. */
const FlowRunStateContext = React.createContext<FlowRunStore>(createFlowStore());

/** One node's live state; re-renders only when that node's entry changes. */
function useFlowNodeRunState(id: string): FlowNodeRunState | undefined {
  const store = React.useContext(FlowRunStateContext);
  const get = () => store.get(id);
  return React.useSyncExternalStore(store.subscribe, get, get);
}

/** Every node's live state (for a summary: a stage, a progress view). */
function useFlowRunStates(): Readonly<Record<string, FlowNodeRunState>> {
  const store = React.useContext(FlowRunStateContext);
  return React.useSyncExternalStore(store.subscribe, store.all, store.all);
}

/* ── helpers ────────────────────────────────────────────────────────────── */

const kindIcon = (spec: FlowKindSpec, params: FlowParams): LucideIcon => spec.iconFor?.(params) ?? spec.icon;

const paramsOf = (spec: FlowKindSpec | undefined, data: FlowKindData): FlowParams => ({
  ...spec?.params,
  ...data.params,
});

/** The ports of a node of a known kind, split by direction. */
function getFlowNodePorts(
  node: Pick<Node, "type" | "data">,
  kinds: Record<string, FlowKindSpec> = FLOW_KINDS,
): { inputs: FlowPortSpec[]; outputs: FlowPortSpec[] } {
  const spec = node.type ? kinds[node.type] : undefined;
  if (!spec) return { inputs: [], outputs: [] };
  const params = paramsOf(spec, node.data as FlowKindData);
  return { inputs: spec.inputs(params), outputs: spec.outputs(params) };
}

/** One port of a node; with no handle id, its first main port on that side. */
function getFlowPort(
  node: Pick<Node, "type" | "data">,
  handleId: string | null | undefined,
  type: "source" | "target",
  kinds?: Record<string, FlowKindSpec>,
): FlowPortSpec | undefined {
  const ports = getFlowNodePorts(node, kinds);
  const list = type === "source" ? ports.outputs : ports.inputs;
  return handleId ? list.find((p) => p.id === handleId) : list.find((p) => (p.side ?? "main") === "main");
}

const flowId = (prefix: string) => `${prefix}-${Math.random().toString(36).slice(2, 8)}`;

/** A new node of `kind` at `position`, with the kind's default params. */
function createFlowKindNode(
  kind: string,
  position: XYPosition,
  data: Partial<FlowKindData> = {},
  kinds: Record<string, FlowKindSpec> = FLOW_KINDS,
): FlowKindNodeType {
  const spec = kinds[kind];
  return {
    id: flowId(kind),
    type: kind,
    position,
    data: { ...data, params: { ...spec?.params, ...data.params } },
  };
}

export {
  createFlowKindNode,
  createFlowStore,
  defineFlowKind,
  FLOW_KINDS,
  FlowKinds,
  FlowKindsContext,
  FlowRunStateContext,
  flowId,
  getFlowNodePorts,
  getFlowPort,
  kindIcon,
  paramsOf,
  useFlowKinds,
  useFlowNodeRunState,
  useFlowRunStates,
};
