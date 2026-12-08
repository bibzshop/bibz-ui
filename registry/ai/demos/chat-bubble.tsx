import { ChatBubble } from "@/registry/ai/ui/chat-bubble";
import { Message, MessageContent, MessageResponse } from "@/registry/ai/ui/message";

export default function ChatBubbleDemo() {
  return (
    <ChatBubble contained title="Assistant" badge={2} topOffset={20}>
      <div className="flex flex-col gap-4 p-4">
        <Message from="assistant">
          <MessageContent>
            <MessageResponse>Hi! Drag me anywhere. I open on the side I rest on.</MessageResponse>
          </MessageContent>
        </Message>
      </div>
    </ChatBubble>
  );
}

export const variants = {
  Busy: () => <ChatBubble contained busy topOffset={20} />,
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
