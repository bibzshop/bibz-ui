import { useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuTrigger,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/registry/ai/ui/prompt-input";
import { Globe } from "@/registry/core/lib/icons";

export default function PromptInputDemo() {
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <div className="w-full max-w-2xl space-y-3">
      <PromptInput
        multiple
        onSubmit={(message) => {
          setSent(`${message.text}${message.files.length ? ` (+${message.files.length} files)` : ""}`);
          setStatus("streaming");
          setTimeout(() => setStatus("ready"), 2000);
        }}
      >
        <PromptInputHeader>
          <PromptInputAttachments />
        </PromptInputHeader>
        <PromptInputTextarea placeholder="Ask about your codebase…" />
        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
              <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
            <PromptInputButton tooltip="Search the web">
              <Globe className="size-4" /> Search
            </PromptInputButton>
          </PromptInputTools>
          <PromptInputSubmit status={status} onStop={() => setStatus("ready")} />
        </PromptInputFooter>
      </PromptInput>
      {sent ? <p className="text-muted-foreground text-xs">Sent: {sent}</p> : null}
    </div>
  );
}

export const variants = {
  Streaming: () => (
    <PromptInput onSubmit={() => {}} className="max-w-2xl">
      <PromptInputTextarea defaultValue="Rewrite the README intro" />
      <PromptInputFooter>
        <PromptInputTools />
        <PromptInputSubmit status="streaming" onStop={() => {}} />
      </PromptInputFooter>
    </PromptInput>
  ),
};

export const props = [
  { name: "onSubmit", type: "(message: { text; files }, event) => void | Promise<void>" },
  { name: "accept", type: "string", description: 'Allowed file types, e.g. "image/*".' },
  { name: "multiple / maxFiles / maxFileSize", type: "boolean / number / number" },
  { name: "globalDrop", type: "boolean", default: "false", description: "Accept drops anywhere on the page." },
  { name: "status", type: '"ready" | "submitted" | "streaming" | "error"', description: "PromptInputSubmit." },
  { name: "onStop", type: "() => void", description: "PromptInputSubmit: the button stops while generating." },
];
