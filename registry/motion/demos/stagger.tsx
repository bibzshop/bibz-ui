import { Stagger } from "@/registry/motion/ui/stagger";

import { Replay } from "./shared/replay";

const features = ["Themes", "Icons", "Motion", "Effects", "Data", "AI", "Blocks", "Patterns"];

export default function StaggerDemo() {
  return (
    <Replay>
      <Stagger trigger="mount" className="grid w-full max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
        {features.map((f) => (
          <div
            key={f}
            className="rounded-(--card-radius) border border-line bg-surface-raised px-4 py-6 text-center text-sm font-medium text-foreground"
          >
            {f}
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
  { name: "gap", type: "number", description: "ms between children. Default: the style's stagger × 1.6." },
  { name: "from", type: '"first" | "center" | "last" | "random"', default: '"first"' },
  { name: "grid", type: "[columns, rows]", description: "Spread the wave in 2D." },
  { name: "trigger", type: '"view" | "mount"', default: '"view"' },
  { name: "once", type: "boolean", default: "true" },
  { name: "delay", type: "number", default: "0" },
  { name: "duration", type: "number" },
  { name: "distance", type: "number", default: "1" },
  { name: "asChild", type: "boolean", default: "false" },
];
