/**
 * useFlowRun — runs the graph on the canvas, step by step, and reports a live
 * state per node and per edge without touching the graph itself: two
 * subscribable stores (`nodeStore` for `FlowRunStateContext`, `edgeStore` for
 * `FlowRunEdge`), so a step re-renders only what it changes.
 *
 * The run starts at the nodes no main edge leads to. A node runs once every
 * main edge into it is settled and at least one carried the run; its
 * `execute` result picks the outputs to follow (`branches`, default all), the
 * others go quiet, and the run travels along each taken edge (a pulse) before
 * the next node starts. Sub-nodes on aux ports (a model, a tool) light up
 * with their parent. Disabled nodes pass the run through; an error stops that
 * branch. Edges that close a cycle never block.
 *
 * `execute` is yours (call your API, stream with `ctx.stream`); the default,
 * `simulateFlowNode`, fakes a plausible result per kind for demos.
 */
"use client";

import { type Edge, type Node, useReactFlow } from "@xyflow/react";
import * as React from "react";

import type { FlowEdgeStatus } from "@/registry/flow/ui/flow/flow-edge";
import type { FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";
import {
  createFlowStore,
  type FlowKindData,
  type FlowKindSpec,
  type FlowNodeRunState,
  type FlowParams,
  type FlowRunStore,
  type FlowStore,
  getFlowPort,
  paramsOf,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";

export interface FlowRunContext {
  node: Node;
  spec: FlowKindSpec | undefined;
  params: FlowParams;
  /** Outputs of the nodes that led here. */
  input: unknown[];
  signal: AbortSignal;
  /** Appends text to the node's live stream. */
  stream: (text: string) => void;
  /** Shows an interim state (`{ status: "warning", note: "waiting for approval" }`). */
  report: (state: Partial<FlowNodeRunState>) => void;
  /** Resolves after `ms` (scaled by the run's speed); rejects when the run stops. */
  wait: (ms: number) => Promise<void>;
}

export interface FlowRunResult {
  status?: Extract<FlowNodeStatus, "success" | "warning" | "error">;
  output?: unknown;
  /** Output handle ids to follow. Default: every output. */
  branches?: string[];
  note?: string;
}

export type FlowExecutor = (ctx: FlowRunContext) => Promise<FlowRunResult | undefined> | FlowRunResult | undefined;

export interface FlowRunEdgeState {
  status: FlowEdgeStatus;
  pulse?: boolean;
  current?: boolean;
}

export interface FlowRunLogEntry {
  nodeId: string;
  label: string;
  status: FlowNodeStatus;
  note?: string;
  /** Duration in ms. */
  ms: number;
}

export interface UseFlowRunOptions {
  kinds: Record<string, FlowKindSpec>;
  execute?: FlowExecutor;
  /** Time multiplier: 2 runs twice as fast. Default 1. */
  speed?: number;
  /** How long the run travels along an edge, in ms. Default 420. */
  travel?: number;
}

export interface FlowRun {
  start: () => void;
  stop: () => void;
  reset: () => void;
  running: boolean;
  /** `"idle"` before a run, then how the last one ended. */
  outcome: "idle" | "running" | "success" | "error" | "stopped";
  /** Per node id, the live state (provide it as `FlowRunStateContext`). */
  nodeStore: FlowRunStore;
  /** Per edge id, the live state (read by `FlowRunEdge`). */
  edgeStore: FlowStore<FlowRunEdgeState>;
  log: readonly FlowRunLogEntry[];
  /** Nodes settled / nodes in the run. */
  progress: { done: number; total: number };
}

class Stopped extends Error {}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new Stopped());
    const t = setTimeout(resolve, ms);
    signal.addEventListener(
      "abort",
      () => {
        clearTimeout(t);
        reject(new Stopped());
      },
      { once: true },
    );
  });

const ANSWER =
  "I checked the order history and the refund policy. The customer is within the 30-day window, so I drafted a full refund and a short apology.";

