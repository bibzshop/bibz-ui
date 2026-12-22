import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { RefineFrame, type RefineFrameStatus } from "@/registry/motion/ui/refine-frame";

import { Scenery } from "./shared/scenery";

function GeometricArtwork({ variant }: { variant?: "portrait" }) {
  return <Scenery aria-hidden={false} role="img" aria-label="Mountains at dusk" style={variant && { scale: 1.6 }} />;
}

export default function RefineFrameDemo() {
  const [status, setStatus] = React.useState<RefineFrameStatus>("refining");
  const [progress, setProgress] = React.useState<number | undefined>(64);
  const timers = React.useRef<number[]>([]);

  const stop = React.useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
  }, []);

  /** Plays the stages one after the other, as a real generation would. */
  const play = React.useCallback(
    (steps: [number, RefineFrameStatus, number?][]) => {
      stop();
      for (const [at, next, percent] of steps)
        timers.current.push(
          window.setTimeout(() => {
            setStatus(next);
            setProgress(percent);
          }, at),
        );
    },
    [stop],
  );

  React.useEffect(() => {
    play([
      [900, "refining", 88],
      [1800, "complete", 100],
    ]);
    return stop;
  }, [play, stop]);

  const generate = () =>
    play([
      [0, "queued"],
      [600, "generating", 24],
      [1200, "generating", 56],
      [1900, "refining", 74],
      [2600, "refining", 92],
      [3200, "complete", 100],
    ]);

  return (
    <div className="flex w-full max-w-xl flex-col items-center gap-6">
      <RefineFrame status={status} progress={progress} onRetry={generate} aspectRatio="16 / 9" className="w-full">
        <GeometricArtwork />
      </RefineFrame>
      <div className="flex gap-2">
        <Button size="sm" onClick={generate}>
          Generate again
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            play([
              [0, "generating", 38],
              [900, "failed"],
            ])
          }
        >
          Make it fail
        </Button>
      </div>
    </div>
  );
}

function PortraitVariant() {
  const [status, setStatus] = React.useState<RefineFrameStatus>("complete");

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-60">
        <RefineFrame
          status={status}
          label={status === "complete" ? "Upscaled 4K" : undefined}
          hideAfter={0}
          aspectRatio="3 / 4"
          onRetry={() => setStatus("refining")}
        >
          <GeometricArtwork variant="portrait" />
        </RefineFrame>
      </div>
      <div className="flex gap-1.5">
        <Button size="xs" variant={status === "refining" ? "default" : "outline"} onClick={() => setStatus("refining")}>
          Refining
        </Button>
        <Button size="xs" variant={status === "complete" ? "default" : "outline"} onClick={() => setStatus("complete")}>
          Complete
        </Button>
      </div>
    </div>
  );
}

export const variants = {
  Stages: () => (
    <div className="grid w-full max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
      <RefineFrame status="queued" aspectRatio="16 / 10">
        <GeometricArtwork />
      </RefineFrame>
      <RefineFrame status="generating" progress={48} aspectRatio="16 / 10">
        <GeometricArtwork />
      </RefineFrame>
      <RefineFrame status="refining" progress={76} aspectRatio="16 / 10">
        <GeometricArtwork />
      </RefineFrame>
      <RefineFrame status="failed" label="Model timed out" onRetry={() => {}} aspectRatio="16 / 10">
        <GeometricArtwork />
      </RefineFrame>
    </div>
  ),
  Portrait: PortraitVariant,
};

export const props = [
  {
    name: "status",
    type: '"queued" | "generating" | "refining" | "complete" | "failed"',
    description: "Current generation stage driving the frame transitions.",
  },
  { name: "progress", type: "number", description: "Optional 0–100 completion percentage shown during active stages." },
  { name: "label", type: "string", description: "Custom status message overriding the stage default." },
  {
    name: "hideAfter",
    type: "number",
    default: "2200",
    description: "Milliseconds before the completion chip auto-hides; 0 keeps it visible.",
  },
  {
    name: "sweep",
    type: "boolean",
    default: "true",
    description: "Shows the clarifying scan ribbon during the refining stage.",
  },
  { name: "onRetry", type: "() => void", description: "Renders a Retry action when status is failed." },
  {
    name: "aspectRatio",
    type: "string",
    default: '"16 / 9"',
    description: "Locks frame geometry to prevent layout shift.",
  },
  { name: "children", type: "ReactNode", description: "Media element (img, SVG artwork, video) inside the frame." },
];
