import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Graph, GraphPanel } from "@/registry/graph/ui/graph/graph";
import { GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
      aria-label="Collaboration network"
    >
      <GraphPanel position="top-right">
        <GraphLegend title="Teams" />
      </GraphPanel>
      <GraphTooltip />
      <GraphControls showFullscreen={false} />
    </Graph>
  );
}

const small = () => {
  const { nodes, edges } = teamNetwork();
  const keep = new Set(nodes.filter((n) => n.category === "Design").map((n) => n.id));
  return {
    nodes: nodes.filter((n) => keep.has(n.id)),
    edges: edges.filter((e) => keep.has(e.source) && keep.has(e.target)),
  };
};

function ChangingData() {
  const { nodes, edges, teams } = teamNetwork();
  const [count, setCount] = useState(60);
  const [, rerender] = useState(0);
  const ids = new Set(nodes.slice(0, count).map((n) => n.id));
  return (
    <Graph
      // Inline arrays: a new identity on every render, rebuilt only when the content changes.
      nodes={nodes.slice(0, count).map((n) => ({ ...n }))}
      edges={edges.filter((e) => ids.has(e.source) && ids.has(e.target))}
      categories={teams}
      className="h-96 w-full"
    >
      <GraphPanel position="top-left" variant="plain" className="flex gap-2">
        <Button size="sm" variant="outline" onClick={() => setCount((c) => (c >= nodes.length ? 60 : c + 40))}>
          {count >= nodes.length ? "Reset" : "Add 40 people"}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => rerender((n) => n + 1)}>
          Re-render
        </Button>
      </GraphPanel>
      <GraphLayout duration={2500} />
      <GraphControls showFullscreen={false} />
    </Graph>
  );
}

export const variants = {
  "Changing data": ChangingData,
  "Size by tenure, edges by weight": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph
        nodes={nodes}
        edges={edges}
        categories={teams}
        nodeSize={{ by: "tenure", range: [3, 12] }}
        edgeSize={{ by: "weight", range: [0.4, 3] }}
        className="h-96 w-full"
      />
    );
  },
  "Directed, every label": () => {
    const { nodes, edges } = small();
    return (
      <Graph nodes={nodes} edges={edges} directed labels="all" nodeSize={7} className="h-96 w-full">
        <GraphLayout duration={3000} />
      </Graph>
    );
  },
  "Static renderer": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph
        nodes={nodes}
        edges={edges}
        categories={teams}
        renderer="static"
        defaultSelected="p3"
        className="h-96 w-full"
      >
        <GraphPanel position="top-left" className="px-2.5 py-1.5 text-muted-foreground text-xs">
          SVG, no WebGL
        </GraphPanel>
      </Graph>
    );
  },
};

export const props = [
  {
    name: "graph",
    type: "Graph (graphology)",
    description:
      "A graphology instance. Nodes need `x`/`y` (filled in when missing), `label`, and the `colorBy` attribute.",
  },
  {
    name: "nodes / edges",
    type: "GraphNodeInput[] / GraphEdgeInput[]",
    description:
      "Plain data instead of `graph`: `{ id, label?, category?, x?, y?, … }`, `{ source, target, weight? }`.",
  },
  {
    name: "colorBy",
    type: "string",
    default: '"category"',
    description:
      "Node attribute the colours (`--chart-1…5` up to five groups, `--cat-1…8` past them) and the legend follow.",
  },
  {
    name: "categories",
    type: "string[]",
    description: "Category order, which is the order of the colours. Default: by node count.",
  },
  {
    name: "nodeSize",
    type: 'number | { by: "degree" | string, range? }',
    default: '{ by: "degree" }',
    description: "Node size in px, or mapped from the degree or a numeric attribute.",
  },
  {
    name: "edgeSize",
    type: 'number | { by: "weight" | string, range? }',
    default: "1",
    description: "Edge thickness in px, or mapped from an attribute.",
  },
  {
    name: "highlight",
    type: '"neighbors" | "none"',
    default: '"neighbors"',
    description: "Dim everything but the hovered or selected node and its neighbours.",
  },
  { name: "labels", type: '"auto" | "all" | "none"', default: '"auto"', description: "Which labels show." },
  { name: "directed", type: "boolean", description: "Arrows, and a directed graph from `nodes`/`edges`." },
  {
    name: "selected / onSelectedChange",
    type: "string | null",
    description: "The selected node, controlled or not (`defaultSelected`).",
  },
  {
    name: "renderer",
    type: '"auto" | "static"',
    default: '"auto"',
    description: "`static` keeps the SVG fallback (no WebGL).",
  },
];
