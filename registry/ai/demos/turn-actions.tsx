import { TurnActions } from "@/registry/ai/ui/turn-actions";

const speak = (_text: string, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const id = setTimeout(resolve, 3000);
    signal.addEventListener("abort", () => {
      clearTimeout(id);
      resolve();
    });
  });

export default function TurnActionsDemo() {
  return (
    <div className="space-y-2 text-sm">
      <p>Friday's cheapest direct flight is TAP at 18:05, €59.</p>
      <TurnActions
        pinned
        answer="Friday's cheapest direct flight is TAP at 18:05, €59."
        meta={{ usage: { tokensIn: 4210, tokensOut: 312 }, durationMs: 14_000 }}
        onSpeak={speak}
      />
    </div>
  );
}

export const props = [
  { name: "answer", type: "string", description: "What copy copies and listen speaks." },
  { name: "meta", type: "{ usage?: { tokensIn; tokensOut }; durationMs? }", description: "The info popover." },
  { name: "onSpeak", type: "(text, signal) => Promise<void>", description: "Absent: no listen action." },
  { name: "pinned", type: "boolean", default: "false", description: "Always visible, not only on hover." },
];
