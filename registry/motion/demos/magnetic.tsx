import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Bell, Heart, Mail } from "@/registry/core/lib/icons";
import { Magnetic } from "@/registry/motion/ui/magnetic";

const LINKS = [
  { Icon: Bell, label: "Notifications" },
  { Icon: Mail, label: "Messages" },
  { Icon: Heart, label: "Favorites" },
];

export default function MagneticDemo() {
  return (
    <div className="flex h-72 w-full max-w-xl flex-col items-center justify-center gap-10">
      <div className="flex items-center gap-6">
        {LINKS.map(({ Icon, label }) => (
          <Magnetic key={label} strength={0.5} radius={36} asChild>
            <Button variant="outline" size="icon" aria-label={label} className="size-14 rounded-full [&_svg]:size-5">
              <Icon />
            </Button>
          </Magnetic>
        ))}
      </div>
      <Magnetic radius={90}>
        <Button size="lg" className="h-14 rounded-full px-8 text-base has-[>svg]:px-8">
          Start free trial <ArrowRight />
        </Button>
      </Magnetic>
    </div>
  );
}

export const variants = {
  "Strong pull": () => (
    <Magnetic strength={0.8} radius={120}>
      <Button size="lg" variant="outline">
        Catch me
      </Button>
    </Magnetic>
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
