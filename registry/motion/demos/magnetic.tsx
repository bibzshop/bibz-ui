import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Bell, Heart, Mail } from "@/registry/core/lib/icons";
import { Magnetic } from "@/registry/motion/ui/magnetic";

export default function MagneticDemo() {
  return (
    <Magnetic>
      <Button size="lg" className="rounded-full px-8">
        Get started <ArrowRight />
      </Button>
    </Magnetic>
  );
}

export const variants = {
  "Icon row, strong pull": () => (
    <div className="flex gap-4">
      {[Bell, Mail, Heart].map((Icon, i) => (
        <Magnetic key={i} strength={0.6} radius={40} asChild>
          <Button variant="outline" size="icon" aria-label="Link">
            <Icon />
          </Button>
        </Magnetic>
      ))}
    </div>
  ),
};

export const props = [
  { name: "strength", type: "number", default: "0.35", description: "Share of the pointer offset followed, 0–1." },
  { name: "radius", type: "number", default: "64", description: "px around the element where the pull starts." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Move the child itself instead of a wrapping span.",
  },
];
