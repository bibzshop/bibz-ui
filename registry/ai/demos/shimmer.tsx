import { Shimmer } from "@/registry/ai/ui/shimmer";

export default function ShimmerDemo() {
  return <Shimmer className="text-sm">Searching the docs for "stick to bottom"…</Shimmer>;
}

export const variants = {
  Slow: () => (
    <Shimmer as="span" duration={4} className="text-lg">
      Drafting the migration plan
    </Shimmer>
  ),
};

export const props = [
  { name: "children", type: "string", description: "The text the highlight sweeps across." },
  { name: "as", type: "ElementType", default: '"p"' },
  { name: "duration", type: "number", default: "2", description: "Seconds per sweep." },
  { name: "spread", type: "number", default: "2", description: "Width of the highlight, per character." },
];
