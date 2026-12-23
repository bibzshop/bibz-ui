import { LAKE, PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import { Stagger } from "@/registry/motion/ui/stagger";

import { Replay } from "./shared/replay";

const COLS = 10;
const ROWS = 6;

export default function StaggerDemo() {
  return (
    <Replay>
      <Stagger
        trigger="mount"
        effect="scale"
        distance={8}
        grid={[COLS, ROWS]}
        from="center"
        gap={42}
        role="img"
        aria-label="A lake at first light, in tiles"
        className="grid aspect-5/3 w-full max-w-2xl grid-cols-10 gap-1"
      >
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <div
            key={i}
            className="rounded-[min(6px,var(--radius-sm))]"
            style={{
              backgroundImage: `url("${LAKE}")`,
              backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
              backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
            }}
          />
        ))}
      </Stagger>
    </Replay>
  );
}

const TEAM = [
  { src: PEOPLE.camille, name: "Camille Roux", role: "Design lead", seen: "2 min" },
  { src: PEOPLE.idris, name: "Idris Kaya", role: "Platform engineer", seen: "14 min" },
  { src: PEOPLE.yuna, name: "Yuna Seo", role: "Product manager", seen: "1 h" },
  { src: PEOPLE.marcus, name: "Marcus Hale", role: "Support", seen: "3 h" },
  { src: PEOPLE.ines, name: "Ines Carrow", role: "Writer", seen: "Mon" },
];

export const variants = {
  "A list": () => (
    <Replay>
      <Stagger asChild trigger="mount">
        <ul className="w-full max-w-sm">
          {TEAM.map(({ src, name, role, seen }) => (
            <li key={name} className="flex items-center gap-3 py-2.5">
              <Avatar>
                <AvatarImage src={src} alt="" />
                <AvatarFallback>{name.slice(0, 1)}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate">{name}</p>
                <p className="truncate text-sm text-muted-foreground">{role}</p>
              </div>
              <span className="text-sm text-muted-foreground tabular-nums">{seen}</span>
            </li>
          ))}
        </ul>
      </Stagger>
    </Replay>
  ),
};

export const props = [
  { name: "effect", type: "RevealEffect", default: '"rise"', description: "Any Reveal effect." },
  {
    name: "gap",
    type: "number",
    description: "ms between children. Default: the style's stagger × 0.9, shorter for long lists.",
  },
  { name: "from", type: '"first" | "center" | "last" | "random"', default: '"first"' },
  { name: "grid", type: "[columns, rows]", description: "Spread the wave in 2D." },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
  { name: "once", type: "boolean", default: "true" },
  { name: "delay", type: "number", default: "0" },
  { name: "duration", type: "number" },
  { name: "distance", type: "number", default: "1" },
  { name: "asChild", type: "boolean", default: "false" },
];
