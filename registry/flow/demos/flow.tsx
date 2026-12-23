import "@/registry/flow/ui/flow/flow.css";

import {
  addEdge,
  type Connection,
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
  useReactFlow,
} from "@xyflow/react";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import {
  Cpu,
  Database,
  GitBranch,
  Globe,
  Grid3x3,
  Layers,
  Play,
  RotateCcw,
  Scan,
  Send,
  Sparkles,
  Webhook,
} from "@/registry/core/lib/icons";
import {
  Flow,
  type FlowBackground,
  FlowControlButton,
  FlowControls,
  FlowPanel,
  FlowZoomSlider,
} from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeStatus, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeFooter,
  FlowNodeHeader,
  FlowNodeIcon,
  type FlowNodeStatus,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

export const layout = "padded";

type NodeTone = "primary" | "muted" | "success" | "warning" | "info" | "destructive";
type IconKey = "webhook" | "router" | "llm" | "vector" | "dispatch" | "ingest" | "transform" | "publish";

type PipelineNodeData = {
  title: string;
  description: string;
  metric: string;
  icon: IconKey;
  tone: NodeTone;
  status: FlowNodeStatus;
  index: number;
  hasTarget?: boolean;
  hasSource?: boolean;
};

type PipelineNode = Node<PipelineNodeData, "pipeline">;

const ICONS = {
  webhook: Webhook,
  router: GitBranch,
  llm: Sparkles,
  vector: Database,
  dispatch: Send,
  ingest: Globe,
  transform: Cpu,
  publish: Layers,
} as const;

const STATUS_LABEL: Record<FlowNodeStatus, string> = {
  idle: "Ready",
  pending: "Queued",
  running: "Running…",
  success: "Done",
  warning: "Slow",
  error: "Failed",
  disabled: "Off",
};

const STATUS_INK: Partial<Record<FlowNodeStatus, string>> = {
  running: "text-primary",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
};

