import { GraphCitations } from "@/registry/blocks/ui/graph-citations";

export const layout = "padded";

export default function GraphCitationsDemo() {
  return <GraphCitations />;
}

export const props = [
  {
    name: "nodes / edges",
    type: "GraphNodeInput[] / GraphEdgeInput[]",
    description: "Your own data; default a seeded fixture (see the header of the file for the attributes read).",
  },
  { name: "title", type: "ReactNode", description: "Heading." },
];
