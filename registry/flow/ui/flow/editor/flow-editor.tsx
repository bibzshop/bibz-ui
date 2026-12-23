/**
 * Flow editor — the frame of a workflow builder (n8n, Zapier, LangGraph-like)
 * on the node kinds. `FlowEditor` is the root: a React Flow provider, the
 * kinds catalogue (`kinds`, `direction`, `editable`), undo/redo, the
 * clipboard, the keyboard and a run (`execute`, `speed`), shared with every
 * part through `useFlowEditor()`. Lay the parts out inside it as you like:
 *
 *   <FlowEditor className="h-[640px]">
 *     <FlowPalette />
 *     <FlowEditorCanvas defaultNodes={nodes} defaultEdges={edges}>
 *       <FlowEditorToolbar />
 *       <FlowRunPanel />
 *     </FlowEditorCanvas>
 *     <FlowInspector />
 *   </FlowEditor>
 *
 * `FlowEditorCanvas` is a `Flow` wired for editing: every kind as a node
 * type, run-aware edges, drops from the palette, typed connections, the
 * right-click menu, Delete/Backspace. Each wire can be overridden by its prop.
 * Parts: FlowEditor, FlowEditorCanvas, FlowEditorToolbar, FlowRunEdge; hooks
 * useFlowEditor, useFlowDrop, useFlowHistory, useFlowClipboard,
 * useFlowShortcuts, useFlowRun, useFlowConnectionValidator, useFlowConnect.
 */
"use client";

import { type EdgeProps, type EdgeTypes, ReactFlowProvider, useReactFlow, type XYPosition } from "@xyflow/react";
import * as React from "react";

import { TooltipProvider } from "@/registry/base/ui/tooltip";
import { CopyPlus, Power, Redo2, Trash2, Undo2 } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import {
  FLOW_DRAG_TYPE,
  FlowEditorContext,
  type FlowEditorValue,
  FlowRunEdgeContext,
  useFlowEditor,
} from "@/registry/flow/ui/flow/editor/flow-editor-context";
import { FlowEditorMenu } from "@/registry/flow/ui/flow/editor/flow-editor-menu";
import { useFlowClipboard } from "@/registry/flow/ui/flow/editor/use-flow-clipboard";
import { useFlowConnect, useFlowConnectionValidator } from "@/registry/flow/ui/flow/editor/use-flow-connection";
import { useFlowHistory } from "@/registry/flow/ui/flow/editor/use-flow-history";
import { type FlowExecutor, useFlowRun } from "@/registry/flow/ui/flow/editor/use-flow-run";
import { type FlowEditorCommand, useFlowShortcuts } from "@/registry/flow/ui/flow/editor/use-flow-shortcuts";
import {
  Flow,
  FlowControlButton,
  FlowControlSeparator,
  FlowPanel,
  type FlowPanelProps,
  type FlowProps,
} from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { flowKindNodeTypes } from "@/registry/flow/ui/flow/kinds/flow-kind-node";
import {
  createFlowKindNode,
  FlowKinds,
  type FlowKindsProps,
  FlowRunStateContext,
  useFlowKinds,
} from "@/registry/flow/ui/flow/kinds/flow-kinds";

/* A dropped or added node is placed with its header under the pointer. */
const DROP_OFFSET = { x: 128, y: 24 };

export interface FlowEditorProps extends React.ComponentProps<"div">, Omit<FlowKindsProps, "children"> {
  /** Runs a node; default `simulateFlowNode`. */
  execute?: FlowExecutor;
  /** Run speed multiplier. Default 1. */
  speed?: number;
  /** Undo steps kept. Default 100. */
  historyLimit?: number;
  /** Listen to the editor's shortcuts. Default `true`. */
  shortcuts?: boolean;
}

