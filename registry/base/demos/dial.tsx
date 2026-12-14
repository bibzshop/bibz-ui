import * as React from "react";

import {
  Dial,
  type DialAnchor,
  type DialItem,
  DialLayer,
  DialRing,
  DialTrigger,
  type DialVariant,
} from "@/registry/base/ui/dial";
import { SlidersHorizontal } from "@/registry/core/lib/icons";

const ACCENTS: DialItem[] = [
  { value: "ember", label: "Ember", color: "oklch(0.68 0.19 40)" },
  { value: "citrus", label: "Citrus", color: "oklch(0.86 0.17 95)" },
  { value: "moss", label: "Moss", color: "oklch(0.66 0.15 145)" },
  { value: "lagoon", label: "Lagoon", color: "oklch(0.7 0.12 200)" },
  { value: "indigo", label: "Indigo", color: "oklch(0.55 0.2 270)" },
  { value: "orchid", label: "Orchid", color: "oklch(0.68 0.19 320)" },
];
const FONTS: DialItem[] = ["Inter", "Geist", "Lora", "Mono", "Serif", "Rounded", "Display"].map((v) => ({
  value: v.toLowerCase(),
  label: v,
}));
const DENSITY: DialItem[] = ["Compact", "Cozy", "Roomy"].map((v) => ({ value: v.toLowerCase(), label: v }));
const SPEED: DialItem[] = ["0.5×", "0.75×", "1×", "1.25×", "1.5×", "2×"].map((v) => ({ value: v, label: v }));
const MODE: DialItem[] = ["Light", "Dark", "System"].map((v) => ({ value: v.toLowerCase(), label: v }));

/** A stage the dial can open over, with a card that shows what the rings pick. */
function Stage({ variant, anchor, hold = false }: { variant: DialVariant; anchor?: DialAnchor; hold?: boolean }) {
  const [accent, setAccent] = React.useState("lagoon");
  const [font, setFont] = React.useState("inter");
  const [density, setDensity] = React.useState("cozy");
  const [speed, setSpeed] = React.useState("1×");
  const [mode, setMode] = React.useState("light");
  const color = ACCENTS.find((a) => a.value === accent)?.color;
  return (
    <div className="relative h-[440px] w-full overflow-hidden rounded-(--card-radius) border border-line bg-muted/30">
      <div className="grid h-full place-items-center p-6">
        <div className="w-60 rounded-(--card-radius) border border-line bg-card p-4 shadow-(--card-shadow)">
          <div className="mb-3 h-2 w-16 rounded-full" style={{ background: color }} />
          <p className="text-sm font-semibold text-foreground">Tap the round button</p>
          <p className="text-xs text-muted-foreground">
            {hold ? "Hold it for more rings. " : ""}Turn a ring: the card follows.
          </p>
          <dl className="mt-3 grid grid-cols-2 gap-1 font-mono text-[11px] text-muted-foreground">
            <dt>accent</dt>
            <dd className="text-foreground">{accent}</dd>
            <dt>font</dt>
            <dd className="text-foreground">{font}</dd>
            <dt>density</dt>
            <dd className="text-foreground">{density}</dd>
            {hold ? (
              <>
                <dt>speed</dt>
                <dd className="text-foreground">{speed}</dd>
                <dt>mode</dt>
                <dd className="text-foreground">{mode}</dd>
              </>
            ) : null}
          </dl>
        </div>
      </div>
      <Dial variant={variant} anchor={anchor} strategy="absolute">
        <DialTrigger />
        <DialLayer>
          <DialRing label="Density" items={DENSITY} value={density} onValueChange={setDensity} />
          <DialRing label="Font" items={FONTS} value={font} onValueChange={setFont} />
          <DialRing label="Accent" items={ACCENTS} value={accent} onValueChange={setAccent} />
        </DialLayer>
        {hold ? (
          <DialLayer on="hold">
            <DialRing label="Mode" items={MODE} value={mode} onValueChange={setMode} />
            <DialRing label="Speed" items={SPEED} value={speed} onValueChange={setSpeed} />
          </DialLayer>
        ) : null}
      </Dial>
    </div>
  );
}

export default function DialDemo() {
  return <Stage variant="corner" hold />;
}

export const variants = {
  "Edge: half a wheel along a side": () => <Stage variant="edge" anchor="right" />,
  "Fullscreen: the wheels take the page": () => <Stage variant="fullscreen" hold />,
  "Floating: drag the button anywhere": () => <Stage variant="floating" anchor="bottom-left" />,
  "Top-left corner, custom button": () => {
    const [accent, setAccent] = React.useState("moss");
    return (
      <div className="relative h-[320px] w-full overflow-hidden rounded-(--card-radius) border border-line bg-muted/30">
        <Dial anchor="top-left" strategy="absolute">
          <DialTrigger aria-label="Settings" className="bg-foreground text-background">
            <SlidersHorizontal />
          </DialTrigger>
          <DialLayer>
            <DialRing label="Accent" items={ACCENTS} value={accent} onValueChange={setAccent} />
          </DialLayer>
        </Dial>
      </div>
    );
  },
};

export const props = [
  {
    name: "variant",
    type: '"corner" | "edge" | "fullscreen" | "floating"',
    default: '"corner"',
    description: "Dial: how the rings open around the button.",
  },
  {
    name: "anchor",
    type: "corner or side",
    default: '"bottom-right"',
    description: "Dial: where the button sits (a side for edge).",
  },
  {
    name: "strategy",
    type: '"fixed" | "absolute"',
    default: '"fixed"',
    description: "Dial: over the window, or over a positioned parent.",
  },
  { name: "holdDelay", type: "number", default: "450", description: "Dial: ms of press before the hold layer opens." },
  { name: "on", type: '"tap" | "hold"', default: '"tap"', description: "DialLayer: what opens it." },
  {
    name: "items",
    type: "{ value, label, color? }[]",
    default: "—",
    description: "DialRing: the names round the ring; it loops.",
  },
  {
    name: "value / onValueChange",
    type: "string / (value) => void",
    default: "—",
    description: "DialRing: the pick, changed at every notch.",
  },
  { name: "onValueCommit", type: "(value) => void", default: "—", description: "DialRing: once the ring settles." },
];

export const layout = "padded";
