import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Stagger } from "@/registry/motion/ui/stagger";

import { Replay } from "./shared/replay";

const people = [
  { name: "Mara Olsen", role: "Design lead", seen: "2 min" },
  { name: "Idris Kaya", role: "Platform engineer", seen: "14 min" },
  { name: "June Park", role: "Product manager", seen: "1 h" },
  { name: "Tomas Reyes", role: "Support", seen: "3 h" },
  { name: "Ines Carrow", role: "Writer", seen: "Mon" },
];

export default function StaggerDemo() {
  return (
    <Replay>
      <Stagger
        trigger="mount"
        className="w-full max-w-md divide-y divide-line overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)"
      >
        {people.map((p) => (
          <div key={p.name} className="flex items-center gap-3 px-4 py-3">
            <Avatar>
              <AvatarFallback>{p.name.slice(0, 1)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{p.name}</div>
              <div className="truncate text-sm text-muted-foreground">{p.role}</div>
            </div>
            <span className="text-sm text-muted-foreground tabular-nums">{p.seen}</span>
          </div>
        ))}
      </Stagger>
    </Replay>
  );
}

export const variants = {
  "Grid wave from the centre": () => (
    <Replay>
      <Stagger trigger="mount" effect="scale" grid={[8, 5]} from="center" gap={35} className="grid grid-cols-8 gap-1.5">
        {Array.from({ length: 40 }, (_, i) => (
          <div key={i} className="size-6 rounded-sm bg-primary" style={{ opacity: 0.35 + ((i * 7) % 13) / 20 }} />
        ))}
      </Stagger>
    </Replay>
  ),
  List: () => (
    <Replay>
      <Stagger asChild trigger="mount" effect="slide-left">
        <ul className="w-64 divide-y divide-line rounded-(--card-radius) border border-line">
          {["Inbox", "Drafts", "Sent", "Archive", "Trash"].map((item) => (
            <li key={item} className="px-4 py-2.5 text-sm text-foreground">
              {item}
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
