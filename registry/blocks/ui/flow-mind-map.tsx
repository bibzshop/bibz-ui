"use client";
/**
 * Flow mind map — a radial mind map: the topic in the middle, branches around
 * it in their own tone, ideas at the rim, straight links from centre to
 * centre. ELK radial by default; tree and force from the toolbar. The fixture
 * at the top is the only data; pass yours through `topic` (a nested tree).
 *
 *   <FlowMindMap topic={{ id: "root", label: "Q3 launch", children: [...] }} />
 */
import type { EdgeTypes, Node, NodeProps, NodeTypes } from "@xyflow/react";
import { Position } from "@xyflow/react";
import * as React from "react";

import { cn } from "@/registry/core/lib/utils";
import { Flow, FlowControls } from "@/registry/flow/ui/flow/flow";
import { FlowEdge, type FlowEdgeType } from "@/registry/flow/ui/flow/flow-edge";
import { FlowHandle } from "@/registry/flow/ui/flow/flow-handle";
import { FlowLayout, FlowLayoutControls } from "@/registry/flow/ui/flow/flow-layout";

// ── Data ────────────────────────────────────────────────────────────────────

export type MindMapIdea = {
  id: string;
  label: string;
  children?: MindMapIdea[];
};

const TOPIC: MindMapIdea = {
  id: "launch",
  label: "Atlas 2.0 launch",
  children: [
    {
      id: "product",
      label: "Product",
      children: [
        { id: "p1", label: "Offline mode" },
        { id: "p2", label: "Shared workspaces" },
        { id: "p3", label: "New onboarding" },
      ],
    },
    {
      id: "marketing",
      label: "Marketing",
      children: [
        { id: "m1", label: "Launch video" },
        { id: "m2", label: "Product Hunt day" },
        { id: "m3", label: "Customer stories" },
      ],
    },
    {
      id: "sales",
      label: "Sales",
      children: [
        { id: "s1", label: "Pricing v3" },
        { id: "s2", label: "Demo script" },
      ],
    },
    {
      id: "support",
      label: "Support",
      children: [
        { id: "u1", label: "Help center refresh" },
        { id: "u2", label: "Migration guide" },
      ],
    },
    {
      id: "eng",
      label: "Engineering",
      children: [
        { id: "e1", label: "Load test 10×" },
        { id: "e2", label: "Feature flags" },
        { id: "e3", label: "Rollback plan" },
      ],
    },
  ],
};

// ── Nodes ───────────────────────────────────────────────────────────────────

// Opaque: the links run to the middle of each idea and must not show through it.
const TONES = [
  "border-primary/40 bg-[color-mix(in_oklab,var(--primary)_12%,var(--card))] text-primary",
  "border-success/40 bg-[color-mix(in_oklab,var(--success)_12%,var(--card))] text-success",
  "border-warning/40 bg-[color-mix(in_oklab,var(--warning)_12%,var(--card))] text-warning",
  "border-info/40 bg-[color-mix(in_oklab,var(--info)_12%,var(--card))] text-info",
  "border-destructive/40 bg-[color-mix(in_oklab,var(--destructive)_12%,var(--card))] text-destructive",
];

type IdeaData = { label: string; depth: number; tone: number; index: number };
type IdeaNode = Node<IdeaData, "idea">;

/** One handle in the middle: links run centre to centre, under the nodes. */
const CENTER = { top: "50%", left: "50%", opacity: 0, pointerEvents: "none" } as const;

function Idea({ data }: NodeProps<IdeaNode>) {
  return (
    <div
      data-slot="mind-map-idea"
      data-depth={data.depth}
      style={{ "--stagger": data.index } as React.CSSProperties}
      className={cn(
        "relative animate-enter rounded-pill border text-center whitespace-nowrap shadow-(--card-shadow) select-none",
        "transition-[box-shadow,border-color] duration-base ease-standard in-[.selected]:ring-[3px] in-[.selected]:ring-ring/30",
        data.depth === 0 && "bg-primary px-6 py-3 text-base text-primary-foreground type-display",
        data.depth === 1 && cn("px-4 py-2 text-sm font-medium", TONES[data.tone % TONES.length]),
        data.depth > 1 && "bg-card surface-card px-3 py-1.5 text-xs text-card-foreground",
      )}
    >
      <FlowHandle type="target" position={Position.Top} style={CENTER} isConnectable={false} />
      {data.label}
      <FlowHandle type="source" position={Position.Top} style={CENTER} isConnectable={false} />
    </div>
  );
}

const NODE_TYPES: NodeTypes = { idea: Idea };
const EDGE_TYPES: EdgeTypes = { flow: FlowEdge };

export interface FlowMindMapProps {
  topic?: MindMapIdea;
  className?: string;
}

export function FlowMindMap({ topic = TOPIC, className }: FlowMindMapProps) {
  const { nodes, edges } = React.useMemo(() => {
    const nodes: IdeaNode[] = [];
    const edges: FlowEdgeType[] = [];
    const walk = (idea: MindMapIdea, depth: number, tone: number, parent?: string) => {
      nodes.push({
        id: idea.id,
        type: "idea",
        position: { x: 0, y: 0 },
        data: { label: idea.label, depth, tone, index: nodes.length },
      });
      if (parent)
        edges.push({
          id: `${parent}-${idea.id}`,
          source: parent,
          target: idea.id,
          type: "flow",
          data: { path: "straight", status: depth === 1 ? "idle" : "muted" },
        });
      for (const [i, child] of (idea.children ?? []).entries()) walk(child, depth + 1, depth === 0 ? i : tone, idea.id);
    };
    walk(topic, 0, 0);
    return { nodes, edges };
  }, [topic]);

  return (
    <div
      className={cn(
        "h-[clamp(28rem,calc(100dvh-6rem),46rem)] w-full overflow-hidden rounded-(--card-radius) border border-line",
        className,
      )}
    >
      <Flow
        id="flow-mind-map"
        defaultNodes={nodes}
        defaultEdges={edges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        nodesConnectable={false}
        minZoom={0.2}
        fitView
      >
        <FlowLayout engine="elk" algorithm="radial" spacing={36}>
          <FlowLayoutControls engines={["elk"]} algorithms={["radial", "mrtree", "force", "stress"]} directions={[]} />
        </FlowLayout>
        <FlowControls showLock={false} />
      </Flow>
    </div>
  );
}