function PipelineNodeCard({ data }: NodeProps<PipelineNode>) {
  const Icon = ICONS[data.icon];
  return (
    <FlowNode status={data.status} index={data.index} className="w-56">
      {data.hasTarget ? <FlowHandle type="target" position={Position.Left} /> : null}
      <FlowNodeHeader>
        <FlowNodeIcon tone={data.tone}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0">
          <FlowNodeTitle>{data.title}</FlowNodeTitle>
          <FlowNodeDescription>{data.description}</FlowNodeDescription>
        </div>
      </FlowNodeHeader>
      <FlowNodeFooter className="justify-between font-mono text-2xs">
        <span>{data.metric}</span>
        <span className={STATUS_INK[data.status] ?? "text-muted-foreground"}>{STATUS_LABEL[data.status]}</span>
      </FlowNodeFooter>
      {data.hasSource ? <FlowHandle type="source" position={Position.Right} /> : null}
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { pipeline: PipelineNodeCard };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

const node = (
  id: string,
  x: number,
  y: number,
  data: Omit<PipelineNodeData, "status"> & { status?: FlowNodeStatus },
): PipelineNode => ({ id, type: "pipeline", position: { x, y }, data: { status: "idle", ...data } });

const INITIAL_NODES: PipelineNode[] = [
  node("webhook", 20, 150, {
    title: "Webhook Trigger",
    description: "POST /v1/events",
    metric: "14 ms",
    icon: "webhook",
    tone: "info",
    index: 0,
    hasSource: true,
  }),
  node("router", 330, 150, {
    title: "Prompt Router",
    description: "Intent classifier",
    metric: "99.2% conf",
    icon: "router",
    tone: "warning",
    index: 1,
    hasTarget: true,
    hasSource: true,
  }),
  node("llm", 640, 40, {
    title: "LLM Agent",
    description: "sonnet-4 · temp 0.2",
    metric: "68 tok/s",
    icon: "llm",
    tone: "primary",
    index: 2,
    hasTarget: true,
    hasSource: true,
  }),
  node("vector", 640, 260, {
    title: "Vector Lookup",
    description: "pgvector · top-6",
    metric: "6 chunks",
    icon: "vector",
    tone: "success",
    index: 3,
    hasTarget: true,
    hasSource: true,
  }),
  node("dispatch", 950, 150, {
    title: "Dispatch Output",
    description: "Slack + webhook sink",
    metric: "200 OK",
    icon: "dispatch",
    tone: "muted",
    index: 4,
    hasTarget: true,
  }),
];

const edge = (id: string, source: string, target: string, label: string): FlowEdgeType => ({
  id,
  source,
  target,
  type: "flow",
  data: { label, status: "idle", path: "bezier", markerEnd: "arrow" },
});

const INITIAL_EDGES: FlowEdgeType[] = [
  edge("e-webhook-router", "webhook", "router", "JSON"),
  edge("e-router-llm", "router", "llm", "prompt"),
  edge("e-router-vector", "router", "vector", "embed"),
  edge("e-llm-dispatch", "llm", "dispatch", "answer"),
  edge("e-vector-dispatch", "vector", "dispatch", "context"),
];

const BACKGROUNDS: readonly FlowBackground[] = ["dots", "lines", "cross", "grid", "texture", "none"];

export default function FlowDemo() {
  const [nodes, setNodes, onNodesChange] = useNodesState<PipelineNode>(INITIAL_NODES);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(INITIAL_EDGES);
  const [background, setBackground] = useState<FlowBackground>("dots");
  const [isRunning, setIsRunning] = useState(false);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const timer of timersRef.current) clearTimeout(timer);
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const setNodeStatuses = useCallback(
    (updates: Partial<Record<string, FlowNodeStatus>>) =>
      setNodes((current) =>
        current.map((n) => {
          const next = updates[n.id];
          return next ? { ...n, data: { ...n.data, status: next } } : n;
        }),
      ),
    [setNodes],
  );

  const setEdgeStates = useCallback(
    (updates: Partial<Record<string, { status: FlowEdgeStatus; pulse: boolean; current: boolean }>>) =>
      setEdges((current) =>
        current.map((e) => {
          const next = updates[e.id];
          return next ? { ...e, data: { ...e.data, ...next } } : e;
        }),
      ),
    [setEdges],
  );

  const resetPipeline = useCallback(() => {
    clearTimers();
    setIsRunning(false);
    setNodes(INITIAL_NODES);
    setEdges(INITIAL_EDGES);
  }, [clearTimers, setEdges, setNodes]);

  const runPipeline = useCallback(() => {
    clearTimers();
    setIsRunning(true);
    setNodes((current) =>
      current.map((n) => ({ ...n, data: { ...n.data, status: n.id === "webhook" ? "running" : "pending" } })),
    );
    setEdges((current) =>
      current.map((e) => ({ ...e, data: { ...e.data, status: "idle", pulse: false, current: false } })),
    );

    const schedule = (delayMs: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, delayMs));
    };
    const flowing = { status: "active", pulse: true, current: true } as const;
    const settled = { status: "success", pulse: false, current: false } as const;

    schedule(750, () => {
      setNodeStatuses({ webhook: "success", router: "running" });
      setEdgeStates({ "e-webhook-router": flowing });
    });
    schedule(1600, () => {
      setNodeStatuses({ router: "success", llm: "running", vector: "running" });
      setEdgeStates({ "e-webhook-router": settled, "e-router-llm": flowing, "e-router-vector": flowing });
    });
    schedule(2500, () => {
      setNodeStatuses({ vector: "warning" });
      setEdgeStates({
        "e-router-vector": { status: "warning", pulse: false, current: false },
        "e-vector-dispatch": flowing,
      });
    });
    schedule(3150, () => {
      setNodeStatuses({ llm: "success", dispatch: "running" });
      setEdgeStates({ "e-router-llm": settled, "e-llm-dispatch": flowing });
    });
    schedule(4000, () => {
      setNodeStatuses({ dispatch: "success" });
      setEdgeStates({ "e-llm-dispatch": settled, "e-vector-dispatch": settled });
      setIsRunning(false);
    });
  }, [clearTimers, setEdgeStates, setEdges, setNodeStatuses, setNodes]);

  const onConnect = useCallback(
    (connection: Connection) =>
      setEdges((eds) =>
        addEdge<FlowEdgeType>(
          {
            ...connection,
            type: "flow",
            data: {
              status: "active",
              pulse: true,
              current: true,
              label: "linked",
              deletable: true,
              markerEnd: "arrow",
            },
          },
          eds,
        ),
      ),
    [setEdges],
  );

  return (
    <div className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-pipeline"
        nodes={nodes}
        edges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        background={background}
        fitView
        controls
        minimap
      >
        <FlowPanel position="top-left" className="flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-1 p-1.5">
          <Button size="sm" onClick={runPipeline} disabled={isRunning}>
            <Play />
            {isRunning ? "Running…" : "Run pipeline"}
          </Button>
          <Button size="sm" variant="ghost" onClick={resetPipeline}>
            <RotateCcw />
            Reset
          </Button>
          <span aria-hidden className="mx-0.5 h-5 w-px bg-border max-sm:hidden" />
          <div role="group" aria-label="Canvas ground" className="flex flex-wrap items-center gap-0.5">
            {BACKGROUNDS.map((pattern) => (
              <Button
                key={pattern}
                size="xs"
                variant={background === pattern ? "secondary" : "ghost"}
                aria-pressed={background === pattern}
                onClick={() => setBackground(pattern)}
                className="capitalize"
              >
                {pattern}
              </Button>
            ))}
          </div>
        </FlowPanel>
      </Flow>
    </div>
  );
}

