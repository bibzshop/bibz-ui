/**
 * useFlowHistory — undo and redo for a React Flow canvas, with nothing to
 * call on each change: it watches the nodes and edges, and once they rest
 * (`debounce` ms, never mid-drag) records the graph if it differs from the
 * last record. Selection, measures and drag flags are left out, so clicking
 * around adds nothing. Works with controlled and uncontrolled flows; call it
 * under a `ReactFlowProvider`.
 *
 *   const { undo, redo, canUndo, canRedo, clear } = useFlowHistory({ limit: 100 });
 */
"use client";

import { type Edge, type Node, useReactFlow, useReactFlowStoreApi } from "@xyflow/react";
import * as React from "react";

export interface UseFlowHistoryOptions {
  /** Most steps kept. Default 100. */
  limit?: number;
  /** Quiet time before a change is recorded, in ms. Default 300. */
  debounce?: number;
}

type Snapshot = { nodes: Node[]; edges: Edge[] };

export interface FlowHistory {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** Forget every step; the current graph becomes the start. */
  clear: () => void;
}

const cleanNode = ({ selected: _s, dragging: _d, measured: _m, resizing: _r, ...node }: Node): Node => node;
const cleanEdge = ({ selected: _s, ...edge }: Edge): Edge => edge;
/* Functions and React internals (`_owner`) never belong to the graph's value. */
const keyOf = (snapshot: Snapshot) =>
  JSON.stringify(snapshot, (k, v) => (k.startsWith("_") || typeof v === "function" ? undefined : v));

function useFlowHistory({ limit = 100, debounce = 300 }: UseFlowHistoryOptions = {}): FlowHistory {
  const api = useReactFlowStoreApi();
  const { setNodes, setEdges } = useReactFlow();
  const past = React.useRef<Snapshot[]>([]);
  const future = React.useRef<Snapshot[]>([]);
  const current = React.useRef<{ snapshot: Snapshot; key: string } | null>(null);
  /** Records a pending change now (set by the watcher below). */
  const flush = React.useRef<() => void>(() => {});
  const [canUndo, setCanUndo] = React.useState(false);
  const [canRedo, setCanRedo] = React.useState(false);
  const sync = React.useCallback(() => {
    setCanUndo(past.current.length > 0);
    setCanRedo(future.current.length > 0);
  }, []);

  const take = React.useCallback((): { snapshot: Snapshot; key: string } | null => {
    const nodes = api.nodesStore.getState().nodes;
    if (nodes.some((n) => n.dragging || n.resizing)) return null;
    const snapshot = { nodes: nodes.map(cleanNode), edges: api.edgesStore.getState().edges.map(cleanEdge) };
    return { snapshot, key: keyOf(snapshot) };
  }, [api]);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const record = () => {
      const next = take();
      if (!next) {
        timer = setTimeout(record, debounce);
        return;
      }
      if (next.key === current.current?.key) return;
      if (current.current) {
        past.current.push(current.current.snapshot);
        if (past.current.length > limit) past.current.shift();
        future.current = [];
      }
      current.current = next;
      sync();
    };
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(record, debounce);
    };
    flush.current = () => {
      clearTimeout(timer);
      record();
    };
    schedule();
    const offNodes = api.nodesStore.subscribe(schedule);
    const offEdges = api.edgesStore.subscribe(schedule);
    return () => {
      offNodes();
      offEdges();
      clearTimeout(timer);
      flush.current = () => {};
    };
  }, [api, debounce, limit, sync, take]);

  const go = React.useCallback(
    (from: React.RefObject<Snapshot[]>, to: React.RefObject<Snapshot[]>) => {
      // A change still inside the debounce becomes a step first, so undo takes it back instead of losing it.
      flush.current();
      const target = from.current.pop();
      if (!target || !current.current) return;
      to.current.push(current.current.snapshot);
      current.current = { snapshot: target, key: keyOf(target) };
      setNodes(target.nodes);
      setEdges(target.edges);
      sync();
    },
    [setEdges, setNodes, sync],
  );

  const undo = React.useCallback(() => go(past, future), [go]);
  const redo = React.useCallback(() => go(future, past), [go]);
  const clear = React.useCallback(() => {
    past.current = [];
    future.current = [];
    current.current = take();
    sync();
  }, [sync, take]);

  return React.useMemo(() => ({ undo, redo, canUndo, canRedo, clear }), [undo, redo, canUndo, canRedo, clear]);
}

export { useFlowHistory };
