import {
  Conversation,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/registry/ai/ui/conversation";
import { Message, MessageContent, MessageResponse } from "@/registry/ai/ui/message";
import { MessageSquare } from "@/registry/core/lib/icons";

const messages = [
  { id: "1", role: "user", text: "Can you check why the nightly build is red?" },
  {
    id: "2",
    role: "assistant",
    text: "The build fails in `packages/api`: the test `orders.spec.ts` expects a `currency` field the fixture no longer has.",
  },
  { id: "3", role: "user", text: "Since when?" },
  {
    id: "4",
    role: "assistant",
    text: "Since **#482** (Tuesday) renamed `currency` to `currencyCode` in the fixture but not in the test. Two ways out:\n\n1. Update the test to read `currencyCode`.\n2. Keep `currency` as an alias in the fixture for one release.",
  },
  { id: "5", role: "user", text: "Go with option 1 and open a PR." },
  { id: "6", role: "assistant", text: "Done — PR **#491** updates the test. CI is green on the branch." },
] as const;

export default function ConversationDemo() {
  return (
    <Conversation className="h-full">
      <ConversationContent>
        {messages.map((m) => (
          <Message from={m.role} key={m.id}>
            <MessageContent>
              <MessageResponse>{m.text}</MessageResponse>
            </MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationDownload
        messages={messages.map((m) => ({ role: m.role, parts: [{ type: "text", text: m.text }] }))}
      />
      <ConversationScrollButton />
    </Conversation>
  );
}

export const variants = {
  Empty: () => (
    <Conversation className="h-56">
      <ConversationContent>
        <ConversationEmptyState
          icon={<MessageSquare className="size-8" />}
          title="No messages yet"
          description="Ask about a build, a ticket or a file to get started."
        />
      </ConversationContent>
    </Conversation>
  ),
};

export const layout = "fullscreen";

export const props = [
  {
    name: "initial / resize",
    type: '"smooth" | "instant"',
    default: '"smooth"',
    description: "How it follows the bottom.",
  },
  { name: "ConversationScrollButton label", type: "string", default: '"Scroll to the latest message"' },
  { name: "ConversationDownload messages", type: "MessageLike[]", description: "Exported as markdown." },
];
