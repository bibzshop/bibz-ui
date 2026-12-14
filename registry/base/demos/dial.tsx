import * as React from "react";

import {
  Dial,
  type DialAnchor,
  type DialAppearance,
  type DialItem,
  DialLayer,
  DialRing,
  type DialSize,
  DialTrigger,
  type DialVariant,
} from "@/registry/base/ui/dial";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  Monitor,
  Moon,
  SlidersHorizontal,
  Sun,
  Underline,
} from "@/registry/core/lib/icons";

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
const MODE: DialItem[] = [
  { value: "light", label: "Light", icon: <Sun /> },
  { value: "dark", label: "Dark", icon: <Moon /> },
  { value: "system", label: "System", icon: <Monitor /> },
];
const ALIGN: DialItem[] = [
  { value: "left", label: "Left", icon: <AlignLeft /> },
  { value: "center", label: "Center", icon: <AlignCenter /> },
  { value: "right", label: "Right", icon: <AlignRight /> },
];
const WEIGHT: DialItem[] = [
  { value: "regular", label: "Regular", icon: <Underline /> },
  { value: "bold", label: "Bold", icon: <Bold /> },
  { value: "italic", label: "Italic", icon: <Italic /> },
];

/** What the rings set, shown on a card so every notch is visible. */
function useLook() {
  const [accent, setAccent] = React.useState("lagoon");
  const [font, setFont] = React.useState("inter");
  const [density, setDensity] = React.useState("cozy");
  const [speed, setSpeed] = React.useState("1×");
  const [mode, setMode] = React.useState("light");
  return { accent, setAccent, font, setFont, density, setDensity, speed, setSpeed, mode, setMode };
}

function Card({ look, hint }: { look: ReturnType<typeof useLook>; hint: string }) {
  const color = ACCENTS.find((a) => a.value === look.accent)?.color;
  const pad = look.density === "compact" ? "p-3" : look.density === "roomy" ? "p-6" : "p-4";
  return (
    <div
      className={`w-64 rounded-(--card-radius) border border-line bg-card shadow-(--card-shadow) transition-[padding] duration-base ${pad}`}
    >
      <div className="mb-3 h-1.5 w-14 rounded-full transition-colors duration-base" style={{ background: color }} />
      <p className="text-sm font-semibold text-foreground">{hint}</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5 font-mono text-[11px] text-muted-foreground">
        <dt>accent</dt>
        <dd className="text-foreground">{look.accent}</dd>
        <dt>font</dt>
        <dd className="text-foreground">{look.font}</dd>
        <dt>density</dt>
        <dd className="text-foreground">{look.density}</dd>
        <dt>speed</dt>
        <dd className="text-foreground">{look.speed}</dd>
        <dt>mode</dt>
        <dd className="text-foreground">{look.mode}</dd>
      </dl>
    </div>
  );
}

function Stage({
  variant,
  appearance,
  anchor,
  size,
  hold = true,
  hint,
  backdrop = false,
  tall = false,
}: {
  variant: DialVariant;
  appearance: DialAppearance;
  anchor?: DialAnchor;
  size?: DialSize;
  hold?: boolean;
  hint: string;
  backdrop?: boolean;
  tall?: boolean;
}) {
  const look = useLook();
  return (
    <div
      className={`relative w-full overflow-hidden ${tall ? "h-[600px]" : "h-[460px]"} rounded-(--card-radius) border border-line bg-muted/40`}
    >
      {backdrop ? (
        <div aria-hidden className="absolute inset-0">
          <div
            className="absolute -top-16 -left-10 size-72 rounded-full blur-2xl"
            style={{ background: ACCENTS[0]?.color }}
          />
          <div
            className="absolute right-0 bottom-0 size-80 rounded-full blur-2xl"
            style={{ background: ACCENTS[4]?.color }}
          />
          <div
            className="absolute top-1/3 left-1/2 size-56 rounded-full blur-2xl"
            style={{ background: ACCENTS[3]?.color }}
          />
        </div>
      ) : null}
      <div className="relative grid h-full place-items-center p-6">
        <Card look={look} hint={hint} />
      </div>
      <Dial variant={variant} appearance={appearance} anchor={anchor} size={size} strategy="absolute">
        <DialTrigger />
        <DialLayer>
          <DialRing label="Density" items={DENSITY} value={look.density} onValueChange={look.setDensity} />
          <DialRing label="Font" items={FONTS} value={look.font} onValueChange={look.setFont} />
          <DialRing label="Accent" items={ACCENTS} value={look.accent} onValueChange={look.setAccent} />
        </DialLayer>
        {hold ? (
          <DialLayer on="hold">
            <DialRing label="Mode" items={MODE} value={look.mode} onValueChange={look.setMode} />
            <DialRing label="Speed" items={SPEED} value={look.speed} onValueChange={look.setSpeed} />
          </DialLayer>
        ) : null}
      </Dial>
    </div>
  );
}

export default function DialDemo() {
  return <Stage variant="corner" appearance="segments" hint="Tap the cog, or hold it" />;
}

export const variants = {
  "Track: a toothed bezel along a side": () => (
    <Stage variant="edge" anchor="right" appearance="track" hint="Half a wheel on the right edge" tall />
  ),
  "Glass over a busy page": () => (
    <Stage variant="corner" anchor="bottom-left" appearance="glass" hint="Frosted rings" backdrop />
  ),
  "Fullscreen: the wheels take the page": () => (
    <Stage variant="fullscreen" appearance="segments" hint="The pick is named in the middle" />
  ),
  "Floating and minimal: drag the button": () => (
    <Stage variant="floating" anchor="bottom-left" appearance="minimal" hint="Drag the cog anywhere" hold={false} />
  ),
  "Icons, small, from the top corner": () => {
    const [align, setAlign] = React.useState("left");
    const [weight, setWeight] = React.useState("regular");
    return (
      <div className="relative h-[340px] w-full overflow-hidden rounded-(--card-radius) border border-line bg-muted/40">
        <p
          className="grid h-full place-items-center p-10 text-lg text-foreground"
          style={{
            textAlign: align as React.CSSProperties["textAlign"],
            fontWeight: weight === "bold" ? 700 : 400,
            fontStyle: weight === "italic" ? "italic" : "normal",
          }}
        >
          Turn the rings to set this paragraph.
        </p>
        <Dial anchor="top-right" size="sm" appearance="track" strategy="absolute">
          <DialTrigger aria-label="Text settings">
            <SlidersHorizontal />
          </DialTrigger>
          <DialLayer>
            <DialRing label="Align" items={ALIGN} value={align} onValueChange={setAlign} />
            <DialRing label="Weight" items={WEIGHT} value={weight} onValueChange={setWeight} />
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
    description: "Dial: how the wheels open around the button.",
  },
  {
    name: "appearance",
    type: '"segments" | "track" | "glass" | "minimal"',
    default: '"segments"',
    description: "Dial: tiles, a toothed bezel under a lens, the same frosted, or names only.",
  },
  { name: "size", type: '"sm" | "md" | "lg"', default: '"md"', description: "Dial: ring thickness and type size." },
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
    type: "{ value, label, icon?, color? }[]",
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
