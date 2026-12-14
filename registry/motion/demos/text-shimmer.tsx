import { TextShimmer } from "@/registry/motion/ui/text-shimmer";

export default function TextShimmerDemo() {
  return (
    <div className="grid w-full max-w-sm gap-3 rounded-(--card-radius) border border-line bg-surface-raised p-5">
      <TextShimmer className="text-lg font-semibold tracking-tight">Generating your report…</TextShimmer>
      <p className="text-sm text-muted-foreground">Reading 1,284 rows across 6 sources</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div className="h-full w-2/3 rounded-full bg-primary" />
      </div>
    </div>
  );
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