/* ── small canvases ─────────────────────────────────────────────────────── */

const PAIR_NODES: PipelineNode[] = [
  node("source", 20, 80, {
    title: "API Gateway",
    description: "Edge ingress",
    metric: "TLS 1.3",
    icon: "ingest",
    tone: "primary",
    index: 0,
    hasSource: true,
  }),
  node("store", 330, 80, {
    title: "Primary Store",
    description: "Read/write pool",
    metric: "4 ms",
    icon: "vector",
    tone: "success",
    status: "success",
    index: 1,
    hasTarget: true,
  }),
];

const PAIR_EDGES: FlowEdgeType[] = [
  {
    id: "p-1",
    source: "source",
    target: "store",
    type: "flow",
    data: { status: "active", pulse: true, path: "smoothstep", markerEnd: "arrow" },
  },
];

function BackgroundsVariant() {
  return (
    <div className="grid w-full gap-3 sm:grid-cols-2">
      {BACKGROUNDS.map((pattern) => (
        <div key={pattern} className="h-[220px] overflow-hidden rounded-(--card-radius) border">
          <Flow<PipelineNode, FlowEdgeType>
            id={`flow-ground-${pattern}`}
            defaultNodes={PAIR_NODES}
            defaultEdges={PAIR_EDGES}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            background={pattern}
            fitView
            fitViewOptions={{ padding: "24px" }}
          >
            <FlowPanel
              position="top-left"
              variant="raised"
              className="px-2 py-0.5 font-mono text-xs text-muted-foreground"
            >
              background="{pattern}"
            </FlowPanel>
          </Flow>
        </div>
      ))}
    </div>
  );
}

/** A custom control: frame the first node only. */
function FocusFirstButton() {
  const { fitView } = useReactFlow();
  return (
    <FlowControlButton
      label="Focus gateway"
      tooltipSide="left"
      onClick={() => fitView({ nodes: [{ id: "source" }], duration: 400 })}
    >
      <Scan />
    </FlowControlButton>
  );
}

