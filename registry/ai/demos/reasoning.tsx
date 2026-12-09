import { useEffect, useState } from "react";

import { Reasoning, ReasoningContent, ReasoningTrigger } from "@/registry/ai/ui/reasoning";

const trace = [
  "The user wants the cheapest direct flight.",
  "Two carriers fly Paris–Lisbon direct on Friday.",
  "TAP is €20 cheaper but lands after midnight, so I'll mention both.",
];

export default function ReasoningDemo() {
  const [lines, setLines] = useState(1);
  const streaming = lines < trace.length;
  useEffect(() => {
    if (!streaming) return undefined;
    const id = setTimeout(() => setLines((n) => n + 1), 1200);
    return () => clearTimeout(id);
  }, [streaming]);
  return (
    <Reasoning streaming={streaming} className="w-full max-w-xl">
      <ReasoningTrigger label={streaming ? "Thinking…" : "Thought for 4s"} streaming={streaming} />
      <ReasoningContent>{trace.slice(0, lines).join(" ")}</ReasoningContent>
    </Reasoning>
  );
}

export const variants = {
  Done: () => (
    <Reasoning className="w-full max-w-xl">
      <ReasoningTrigger label="Thought for 12s" />
      <ReasoningContent>{trace.join(" ")}</ReasoningContent>
    </Reasoning>
  ),
};

export const props = [
  { name: "streaming", type: "boolean", description: "Reasoning: opens while true, folds a second after." },
  { name: "label", type: "ReactNode", description: "ReasoningTrigger: shimmers while streaming." },
];
