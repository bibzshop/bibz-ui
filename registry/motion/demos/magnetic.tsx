import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Bell, Heart, Mail } from "@/registry/core/lib/icons";
import { Magnetic } from "@/registry/motion/ui/magnetic";

export default function MagneticDemo() {
  return (
    <div className="flex max-w-md flex-col items-center gap-5 text-center">
      <h2 className="text-balance text-3xl font-semibold tracking-tight text-foreground">Ready when you are</h2>
      <p className="text-pretty text-muted-foreground">Bring the pointer close: the button leans in to meet it.</p>
      <Magnetic>
        <Button size="lg" className="rounded-full px-8">
          Start free trial <ArrowRight />
        </Button>
      </Magnetic>
    </div>
  );
}

export const variants = {
  "Icon row, strong pull": () => (
    <div className="flex gap-4">
      {[
        { Icon: Bell, label: "Notifications" },
        { Icon: Mail, label: "Messages" },
        { Icon: Heart, label: "Favourites" },
      ].map(({ Icon, label }) => (
        <Magnetic key={label} strength={0.6} radius={40} asChild>
          <Button variant="outline" size="icon" aria-label={label}>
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
