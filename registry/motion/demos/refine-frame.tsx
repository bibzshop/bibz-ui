import * as React from "react";

import { DUNES, LAKE, STAIRS } from "@/registry/base/demos/shared/photos";
import { Button } from "@/registry/base/ui/button";
import { Sparkles } from "@/registry/core/lib/icons";
import { RefineFrame, type RefineFrameStatus } from "@/registry/motion/ui/refine-frame";

const PICTURES = [
  { src: LAKE, prompt: "A lake at first light, one sail, the ridges lost in the haze" },
  { src: DUNES, prompt: "Dunes just after sunset, the wind still on the crest" },
  { src: STAIRS, prompt: "Concrete stairs in raking light, late summer" },
] as const;

/** Runs like a real generation: slow at first, then all at once. */
function useGeneration() {
  const [run, setRun] = React.useState(0);
  const [at, setAt] = React.useState(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: another run starts over.
  React.useEffect(() => {
    let step = 0;
    setAt(0);
    const id = window.setInterval(() => {
      step += 1;
      setAt(step);
      if (step >= 24) window.clearInterval(id);
    }, 190);
    return () => window.clearInterval(id);
  }, [run]);
  const progress = Math.round((at / 22) * 100);
  const status: RefineFrameStatus = at < 3 ? "queued" : at < 13 ? "generating" : at < 23 ? "refining" : "complete";
  return { run, status, progress: Math.min(99, progress), again: () => setRun((n) => n + 1) };
}

export default function RefineFrameDemo() {
  const { run, status, progress, again } = useGeneration();
  const picture = PICTURES[run % PICTURES.length] ?? PICTURES[0];
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <RefineFrame key={run} status={status} progress={progress} aspectRatio="16 / 10">
        <img src={picture.src} alt={picture.prompt} />
      </RefineFrame>
      <div className="flex items-center justify-between gap-4">
        <p className="min-w-0 text-sm text-pretty text-muted-foreground">{picture.prompt}</p>
        <Button className="shrink-0" onClick={again}>
          <Sparkles />
          Another one
        </Button>
      </div>
    </div>
  );
}

function Failed() {
  const [status, setStatus] = React.useState<RefineFrameStatus>("failed");
  React.useEffect(() => {
    if (status === "failed" || status === "complete") return;
    const id = window.setTimeout(() => setStatus(status === "generating" ? "refining" : "complete"), 1400);
    return () => window.clearTimeout(id);
  }, [status]);
  return (
    <RefineFrame
      className="max-w-md"
      status={status}
      label={status === "failed" ? "The model timed out" : undefined}
      onRetry={() => setStatus("generating")}
      aspectRatio="4 / 3"
    >
      <img src={STAIRS} alt="Concrete stairs in raking light" />
    </RefineFrame>
  );
}

const STAGES = [
  { status: "queued" },
  { status: "generating", progress: 40 },
  { status: "refining", progress: 70 },
  { status: "complete" },
] as const;

export const variants = {
  "Stage by stage": () => (
    <div className="grid w-full max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
      {STAGES.map((stage) => (
        <RefineFrame key={stage.status} {...stage} hideAfter={0} aspectRatio="16 / 10">
          <img src={DUNES} alt="Dunes after sunset" />
        </RefineFrame>
      ))}
    </div>
  ),
  "When it fails": Failed,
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
    description: "A light passes over the picture while it refines.",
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
