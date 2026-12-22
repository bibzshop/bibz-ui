import { useEffect, useRef, useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import {
  Conversation,
  ConversationComposer,
  ConversationContent,
  ConversationDownload,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/registry/ai/ui/conversation";
import { Message, MessageContent, MessageResponse } from "@/registry/ai/ui/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/registry/ai/ui/prompt-input";
import { MessageSquare } from "@/registry/core/lib/icons";

interface Row {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const messages: Row[] = [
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
];

const followUps = [
  "The flaky `checkout.spec.ts` failed once overnight on a timeout, then passed on retry.",
  "Coverage went from 81 % to 83 % with the new fixture tests.",
  "Nothing else is red. I'll keep watching the nightly.",
];

/** Scroll up while it answers: the composer slides away, the button counts what arrives. */
export default function ConversationDemo() {
  const [rows, setRows] = useState(messages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const send = (text: string) => {
    if (!text.trim()) return;
    setRows((r) => [...r, { id: `u${r.length}`, role: "user", text }]);
    setStatus("streaming");
    let index = 0;
    const next = () => {
      const line = followUps[index];
      if (line === undefined) {
        setStatus("ready");
        return;
      }
      index += 1;
      setRows((r) => [...r, { id: `a${r.length}`, role: "assistant", text: line }]);
      timer.current = setTimeout(next, 1600);
    };
    timer.current = setTimeout(next, 900);
  };

  return (
    <Conversation className="h-svh max-h-full">
      <ConversationContent className="mx-auto w-full max-w-3xl pt-14">
        {rows.map((m) => (
          <Message from={m.role} key={m.id}>
            <MessageContent>
              <MessageResponse>{m.text}</MessageResponse>
            </MessageContent>
          </Message>
        ))}
      </ConversationContent>
      <ConversationDownload messages={rows.map((m) => ({ role: m.role, parts: [{ type: "text", text: m.text }] }))} />
      <ConversationScrollButton streaming={status === "streaming"} />
      <ConversationComposer>
        <div className="mx-auto w-full max-w-3xl px-3">
          <PromptInput status={status} onSubmit={(message) => send(message.text)}>
            <PromptInputTextarea placeholder="Ask about the build…" />
            <PromptInputFooter>
              <PromptInputTools />
              <PromptInputSubmit onStop={() => setStatus("ready")} />
            </PromptInputFooter>
          </PromptInput>
        </div>
      </ConversationComposer>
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
    default: '"instant" / "smooth"',
    description: "How it reaches the bottom on opening, then follows it.",
  },
  {
    name: "ConversationComposer autoHide / hideAfter",
    type: "boolean / number",
    default: "true / 56",
    description: "Slides away after scrolling up this far; back on scroll down, tap, or typing.",
  },
  {
    name: "ConversationScrollButton count / streaming",
    type: "number / boolean",
    description: "New messages (counted from the thread when absent); a pulsing dot while streaming.",
  },
  { name: "ConversationScrollButton label", type: "string", default: '"Jump to latest"' },
  { name: "ConversationDownload messages", type: "MessageLike[]", description: "Exported as markdown." },
  {
    name: "useConversationComposer()",
    type: "{ hidden; height; reveal(focus?) }",
    description: "Read and drive the composer from inside the conversation.",
  },
];
