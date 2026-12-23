import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Check, RotateCcw } from "@/registry/core/lib/icons";
import { SandAway, type SandDirection } from "@/registry/motion/ui/sand-away";

const svgDataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const DUNE_ART = svgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0.3" y2="1">
      <stop offset="0%" stop-color="hsl(224 44% 11%)"/>
      <stop offset="48%" stop-color="hsl(260 36% 22%)"/>
      <stop offset="82%" stop-color="hsl(26 78% 52%)"/>
      <stop offset="100%" stop-color="hsl(42 94% 78%)"/>
    </linearGradient>
    <radialGradient id="sun" cx="68%" cy="34%" r="32%">
      <stop offset="0%" stop-color="hsl(48 100% 94%)"/>
      <stop offset="50%" stop-color="hsl(32 94% 66%)" stop-opacity="0.7"/>
      <stop offset="100%" stop-color="hsl(24 72% 52%)" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="duneA" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(34 78% 66%)"/>
      <stop offset="100%" stop-color="hsl(22 52% 28%)"/>
    </linearGradient>
    <linearGradient id="duneB" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="hsl(28 66% 44%)"/>
      <stop offset="100%" stop-color="hsl(228 38% 12%)"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#sky)"/>
  <rect width="800" height="420" fill="url(#sun)"/>
  <circle cx="544" cy="170" r="46" fill="hsl(48 100% 92%)"/>
  <path d="M0 320 Q220 220 430 300 T800 260 L800 500 L0 500 Z" fill="url(#duneA)"/>
  <path d="M0 385 Q260 305 510 375 T800 340 L800 500 L0 500 Z" fill="url(#duneB)"/>
</svg>`);

const DIRECTIONS = (["right", "left", "up", "scatter"] as const satisfies SandDirection[]).map((value) => ({
  value,
  label: value.charAt(0).toUpperCase() + value.slice(1),
}));

export default function SandAwayDemo() {
  const [dissolved, setDissolved] = useState(false);
  const [direction, setDirection] = useState<SandDirection>("right");

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6">
      <SandAway
        className="w-full"
        dissolved={dissolved}
        direction={direction}
        src={DUNE_ART}
        alt="Desert dunes at dusk"
        aspectRatio="16 / 9"
      />
      <div className="flex flex-wrap items-center justify-center gap-3">
        <SegmentedControl label="Wind" value={direction} onValueChange={setDirection} options={DIRECTIONS} />
        <Button size="sm" className="min-w-24" onClick={() => setDissolved((d) => !d)}>
          {dissolved ? "Bring back" : "Blow away"}
        </Button>
      </div>
    </div>
  );
}

const NOTES = [
  { id: "sound", title: "Fix the sound on the trailer", meta: "Due today" },
  { id: "venue", title: "Call the venue back", meta: "Due Thursday" },
  { id: "badges", title: "Print the badges", meta: "Due Friday" },
];

function Notes() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-2xl flex-col items-center gap-4">
      <div className="grid w-full gap-3 sm:grid-cols-3">
        {NOTES.map((note) => (
          <SandAway key={note.id} dissolved={done.includes(note.id)} direction="up">
            <div className="flex h-full flex-col justify-between gap-6 rounded-(--card-radius) border border-line bg-surface-raised p-4 shadow-(--card-shadow)">
              <div>
                <h4 className="font-medium text-balance">{note.title}</h4>
                <p className="mt-1 text-sm text-muted-foreground">{note.meta}</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="self-start"
                onClick={() => setDone((d) => [...d, note.id])}
              >
                <Check /> Done
              </Button>
            </div>
          </SandAway>
        ))}
      </div>
      <Button size="sm" variant="ghost" disabled={done.length === 0} onClick={() => setDone([])}>
        <RotateCcw /> Restore all
      </Button>
    </div>
  );
}

export const layout = "center";

export const variants = {
  Notes,
  "On click": () => (
    <SandAway
      className="w-full max-w-md"
      trigger="click"
      direction="scatter"
      src={DUNE_ART}
      alt="Desert dunes at dusk"
      aspectRatio="16 / 10"
    />
  ),
};

export const props = [
  {
    name: "dissolved",
    type: "boolean",
    description: "Controlled dissolved state (true = blown into sand, false = solid).",
  },
  { name: "defaultDissolved", type: "boolean", default: "false", description: "Uncontrolled initial state." },
  { name: "onDissolvedChange", type: "(dissolved: boolean) => void", description: "Fires when trigger toggles state." },
  {
    name: "onComplete",
    type: '(state: "dissolved" | "reformed") => void',
    description: "Fires once the particle sweep finishes.",
  },
  {
    name: "direction",
    type: '"right" | "left" | "up" | "down" | "scatter"',
    default: '"right"',
    description: "Wind sweep direction.",
  },
  { name: "grainSize", type: "number", default: "3", description: "Grain size in CSS pixels." },
  { name: "duration", type: "number", default: "0.9", description: "Animation duration in seconds." },
  { name: "turbulence", type: "number", default: "1", description: "Organic curl drift intensity." },
  { name: "wind", type: "number", default: "1", description: "Wind velocity multiplier." },
  {
    name: "trigger",
    type: '"manual" | "click" | "hover"',
    default: '"manual"',
    description: "Built-in interaction trigger.",
  },
  { name: "src", type: "string", description: "Optional image URL for standalone image mode." },
  { name: "alt", type: "string", description: "Alt text when using src." },
];
