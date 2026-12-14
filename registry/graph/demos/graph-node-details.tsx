import { Graph } from "@/registry/graph/ui/graph/graph";
import { GraphNodeDetails, GraphNodeHeader, GraphNodeNeighbors } from "@/registry/graph/ui/graph/graph-node-details";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphNodeDetailsDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      defaultSelected="p0"
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphNodeDetails fields={{ role: "Role", tenure: "Years" }} />
    </Graph>
  );
}

export const variants = {
  "Composed, on the left": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph nodes={nodes} edges={edges} categories={teams} defaultSelected="p50" className="h-96 w-full">
        <GraphNodeDetails side="left" className="w-60">
          <GraphNodeHeader />
          <GraphNodeNeighbors limit={6} title="Works with" className="overflow-auto p-3" />
        </GraphNodeDetails>
      </Graph>
    );
  },
};

export const props = [
  {
    name: "side",
    type: '"right" | "left"',
    default: '"right"',
    description: "Which edge of the graph the panel sits on.",
  },
  {
    name: "fields",
    type: "Record<string, string>",
    description: "Attribute → label rows; default every plain attribute.",
  },
  {
    name: "children",
    type: "ReactNode | (node, attributes) => ReactNode",
    description: "Own body from the parts (`GraphNodeHeader`, `GraphNodeFields`, `GraphNodeNeighbors`).",
  },
];
