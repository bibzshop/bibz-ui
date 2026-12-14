import { Graph } from "@/registry/graph/ui/graph/graph";
import { GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { GraphMinimap } from "@/registry/graph/ui/graph/graph-minimap";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphMinimapDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphControls showLayout={false} />
      <GraphMinimap />
    </Graph>
  );
}

export const props = [
  { name: "width / height", type: "number", default: "168 / 112", description: "Size in px." },
  { name: "position", type: "GraphPanel position", default: '"bottom-right"', description: "Corner of the graph." },
  { name: "variant", type: '"floating" | "raised" | "plain"', default: '"floating"', description: "Panel surface." },
];
