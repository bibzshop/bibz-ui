import { useRef, useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { AmbientBackground } from "@/registry/fx/ui/ambient-background";

export default function AmbientBackgroundDemo() {
  const main = useRef<HTMLDivElement>(null);
  const [work, setWork] = useState(0);
  const [attention, setAttention] = useState(0);
  return (
    <div className="relative flex h-full justify-center">
      <AmbientBackground zoneRef={main} work={work} attention={attention} intensity={0.8} />
      <div
        ref={main}
        className="relative flex w-full max-w-md flex-col gap-4 border-x border-line bg-background/60 p-8"
      >
        <h3 className="text-xl font-semibold type-display">Ambient field</h3>
        <p className="text-sm text-muted-foreground">
          Embers rise from the bottom and the sides, never behind this column. Work speeds them up; attention pulls them
          to amber and makes the edges pulse.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant={work ? "default" : "outline"} size="sm" onClick={() => setWork(work ? 0 : 0.8)}>
            {work ? "Stop work" : "Start work"}
          </Button>
          <Button variant={attention ? "default" : "outline"} size="sm" onClick={() => setAttention(attention ? 0 : 1)}>
            {attention ? "Clear attention" : "Ask for attention"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Working: () => (
    <div className="relative h-56">
      <AmbientBackground work={0.9} intensity={0.8} />
    </div>
  ),
  Attention: () => (
    <div className="relative h-56">
      <AmbientBackground attention={1} intensity={0.8} />
    </div>
  ),
  Squares: () => (
    <div className="relative h-56">
      <AmbientBackground pattern="squares" intensity={1} />
    </div>
  ),
};

export const props = [
  { name: "intensity", type: "number", default: "0.6", description: "0–1 before the Texture dial; 0 mounts nothing." },
  { name: "pattern", type: '"dots" | "squares" | "crosses" | "ascii"', default: '"dots"' },
  { name: "work", type: "number", default: "0", description: "Work in flight 0–1: faster embers, higher cadence." },
  { name: "attention", type: "number", default: "0", description: "Waiting on the user 0–1: amber, pulsing edges." },
  { name: "zoneRef", type: "RefObject<Element>", description: "The element to keep clear (the content column)." },
  { name: "zoneFloor", type: "number", default: "0", description: "Share of the field kept inside the zone." },
  { name: "frozen", type: "boolean | number", description: "One still frame." },
];
