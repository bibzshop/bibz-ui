import { useState } from "react";

import { Button } from "@/registry/base/ui/button";
import { Pause, Play, SkipBack, SkipForward } from "@/registry/core/lib/icons";
import { Grainient, type GrainientProps } from "@/registry/fx/ui/grainient";

const Plate = (props: GrainientProps) => <Grainient className="h-56 rounded-(--card-radius)" {...props} />;

export default function GrainientDemo() {
  const [playing, setPlaying] = useState(true);
  return (
    <Grainient frozen={!playing} grainAmount={0.2} className="h-full min-h-[inherit] w-full">
      <div className="flex h-full min-h-[inherit] items-end justify-center p-4 sm:p-6">
        <div className="flex w-full max-w-lg items-center gap-4 rounded-(--card-radius) border border-line bg-surface-raised p-3 pl-5 shadow-(--card-shadow)">
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg type-display">Slow Weather</h3>
            <p className="truncate text-sm text-muted-foreground">Ines Carrow, 4:12</p>
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" aria-label="Previous track">
              <SkipBack />
            </Button>
            <Button size="icon" aria-label={playing ? "Pause" : "Play"} onClick={() => setPlaying((on) => !on)}>
              {playing ? <Pause /> : <Play />}
            </Button>
            <Button size="icon" variant="ghost" aria-label="Next track">
              <SkipForward />
            </Button>
          </div>
        </div>
      </div>
    </Grainient>
  );
}

export const layout = "fullscreen";

export const variants = {
  "Your three colours": () => <Plate colors={["var(--chart-4)", "var(--chart-1)", "var(--chart-5)"]} />,
  "Heavy grain": () => <Plate grainAmount={0.6} speed={0.7} />,
  "No grain": () => <Plate grainAmount={0} />,
  "Held still": () => <Plate frozen interactive={false} grainAmount={0.3} />,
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
