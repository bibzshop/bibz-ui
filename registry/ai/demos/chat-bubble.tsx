import { useState } from "react";

import { Chat, type ChatTurn } from "@/registry/ai/ui/chat";
import { ChatBubble } from "@/registry/ai/ui/chat-bubble";

/** The page the assistant floats over. */
function Page() {
  return (
    <article className="max-w-sm space-y-3 p-6 text-sm leading-relaxed sm:p-10">
      <h1 className="type-display text-xl">Release notes, week 24</h1>
      <p className="text-muted-foreground">
        Invoices now carry a currency, and the CSV export follows the filters of the table.
      </p>
      <p className="text-muted-foreground">Two fixes: the date picker keeps its month, and drafts survive a reload.</p>
    </article>
  );
}

const answer =
  "The **CSV export** follows the table's filters: what you see is what you download. Totals stay in the last row.";

const history: ChatTurn[] = [
  { kind: "user", key: "u1", text: "What changed for exports?" },
  { kind: "agent", key: "a1", running: false, answer, segments: [{ kind: "text", key: "t", text: answer }] },
];

export default function ChatBubbleDemo() {
  const [turns, setTurns] = useState(history);
  const send = ({ text }: { text: string }) => {
    const reply = "I only know this page. Drag my button anywhere: I open on its side.";
    const key = String(turns.length);
    setTurns((all) => [
      ...all,
      { kind: "user", key: `u${key}`, text },
      {
        kind: "agent",
        key: `a${key}`,
        running: false,
        answer: reply,
        segments: [{ kind: "text", key: "t", text: reply }],
      },
    ]);
  };
  return (
    <div className="relative size-full min-h-[34rem]">
      <Page />
      {/* Past the end of the box: it rests in the bottom corner. */}
      <ChatBubble contained defaultOpen title="Release assistant" topOffset={9999} panelClassName="max-w-sm">
        <Chat
          turns={turns}
          onSubmit={send}
          suggestions={["Any breaking change?"]}
          placeholder="Ask about this release…"
        />
      </ChatBubble>
    </div>
  );
}

export const variants = {
  "Closed, with a count": () => (
    <div className="relative h-40">
      <ChatBubble contained title="Assistant" badge={2} topOffset={56}>
        <p className="p-4 text-sm">Two answers came in.</p>
      </ChatBubble>
    </div>
  ),
  "Busy behind a closed panel": () => (
    <div className="relative h-40">
      <ChatBubble contained busy topOffset={56} />
    </div>
  ),
};

export const layout = "fullscreen";

export const props = [
  { name: "children", type: "ReactNode", description: "The panel's content, usually a Chat." },
  { name: "open / defaultOpen / onOpenChange", type: "boolean / boolean / (open) => void" },
  { name: "busy", type: "boolean", description: "The orb pulses while an answer runs behind a closed panel." },
  { name: "badge", type: "number", description: "A count, shown when > 0." },
  { name: "storageKey", type: "string", description: "Remember where the orb was dropped." },
  {
    name: "contained",
    type: "boolean",
    default: "false",
    description: "Inside its positioned parent, not the viewport.",
  },
  { name: "face / icon", type: "ReactNode", description: "Replace the orb's art or its glyph." },
];
