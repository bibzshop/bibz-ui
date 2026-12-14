import { Button } from "@/registry/base/ui/button";
import { Ripple } from "@/registry/motion/ui/ripple";

export default function RippleDemo() {
  return (
    <div className="flex max-w-sm flex-col items-center gap-5 text-center">
      <p className="text-pretty text-muted-foreground">
        Every press sends a wave out from the exact point you touched.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Ripple asChild>
          <Button size="lg">Add to cart</Button>
        </Ripple>
        <Ripple asChild>
          <Button size="lg" variant="outline">
            Save for later
          </Button>
        </Ripple>
      </div>
    </div>
  );
}

export const variants = {
  Surface: () => (
    <Ripple
      opacity={0.12}
      className="grid h-40 w-full max-w-72 cursor-pointer place-items-center rounded-(--card-radius) border border-line bg-surface-raised text-sm text-muted-foreground"
      tabIndex={0}
    >
      Click anywhere, or focus and press Enter
    </Ripple>
  ),
};

export const props = [
  { name: "opacity", type: "number", default: "0.22", description: "The wave's opacity at its start." },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 2." },
  { name: "asChild", type: "boolean", default: "false", description: "Put the ripple on the child itself." },
];
