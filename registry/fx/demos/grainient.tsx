import { useState } from "react";

import { Grainient } from "@/registry/fx/ui/grainient";

export default function GrainientDemo() {
  const [frozen, setFrozen] = useState(false);
  return (
    <Grainient frozen={frozen} className="h-full min-h-80 w-full">
      <div className="flex h-full flex-col justify-between p-8">
        <div className="flex items-center justify-between">
          <span className="rounded-full border border-line bg-surface-raised/80 px-3 py-1 font-mono text-xs text-foreground backdrop-blur-sm">
            WebGL2 · Live palette
          </span>
          <button
            type="button"
            onClick={() => setFrozen((v) => !v)}
            className="rounded-(--button-radius) border border-line bg-surface-raised/85 px-3 py-1.5 text-xs font-medium text-foreground shadow-(--card-shadow) backdrop-blur-sm transition-colors hover:bg-surface-raised"
          >
            {frozen ? "Resume motion" : "Freeze frame"}
          </button>
        </div>
        <div className="max-w-md rounded-(--card-radius) border border-line bg-surface-raised/80 p-5 shadow-(--card-shadow) backdrop-blur-md">
          <h3 className="font-semibold type-display text-foreground">Grainient</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Flowing domain-warped mesh with procedural film grain. Move the pointer to drift the field or click to send
            a swirl ripple through it.
          </p>
        </div>
      </div>
    </Grainient>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Heavy grain": () => (
    <Grainient grainAmount={0.34} speed={0.8} className="h-48 rounded-(--card-radius)">
      <div className="flex h-full items-end p-4">
        <span className="rounded-(--card-radius) border border-line bg-surface-raised/80 px-2.5 py-1 font-mono text-xs backdrop-blur-sm">
          grainAmount=0.34
        </span>
      </div>
    </Grainient>
  ),
  "Static film": () => (
    <Grainient grainAmount={0.22} grainAnimated={false} speed={0.6} className="h-48 rounded-(--card-radius)">
      <div className="flex h-full items-end p-4">
        <span className="rounded-(--card-radius) border border-line bg-surface-raised/80 px-2.5 py-1 font-mono text-xs backdrop-blur-sm">
          grainAnimated=false
        </span>
      </div>
    </Grainient>
  ),
  "Token override": () => (
    <Grainient
      colors={["var(--chart-1)", "var(--chart-4)", "var(--primary)"]}
      speed={1.2}
      className="h-48 rounded-(--card-radius)"
    >
      <div className="flex h-full items-end p-4">
        <span className="rounded-(--card-radius) border border-line bg-surface-raised/80 px-2.5 py-1 font-mono text-xs backdrop-blur-sm">
          colors=[chart-1, chart-4, primary]
        </span>
      </div>
    </Grainient>
  ),
  Frozen: () => (
    <Grainient frozen grainAmount={0.18} interactive={false} className="h-48 rounded-(--card-radius)">
      <div className="flex h-full items-end p-4">
        <span className="rounded-(--card-radius) border border-line bg-surface-raised/80 px-2.5 py-1 font-mono text-xs backdrop-blur-sm">
          frozen=true
        </span>
      </div>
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