function ControlsVariant() {
  return (
    <div className="h-[380px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-controls"
        defaultNodes={PAIR_NODES}
        defaultEdges={PAIR_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
      >
        <FlowControls position="bottom-left" />
        <FlowControls position="top-right" orientation="vertical" variant="raised" showLock={false}>
          <FocusFirstButton />
        </FlowControls>
        <FlowZoomSlider position="top-left" />
      </Flow>
    </div>
  );
}

function PanelsVariant() {
  return (
    <div className="h-[380px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-panels"
        defaultNodes={INITIAL_NODES}
        defaultEdges={INITIAL_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        fitView
        minimap={{ ariaLabel: "Pipeline overview" }}
      >
        <FlowPanel position="top-left" className="max-w-48 px-3 py-2 text-xs">
          <p className="font-medium">variant="floating"</p>
          <p className="text-muted-foreground">The default: a menu-level overlay.</p>
        </FlowPanel>
        <FlowPanel position="bottom-left" variant="raised" className="px-3 py-2 text-xs">
          <p className="font-medium">variant="raised"</p>
          <p className="text-muted-foreground">The style's card.</p>
        </FlowPanel>
        <FlowPanel position="top-right" variant="plain" className="text-xs text-muted-foreground">
          variant="plain"
        </FlowPanel>
      </Flow>
    </div>
  );
}

function SnapVariant() {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-snap"
        defaultNodes={PAIR_NODES}
        defaultEdges={PAIR_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        background="grid"
        snap={20}
        fitView
        controls
      >
        <FlowPanel position="top-left" className="flex items-center gap-2 px-2.5 py-1.5 text-xs text-muted-foreground">
          <Grid3x3 className="size-3.5" aria-hidden />
          <span>
            <code className="font-mono text-foreground">snap={"{20}"}</code> — drag a node, it lands on the grid.
          </span>
        </FlowPanel>
      </Flow>
    </div>
  );
}

function FitViewVariant() {
  return (
    <div className="h-[340px] w-full overflow-hidden rounded-(--card-radius) border">
      <Flow<PipelineNode, FlowEdgeType>
        id="flow-fit"
        defaultNodes={INITIAL_NODES}
        defaultEdges={INITIAL_EDGES}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        background="texture"
        fitView
        fitViewOptions={{ padding: "15%", maxZoom: 0.9 }}
        controls={{ showLock: false }}
      >
        <FlowPanel position="top-left" className="px-2.5 py-1.5 font-mono text-xs text-muted-foreground">
          fitViewOptions={'{{ padding: "15%", maxZoom: 0.9 }}'}
        </FlowPanel>
      </Flow>
    </div>
  );
}

export const variants = {
  Backgrounds: BackgroundsVariant,
  Controls: ControlsVariant,
  "Panels & minimap": PanelsVariant,
  "Snap grid": SnapVariant,
  "Fit view": FitViewVariant,
};

export const props = [
  {
    name: "background",
    type: '"dots" | "lines" | "cross" | "grid" | "texture" | "none"',
    default: '"dots"',
    description:
      "The ground, drawn in the style's lines. texture draws the style's trame (dots, pixel cells, glyphs or a LED matrix).",
  },
  {
    name: "backgroundGap",
    type: "number",
    default: "the snap step, else the pattern's own",
    description: "Spacing of the ground pattern, in flow units.",
  },
  {
    name: "snap",
    type: "boolean | number",
    default: "false",
    description: "Snap nodes to a grid (true: 16) and line the ground up with it.",
  },
  {
    name: "controls",
    type: "boolean | FlowControlsProps",
    default: "false",
    description: "Render FlowControls bottom-left; pass props to configure them.",
  },
  {
    name: "minimap",
    type: "boolean | MiniMapProps",
    default: "false",
    description: "Render the status-tinted FlowMiniMap bottom-right; pass props to configure it.",
  },
  {
    name: "fitViewOptions",
    type: "FitViewOptions",
    default: '{ padding: "48px", minZoom: 0.45 }',
    description:
      "24px and 0.75 on a canvas narrower than 480px, so the text stays legible. Used by fitView and by the fit buttons of FlowControls and FlowZoomSlider; timed by the style.",
  },
  {
    name: "minZoom",
    type: "number",
    default: "0.1",
    description: "Lowest zoom, low enough for large graphs to fit.",
  },
  {
    name: "variant",
    type: '"floating" | "raised" | "plain"',
    default: '"floating"',
    description: "FlowPanel, FlowControls, FlowZoomSlider: the surface the panel sits on.",
  },
  {
    name: "orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "FlowControls, FlowZoomSlider: layout of the buttons.",
  },
  {
    name: "showZoom / showFitView / showLock",
    type: "boolean",
    default: "true",
    description: "FlowControls: which built-in buttons to show; children add FlowControlButtons after them.",
  },
  {
    name: "connectionLineComponent",
    type: "ConnectionLineComponent",
    default: "FlowConnectionLine",
    description: "Preview line drawn while dragging a new connection from a handle.",
  },
];
