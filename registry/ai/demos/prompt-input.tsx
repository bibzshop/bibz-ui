import { useState } from "react";

import type { ChatStatus } from "@/registry/ai/lib/ai-types";
import type { PromptCommandItem, PromptMentionItem, PromptTriggerItem } from "@/registry/ai/lib/prompt-mentions";
import { type ModelOption, ModelSelector } from "@/registry/ai/ui/model-selector";
import {
  PromptInput,
  PromptInputActionAddAttachments,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuItem,
  PromptInputActionMenuTrigger,
  PromptInputAttachments,
  PromptInputButton,
  PromptInputFooter,
  PromptInputHeader,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
  PromptInputUsage,
} from "@/registry/ai/ui/prompt-input";
import { PromptInputEditor, type PromptInputTrigger } from "@/registry/ai/ui/prompt-input-editor";
import { SpeechInput } from "@/registry/ai/ui/speech-input";
import { BugIcon, Globe, ImagePlusIcon, Paperclip, TelescopeIcon, ZapIcon } from "@/registry/core/lib/icons";

const models: ModelOption[] = [
  { id: "opus", name: "Opus", provider: "Anthropic", description: "Deep work, long tasks", reasoning: true },
  { id: "sonnet", name: "Sonnet", provider: "Anthropic", description: "Everyday coding", fast: true },
  { id: "local", name: "Local 8B", provider: "Local", description: "On this machine", contextTokens: 32_000 },
];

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
  { id: "ada", label: "Ada Lovelace", detail: "Design", kind: "user", group: "People" },
  ...files,
];

const commands: PromptCommandItem[] = [
  { name: "compact", description: "Summarise the conversation to free context", group: "Session" },
  { name: "clear", description: "Start a new conversation", group: "Session" },
  { name: "model", description: "Pick the model", hint: "⌘/", group: "Settings" },
  { name: "review", description: "Review the current branch", group: "Skills" },
  { name: "test-driven-development", description: "Write the failing test first", group: "Skills" },
];

/** Issues, searched as you type: a third trigger, `#`, declared in a few lines. */
const issues: PromptTriggerItem[] = [
  { id: "482", label: "Rename currency in fixtures", detail: "#482 · merged", keywords: ["482"], hint: "#482" },
  { id: "491", label: "Orders test reads currencyCode", detail: "#491 · open", keywords: ["491"], hint: "#491" },
  { id: "503", label: "Crash when saving a draft", detail: "#503 · bug", keywords: ["503", "bug"], hint: "#503" },
];

const issueTrigger: PromptInputTrigger = {
  char: "#",
  title: "Issues",
  icon: <BugIcon />,
  tone: "warning",
  items: (query) =>
    new Promise((resolve) =>
      window.setTimeout(
        () => resolve(issues.filter((i) => `${i.label} ${i.id}`.toLowerCase().includes(query.toLowerCase()))),
        350,
      ),
    ),
  insert: (issue) => `#${issue.id}`,
};

const emojiTrigger: PromptInputTrigger = {
  char: ":",
  title: "Emoji",
  tone: "chart-4",
  items: [
    { id: "ship", label: "ship", icon: "🚀", value: "🚀" },
    { id: "check", label: "check", icon: "✅", value: "✅" },
    { id: "eyes", label: "eyes", icon: "👀", value: "👀" },
    { id: "fire", label: "fire", icon: "🔥", value: "🔥" },
  ],
  insert: "text",
};

