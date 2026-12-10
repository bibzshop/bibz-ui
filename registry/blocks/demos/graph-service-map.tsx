import { GraphServiceMap } from "@/registry/blocks/ui/graph-service-map";

export const layout = "padded";

export default function GraphServiceMapDemo() {
  return <GraphServiceMap />;
}

export const props = [
  {
    name: "nodes / edges",
    type: "GraphNodeInput[] / GraphEdgeInput[]",
    description: "Your own data; default a seeded fixture (see the header of the file for the attributes read).",
  },
  { name: "title", type: "ReactNode", description: "Heading." },
];
