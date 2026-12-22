import { useEffect, useState } from "react";

import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/registry/ai/ui/reasoning";
import { Button } from "@/registry/base/ui/button";
import { RotateCcw } from "@/registry/core/lib/icons";

const trace =
  "The user wants the cheapest direct flight. Two carriers fly Paris–Lisbon direct on Friday: TAP and easyJet. TAP is €20 cheaper but leaves earlier, so I should check whether 18:05 works after a working day. easyJet's 20:30 departure lands close to midnight; the metro still runs until 1:00, so both are fine. I'll lead with TAP and mention easyJet as the later option.";

const words = trace.split(" ");

export default function ReasoningDemo() {
  const [run, setRun] = useState(0);
  const [shown, setShown] = useState(0);
  const streaming = shown < words.length;
  useEffect(() => {
    if (!streaming) return undefined;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 600 : 70);
    return () => clearTimeout(id);
  }, [streaming, shown]);
  return (
    <div className="flex w-full max-w-xl flex-col items-start gap-6">
      <Reasoning key={run} streaming={streaming} className="w-full">
        <ReasoningTrigger />
        <ReasoningContent>{words.slice(0, shown).join(" ")}</ReasoningContent>
      </Reasoning>
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        disabled={streaming}
        onClick={() => {
          setShown(0);
          setRun((r) => r + 1);
        }}
      >
        <RotateCcw /> Replay
      </Button>
    </div>
  );
}

export const variants = {
  "From history": () => (
    <Reasoning duration={12} className="w-full max-w-xl">
      <ReasoningTrigger />
      <ReasoningContent>{trace}</ReasoningContent>
    </Reasoning>
  ),
  "Custom label": () => (
    <Reasoning className="w-full max-w-xl" defaultOpen>
      <ReasoningTrigger label="Planned the itinerary" />
      <ReasoningContent>{trace}</ReasoningContent>
    </Reasoning>
  ),
};

export const props = [
  {
    name: "streaming",
    type: "boolean",
    description: "Reasoning: opens and times it while true, folds a second after.",
  },
  { name: "duration", type: "number", description: "Reasoning: seconds, for a trace from history." },
  {
    name: "label",
    type: "ReactNode",
    default: '"Thinking…" / "Thought for Ns"',
    description: "ReasoningTrigger: shimmers while streaming.",
  },
];
