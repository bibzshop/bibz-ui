import { Download } from "@/registry/core/lib/icons";
import { Graph } from "@/registry/graph/ui/graph/graph";
import { GraphControlButton, GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphControlsDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphLayout autoStart={false} />
      <GraphControls />
    </Graph>
  );
}

export const variants = {
  "Vertical, extra button": () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph nodes={nodes} edges={edges} categories={teams} className="h-96 w-full">
        <GraphControls position="top-right" orientation="vertical" variant="raised">
          <GraphControlButton label="Export" tooltipSide="left">
            <Download />
          </GraphControlButton>
        </GraphControls>
      </Graph>
    );
  },
};

export const props = [
  {
    name: "position",
    type: '"top-left" | "top-right" | "bottom-left" | "bottom-right" | "top" | "bottom"',
    default: '"bottom-left"',
    description: "Corner or edge of the graph.",
  },
  {
    name: "variant",
    type: '"floating" | "raised" | "plain"',
    default: '"floating"',
    description: "Overlay surface, card surface, or none.",
  },
  {
    name: "orientation",
    type: '"horizontal" | "vertical"',
    default: '"horizontal"',
    description: "Direction of the button row.",
  },
  { name: "showZoom / showFit / showFullscreen", type: "boolean", default: "true", description: "The camera buttons." },
  {
    name: "showLayout",
    type: "boolean",
    default: "true",
    description: "Play/pause and layout switch, when a `GraphLayout` is inside the graph.",
  },
  { name: "children", type: "ReactNode", description: "Extra `GraphControlButton`s, after a separator." },
];
