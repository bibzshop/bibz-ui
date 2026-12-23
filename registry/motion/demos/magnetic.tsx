import { Button } from "@/registry/base/ui/button";
import { ArrowRight, Bell, Heart, Mail } from "@/registry/core/lib/icons";
import { Magnetic } from "@/registry/motion/ui/magnetic";

const COLS = 13;
const ROWS = 7;

/** A field of dots that makes room for the pointer: a negative strength pushes. */
export default function MagneticDemo() {
  return (
    <div aria-hidden className="grid grid-cols-[repeat(13,auto)] gap-4 p-6 sm:gap-9 sm:p-10">
      {Array.from({ length: COLS * ROWS }, (_, i) => (
        <Magnetic key={i} asChild strength={-0.9} radius={130}>
          <span className="size-2 rounded-full bg-foreground sm:size-2.5" />
        </Magnetic>
      ))}
    </div>
  );
}

const LINKS = [
  { Icon: Bell, label: "Notifications" },
  { Icon: Mail, label: "Messages" },
  { Icon: Heart, label: "Favourites" },
];

export const variants = {
  "One button": () => (
    <Magnetic radius={120} strength={0.45}>
      <Button size="xl">
        Start free trial <ArrowRight />
      </Button>
    </Magnetic>
  ),
  "A row of them": () => (
    <div className="flex items-center gap-6 p-10">
      {LINKS.map(({ Icon, label }) => (
        <Magnetic key={label} strength={0.5} radius={32} asChild>
          <Button variant="outline" size="icon-lg" aria-label={label}>
            <Icon />
          </Button>
        </Magnetic>
      ))}
    </div>
  ),
};

export const props = [
  {
    name: "strength",
    type: "number",
    default: "0.35",
    description: "Share of the pointer offset followed, 0–1. Negative: it pushes away.",
  },
  { name: "radius", type: "number", default: "64", description: "px around the element where the pull starts." },
  {
    name: "asChild",
    type: "boolean",
    default: "false",
    description: "Move the child itself instead of a wrapping span.",
  },
];
