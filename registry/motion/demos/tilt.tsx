import { Tilt } from "@/registry/motion/ui/tilt";

import { Scenery } from "./shared/scenery";

export default function TiltDemo() {
  return (
    <Tilt
      className="w-full max-w-80 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
      max={12}
    >
      <div className="aspect-4/3">
        <Scenery />
      </div>
      <div className="flex items-end justify-between gap-4 p-5">
        <div>
          <h3 className="text-lg font-semibold type-display">Cabin in Reine</h3>
          <p className="text-sm text-muted-foreground">2 guests · 3 nights</p>
        </div>
        <div className="text-lg font-semibold tabular-nums">$249</div>
      </div>
    </Tilt>
  );
}

export const variants = {
  "Strong, no glare": () => (
    <Tilt
      max={22}
      scale={1.08}
      glare={false}
      className="grid size-40 place-items-center rounded-(--card-radius) bg-primary text-primary-foreground"
    >
      <span className="text-xl font-semibold">22°</span>
    </Tilt>
  ),
};

export const props = [
  { name: "max", type: "number", default: "10", description: "Degrees at the edges." },
  { name: "scale", type: "number", default: "1.03", description: "Scale while hovered." },
  {
    name: "glare",
    type: "boolean",
    default: "true",
    description: "A white sheen following the pointer (`--tilt-glare`).",
  },
  { name: "perspective", type: "number", default: "900", description: "px." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Tilt the child; place `<TiltGlare />` inside it yourself.",
  },
];