/** A believable fake result per kind, for demos and tests. */
const simulateFlowNode: FlowExecutor = async ({ node, params, input, wait, stream, report }) => {
  const p = params;
  switch (node.type) {
    case "trigger":
      await wait(300);
      return { note: "1 item received", output: { id: "evt_29f", received: true } };
    case "http": {
      await wait(700);
      return {
        note: `200 OK · ${380 + Math.round(Math.random() * 300)} ms`,
        output: { status: 200 },
        branches: ["out"],
      };
    }
    case "condition":
      await wait(250);
      return { note: "→ true", branches: ["true"], output: input[0] };
    case "switch": {
      await wait(250);
      const first = Array.isArray(p.cases) ? p.cases[0] : undefined;
      return first ? { note: `→ ${first}`, branches: [`case:${first}`] } : { branches: ["default"] };
    }
    case "loop":
      await wait(500);
      return { note: `3 batches of ${String(p.batch ?? 1)}` };
    case "delay":
      await wait(Math.min(1500, Number(p.amount ?? 1) * 150));
      return { note: `waited ${String(p.amount)} ${String(p.unit)}` };
    case "merge":
      await wait(200);
      return { note: `${input.length} inputs joined`, output: input };
    case "code":
      await wait(450);
      return { note: "3 items · 12 ms", output: [{ ok: true }] };
    case "database":
      await wait(650);
      return { note: `${p.operation === "select" ? "128 rows" : "42 rows written"} · ${String(p.engine)}` };
    case "agent": {
      if (p.streaming === false) {
        await wait(1600);
      } else {
        for (const word of ANSWER.split(" ")) {
          await wait(45);
          stream(`${word} `);
        }
      }
      return { note: "4 steps · 812 tokens", output: { answer: ANSWER } };
    }
    case "approval": {
      report({ status: "warning", note: "waiting for approval" });
      await wait(1400);
      const who = Array.isArray(p.approvers) ? p.approvers[0] : undefined;
      return { note: `approved${who ? ` by ${who}` : ""}`, branches: ["approved"] };
    }
    case "subflow":
      await wait(900);
      return { note: `${String(p.flow)} · ok` };
    case "model":
    case "tool":
    case "memory":
      return {};
    default:
      await wait(350);
      return {};
  }
};

const isMainEdge = (edge: Edge, nodes: Map<string, Node>, kinds: Record<string, FlowKindSpec>) => {
  const target = nodes.get(edge.target);
  const port = target ? getFlowPort(target, edge.targetHandle, "target", kinds) : undefined;
  return (port?.side ?? "main") === "main";
};

/** Edges that close a cycle, found by a depth-first walk from the roots. */
function backEdges(roots: string[], out: Map<string, Edge[]>): Set<string> {
  const back = new Set<string>();
  const state = new Map<string, 1 | 2>();
  const visit = (id: string) => {
    state.set(id, 1);
    for (const e of out.get(id) ?? []) {
      const s = state.get(e.target);
      if (s === 1) back.add(e.id);
      else if (!s) visit(e.target);
    }
    state.set(id, 2);
  };
  for (const r of roots) if (!state.has(r)) visit(r);
  return back;
}