function FlowEditorRoot({
  execute,
  speed,
  historyLimit,
  shortcuts = true,
  className,
  children,
  ...props
}: Omit<FlowEditorProps, "kinds" | "direction" | "editable">) {
  const { kinds } = useFlowKinds();
  const root = React.useRef<HTMLDivElement>(null);
  const history = useFlowHistory({ limit: historyLimit });
  const clipboard = useFlowClipboard();
  const run = useFlowRun({ kinds, execute, speed });
  const { screenToFlowPosition, setNodes } = useReactFlow();

  const addNode = React.useCallback(
    (kind: string, position?: XYPosition) => {
      let at = position;
      if (!at) {
        const rect = root.current?.querySelector("[data-slot=flow]")?.getBoundingClientRect();
        const center = rect
          ? screenToFlowPosition({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
          : { x: 0, y: 0 };
        at = { x: center.x - DROP_OFFSET.x, y: center.y - DROP_OFFSET.y };
      }
      const node = { ...createFlowKindNode(kind, at, {}, kinds), selected: true };
      setNodes((ns) => [...ns.map((n) => (n.selected ? { ...n, selected: false } : n)), node]);
    },
    [kinds, screenToFlowPosition, setNodes],
  );

  useFlowShortcuts(
    root,
    (command: FlowEditorCommand) => {
      switch (command) {
        case "undo":
          history.undo();
          return true;
        case "redo":
          history.redo();
          return true;
        case "copy":
          return clipboard.copy();
        case "cut":
          return clipboard.cut();
        case "paste":
          return clipboard.paste();
        case "duplicate":
          return clipboard.duplicate();
        case "selectAll":
          clipboard.selectAll();
          return true;
        case "toggleDisabled":
          clipboard.toggleDisabled();
          return true;
        case "run":
          if (run.running) run.stop();
          else run.start();
          return true;
        default:
          return false;
      }
    },
    shortcuts,
  );

  const value = React.useMemo<FlowEditorValue>(
    () => ({ history, clipboard, run, addNode }),
    [history, clipboard, run, addNode],
  );

  return (
    <FlowEditorContext value={value}>
      <FlowRunStateContext value={run.nodeStore}>
        <FlowRunEdgeContext value={run.edgeStore}>
          <div
            ref={root}
            data-slot="flow-editor"
            className={cn(
              "flex min-h-0 w-full overflow-hidden bg-surface-sunken surface-sunken text-foreground",
              className,
            )}
            {...props}
          >
            {children}
          </div>
        </FlowRunEdgeContext>
      </FlowRunStateContext>
    </FlowEditorContext>
  );
}

function FlowEditor({ kinds, direction, editable, ...props }: FlowEditorProps) {
  return (
    <ReactFlowProvider>
      <FlowKinds kinds={kinds} direction={direction} editable={editable}>
        <TooltipProvider delayDuration={300}>
          <FlowEditorRoot {...props} />
        </TooltipProvider>
      </FlowKinds>
    </ReactFlowProvider>
  );
}

/* ── run-aware edge ─────────────────────────────────────────────────────── */

/** `FlowEdge` that wears the run's state for its id (status, pulse, current) over its own data. */
function FlowRunEdge(props: EdgeProps<FlowEdgeType>) {
  const store = React.useContext(FlowRunEdgeContext);
  const get = () => store.get(props.id);
  const state = React.useSyncExternalStore(store.subscribe, get, get);
  return <FlowEdge {...props} data={state ? { ...props.data, ...state } : props.data} />;
}

const RUN_EDGE_TYPES: EdgeTypes = { flow: FlowRunEdge };

/* ── canvas ─────────────────────────────────────────────────────────────── */

/** `onDragOver` and `onDrop` for a canvas that takes kinds dragged from `FlowPalette`. */
function useFlowDrop() {
  const { addNode } = useFlowEditor();
  const { screenToFlowPosition } = useReactFlow();
  const { kinds } = useFlowKinds();
  return React.useMemo(
    () => ({
      onDragOver: (event: React.DragEvent) => {
        if (!event.dataTransfer.types.includes(FLOW_DRAG_TYPE)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      },
      onDrop: (event: React.DragEvent) => {
        const kind = event.dataTransfer.getData(FLOW_DRAG_TYPE);
        if (!kind || !(kind in kinds)) return;
        event.preventDefault();
        const at = screenToFlowPosition({ x: event.clientX, y: event.clientY });
        addNode(kind, { x: at.x - DROP_OFFSET.x, y: at.y - DROP_OFFSET.y });
      },
    }),
    [addNode, kinds, screenToFlowPosition],
  );
}

export type FlowEditorCanvasProps = FlowProps & {
  /** Wrap the canvas in `FlowEditorMenu`. Default `true`. */
  menu?: boolean;
  /** Refuse edges that close a loop. Default `false`. */
  acyclic?: boolean;
};

/** The bars sit on the canvas's edges: the first view leaves them their room. */
const EDITOR_FIT: FlowProps["fitViewOptions"] = { padding: { top: "76px", bottom: "68px", x: "32px" } };

function FlowEditorCanvas({
  nodeTypes,
  edgeTypes,
  isValidConnection,
  onConnect,
  onDragOver,
  onDrop,
  deleteKeyCode = ["Backspace", "Delete"],
  menu = true,
  acyclic = false,
  className,
  fitViewOptions = EDITOR_FIT,
  ...props
}: FlowEditorCanvasProps) {
  const { kinds } = useFlowKinds();
  // Keyed on the kind names, so an inline `kinds` object does not remount every node.
  const kindNames = Object.keys(kinds).join("\n");
  const types = React.useMemo(() => nodeTypes ?? flowKindNodeTypes(kindNames.split("\n")), [nodeTypes, kindNames]);
  const validate = useFlowConnectionValidator({ allowCycles: !acyclic });
  const connect = useFlowConnect();
  const drop = useFlowDrop();

  const canvas = (
    <Flow
      nodeTypes={types}
      edgeTypes={edgeTypes ?? RUN_EDGE_TYPES}
      defaultEdgeOptions={{ type: "flow" }}
      isValidConnection={isValidConnection ?? validate}
      onConnect={onConnect ?? connect}
      onDragOver={onDragOver ?? drop.onDragOver}
      onDrop={onDrop ?? drop.onDrop}
      deleteKeyCode={deleteKeyCode}
      fitViewOptions={fitViewOptions}
      className={cn("min-w-0 flex-1", className)}
      {...props}
    />
  );
  return menu ? <FlowEditorMenu>{canvas}</FlowEditorMenu> : canvas;
}

/* ── toolbar ────────────────────────────────────────────────────────────── */

/** Undo, redo, duplicate, disable and delete, as a panel on the canvas; `children` add buttons. */
function FlowEditorToolbar({ position = "top-left", className, children, ...props }: FlowPanelProps) {
  const { history, clipboard } = useFlowEditor();
  return (
    <FlowPanel
      position={position}
      data-slot="flow-editor-toolbar"
      data-orientation="horizontal"
      className={cn("group/controls flex items-center gap-0.5 p-1", className)}
      {...props}
    >
      <FlowControlButton label="Undo" tooltipSide="bottom" disabled={!history.canUndo} onClick={history.undo}>
        <Undo2 />
      </FlowControlButton>
      <FlowControlButton label="Redo" tooltipSide="bottom" disabled={!history.canRedo} onClick={history.redo}>
        <Redo2 />
      </FlowControlButton>
      <FlowControlSeparator />
      <FlowControlButton label="Duplicate" tooltipSide="bottom" onClick={() => clipboard.duplicate()}>
        <CopyPlus />
      </FlowControlButton>
      <FlowControlButton label="Disable / enable" tooltipSide="bottom" onClick={clipboard.toggleDisabled}>
        <Power />
      </FlowControlButton>
      <FlowControlButton label="Delete" tooltipSide="bottom" onClick={clipboard.remove}>
        <Trash2 />
      </FlowControlButton>
      {children}
    </FlowPanel>
  );
}

export { FlowEditor, FlowEditorCanvas, FlowEditorToolbar, FlowRunEdge, useFlowDrop };
