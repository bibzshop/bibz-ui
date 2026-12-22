import { TextShimmer } from "@/registry/motion/ui/text-shimmer";

export default function TextShimmerDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      <TextShimmer className="self-start text-3xl font-semibold type-display">Reading the contract…</TextShimmer>
      <p className="text-muted-foreground tabular-nums">Page 12 of 48 · about a minute left</p>
    </div>
  );
}

export const variants = {
  Gradient: () => (
    <TextShimmer as="h2" variant="gradient" className="text-5xl font-bold tracking-tight">
      Northern lights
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
