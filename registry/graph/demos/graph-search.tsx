import { Graph, GraphPanel } from "@/registry/graph/ui/graph/graph";
import { GraphSearch } from "@/registry/graph/ui/graph/graph-search";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphSearchDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphPanel position="top-left" variant="plain">
        <GraphSearch placeholder="Find a person…" />
      </GraphPanel>
      <GraphTooltip />
    </Graph>
  );
}

export const props = [
  { name: "placeholder", type: "string", default: '"Search nodes…"', description: "Field placeholder." },
  { name: "limit", type: "number", default: "8", description: "Matches listed." },
  {
    name: "onPick",
    type: "(node: string) => void",
    description: "After a pick; the node is already selected and the camera on it.",
  },
];
