import { useRef, useState } from "react";

import { SegmentedControl } from "@/registry/base/ui/segmented-control";
import { AmbientBackground } from "@/registry/fx/ui/ambient-background";

const COPY = {
  idle: { title: "Nothing running", body: "The last session ended 12 minutes ago." },
  work: { title: "Refactoring the billing module", body: "14 files changed, tests are running." },
  attention: { title: "Your approval is needed", body: "The agent wants to run a database migration." },
} as const;

export default function AmbientBackgroundDemo() {
  const main = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "work" | "attention">("work");
  return (
    <div className="relative flex h-full min-h-[inherit] items-center justify-center p-4">
      <AmbientBackground
        zoneRef={main}
        work={state === "work" ? 0.8 : 0}
        attention={state === "attention" ? 1 : 0}
        intensity={0.8}
      />
      <div
        ref={main}
        className="relative flex w-full max-w-60 flex-col items-center gap-3 sm:max-w-sm sm:px-6 text-center"
      >
        <h3 className="text-2xl font-semibold text-balance type-display">{COPY[state].title}</h3>
        <p className="min-h-10 text-sm text-pretty text-muted-foreground">{COPY[state].body}</p>
        <SegmentedControl
          label="Session state"
          value={state}
          onValueChange={setState}
          options={[
            { value: "idle", label: "Idle" },
            { value: "work", label: "Working" },
            { value: "attention", label: "Waiting" },
          ]}
        />
      </div>
    </div>
  );
}

export const layout = "fullscreen";

export const variants = {
  Working: () => (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line">
      <AmbientBackground work={0.9} intensity={0.8} />
    </div>
  ),
  Attention: () => (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line">
      <AmbientBackground attention={1} intensity={0.8} />
    </div>
  ),
  Squares: () => (
    <div className="relative h-56 overflow-hidden rounded-(--card-radius) border border-line">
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
