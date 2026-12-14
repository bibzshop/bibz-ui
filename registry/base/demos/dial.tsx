import * as React from "react";

import {
  Dial,
  type DialItem,
  DialMenu,
  DialMenuContent,
  DialMenuTrigger,
  DialMenuWheels,
} from "@/registry/base/ui/dial";
import { Gauge, Music, Palette, Sparkles } from "@/registry/core/lib/icons";

const ACCENTS: DialItem[] = [
  { value: "ember", label: "Ember", color: "oklch(0.68 0.19 40)" },
  { value: "citrus", label: "Citrus", color: "oklch(0.86 0.17 95)" },
  { value: "moss", label: "Moss", color: "oklch(0.66 0.15 145)" },
  { value: "lagoon", label: "Lagoon", color: "oklch(0.7 0.12 200)" },
  { value: "indigo", label: "Indigo", color: "oklch(0.55 0.2 270)" },
  { value: "orchid", label: "Orchid", color: "oklch(0.68 0.19 320)" },
];

const SPEEDS: DialItem[] = ["0.5×", "0.75×", "1×", "1.25×", "1.5×", "2×"].map((v) => ({ value: v, label: v }));

const GENRES: DialItem[] = ["Ambient", "Jazz", "House", "Lo-fi", "Soul", "Techno", "Folk", "Classical"].map((v) => ({
  value: v.toLowerCase(),
  label: v,
}));

export default function DialDemo() {
  const [accent, setAccent] = React.useState("lagoon");
  const color = ACCENTS.find((a) => a.value === accent)?.color;
  return (
    <div className="flex flex-col items-center gap-4">
      <Dial label="Accent" items={ACCENTS} value={accent} onValueChange={setAccent} />
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="size-3 rounded-full border border-line" style={{ background: color }} />
        Spin it, scroll on it, or use the arrow keys.
      </div>
    </div>
  );
}

export const variants = {
  "Menu of wheels": () => {
    const [accent, setAccent] = React.useState("ember");
    const [speed, setSpeed] = React.useState("1×");
    const [genre, setGenre] = React.useState("jazz");
    return (
      <div className="flex h-24 w-full items-end justify-end">
        <DialMenu>
          <DialMenuTrigger />
          <DialMenuContent>
            <DialMenuWheels
              categories={[
                {
                  id: "accent",
                  label: "Accent",
                  icon: Palette,
                  items: ACCENTS,
                  value: accent,
                  onValueChange: setAccent,
                },
                { id: "speed", label: "Speed", icon: Gauge, items: SPEEDS, value: speed, onValueChange: setSpeed },
                { id: "genre", label: "Genre", icon: Music, items: GENRES, value: genre, onValueChange: setGenre },
              ]}
            />
          </DialMenuContent>
        </DialMenu>
      </div>
    );
  },
  "Small, fine notches": () => {
    const [speed, setSpeed] = React.useState("1×");
    return <Dial label="Speed" items={SPEEDS} value={speed} onValueChange={setSpeed} size={168} step={18} />;
  },
  "Custom hub": () => {
    const [genre, setGenre] = React.useState("house");
    return (
      <Dial label="Genre" items={GENRES} value={genre} onValueChange={setGenre}>
        <Sparkles className="size-5 text-primary" />
        <span className="mt-1 text-xs font-semibold">{GENRES.find((g) => g.value === genre)?.label}</span>
      </Dial>
    );
  },
};

export const props = [
  {
    name: "items",
    type: "{ value, label, color? }[]",
    default: "—",
    description: "One tooth per item; the wheel loops.",
  },
  { name: "value / defaultValue", type: "string", default: "first item", description: "The item under the pointer." },
  { name: "onValueChange", type: "(value) => void", default: "—", description: "Fires at every notch, live." },
  { name: "onValueCommit", type: "(value) => void", default: "—", description: "Fires once the wheel settles." },
  { name: "label", type: "string", default: "—", description: "Shown in the hub, read by assistive tech." },
  { name: "size", type: "number", default: "232", description: "Diameter in px." },
  { name: "step", type: "number", default: "24", description: "Degrees between two teeth." },
];

export const layout = "center";
