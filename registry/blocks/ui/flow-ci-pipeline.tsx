"use client";
/**
 * Flow CI pipeline — a CI/CD run: jobs grouped by stage (build, test,
 * security, deploy) with their status and duration, needs as edges, a manual
 * approval before production. "Run" replays the pipeline: each job starts when
 * its needs pass, edges carry the current. ELK layered, the stages as
 * sub-flows. The fixtures at the top are the only data (`stages`, `jobs`).
 *
 *   <FlowCiPipeline jobs={run.jobs} onRun={retrigger} />
 */
import {
  type EdgeTypes,
  type Node,
  type NodeProps,
  type NodeTypes,
  Position,
  useEdgesState,
  useNodesState,
} from "@xyflow/react";
import * as React from "react";

import { Badge } from "@/registry/base/ui/badge";
import { Button } from "@/registry/base/ui/button";
import { Clock, GitBranch, Hand, Play } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls, FlowPanel } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";
import { FlowNode, type FlowNodeStatus } from "@/registry/flow/ui/flow/flow-node";
import { FlowGroupNode } from "@/registry/flow/ui/flow/flow-nodes";

// ── Data ────────────────────────────────────────────────────────────────────

export type PipelineJob = {
  id: string;
  name: string;
  stage: string;
  /** Seconds. */
  duration: number;
  needs?: string[];
  status?: FlowNodeStatus;
  manual?: boolean;
};

const STAGES = ["Build", "Test", "Security", "Deploy"];

const JOBS: PipelineJob[] = [
  { id: "install", name: "install", stage: "Build", duration: 38, status: "success" },
  { id: "lint", name: "lint", stage: "Build", duration: 21, needs: ["install"], status: "success" },
  { id: "typecheck", name: "typecheck", stage: "Build", duration: 44, needs: ["install"], status: "success" },
  { id: "compile", name: "build:web", stage: "Build", duration: 92, needs: ["install"], status: "success" },
  { id: "unit", name: "unit tests", stage: "Test", duration: 73, needs: ["typecheck"], status: "success" },
  { id: "e2e-chrome", name: "e2e · chromium", stage: "Test", duration: 188, needs: ["compile"], status: "running" },
  { id: "e2e-webkit", name: "e2e · webkit", stage: "Test", duration: 214, needs: ["compile"], status: "error" },
  { id: "sast", name: "sast scan", stage: "Security", duration: 66, needs: ["install"], status: "success" },
  { id: "audit", name: "deps audit", stage: "Security", duration: 12, needs: ["install"], status: "success" },
  {
    id: "staging",
    name: "deploy staging",
    stage: "Deploy",
    duration: 51,
    needs: ["lint", "unit", "e2e-chrome", "e2e-webkit", "sast", "audit"],
    status: "pending",
  },
  { id: "smoke", name: "smoke tests", stage: "Deploy", duration: 34, needs: ["staging"], status: "pending" },
  { id: "approve", name: "approval", stage: "Deploy", duration: 0, needs: ["smoke"], manual: true, status: "pending" },
  { id: "prod", name: "deploy production", stage: "Deploy", duration: 63, needs: ["approve"], status: "pending" },
];

// ── Nodes ───────────────────────────────────────────────────────────────────

type JobData = PipelineJob & { status: FlowNodeStatus; index: number };
type JobNode = Node<JobData, "job">;
type StageNode = Node<{ label: string; count: number }, "stage">;

const STATUS_TEXT: Record<FlowNodeStatus, string> = {
  idle: "not run",
  pending: "waiting",
  running: "running",
  success: "passed",
  error: "failed",
  warning: "unstable",
  disabled: "skipped",
};

