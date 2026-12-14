import { Graph, GraphPanel } from "@/registry/graph/ui/graph/graph";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphLegendDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphPanel position="top-right">
        <GraphLegend title="Teams" />
      </GraphPanel>
    </Graph>
  );
}

export const variants = {
  "Read-only, some hidden": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph
        nodes={nodes}
        edges={edges}
        categories={teams}
        defaultHidden={["Sales", "Support"]}
        className="h-96 w-full"
      >
        <GraphPanel position="bottom-left" variant="raised">
          <GraphLegend showCounts={false} />
        </GraphPanel>
      </Graph>
    );
  },
};

export const props = [
  { name: "title", type: "ReactNode", description: "Heading above the list." },
  { name: "showCounts", type: "boolean", default: "true", description: "Node count per category." },
  {
    name: "interactive",
    type: "boolean",
    default: "true",
    description: "A click hides or shows a category and its edges.",
  },
  { name: "labels", type: "Record<string, string>", description: "Display names by category value." },
];
