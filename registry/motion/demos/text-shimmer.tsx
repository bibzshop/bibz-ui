import { TextShimmer } from "@/registry/motion/ui/text-shimmer";

export default function TextShimmerDemo() {
  return (
    <TextShimmer className="text-center text-4xl text-balance type-display sm:text-6xl">
      Reading the contract
    </TextShimmer>
  );
}

export const variants = {
  Gradient: () => (
    <TextShimmer as="h2" variant="gradient" className="text-center text-6xl type-display">
      Northern lights
    </TextShimmer>
  ),
  "In a conversation": () => (
    <div className="flex w-full max-w-md flex-col gap-1.5">
      <TextShimmer className="self-start" duration={1500}>
        Comparing clause 14 with last year
      </TextShimmer>
      <p className="text-sm text-muted-foreground tabular-nums">Page 12 of 48</p>
    </div>
  ),
};

export const props = [
  { name: "variant", type: '"shimmer" | "gradient"', default: '"shimmer"' },
  { name: "duration", type: "number", description: "ms per sweep. Default from the style's tempo." },
  { name: "spread", type: "number", default: "18", description: "Width of the light band, % of the text." },
  { name: "as", type: "React.ElementType", default: '"span"' },
];