function useFlowRun({ kinds, execute = simulateFlowNode, speed = 1, travel = 420 }: UseFlowRunOptions): FlowRun {
  const { getNodes, getEdges } = useReactFlow();
  const [nodeStore] = React.useState(() => createFlowStore<FlowNodeRunState>());
  const [edgeStore] = React.useState(() => createFlowStore<FlowRunEdgeState>());
  const setNodeStates = nodeStore.set;
  const setEdgeStates = edgeStore.set;
  const [log, setLog] = React.useState<FlowRunLogEntry[]>([]);
  const [outcome, setOutcome] = React.useState<FlowRun["outcome"]>("idle");
  const [progress, setProgress] = React.useState({ done: 0, total: 0 });
  const controller = React.useRef<AbortController | null>(null);
  const options = React.useRef({ kinds, execute, speed, travel });
  options.current = { kinds, execute, speed, travel };

  React.useEffect(() => () => controller.current?.abort(), []);

  const reset = React.useCallback(() => {
    controller.current?.abort();
    controller.current = null;
    setNodeStates({});
    setEdgeStates({});
    setLog([]);
    setOutcome("idle");
    setProgress({ done: 0, total: 0 });
  }, [setNodeStates, setEdgeStates]);

  const stop = React.useCallback(() => {
    if (!controller.current) return;
    controller.current.abort();
    controller.current = null;
    setNodeStates((s) =>
      Object.fromEntries(
        Object.entries(s).map(([id, st]) => [
          id,
          st.status === "running" || st.status === "pending"
            ? { ...st, status: "idle" as const, stream: undefined }
            : st,
        ]),
      ),
    );
    setEdgeStates((s) =>
      Object.fromEntries(
        Object.entries(s).map(([id, st]) => [id, st.status === "active" ? { status: "idle" as const } : st]),
      ),
    );
    setOutcome("stopped");
  }, [setNodeStates, setEdgeStates]);

  const start = React.useCallback(() => {
    controller.current?.abort();
    const ctrl = new AbortController();
    controller.current = ctrl;
    const { signal } = ctrl;
    const { kinds, execute, speed, travel } = options.current;
    const wait = (ms: number) => sleep(ms / Math.max(0.1, speed), signal);
    // Once stopped, reset, unmounted or replaced by a newer run, this run writes nothing.
    const live = () => !signal.aborted && controller.current === ctrl;

    const all = getNodes();
    const byId = new Map(all.map((n) => [n.id, n]));
    const graph = getEdges().filter((e) => byId.has(e.source) && byId.has(e.target));
    const main = graph.filter((e) => isMainEdge(e, byId, kinds));
    const aux = graph.filter((e) => !main.includes(e));
    const auxSources = new Set(aux.map((e) => e.source));
    const steps = all.filter((n) => !auxSources.has(n.id) && (n.type ? n.type in kinds : false));
    const stepIds = new Set(steps.map((n) => n.id));
    const outOf = new Map<string, Edge[]>();
    const into = new Map<string, Edge[]>();
    for (const e of main) {
      if (!stepIds.has(e.source) || !stepIds.has(e.target)) continue;
      outOf.set(e.source, [...(outOf.get(e.source) ?? []), e]);
      into.set(e.target, [...(into.get(e.target) ?? []), e]);
    }
    const roots = steps.filter((n) => !into.get(n.id)?.length).map((n) => n.id);
    const back = backEdges(roots, outOf);

    const settled = new Map<string, unknown[] | null>(); // edge id → payload (taken) or null (skipped)
    const started = new Set<string>();
    let done = 0;
    let failed = false;
    const outputs = new Map<string, unknown>();

    const setNode = (id: string, st: Partial<FlowNodeRunState>) => {
      if (live()) setNodeStates((s) => ({ ...s, [id]: { ...s[id], status: s[id]?.status ?? "idle", ...st } }));
    };
    const setEdge = (id: string, st: FlowRunEdgeState) => {
      if (live()) setEdgeStates((s) => ({ ...s, [id]: st }));
    };
    const finish = (entry: FlowRunLogEntry) => {
      if (!live()) return;
      done += 1;
      setProgress({ done, total: steps.length });
      setLog((l) => [...l, entry]);
    };

    setNodeStates(Object.fromEntries(steps.map((n) => [n.id, { status: "pending" as const }])));
    setEdgeStates({});
    setLog([]);
    setOutcome("running");
    setProgress({ done: 0, total: steps.length });

    // The run is over when no step is running or travelling; what never started stays idle.
    let inflight = 0;
    const close = () => {
      if (!live()) return;
      controller.current = null;
      setNodeStates((s) =>
        Object.fromEntries(
          Object.entries(s).map(([id, st]) => [id, st.status === "pending" ? { status: "idle" as const } : st]),
        ),
      );
      setOutcome(failed ? "error" : "success");
    };
    const track = (work: Promise<unknown>) => {
      inflight += 1;
      void work
        .catch((error: unknown) => {
          if (!(error instanceof Stopped)) throw error;
        })
        .finally(() => {
          inflight -= 1;
          if (inflight === 0) close();
        });
    };

    const skip = (id: string) => {
      if (started.has(id) || !live()) return;
      started.add(id);
      setNode(id, { status: "idle" });
      done += 1;
      setProgress({ done, total: steps.length });
      for (const e of outOf.get(id) ?? []) settle(e, null);
    };

    const settle = (edge: Edge, payload: unknown[] | null) => {
      settled.set(edge.id, payload);
      const incoming = (into.get(edge.target) ?? []).filter((e) => !back.has(e.id));
      if (!incoming.every((e) => settled.has(e.id))) return;
      const taken = incoming.filter((e) => settled.get(e.id));
      if (taken.length) track(runNode(edge.target, taken));
      else skip(edge.target);
    };

    const runNode = async (id: string, taken: Edge[]) => {
      if (started.has(id) || !live()) return;
      started.add(id);
      const node = byId.get(id);
      if (!node) return;
      const spec = node.type ? kinds[node.type] : undefined;
      const data = node.data as FlowKindData;
      const params = paramsOf(spec, data);
      const subs = aux.filter((e) => e.target === id);
      const begin = performance.now();
      const label = data.label ?? spec?.label ?? id;
      const forward = async (branches?: string[]) => {
        const out = outOf.get(id) ?? [];
        await Promise.all(
          out.map(async (e) => {
            const handle = e.sourceHandle ?? getFlowPort(node, null, "source", kinds)?.id;
            if (branches && handle && !branches.includes(handle)) {
              setEdge(e.id, { status: "muted" });
              settle(e, null);
              return;
            }
            setEdge(e.id, { status: "active", pulse: true, current: true });
            try {
              await wait(travel);
            } catch (error) {
              if (error instanceof Stopped) return;
              throw error;
            }
            setEdge(e.id, { status: "success" });
            settle(e, [outputs.get(id)]);
          }),
        );
      };

      if (data.disabled) {
        setNode(id, { status: "disabled" });
        finish({ nodeId: id, label, status: "disabled", note: "skipped", ms: 0 });
        return forward();
      }

      for (const e of taken) setEdge(e.id, { status: "active", current: true });
      for (const e of subs) {
        setNode(e.source, { status: "running" });
        setEdge(e.id, { status: "active", current: true });
      }
      setNode(id, { status: "running", note: undefined, stream: undefined });
      let result: FlowRunResult | undefined;
      try {
        result =
          (await execute({
            node,
            spec,
            params,
            input: taken.map((e) => outputs.get(e.source)),
            signal,
            wait,
            stream: (text) => {
              if (!live()) return;
              setNodeStates((s) => ({
                ...s,
                [id]: { ...s[id], status: "running", stream: (s[id]?.stream ?? "") + text },
              }));
            },
            report: (st) => setNode(id, st),
          })) ?? {};
      } catch (error) {
        if (error instanceof Stopped || signal.aborted) return;
        result = { status: "error", note: error instanceof Error ? error.message : String(error) };
      }
      if (!live()) return;
      const status = result.status ?? "success";
      const ms = Math.round(performance.now() - begin);
      outputs.set(id, result.output);
      setNode(id, { status, note: result.note, output: result.output });
      for (const e of taken) setEdge(e.id, { status: status === "error" ? "error" : "success" });
      for (const e of subs) {
        setNode(e.source, { status: status === "error" ? "error" : "success" });
        setEdge(e.id, { status: status === "error" ? "error" : "success" });
      }
      finish({ nodeId: id, label, status, note: result.note, ms });
      if (status === "error") {
        failed = true;
        for (const e of outOf.get(id) ?? []) {
          setEdge(e.id, { status: "muted" });
          settle(e, null);
        }
        return;
      }
      await forward(result.branches);
    };

    for (const r of roots) track(runNode(r, []));
    if (!roots.length) close();
  }, [getEdges, getNodes, setNodeStates, setEdgeStates]);

  return React.useMemo(
    () => ({ start, stop, reset, running: outcome === "running", outcome, nodeStore, edgeStore, log, progress }),
    [start, stop, reset, outcome, nodeStore, edgeStore, log, progress],
  );
}

export { simulateFlowNode, useFlowRun };
