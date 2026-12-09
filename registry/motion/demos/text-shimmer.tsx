import { TextShimmer } from "@/registry/motion/ui/text-shimmer";

export default function TextShimmerDemo() {
  return <TextShimmer className="text-3xl font-semibold tracking-tight">Generating your report…</TextShimmer>;
}

export const variants = {
  Gradient: () => (
    <TextShimmer as="h2" variant="gradient" className="text-5xl font-bold tracking-tight">
      Bibz UI
    </TextShimmer>
  ),
  "Small, fast": () => (
    <TextShimmer className="text-sm" duration={1400} spread={10}>
      Thinking
    </TextShimmer>
  ),
};

export const props = [
  { name: "variant", type: '"shimmer" | "gradient"', default: '"shimmer"' },
  { name: "duration", type: "number", description: "ms per sweep. Default from the style's tempo." },
  { name: "spread", type: "number", default: "18", description: "Width of the light band, % of the text." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
