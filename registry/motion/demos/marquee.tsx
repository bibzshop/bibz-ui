import { DUNES, LAKE, PEOPLE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Picture } from "@/registry/base/ui/picture";
import { Marquee, MarqueeItem } from "@/registry/motion/ui/marquee";

const WALL = [
  [LAKE, PEOPLE.ines, STAIRS],
  [PEOPLE.idris, DUNES, PEOPLE.yuna],
  [STAIRS, PEOPLE.camille, LAKE],
  [DUNES, PEOPLE.marcus, STAIRS],
];

/** A wall of pictures seen from the side, its columns sliding past one another. */
export default function MarqueeDemo() {
  return (
    <div className="absolute inset-0 overflow-hidden mask-radial-from-40% mask-radial-to-95%">
      <div className="absolute top-1/2 left-1/2 grid h-[150%] w-[64rem] -translate-1/2 rotate-x-42 rotate-z-24 grid-cols-4 gap-4 transform-3d">
        {WALL.map((column, i) => (
          <Marquee
            key={i}
            direction={i % 2 ? "down" : "up"}
            speed={18 + i * 5}
            gap="gap-4"
            repeat={3}
            fade={false}
            pauseOnHover={false}
          >
            {column.map((src, j) => (
              <MarqueeItem key={j}>
                <Picture src={src} alt="" ratio={(i + j) % 2 ? 1 : "4 / 5"} />
              </MarqueeItem>
            ))}
          </Marquee>
        ))}
      </div>
    </div>
  );
}

const BRANDS = ["Northwind", "Halyard", "Fieldnote", "Orbital", "Quarry", "Lumen", "Tideway", "Copperline"];
const QUOTES = [
  { src: PEOPLE.camille, name: "Camille Roux", text: "We closed the books two days earlier in the first month." },
  { src: PEOPLE.idris, name: "Idris Kaya", text: "Support finally sees the same numbers as finance does." },
  { src: PEOPLE.yuna, name: "Yuna Seo", text: "Setup took one afternoon, including the import." },
  { src: PEOPLE.marcus, name: "Marcus Hale", text: "The one tool nobody on the team asks to replace." },
];

export const variants = {
  "Names in a line": () => (
    <Marquee gap="gap-14" speed={36} className="w-full py-6">
      {BRANDS.map((brand) => (
        <MarqueeItem key={brand} className="text-2xl text-muted-foreground type-display">
          {brand}
        </MarqueeItem>
      ))}
    </Marquee>
  ),
  "What they say": () => (
    <Marquee direction="right" speed={28} gap="gap-10" className="w-full py-4">
      {QUOTES.map(({ src, name, text }) => (
        <MarqueeItem key={name} className="flex w-80 flex-col justify-between gap-5">
          <p className="text-xl text-pretty">{text}</p>
          <p className="flex items-center gap-2.5 text-sm text-muted-foreground">
            <Picture src={src} alt="" ratio={1} radius="full" className="size-7" />
            {name}
          </p>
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
