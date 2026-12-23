import type { ReactNode } from "react";

import { Button } from "@/registry/base/ui/button";
import type { EffectEngine, EffectPattern, EffectSlot } from "@/registry/core/lib/roles";
import { Effect } from "@/registry/fx/ui/effect/effect";

const CARD =
  "relative overflow-hidden rounded-(--card-radius) border border-line bg-surface-raised shadow-(--card-shadow)";

/** Places on a screen, named: the style decides what paints them (the hero is told, so that every style shows something). */
export default function EffectDemo() {
  return (
    <div className="grid w-full max-w-2xl gap-3 sm:grid-cols-3">
      <div className={`${CARD} sm:col-span-3`}>
        {/* On a phone the words cross the drawing: it steps back. */}
        <div className="absolute inset-0 max-sm:opacity-25">
          <Effect slot="hero" engine="dither" gain={2} shape="side-right" />
        </div>
        <div className="relative max-w-sm p-6 sm:p-8">
          <h3 className="text-4xl text-balance type-display">Good morning, Noor</h3>
          <p className="mt-2 text-sm text-muted-foreground">Two reviews and one release are waiting.</p>
          <Button className="mt-6">Open the queue</Button>
        </div>
      </div>
      {[
        ["Revenue", "$48,210"],
        ["Seats", "1,284"],
        ["Uptime", "99.98%"],
      ].map(([label, value]) => (
        <div key={label} className={CARD}>
          <Effect slot="card-corner" gain={1.8} />
          <div className="relative p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-6 text-2xl tabular-nums type-display">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export const layout = "center";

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
const ENGINES: EffectEngine[] = ["dither", "ascii", "gradient", "liquid-glass"];
const PATTERNS: EffectPattern[] = ["dot", "block", "led", "ascii"];

function Tile({ name, children }: { name: string; children: ReactNode }) {
  return (
    <figure className="min-w-0">
      <div className={`${CARD} h-28`}>{children}</div>
      <figcaption className="mt-2 text-sm text-muted-foreground">{name}</figcaption>
    </figure>
  );
}

export const variants = {
  "Every place, as the style paints it": () => (
    <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-4">
      {SLOTS.map((slot) => (
        <Tile key={slot} name={slot}>
          <Effect slot={slot} active={slot === "activity"} gain={1.6} />
        </Tile>
      ))}
    </div>
  ),
  "One place, four engines": () => (
    <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-4">
      {ENGINES.map((engine) => (
        <Tile key={engine} name={engine}>
          <Effect slot="hero" engine={engine} gain={1.8} shape="full" />
        </Tile>
      ))}
    </div>
  ),
  "One engine, four trames": () => (
    <div className="grid w-full grid-cols-2 gap-4 md:grid-cols-4">
      {PATTERNS.map((pattern) => (
        <Tile key={pattern} name={pattern}>
          <Effect slot="card-corner" engine="dither" pattern={pattern} gain={2} shape="full" />
        </Tile>
      ))}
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
