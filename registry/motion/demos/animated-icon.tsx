import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { type AnimatedIconState, AnimatedIcon } from "@/registry/motion/ui/animated-icon";

function SubmitButton({ outcome }: { outcome: "success" | "error" }) {
  const [state, setState] = React.useState<AnimatedIconState>("idle");
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);
  const run = () => {
    setState("loading");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState(outcome), 1600);
  };
  return (
    <Button variant="outline" onClick={run} disabled={state === "loading"} className="min-w-36">
      <AnimatedIcon state={state} className="size-5" />
      {state === "loading" ? "Saving…" : state === "idle" ? "Save" : state === "success" ? "Saved" : "Retry"}
    </Button>
  );
}

export default function AnimatedIconDemo() {
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex items-center gap-8">
        {(["idle", "loading", "success", "error"] as const).map((s) => (
          <div key={s} className="flex flex-col items-center gap-2">
            <AnimatedIcon state={s} className="size-12" />
            <span className="text-xs text-muted-foreground">{s}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-3">
        <SubmitButton outcome="success" />
        <SubmitButton outcome="error" />
      </div>
    </div>
  );
}

export const props = [
  { name: "state", type: '"idle" | "loading" | "success" | "error"', default: '"idle"' },
  { name: "label", type: "string", description: "What assistive tech reads. Default: the state." },
  { name: "className", type: "string", description: "Size and colour; success and error take the status colours." },
];
