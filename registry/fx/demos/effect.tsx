import type { ReactNode } from "react";

import type { EffectEngine, EffectPattern, EffectSlot } from "@/registry/core/lib/roles";
import { Effect } from "@/registry/fx/ui/effect/effect";

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="relative h-28 overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised p-3 shadow-(--card-shadow)">
      {children}
      <span className="relative font-mono text-xs">{label}</span>
    </div>
  );
}

const SLOTS: EffectSlot[] = [
  "page",
  "header",
  "hero",
  "card-corner",
  "empty-state",
  "dialog",
  "activity",
  "chat-backdrop",
];
const ENGINES: EffectEngine[] = ["dither", "ascii", "gradient", "solid", "liquid-glass"];
const PATTERNS: EffectPattern[] = ["dot", "block", "led", "ascii"];

/** Every slot, painted by whatever the current style assigns to it. */
export default function EffectDemo() {
  return (
    <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-4">
      {SLOTS.map((slot) => (
        <Tile key={slot} label={slot}>
          <Effect slot={slot} active={slot === "activity"} />
        </Tile>
      ))}
    </div>
  );
}

export const layout = "padded";

export const variants = {
  Engines: () => (
    <div className="grid w-full grid-cols-2 gap-3 md:grid-cols-3">
      {ENGINES.map((engine) => (
        <Tile key={engine} label={engine}>
          <Effect slot="hero" engine={engine} gain={engine === "solid" ? 0.3 : 1} />
        </Tile>
      ))}
    </div>
  ),
  Trames: () => (
    <div className="grid w-full grid-cols-2 gap-3">
      {PATTERNS.map((pattern) => (
        <Tile key={pattern} label={pattern}>
          <Effect slot="card-corner" engine="dither" pattern={pattern} gain={1.6} />
        </Tile>
      ))}
    </div>
  ),
  "Work in flight": () => (
    <div className="relative w-full overflow-hidden rounded-(--card-radius) border border-line p-4 text-sm">
      <Effect slot="activity" active />
      <span className="relative">Thinking…</span>
    </div>
  ),
};

export const props = [
  {
    name: "slot",
    type: "EffectSlot",
    description: "The place: page, header, hero, chat-backdrop, card-corner, empty-state, dialog, activity.",
  },
  { name: "engine", type: "EffectEngine", description: "Forces an engine over the style's --fx-<slot>." },
  { name: "pattern", type: '"dot" | "block" | "led" | "ascii"', description: "Forces the trame of a dither slot." },
  { name: "gain", type: "number", default: "1", description: "Multiplier on the slot's intensity." },
  { name: "active", type: "boolean", default: "false", description: "Work in flight: louder, and breathing." },
  { name: "shape", type: "EffectShape", description: "Mask; defaults to the slot's." },
  { name: "hue", type: "number", description: "OKLCH hue to paint in." },
  {
    name: "params",
    type: "EffectParams",
    description: "Per-engine recipe overrides (dither, ascii, gradient, liquidGlass).",
  },
];
