import { GraphSocialNetwork } from "@/registry/blocks/ui/graph-social-network";

export const layout = "padded";

export default function GraphSocialNetworkDemo() {
  return <GraphSocialNetwork />;
}

export const variants = {
  "Finer communities": () => <GraphSocialNetwork resolution={1.6} title="Resolution 1.6" />,
};

export const props = [
  {
    name: "nodes / edges",
    type: "GraphNodeInput[] / GraphEdgeInput[]",
    description: "Your people and ties; default a seeded network of about 300.",
  },
  {
    name: "resolution",
    type: "number",
    default: "1",
    description: "Louvain resolution: higher finds more, smaller communities.",
  },
  { name: "title", type: "ReactNode", default: '"Community detection"', description: "Heading." },
];
