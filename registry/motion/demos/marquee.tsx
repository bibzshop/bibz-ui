import { Marquee, MarqueeItem } from "@/registry/motion/ui/marquee";

const brands = ["Northwind", "Acme", "Globex", "Initech", "Umbrella", "Hooli", "Stark", "Wayne"];
const quotes = [
  { name: "Ada", text: "The motion follows our style without a line of config." },
  { name: "Linus", text: "Swapped to the brutalist style, the animations went stepped. Neat." },
  { name: "Grace", text: "Reduced motion just works, everywhere." },
  { name: "Alan", text: "Composable parts, real text for screen readers." },
];

export default function MarqueeDemo() {
  return (
    <div className="grid w-full gap-4">
      <Marquee>
        {brands.map((b) => (
          <MarqueeItem key={b} className="text-2xl font-semibold tracking-tight text-muted-foreground">
            {b}
          </MarqueeItem>
        ))}
      </Marquee>
      <Marquee direction="right" speed={30} gap="gap-4">
        {quotes.map((q) => (
          <MarqueeItem
            key={q.name}
            className="w-72 rounded-(--card-radius) border border-line bg-surface-raised p-4 text-sm text-foreground"
          >
            “{q.text}” <span className="text-muted-foreground">— {q.name}</span>
          </MarqueeItem>
        ))}
      </Marquee>
    </div>
  );
}

export const variants = {
  Vertical: () => (
    <Marquee direction="up" speed={24} gap="gap-3" className="h-64 w-64">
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
      {["Breaking", "Bibz UI motion family ships", "Anime.js 4", "Reduced motion respected"].map((t) => (
        <MarqueeItem key={t} className="text-sm font-medium uppercase tracking-widest">
          {t} ✦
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

export const layout = "padded";
