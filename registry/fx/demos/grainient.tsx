import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Pause, Play } from "@/registry/core/lib/icons";
import { Grainient } from "@/registry/fx/ui/grainient";

function Caption({ children }: { children: string }) {
  return (
    <div className="flex h-full items-end p-2">
      <span className="rounded-(--card-radius) border border-line bg-surface-raised px-2 py-1 font-mono text-xs">
        {children}
      </span>
    </div>
  );
}

export default function GrainientDemo() {
  const [frozen, setFrozen] = useState(false);
  return (
    <Grainient frozen={frozen} className="h-full min-h-[inherit] w-full">
      <div className="flex h-full min-h-[inherit] items-end p-4 sm:p-8">
        <div className="w-full max-w-sm rounded-(--card-radius) border border-line bg-surface-raised p-5 shadow-(--card-shadow)">
          <div className="text-xs text-muted-foreground">Now playing</div>
          <h3 className="mt-1 text-xl font-semibold type-display">Slow Weather</h3>
          <p className="text-sm text-muted-foreground">Ines Carrow · 4:12</p>
          <Button size="sm" variant="outline" className="mt-4" onClick={() => setFrozen((v) => !v)}>
            {frozen ? <Play /> : <Pause />}
            {frozen ? "Play" : "Pause"}
          </Button>
        </div>
      </div>
    </Grainient>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Heavy grain": () => (
    <Grainient grainAmount={0.34} speed={0.8} className="h-48 rounded-(--card-radius)">
      <Caption>grainAmount=0.34</Caption>
    </Grainient>
  ),
  "Static film": () => (
    <Grainient grainAmount={0.22} grainAnimated={false} speed={0.6} className="h-48 rounded-(--card-radius)">
      <Caption>grainAnimated=false</Caption>
    </Grainient>
  ),
  "Token override": () => (
    <Grainient
      colors={["var(--chart-1)", "var(--chart-4)", "var(--primary)"]}
      speed={1.2}
      className="h-48 rounded-(--card-radius)"
    >
      <Caption>colors=[chart-1, chart-4, primary]</Caption>
    </Grainient>
  ),
  Frozen: () => (
    <Grainient frozen grainAmount={0.18} interactive={false} className="h-48 rounded-(--card-radius)">
      <Caption>frozen=true</Caption>
    </Grainient>
  ),
};

export const props = [
  { name: "speed", type: "number", default: "1", description: "Flow animation speed multiplier." },
  { name: "grainAmount", type: "number", default: "0.14", description: "Procedural film grain intensity, 0–1." },
  { name: "grainAnimated", type: "boolean", default: "true", description: "Re-seed the grain every frame." },
  { name: "interactive", type: "boolean", default: "true", description: "Subtle pointer drift and warp tracking." },
  { name: "clickSwirl", type: "boolean", default: "true", description: "Trigger a radial ripple swirl on click." },
  {
    name: "colors",
    type: "[string, string, string]",
    description: "Three CSS tokens or colours overriding the live palette stops.",
  },
  { name: "frozen", type: "boolean", default: "false", description: "Hold the shader on a still frame." },
  { name: "opacity", type: "number", default: "1", description: "Layer opacity multiplier, 0–1." },
  { name: "gain", type: "number", default: "1", description: "Multiplier on --texture-gain." },
];
