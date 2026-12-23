import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { StatusCapsule, type StatusCapsuleStatus } from "@/registry/base/ui/status-capsule";

const STATES: { name: string; status: StatusCapsuleStatus; label: string; detail?: string }[] = [
  { name: "Idle", status: "idle", label: "Ready to deploy" },
  { name: "Running", status: "running", label: "Deploying production", detail: "step 2/4" },
  { name: "Success", status: "success", label: "Deployed", detail: "1.4s" },
  { name: "Warning", status: "warning", label: "Deployed with warnings", detail: "2 hints" },
  { name: "Error", status: "error", label: "Build failed", detail: "exit 1" },
];

export default function StatusCapsuleDemo() {
  const [index, setIndex] = React.useState(1);
  const current = STATES[index]!;

  return (
    <div className="flex flex-col items-center gap-4">
      <StatusCapsule status={current.status} label={current.label} detail={current.detail} />
      <div className="flex flex-wrap justify-center gap-1.5">
        {STATES.map((state, i) => (
          <Button
            key={state.status}
            size="sm"
            variant={i === index ? "secondary" : "ghost"}
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
          >
            {state.name}
          </Button>
        ))}
      </div>
    </div>
  );
}

export const variants = {
  "All states": () => (
    <div className="flex flex-wrap items-center justify-center gap-2.5">
      <StatusCapsule status="idle" label="Idle" />
      <StatusCapsule status="running" label="Syncing" detail="42%" />
      <StatusCapsule status="success" label="Synced" detail="just now" />
      <StatusCapsule status="warning" label="Rate limited" detail="retry 5s" />
      <StatusCapsule status="error" label="Connection lost" />
    </div>
  ),
  "Small size": () => (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <StatusCapsule size="sm" status="running" label="Indexing" />
      <StatusCapsule size="sm" status="success" label="Indexed" detail="128 files" />
      <StatusCapsule size="sm" status="error" label="Timeout" />
    </div>
  ),
};

export const props = [
  {
    name: "status",
    type: '"idle" | "running" | "success" | "warning" | "error"',
    description: "Current lifecycle state.",
  },
  { name: "label", type: "ReactNode", description: "Primary status message." },
  { name: "detail", type: "ReactNode", description: "Optional muted secondary value (duration, count, step)." },
  { name: "size", type: '"sm" | "default"', default: '"default"' },
  {
    name: "scan",
    type: "boolean",
    default: "true",
    description: "Sweep a subtle highlight ribbon on arriving at success, warning or error.",
  },
];
