import * as React from "react";

import { Button } from "@/registry/base/ui/button";
import { AnimatedIcon, type AnimatedIconState } from "@/registry/motion/ui/animated-icon";

const WORDS: Record<AnimatedIconState, string> = {
  idle: "Ready when you are",
  loading: "Sending the contract",
  success: "Signed by both sides",
  error: "The other side is offline",
};

export default function AnimatedIconDemo() {
  const [state, setState] = React.useState<AnimatedIconState>("loading");
  const [fails, setFails] = React.useState(false);
  React.useEffect(() => {
    if (state !== "loading") return;
    const id = setTimeout(() => setState(fails ? "error" : "success"), 1500);
    return () => clearTimeout(id);
  }, [state, fails]);
  const send = (next: boolean) => {
    setFails(next);
    setState("loading");
  };
  return (
    <div className="flex flex-col items-center gap-8">
      <div className="flex flex-col items-center gap-5">
        <AnimatedIcon state={state} className="size-28" strokeWidth={1.5} />
        <p className="text-xl type-display" aria-live="polite">
          {WORDS[state]}
        </p>
      </div>
      <div className="flex gap-2">
        <Button onClick={() => send(false)} disabled={state === "loading"}>
          Send it again
        </Button>
        <Button variant="outline" onClick={() => send(true)} disabled={state === "loading"}>
          Cut the line
        </Button>
      </div>
    </div>
  );
}

export const props = [
  { name: "state", type: '"idle" | "loading" | "success" | "error"', default: '"idle"' },
  { name: "label", type: "string", description: "What assistive tech reads. Default: the state." },
  { name: "className", type: "string", description: "Size and colour; success and error take the status colours." },
];
