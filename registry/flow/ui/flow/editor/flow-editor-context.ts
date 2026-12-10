/**
 * The editor's shared state: history, clipboard and run, plus `addNode`.
 * `FlowEditor` provides it; the palette, inspector, menu, toolbar and run
 * panel read it with `useFlowEditor()`.
 */
"use client";

import type { XYPosition } from "@xyflow/react";
import * as React from "react";

import type { FlowClipboard } from "@/registry/flow/ui/flow/editor/use-flow-clipboard";
import type { FlowHistory } from "@/registry/flow/ui/flow/editor/use-flow-history";
import type { FlowRun, FlowRunEdgeState } from "@/registry/flow/ui/flow/editor/use-flow-run";
import { createFlowStore, type FlowStore } from "@/registry/flow/ui/flow/kinds/flow-kinds";

export interface FlowEditorValue {
  history: FlowHistory;
  clipboard: FlowClipboard;
  run: FlowRun;
  /** Adds a node of `kind` at a flow position, or in the middle of the canvas, and selects it. */
  addNode: (kind: string, position?: XYPosition) => void;
}

/** The MIME type a palette item puts on a drag. */
const FLOW_DRAG_TYPE = "application/x-bibz-flow-kind";

const FlowEditorContext = React.createContext<FlowEditorValue | null>(null);

function useFlowEditor(): FlowEditorValue {
  const value = React.useContext(FlowEditorContext);
  if (!value) throw new Error("Flow editor parts must be inside <FlowEditor>.");
  return value;
}

/** Per edge id, the live state of the run (read by `FlowRunEdge`). */
const FlowRunEdgeContext = React.createContext<FlowStore<FlowRunEdgeState>>(createFlowStore());

export { FLOW_DRAG_TYPE, FlowEditorContext, FlowRunEdgeContext, useFlowEditor };
