import { Marquee, MarqueeItem } from "@/registry/motion/ui/marquee";

const brands = ["Northwind", "Halyard", "Fieldnote", "Orbital", "Quarry", "Lumen", "Tideway", "Copperline"];
const quotes = [
  { name: "Mara Olsen", role: "Halyard", text: "We closed the books two days earlier in the first month." },
  { name: "Idris Kaya", role: "Orbital", text: "Support finally sees the same numbers as finance does." },
  { name: "June Park", role: "Fieldnote", text: "Setup took one afternoon, including the import." },
  { name: "Tomas Reyes", role: "Tideway", text: "The one tool nobody on the team asks to replace." },
];

export default function MarqueeDemo() {
  return (
    <div className="flex h-full min-h-[inherit] flex-col justify-center gap-10 overflow-hidden py-8">
      <Marquee gap="gap-14" speed={36}>
        {brands.map((b) => (
          <MarqueeItem key={b} className="text-xl font-semibold tracking-tight text-muted-foreground type-display">
            {b}
          </MarqueeItem>
        ))}
      </Marquee>
      <Marquee direction="right" speed={28} gap="gap-4">
        {quotes.map((q) => (
          <MarqueeItem
            key={q.name}
            className="flex w-80 flex-col justify-between gap-6 rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow)"
          >
            <p className="text-pretty">{q.text}</p>
            <p className="text-sm">
              <span className="font-medium">{q.name}</span>
              <span className="text-muted-foreground"> · {q.role}</span>
            </p>
          </MarqueeItem>
        ))}
      </Marquee>
    </div>
  );
}

export const variants = {
  Vertical: () => (
    <Marquee direction="up" speed={24} gap="gap-3" className="h-64 w-64 max-w-full">
      {quotes.map((q) => (
        <MarqueeItem
          key={q.name}
          className="rounded-(--card-radius) border border-line bg-surface-raised p-3 text-sm text-foreground"
        >
          {q.text}
        </MarqueeItem>
      ))}
    </Marquee>
  ),
  "No fade, no pause": () => (
    <Marquee fade={false} pauseOnHover={false} speed={80} className="w-full bg-primary py-2 text-primary-foreground">
      {["Free shipping over $80", "Returns within 60 days", "New: the winter colors"].map((t) => (
        <MarqueeItem key={t} className="text-sm font-medium">
          {t}
        </MarqueeItem>
      ))}
    </Marquee>
  ),
};

export const props = [
  { name: "children", type: "ReactNode", description: "One copy of the content (MarqueeItem or anything)." },
  { name: "speed", type: "number", default: "48", description: "px per second." },
  { name: "direction", type: '"left" | "right" | "up" | "down"', default: '"left"' },
  { name: "pauseOnHover", type: "boolean", default: "true", description: "Also pauses on focus." },
  { name: "repeat", type: "number", default: "4", description: "Copies laid end to end; enough to fill the width." },
  { name: "fade", type: "boolean", default: "true", description: "Mask the edges." },
  { name: "gap", type: "string", default: '"gap-6"', description: "A Tailwind gap class for items and copies." },
];

export const layout = "fullscreen";
