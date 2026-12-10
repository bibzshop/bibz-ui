import { Graph, GraphPanel } from "@/registry/graph/ui/graph/graph";
import { GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[480px] w-full"
      aria-label="Collaboration network"
    />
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

export const variants = {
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
    description: "Node attribute the colours (`--cat-1…8`, `--cat-other`) and the legend follow.",
  },
  {
    name: "categories",
    type: "string[]",
    description: "Category order; the first eight get their own slot. Default: by node count.",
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
