import { useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import type { PromptCommandItem, PromptMentionItem } from "@/registry/ai/lib/prompt-mentions";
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
import { PromptInputEditor } from "@/registry/ai/ui/prompt-input-editor";
import { Globe, Paperclip } from "@/registry/core/lib/icons";

const files: PromptMentionItem[] = [
  "src/app.tsx",
  "src/lib/date.ts",
  "src/lib/money.ts",
  "src/routes/invoices.tsx",
  "tests/invoices.test.ts",
  "README.md",
].map((path) => ({
  id: path,
  label: path.split("/").at(-1) ?? path,
  detail: path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : undefined,
  kind: "file",
  group: "Files",
  value: `@${path}`,
}));

const mentions: PromptMentionItem[] = [
  { id: "reviewer", label: "reviewer", detail: "Reviews a diff for bugs", kind: "agent", group: "Agents" },
  { id: "tester", label: "tester", detail: "Writes the failing test first", kind: "agent", group: "Agents" },
  ...files,
];

const commands: PromptCommandItem[] = [
  { name: "compact", description: "Summarise the conversation to free context", group: "Session" },
  { name: "clear", description: "Start a new conversation", group: "Session" },
  { name: "model", description: "Pick the model", hint: "⌘M", group: "Settings" },
  { name: "review", description: "Review the current branch", group: "Skills" },
  { name: "test-driven-development", description: "Write the failing test first", group: "Skills" },
];

function searchFiles(query: string): Promise<PromptMentionItem[]> {
  const q = query.toLowerCase();
  return new Promise((resolve) =>
    window.setTimeout(() => resolve(files.filter((f) => String(f.value).toLowerCase().includes(q))), 300),
  );
}

function MentionsDemo() {
  const [sent, setSent] = useState<string | null>(null);
  const [ran, setRan] = useState<string | null>(null);
  return (
    <div className="w-full max-w-2xl space-y-3">
      <PromptInput
        multiple
        onSubmit={(message) =>
          setSent(`${message.text} · ${message.mentions?.length ?? 0} mention(s) · ${message.files.length} file(s)`)
        }
      >
        <PromptInputHeader>
          <PromptInputAttachments />
        </PromptInputHeader>
        <PromptInputEditor mentions={mentions} commands={commands} onCommand={(c) => setRan(c.name)} />
        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger tooltip="Attach">
                <Paperclip className="size-4" />
              </PromptInputActionMenuTrigger>
              <PromptInputActionMenuContent>
                <PromptInputActionAddAttachments />
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>
      {ran ? <p className="text-muted-foreground text-xs">Command: /{ran}</p> : null}
      {sent ? <p className="text-muted-foreground text-xs">Sent: {sent}</p> : null}
    </div>
  );
}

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
  "Mentions and commands": MentionsDemo,
  "Async search": () => (
    <PromptInput onSubmit={() => {}} className="max-w-2xl">
      <PromptInputEditor
        mentions={searchFiles}
        placeholder="Type @ and part of a path"
        kindIcons={{ file: <Paperclip /> }}
      />
      <PromptInputFooter>
        <PromptInputTools />
        <PromptInputSubmit />
      </PromptInputFooter>
    </PromptInput>
  ),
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
  {
    name: "mentions / commands",
    type: "Item[] | (query) => Promise<Item[]>",
    description:
      "PromptInputEditor: `@` items { id, label, kind?, detail?, group?, value? }, `/` items { name, description?, group? }.",
  },
  { name: "onCommand", type: "(command) => void", description: "PromptInputEditor: without it, `/name ` is written." },
  {
    name: "value / defaultValue / onValueChange",
    type: "PromptDraft",
    description: "PromptInputEditor: { text, mentions }, a chip being U+FFFC in text.",
  },
];
