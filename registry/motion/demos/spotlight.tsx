import { Calendar, Lock, Search, Send, Users, Zap } from "@/registry/core/lib/icons";
import { Spotlight } from "@/registry/motion/ui/spotlight";

const FEATURES = [
  { Icon: Search, name: "Search", note: "Everything anyone wrote, in one box." },
  { Icon: Users, name: "Roles", note: "Who sees what, decided once." },
  { Icon: Lock, name: "Single sign-on", note: "The account they already have." },
  { Icon: Send, name: "Digest", note: "One letter on Monday, nothing else." },
  { Icon: Calendar, name: "Schedules", note: "On call without a spreadsheet." },
  { Icon: Zap, name: "Shortcuts", note: "Every action has a key." },
];

export default function SpotlightDemo() {
  return (
    <Spotlight
      size={260}
      intensity={0.2}
      className="w-full max-w-3xl rounded-(--card-radius) bg-surface-raised shadow-(--card-shadow) ring-1 ring-line ring-inset"
    >
      {/* One light for the six of them: it crosses the lines instead of stopping at each. */}
      <ul className="grid grid-cols-2 sm:grid-cols-3">
        {FEATURES.map(({ Icon, name, note }, i) => (
          <li
            key={name}
            className={`border-line p-5 sm:p-6 ${i % 2 ? "" : "max-sm:border-e"} ${i % 3 < 2 ? "sm:border-e" : ""} ${i < 4 ? "max-sm:border-b" : ""} ${i < 3 ? "sm:border-b" : ""}`}
          >
            <Icon className="size-5 text-muted-foreground" />
            <p className="mt-8">{name}</p>
            <p className="mt-1 text-sm text-pretty text-muted-foreground">{note}</p>
          </li>
        ))}
      </ul>
    </Spotlight>
  );
}

export const variants = {
  "Wide, no edge": () => (
    <Spotlight
      size={420}
      intensity={0.4}
      border={false}
      className="grid h-64 w-full max-w-2xl place-items-center rounded-(--card-radius) bg-surface-sunken"
    >
      <span className="text-4xl type-display">Winter collection</span>
    </Spotlight>
  ),
};

export const props = [
  { name: "size", type: "number", default: "280", description: "px, the light's radius." },
  { name: "intensity", type: "number", default: "0.14", description: "Strength of the accent light, 0–1." },
  { name: "border", type: "boolean", default: "true", description: "Light the edge where the pointer passes." },
  { name: "asChild", type: "boolean", default: "false" },
];