const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`);

function Job({ data, sourcePosition = Position.Right, targetPosition = Position.Left }: NodeProps<JobNode>) {
  return (
    <FlowNode status={data.status} index={data.index} className="w-42 min-w-0">
      {data.needs?.length ? <FlowHandle type="target" position={targetPosition} isConnectable={false} /> : null}
      <div className="flex flex-col gap-1 px-3 py-2">
        <span className="flex items-center gap-1.5 font-mono text-xs font-medium">
          {data.manual ? <Hand className="size-3.5 text-warning" aria-label="Manual" /> : null}
          {data.name}
        </span>
        <span className="flex items-center justify-between text-2xs text-muted-foreground">
          <span
            className={cn(
              data.status === "success" && "text-success",
              data.status === "error" && "text-destructive",
              data.status === "running" && "text-primary",
            )}
          >
            {data.manual && data.status === "pending" ? "needs approval" : STATUS_TEXT[data.status]}
          </span>
          {data.duration ? (
            <span className="flex items-center gap-1 tabular-nums [&_svg]:size-3">
              <Clock aria-hidden />
              {time(data.duration)}
            </span>
          ) : null}
        </span>
      </div>
      <FlowHandle type="source" position={sourcePosition} isConnectable={false} />
    </FlowNode>
  );
}

function Stage({ data }: NodeProps<StageNode>) {
  return <FlowGroupNode label={data.label} badge={`${data.count} jobs`} resizable={false} />;
}

const NODE_TYPES: NodeTypes = { job: Job, stage: Stage };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

/** The run in one word, the worst news first. */
function verdict(states: FlowNodeStatus[], gate: boolean) {
  const count = (s: FlowNodeStatus) => states.filter((x) => x === s).length;
  if (count("error")) return { label: `${count("error")} failed`, tone: "danger" } as const;
  if (gate) return { label: "Needs approval", tone: "warning" } as const;
  if (count("running")) return { label: `${count("success")} of ${states.length} done`, tone: "info" } as const;
  if (states.length > 0 && count("success") === states.length) return { label: "Passed", tone: "success" } as const;
  return { label: "Waiting", tone: "outline" } as const;
}

const edgeStatus = (s: FlowNodeStatus) =>
  s === "success" ? "success" : s === "error" ? "error" : s === "running" ? "active" : "idle";

export interface FlowCiPipelineProps {
  stages?: string[];
  jobs?: PipelineJob[];
  /** Branch and commit shown in the header panel. */
  reference?: string;
  onRun?: () => void;
  className?: string;
}

export function FlowCiPipeline({
  stages = STAGES,
  jobs = JOBS,
  reference = "main · 8f3c2a1",
  onRun,
  className,
}: FlowCiPipelineProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([
    ...stages.map(
      (s): StageNode => ({
        id: `stage-${s}`,
        type: "stage",
        position: { x: 0, y: 0 },
        selectable: false,
        data: { label: s, count: jobs.filter((j) => j.stage === s).length },
      }),
    ),
    ...jobs.map(
      (j, index): JobNode => ({
        id: j.id,
        type: "job",
        position: { x: 0, y: 0 },
        parentId: `stage-${j.stage}`,
        extent: "parent",
        data: { ...j, status: j.status ?? "idle", index },
      }),
    ),
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(
    jobs.flatMap((j) =>
      (j.needs ?? []).map((n) => {
        const from = jobs.find((x) => x.id === n)?.status ?? "idle";
        return {
          id: `${n}-${j.id}`,
          source: n,
          target: j.id,
          type: "flow" as const,
          data: { path: "smoothstep" as const, status: edgeStatus(from) },
        };
      }),
    ),
  );
  const [running, setRunning] = React.useState(false);
  const [gate, setGate] = React.useState<string | null>(null);
  const timers = React.useRef<ReturnType<typeof setTimeout>[]>([]);
  const status = React.useRef<Record<string, FlowNodeStatus>>({});
  React.useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const paint = React.useCallback(
    (status: Record<string, FlowNodeStatus>) => {
      setNodes((ns) => ns.map((n) => (n.type === "job" ? { ...n, data: { ...n.data, status: status[n.id] } } : n)));
      setEdges((es) =>
        es.map((e) => {
          const s = status[e.source] ?? "idle";
          return { ...e, data: { ...e.data, status: edgeStatus(s), pulse: s === "running", current: s === "running" } };
        }),
      );
    },
    [setEdges, setNodes],
  );

  // Replay at 1 s of pipeline = 8 ms; a manual job holds the run until it is clicked.
  const tick = () => {
    const st = status.current;
    for (const j of jobs) {
      if (st[j.id] !== "pending" || !(j.needs ?? []).every((n) => st[n] === "success")) continue;
      if (j.manual) {
        setGate(j.id);
        continue;
      }
      st[j.id] = "running";
      timers.current.push(
        setTimeout(
          () => {
            st[j.id] = "success";
            paint({ ...st });
            tick();
          },
          Math.max(400, j.duration * 8),
        ),
      );
    }
    paint({ ...st });
    setRunning(Object.values(st).includes("running"));
  };

  const run = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    onRun?.();
    setGate(null);
    status.current = Object.fromEntries(jobs.map((j) => [j.id, "pending"]));
    tick();
  };

  const approve = (id: string) => {
    if (id !== gate) return;
    setGate(null);
    status.current[id] = "success";
    tick();
  };

  const outcome = verdict(
    nodes.flatMap((node) => (node.type === "job" ? [(node as JobNode).data.status] : [])),
    gate !== null,
  );

  return (
    <div
      className={cn(
        "h-[clamp(26rem,calc(100dvh-14rem),38rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-ci-pipeline"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        onNodeClick={(_, node) => approve(node.id)}
        nodesConnectable={false}
        minZoom={0.15}
        fitView
      >
        <FlowLayout engine="elk" direction="LR" spacing={16} rankSpacing={36} groupPadding={[44, 12, 12, 12]}>
          <FlowLayoutControls engines={[]} algorithms={[]} directions={["LR", "TB"]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowPanel position="top-left" className="flex items-center gap-2 p-1.5 pl-3 text-xs">
          <GitBranch className="size-3.5 text-muted-foreground" aria-hidden />
          <span className="font-mono">{reference}</span>
          <Badge variant={outcome.tone} size="sm" aria-live="polite">
            {outcome.label}
          </Badge>
          <Button size="sm" variant={gate ? "ghost" : "outline"} onClick={run} disabled={running}>
            <Play />
            {running ? "Running…" : "Run again"}
          </Button>
          {gate ? (
            <Button size="sm" onClick={() => approve(gate)}>
              <Hand />
              Approve
            </Button>
          ) : null}
        </FlowPanel>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
