import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { Play } from "@/registry/core/lib/icons";
import { RefineFrame, type RefineFrameStatus } from "@/registry/motion/ui/refine-frame";

const STAGES: RefineFrameStatus[] = ["queued", "generating", "refining", "complete", "failed"];

function GeometricArtwork({ variant = "landscape" }: { variant?: "landscape" | "portrait" }) {
  const id = React.useId();
  const isPortrait = variant === "portrait";
  return (
    <svg
      viewBox={isPortrait ? "0 0 360 480" : "0 0 640 360"}
      preserveAspectRatio="xMidYMid slice"
      className="size-full bg-surface-raised"
      aria-label="Generated geometric composition"
      role="img"
    >
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--surface-sunken)" />
          <stop offset="55%" stopColor="var(--surface-raised)" />
          <stop offset="100%" stopColor="var(--muted)" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.72" cy="0.28" r="0.48">
          <stop offset="0%" stopColor="var(--chart-1)" stopOpacity="0.85" />
          <stop offset="55%" stopColor="var(--chart-4)" stopOpacity="0.28" />
          <stop offset="100%" stopColor="var(--chart-4)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-hill-a`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--chart-2)" stopOpacity="0.85" />
          <stop offset="100%" stopColor="var(--chart-3)" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id={`${id}-hill-b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.9" />
          <stop offset="100%" stopColor="var(--chart-3)" stopOpacity="0.8" />
        </linearGradient>
      </defs>

      <rect width="100%" height="100%" fill={`url(#${id}-sky)`} />
      <rect width="100%" height="100%" fill={`url(#${id}-sun)`} />

      {isPortrait ? (
        <>
          <circle cx="245" cy="135" r="56" fill="var(--chart-1)" opacity="0.85" />
          <circle cx="245" cy="135" r="88" fill="none" stroke="var(--line-strong)" strokeDasharray="4 6" />
          <path d="M0 310 Q110 220 220 285 T360 265 L360 480 L0 480 Z" fill={`url(#${id}-hill-a)`} />
          <path d="M0 375 Q140 315 260 365 T360 345 L360 480 L0 480 Z" fill={`url(#${id}-hill-b)`} />
          <g stroke="var(--foreground)" strokeOpacity="0.14" fill="none">
            <rect x="28" y="28" width="304" height="424" rx="14" />
            <line x1="28" y1="92" x2="332" y2="92" />
          </g>
        </>
      ) : (
        <>
          <circle cx="465" cy="108" r="46" fill="var(--chart-1)" opacity="0.88" />
          <circle cx="465" cy="108" r="78" fill="none" stroke="var(--line-strong)" strokeDasharray="4 6" />
          <circle cx="465" cy="108" r="112" fill="none" stroke="var(--line)" />
          <path d="M0 245 Q145 145 295 215 T640 190 L640 360 L0 360 Z" fill={`url(#${id}-hill-a)`} />
          <path d="M0 290 Q200 215 390 278 T640 250 L640 360 L0 360 Z" fill={`url(#${id}-hill-b)`} />
          <g stroke="var(--foreground)" strokeOpacity="0.16" fill="none">
            <line x1="48" y1="48" x2="180" y2="48" />
            <line x1="48" y1="62" x2="132" y2="62" />
            <rect x="48" y="80" width="56" height="56" rx="10" />
          </g>
        </>
      )}
    </svg>
  );
}

export default function RefineFrameDemo() {
  const [status, setStatus] = React.useState<RefineFrameStatus>("refining");
  const [progress, setProgress] = React.useState<number | undefined>(64);
  const [running, setRunning] = React.useState(false);
  const timersRef = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = React.useCallback(() => {
    for (const id of timersRef.current) clearTimeout(id);
    timersRef.current = [];
  }, []);

  React.useEffect(() => clearTimers, [clearTimers]);

  const runSimulation = React.useCallback(() => {
    clearTimers();
    setRunning(true);
    setStatus("queued");
    setProgress(undefined);

    const schedule = (ms: number, fn: () => void) => {
      timersRef.current.push(setTimeout(fn, ms));
    };

    schedule(700, () => {
      setStatus("generating");
      setProgress(22);
    });
    schedule(1400, () => setProgress(54));
    schedule(2100, () => {
      setStatus("refining");
      setProgress(74);
    });
    schedule(2800, () => setProgress(92));
    schedule(3400, () => {
      setStatus("complete");
      setProgress(100);
      setRunning(false);
    });
  }, [clearTimers]);

  const selectStage = (next: RefineFrameStatus) => {
    clearTimers();
    setRunning(false);
    setStatus(next);
    if (next === "generating") setProgress(42);
    else if (next === "refining") setProgress(68);
    else if (next === "complete") setProgress(100);
    else setProgress(undefined);
  };

  return (
    <div className="flex w-full max-w-xl flex-col gap-4">
      <RefineFrame status={status} progress={progress} onRetry={runSimulation} aspectRatio="16 / 9">
        <GeometricArtwork />
      </RefineFrame>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {STAGES.map((stage) => (
            <Button
              key={stage}
              size="xs"
              variant={status === stage ? "default" : "outline"}
              onClick={() => selectStage(stage)}
              className="capitalize"
            >
              {stage}
            </Button>
          ))}
        </div>
        <Button size="sm" variant="secondary" onClick={runSimulation} disabled={running}>
          <Play className="size-3.5" />
          {running ? "Running…" : "Auto-play"}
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
