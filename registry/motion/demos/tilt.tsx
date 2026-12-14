import { Badge } from "@/registry/base/ui/badge";
import { Tilt } from "@/registry/motion/ui/tilt";

export default function TiltDemo() {
  return (
    <Tilt className="w-full max-w-72 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)">
      <div className="aspect-[4/3] bg-gradient-to-br from-primary/70 via-primary/30 to-primary/5" />
      <div className="space-y-2 p-5">
        <Badge variant="secondary">New</Badge>
        <h3 className="text-lg font-semibold tracking-tight text-foreground">Aurora headphones</h3>
        <p className="text-sm text-muted-foreground">40 h battery, adaptive noise cancelling.</p>
        <div className="pt-1 text-lg font-semibold tabular-nums text-foreground">$249</div>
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
