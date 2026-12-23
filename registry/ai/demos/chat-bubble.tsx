import { ChatBubble } from "@/registry/ai/ui/chat-bubble";
import { Message, MessageContent, MessageResponse } from "@/registry/ai/ui/message";

/** The page the assistant floats over. */
function Page() {
  return (
    <article className="max-w-md space-y-3 p-6 text-sm leading-relaxed sm:p-10">
      <h1 className="font-semibold text-lg tracking-tight">Release notes, week 24</h1>
      <p className="text-muted-foreground">
        Invoices now carry a currency, and the CSV export follows the filters of the table.
      </p>
      <p className="text-muted-foreground">Two fixes: the date picker keeps its month, and drafts survive a reload.</p>
    </article>
  );
}

export default function ChatBubbleDemo() {
  return (
    <div className="relative size-full min-h-[30rem]">
      <Page />
      <ChatBubble contained defaultOpen title="Assistant" topOffset={20} panelClassName="max-h-80">
        <div className="flex flex-col gap-6 overflow-y-auto p-4">
          <Message from="user">
            <MessageContent>What changed for exports?</MessageContent>
          </Message>
          <Message from="assistant">
            <MessageContent>
              <MessageResponse>
                {"The **CSV export** now follows the table's filters. Drag my button anywhere: I open on its side."}
              </MessageResponse>
            </MessageContent>
          </Message>
        </div>
      </ChatBubble>
    </div>
  );
}

export const variants = {
  "Closed, with a count": () => (
    <div className="relative h-40">
      <ChatBubble contained title="Assistant" badge={2} topOffset={20}>
        <p className="p-4 text-sm">Two answers came in.</p>
      </ChatBubble>
    </div>
  ),
  Busy: () => (
    <div className="relative h-40">
      <ChatBubble contained busy topOffset={20} />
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
