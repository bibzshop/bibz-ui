import { Graph, GraphPanel } from "@/registry/graph/ui/graph/graph";
import { GraphControls } from "@/registry/graph/ui/graph/graph-controls";
import { GraphCommunities, GraphLayout } from "@/registry/graph/ui/graph/graph-layout";
import { GraphLegend } from "@/registry/graph/ui/graph/graph-legend";
import { teamNetwork } from "./fixtures";

export const layout = "padded";

export default function GraphLayoutDemo() {
  const { nodes, edges, teams } = teamNetwork();
  return (
    <Graph
      nodes={nodes}
      edges={edges}
      categories={teams}
      className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
    >
      <GraphLayout defaultType="force" duration={5000} />
      <GraphControls />
    </Graph>
  );
}

export const variants = {
  "Louvain communities": () => {
    const { nodes, edges } = teamNetwork();
    return (
      <Graph
        nodes={nodes}
        edges={edges}
        colorBy="community"
        className="h-[calc(100dvh-4rem)] max-h-[720px] min-h-[420px] w-full"
      >
        <GraphCommunities resolution={1.1} />
        <GraphLayout defaultType="circlepack" types={["circlepack", "force", "circular"]} />
        <GraphControls showFullscreen={false} />
        <GraphPanel position="top-right">
          <GraphLegend title="Communities" />
        </GraphPanel>
      </Graph>
    );
  },
  Circular: () => {
    const { nodes, edges, teams } = teamNetwork();
    return (
      <Graph nodes={nodes} edges={edges} categories={teams} nodeSize={5} className="h-96 w-full">
        <GraphLayout defaultType="circular" types={["circular", "random"]} />
        <GraphControls showZoom={false} />
      </Graph>
    );
  },
};

export const props = [
  {
    name: "type / defaultType",
    type: '"force" | "circular" | "circlepack" | "random"',
    default: '"force"',
    description: "The layout, controlled or not; `onTypeChange` follows it.",
  },
  { name: "types", type: "GraphLayoutType[]", default: "all four", description: "The layouts `GraphControls` offers." },
  { name: "autoStart", type: "boolean", default: "true", description: "Start ForceAtlas2 (in a worker) on mount." },
  {
    name: "duration",
    type: "number | null",
    default: "4000",
    description: "ms before ForceAtlas2 stops by itself; `null` runs until paused.",
  },
  { name: "settings", type: "ForceAtlas2Settings", description: "Overrides the inferred ForceAtlas2 settings." },
  { name: "groupBy", type: "string", default: "the graph's colorBy", description: "What `circlepack` packs together." },
  {
    name: "GraphCommunities",
    type: "{ attribute?, resolution?, seed?, name?, onDetect? }",
    description: 'Louvain communities written on the nodes (`community`); pair with `colorBy="community"`.',
  },
];
