import { useState } from "react";

import { DUNES, LAKE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback } from "@/registry/base/ui/avatar";
import { Button } from "@/registry/base/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardMedia, CardTitle } from "@/registry/base/ui/card";
import { Picture } from "@/registry/base/ui/picture";
import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { Check, RotateCcw } from "@/registry/core/lib/icons";
import { SandAway, type SandDirection } from "@/registry/motion/ui/sand-away";

export default function SandAwayDemo() {
  const [gone, setGone] = useState(false);
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-6">
      <SandAway className="w-full" dissolved={gone} duration={1.6}>
        <Card>
          <CardMedia>
            <Picture src={DUNES} alt="Dunes in the evening" ratio="16 / 10" radius="none" />
          </CardMedia>
          <CardHeader>
            <CardTitle>Erg Chebbi, 14 October</CardTitle>
            <CardDescription>
              The wind took the path back before we did. 38 pictures, one of them sharp.
            </CardDescription>
          </CardHeader>
        </Card>
      </SandAway>
      <Button variant={gone ? "outline" : "default"} onClick={() => setGone((v) => !v)}>
        {gone ? "Bring it back" : "Let it go"}
      </Button>
    </div>
  );
}

const NOTES = [
  { id: "sound", who: "IM", title: "Fix the sound on the trailer", meta: "Due today" },
  { id: "venue", who: "CR", title: "Call the venue back", meta: "Due Thursday" },
  { id: "badges", who: "YS", title: "Print the badges", meta: "Due Friday" },
];

function Done() {
  const [done, setDone] = useState<string[]>([]);
  return (
    <div className="flex w-full max-w-md flex-col gap-3">
      {NOTES.map((note) => (
        <SandAway key={note.id} dissolved={done.includes(note.id)} direction="right" wind={1.3}>
          <Card className="py-3">
            <CardContent className="flex items-center gap-3">
              <Avatar size="sm">
                <AvatarFallback>{note.who}</AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm">{note.title}</p>
                <p className="text-xs text-muted-foreground">{note.meta}</p>
              </div>
              <Button
                size="icon-sm"
                variant="outline"
                aria-label={`Done: ${note.title}`}
                onClick={() => setDone((d) => [...d, note.id])}
              >
                <Check />
              </Button>
            </CardContent>
          </Card>
        </SandAway>
      ))}
      <Button
        size="sm"
        variant="ghost"
        className="self-center"
        disabled={done.length === 0}
        onClick={() => setDone([])}
      >
        <RotateCcw /> Bring them back
      </Button>
    </div>
  );
}

const WINDS = (["right", "up", "scatter"] as const satisfies SandDirection[]).map((value) => ({
  value,
  label: { right: "Side wind", up: "Updraft", scatter: "Burst" }[value],
}));

function Winds() {
  const [direction, setDirection] = useState<SandDirection>("scatter");
  return (
    <div className="flex w-full max-w-md flex-col items-center gap-5">
      <SandAway
        className="w-full"
        trigger="click"
        aria-label="Blow the picture away"
        direction={direction}
        duration={1.3}
        src={LAKE}
        alt="A lake at first light"
      />
      <SegmentedControl label="Wind" size="sm" value={direction} onValueChange={setDirection} options={WINDS} />
    </div>
  );
}

export const layout = "center";

export const variants = { "Off the list": Done, "On click": Winds };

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
  { name: "grainSize", type: "number", default: "2", description: "Grain size in CSS pixels." },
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