export default function PromptInputDemo() {
  const [status, setStatus] = useState<ChatStatus>("ready");
  const [sent, setSent] = useState<string | null>(null);
  const [model, setModel] = useState<string | undefined>("sonnet");
  const [search, setSearch] = useState(true);
  const [research, setResearch] = useState(false);
  return (
    <div className="w-full max-w-2xl space-y-3">
      <PromptInput
        multiple
        status={status}
        onSubmit={(message) => {
          setSent(`${message.text}${message.files.length ? ` (+${message.files.length} files)` : ""}`);
          setStatus("streaming");
          setTimeout(() => setStatus("ready"), 2600);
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
                <PromptInputActionMenuItem
                  icon={<ImagePlusIcon />}
                  tone="var(--chart-2)"
                  description="Generate or edit an image"
                >
                  Create an image
                </PromptInputActionMenuItem>
                <PromptInputActionMenuItem
                  icon={<TelescopeIcon />}
                  tone="var(--chart-1)"
                  description="Reads dozens of sources"
                  checked={research}
                  onSelect={() => setResearch((v) => !v)}
                >
                  Deep research
                </PromptInputActionMenuItem>
              </PromptInputActionMenuContent>
            </PromptInputActionMenu>
            <PromptInputButton pressed={search} onClick={() => setSearch((v) => !v)} tooltip="Search the web">
              <Globe /> Search
            </PromptInputButton>
            {research ? (
              <PromptInputButton pressed onClick={() => setResearch(false)} tooltip="Deep research is on">
                <TelescopeIcon /> Research
              </PromptInputButton>
            ) : null}
          </PromptInputTools>
          <PromptInputTools>
            <ModelSelector models={models} selectedModelId={model} onSelectModel={setModel} compact side="top" />
            <PromptInputUsage used={84_200} total={200_000} />
            <SpeechInput size="icon-sm" />
            <PromptInputSubmit onStop={() => setStatus("ready")} />
          </PromptInputTools>
        </PromptInputFooter>
      </PromptInput>
      {sent ? <p className="text-muted-foreground text-xs">Sent: {sent}</p> : null}
    </div>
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
        <PromptInputEditor
          mentions={mentions}
          commands={commands}
          onCommand={(c) => setRan(c.name)}
          triggers={[issueTrigger, emojiTrigger]}
          placeholder="Ask anything · @ mention · / command · # issue · : emoji"
        />
        <PromptInputFooter>
          <PromptInputTools>
            <PromptInputActionMenu>
              <PromptInputActionMenuTrigger />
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

/** A new trigger in a few lines: `!` runs an action instead of writing anything. */
function CustomTriggerDemo() {
  const [log, setLog] = useState<string[]>([]);
  const actions: PromptInputTrigger = {
    char: "!",
    title: "Actions",
    icon: <ZapIcon />,
    tone: "success",
    insert: "none",
    items: [
      { id: "deploy", label: "deploy", detail: "Ship the branch to staging", hint: "⌘D" },
      { id: "rerun", label: "rerun", detail: "Run the last failing test again" },
      { id: "summary", label: "summary", detail: "Post a summary in the channel" },
    ],
    onSelect: (item) => setLog((l) => [`ran !${item.label}`, ...l].slice(0, 3)),
  };
  return (
    <div className="w-full max-w-2xl space-y-3">
      <PromptInput onSubmit={() => {}}>
        <PromptInputEditor triggers={[actions]} placeholder="Type ! for an action" />
        <PromptInputFooter>
          <PromptInputTools />
          <PromptInputSubmit />
        </PromptInputFooter>
      </PromptInput>
      <pre className="overflow-x-auto rounded-(--card-radius) bg-muted/50 p-3 font-mono text-xs text-muted-foreground leading-relaxed">
        {`const actions: PromptInputTrigger = {
  char: "!", title: "Actions", icon: <ZapIcon />, tone: "success",
  items: [{ id: "deploy", label: "deploy", detail: "Ship to staging" }],
  insert: "none",
  onSelect: (item) => run(item.id),
};
<PromptInputEditor triggers={[actions]} />`}
      </pre>
      {log.length > 0 ? <p className="text-muted-foreground text-xs">{log.join(" · ")}</p> : null}
    </div>
  );
}

export const variants = {
  "Mentions, commands and more triggers": MentionsDemo,
  "Add a trigger": CustomTriggerDemo,
  "Async search": () => (
    <PromptInput onSubmit={() => {}} className="max-w-2xl">
      <PromptInputEditor
        mentions={(query) =>
          new Promise((resolve) =>
            window.setTimeout(
              () => resolve(files.filter((f) => String(f.value).toLowerCase().includes(query.toLowerCase()))),
              400,
            ),
          )
        }
        placeholder="Type @ and part of a path"
        kindIcons={{ file: <Paperclip /> }}
      />
      <PromptInputFooter>
        <PromptInputTools />
        <PromptInputSubmit />
      </PromptInputFooter>
    </PromptInput>
  ),
  "While it answers": () => (
    <PromptInput onSubmit={() => {}} className="max-w-2xl" status="streaming">
      <PromptInputTextarea defaultValue="Rewrite the README intro" />
      <PromptInputFooter>
        <PromptInputTools>
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger />
            <PromptInputActionMenuContent>
              <PromptInputActionAddAttachments />
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
        </PromptInputTools>
        <PromptInputSubmit onStop={() => {}} />
      </PromptInputFooter>
    </PromptInput>
  ),
  "Glass, with its halo": () => (
    <PromptInput onSubmit={() => {}} className="max-w-2xl" effect="glass" halo>
      <PromptInputTextarea placeholder="A frosted composer" />
      <PromptInputFooter>
        <PromptInputTools />
        <PromptInputSubmit />
      </PromptInputFooter>
    </PromptInput>
  ),
};

export const props = [
  { name: "onSubmit", type: "(message: { text; files; mentions? }, event) => void | Promise<void>" },
  {
    name: "status",
    type: '"ready" | "submitted" | "streaming" | "error"',
    description: "PromptInputSubmit follows it: send, wait, stop.",
  },
  { name: "effect", type: "ComponentEffect", description: "The surface's material; the page's by default." },
  {
    name: "halo",
    type: "boolean",
    description: "The coloured halo on focus and while streaming; on under an effect, off without one.",
  },
  {
    name: "queue",
    type: "boolean",
    default: "false",
    description: "Enter sends while an answer streams too; without it the draft waits. Escape stops the answer.",
  },
  { name: "accept", type: "string", description: 'Allowed file types, e.g. "image/*".' },
  { name: "multiple / maxFiles / maxFileSize", type: "boolean / number / number" },
  { name: "globalDrop", type: "boolean", default: "false", description: "Accept drops anywhere on the page." },
  { name: "onStop", type: "() => void", description: "PromptInputSubmit: the button stops while generating." },
  {
    name: "pressed / tooltip",
    type: "boolean / string | { content; shortcut? }",
    description: "PromptInputButton: a tool that stays on; its hover label (the aria-label by default).",
  },
  { name: "used / total", type: "number", description: "PromptInputUsage: the context ring." },
  {
    name: "triggers",
    type: "PromptInputTrigger[]",
    description:
      "PromptInputEditor: { char, title?, icon?, tone?, items (list or async search), insert?, onSelect?, renderItem?, position?, allowSpaces? }.",
  },
  {
    name: "mentions / commands",
    type: "Item[] | (query) => Promise<Item[]>",
    description:
      "PromptInputEditor: the `@` and `/` triggers written short: { id, label, kind?, detail?, group?, value? } and { name, description?, group? }.",
  },
  { name: "onCommand", type: "(command) => void", description: "PromptInputEditor: without it, `/name ` is written." },
  {
    name: "value / defaultValue / onValueChange",
    type: "PromptDraft",
    description: "PromptInputEditor: { text, mentions }, a chip being U+FFFC in text.",
  },
];
