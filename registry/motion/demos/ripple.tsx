import { STAIRS } from "@/registry/base/demos/shared/photos";
import { Button } from "@/registry/base/ui/button";
import { Picture } from "@/registry/base/ui/picture";
import { Ripple } from "@/registry/motion/ui/ripple";

export default function RippleDemo() {
  return (
    <div className="flex w-full max-w-md flex-col gap-4">
      <Ripple asChild opacity={0.12}>
        <button
          type="button"
          className="flex w-full items-center gap-5 rounded-(--card-radius) bg-surface-raised p-4 text-start shadow-(--card-shadow) outline-none ring-1 ring-line focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Picture src={STAIRS} alt="" ratio={1} radius="md" className="w-20 shrink-0" />
          <span>
            <span className="block text-xl type-display">An hour of sun</span>
            <span className="mt-1 block text-sm text-muted-foreground">Kolumba, until 12 January</span>
          </span>
        </button>
      </Ripple>
      <Ripple asChild opacity={0.28}>
        <Button size="xl" className="w-full">
          Book two seats
        </Button>
      </Ripple>
    </div>
  );
}

export const props = [
  { name: "opacity", type: "number", default: "0.22", description: "The wave's opacity while the press is held." },
  { name: "duration", type: "number", description: "ms. Default: the style's slower duration × 1.4." },
  { name: "asChild", type: "boolean", default: "false", description: "Put the ripple on the child itself." },
];
