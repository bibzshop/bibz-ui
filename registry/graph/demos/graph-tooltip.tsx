import { Graph } from "@/registry/graph/ui/graph/graph";
import { GraphTooltip } from "@/registry/graph/ui/graph/graph-tooltip";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphTooltipDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphTooltip />
    </Graph>
  );
}

export const variants = {
  "Custom content": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph nodes={nodes} edges={edges} categories={teams} className="h-96 w-full">
        <GraphTooltip>
          {(_node, a) => (
            <div className="flex flex-col">
              <span className="font-medium">{String(a.label)}</span>
              <span className="text-muted-foreground text-xs">
                {String(a.role)} · {String(a.category)} · {String(a.tenure)} yrs
              </span>
            </div>
          )}
        </GraphTooltip>
      </Graph>
    );
  },
};

export const props = [
  {
    name: "children",
    type: "(node, attributes) => ReactNode",
    description: "Custom content; default: colour, label, category and link count.",
  },
  {
    name: "offset",
    type: "number",
    default: "8",
    description: "px between the node's edge and the tooltip (above it, below near the top).",
  },
];
