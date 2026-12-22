"use client";
/**
 * Flow decision tree — an incident triage tree: questions branch on their
 * answers down to an outcome (severity, who to page, what to do). Click any
 * node to light the path from the first question to it. Dagre top to bottom.
 * The fixture at the top is the only data; pass yours through `tree`.
 *
 *   <FlowDecisionTree tree={policy} onSelect={(path) => …} />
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

import { useIsMobile } from "@/registry/base/hooks/use-mobile";
import { CircleCheck, CircleHelp, OctagonAlert, TriangleAlert } from "@/registry/core/lib/icons";
import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";
import {
  FlowNode,
  FlowNodeDescription,
  FlowNodeHeader,
  FlowNodeIcon,
  FlowNodeTitle,
} from "@/registry/flow/ui/flow/flow-node";

// ── Data ────────────────────────────────────────────────────────────────────

export type DecisionSeverity = "critical" | "major" | "minor";

/** A question with answers, or an outcome (no answers). */
export type DecisionStep = {
  id: string;
  label: string;
  detail?: string;
  severity?: DecisionSeverity;
  answers?: { label: string; next: DecisionStep }[];
};

const TREE: DecisionStep = {
  id: "q-prod",
  label: "Is production affected?",
  detail: "Any user-facing environment",
  answers: [
    {
      label: "No",
      next: {
        id: "o-ticket",
        label: "Open a ticket",
        detail: "Triage in the next stand-up",
        severity: "minor",
      },
    },
    {
      label: "Yes",
      next: {
        id: "q-users",
        label: "Are customers blocked?",
        detail: "Checkout, login or data loss",
        answers: [
          {
            label: "Yes",
            next: {
              id: "q-workaround",
              label: "Is there a workaround?",
              answers: [
                {
                  label: "No",
                  next: {
                    id: "o-sev1",
                    label: "SEV-1 · page on-call",
                    detail: "Incident channel, status page",
                    severity: "critical",
                  },
                },
                {
                  label: "Yes",
                  next: {
                    id: "o-sev2",
                    label: "SEV-2 · notify owner",
                    detail: "Publish the workaround",
                    severity: "major",
                  },
                },
              ],
            },
          },
          {
            label: "No",
            next: {
              id: "q-trend",
              label: "Error rate rising?",
              detail: "Over the last 15 min",
              answers: [
                {
                  label: "Yes",
                  next: {
                    id: "o-watch",
                    label: "SEV-3 · watch closely",
                    detail: "Owner on standby",
                    severity: "major",
                  },
                },
                {
                  label: "No",
                  next: { id: "o-backlog", label: "Fix in sprint", detail: "Add to the backlog", severity: "minor" },
                },
              ],
            },
          },
        ],
      },
    },
  ],
};

// ── Nodes ───────────────────────────────────────────────────────────────────

type StepData = DecisionStep & { dimmed: boolean; index: number; root: boolean };
type StepNode = Node<StepData, "step">;

const OUTCOME = {
  critical: { icon: OctagonAlert, tone: "destructive" },
  major: { icon: TriangleAlert, tone: "warning" },
  minor: { icon: CircleCheck, tone: "success" },
} as const;

function Step({ data, sourcePosition = Position.Bottom, targetPosition = Position.Top }: NodeProps<StepNode>) {
  const outcome = data.severity ? OUTCOME[data.severity] : undefined;
  const Icon = outcome?.icon ?? CircleHelp;
  return (
    <FlowNode
      index={data.index}
      className={cn("w-60 transition-opacity duration-base", data.dimmed && "opacity-40", !outcome && "border-dashed")}
    >
      {data.root ? null : <FlowHandle type="target" position={targetPosition} isConnectable={false} />}
      <FlowNodeHeader>
        <FlowNodeIcon tone={outcome?.tone ?? "info"}>
          <Icon />
        </FlowNodeIcon>
        <div className="min-w-0">
          <FlowNodeTitle>{data.label}</FlowNodeTitle>
          {data.detail ? <FlowNodeDescription>{data.detail}</FlowNodeDescription> : null}
        </div>
      </FlowNodeHeader>
      {outcome ? null : <FlowHandle type="source" position={sourcePosition} isConnectable={false} />}
    </FlowNode>
  );
}

const NODE_TYPES: NodeTypes = { step: Step };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

export interface FlowDecisionTreeProps {
  tree?: DecisionStep;
  /** The steps from the root to the clicked node, or `[]` when cleared. */
  onSelect?: (path: DecisionStep[]) => void;
  className?: string;
}

export function FlowDecisionTree({ tree = TREE, onSelect, className }: FlowDecisionTreeProps) {
  const graph = React.useMemo(() => {
    const nodes: StepNode[] = [];
    const edges: FlowEdgeType[] = [];
    const parent = new Map<string, string>();
    const steps = new Map<string, DecisionStep>();
    const walk = (step: DecisionStep) => {
      steps.set(step.id, step);
      nodes.push({
        id: step.id,
        type: "step",
        position: { x: 0, y: 0 },
        data: { ...step, dimmed: false, index: nodes.length, root: step === tree },
      });
      for (const a of step.answers ?? []) {
        parent.set(a.next.id, step.id);
        edges.push({
          id: `${step.id}-${a.next.id}`,
          source: step.id,
          target: a.next.id,
          type: "flow",
          data: { label: a.label, path: "smoothstep" },
        });
        walk(a.next);
      }
    };
    walk(tree);
    return { nodes, edges, parent, steps };
  }, [tree]);
  // Top to bottom, the root of a wide tree is off a phone's screen: there it starts at the left.
  const phone = useIsMobile();
  const flow = phone ? "LR" : "TB";
  const [nodes, setNodes, onNodesChange] = useNodesState<StepNode>(graph.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<FlowEdgeType>(graph.edges);

  const select = (id: string | null) => {
    const path: string[] = [];
    for (let at = id ?? undefined; at; at = graph.parent.get(at)) path.unshift(at);
    const on = new Set(path);
    setNodes((ns) => ns.map((n) => ({ ...n, data: { ...n.data, dimmed: id !== null && !on.has(n.id) } })));
    setEdges((es) =>
      es.map((e) => {
        const lit = on.has(e.source) && on.has(e.target);
        return { ...e, data: { ...e.data, status: id === null ? "idle" : lit ? "active" : "muted", current: lit } };
      }),
    );
    onSelect?.(path.flatMap((p) => graph.steps.get(p) ?? []));
  };

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-decision-tree"
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => select(node.id)}
        onPaneClick={() => select(null)}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.2}
        fitView
        fitViewOptions={phone ? { minZoom: 0.75 } : undefined}
      >
        <FlowLayout key={flow} engine="dagre" direction={flow} spacing={28} rankSpacing={68}>
          <FlowLayoutControls engines={[]} directions={["TB", "LR"]} algorithms={[]} className="max-sm:hidden" />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
