import type { CompletionSource } from "@codemirror/autocomplete";
import * as React from "react";
import { MarkdownEditor, type MarkdownEditorMode } from "@/registry/data/ui/markdown-editor/markdown-editor";
import { MARKDOWN_SLASH_COMMANDS, type SlashCommand } from "@/registry/data/ui/markdown-editor/slash-command";

export const layout = "padded";

const NOTE = `# Release 4.2

Ship **billing exports** and the new onboarding checklist.

## Checklist

- [x] CSV export behind the \`exports\` flag
- [ ] Copy review with Mei
- [ ] Changelog entry

> Type \`/\` on an empty line for the block menu.

| Area    | Owner | Status |
| ------- | ----- | ------ |
| Billing | Tom   | done   |
| Growth  | Lea   | doing  |
`;

export default function MarkdownEditorDemo() {
  const [text, setText] = React.useState(NOTE);
  return (
    <div className="flex flex-col gap-2">
      <MarkdownEditor
        initialValue={NOTE}
        onChange={setText}
        placeholder="Write something…"
        defaultMode="split"
        className="h-[calc(100dvh-6rem)] max-h-[42rem] min-h-80 overflow-hidden rounded-(--card-radius) border border-line bg-card surface-card"
      />
      <p className="px-1 text-xs text-muted-foreground tabular-nums">
        {text.split(/\s+/).filter(Boolean).length} words
      </p>
    </div>
  );
}

const TAGS = ["billing", "growth", "infra", "design"];
const tagSource: CompletionSource = (ctx) => {
  const word = ctx.matchBefore(/#\w*/);
  if (!word) return null;
  return { from: word.from, options: TAGS.map((t) => ({ label: `#${t}`, type: "constant" })) };
};
const SOURCES = [tagSource];
const COMMANDS: readonly SlashCommand[] = [
  ...MARKDOWN_SLASH_COMMANDS,
  {
    trigger: "meeting",
    label: "Meeting notes",
    description: "Attendees, agenda, actions",
    section: "Insert",
    apply: "## Attendees\n\n- \n\n## Agenda\n\n- \n\n## Actions\n\n- [ ] ",
  },
];

function ControlledMode() {
  const [mode, setMode] = React.useState<MarkdownEditorMode>("preview");
  return (
    <MarkdownEditor
      initialValue={NOTE}
      onChange={() => {}}
      mode={mode}
      onModeChange={setMode}
      modes={["write", "preview"]}
      toolbar={<span className="px-1 text-xs text-muted-foreground">release-4.2.md · {mode}</span>}
      className="h-80 overflow-hidden rounded-(--card-radius) border border-line bg-card"
    />
  );
}

export const variants = {
  "Write / preview, controlled": ControlledMode,
  "Custom commands and tags, no switch": () => (
    <MarkdownEditor
      initialValue={"Type `/meeting` or `#` for a tag.\n\n"}
      onChange={() => {}}
      slashCommands={COMMANDS}
      completionSources={SOURCES}
      showModeSwitch={false}
      className="h-56 overflow-hidden rounded-(--card-radius) border border-line bg-card"
    />
  ),
};

export const props = [
  {
    name: "initialValue",
    type: "string",
    description: "The seed; the editor owns the doc after mount (remount with `key`).",
  },
  { name: "onChange", type: "(value: string) => void" },
  { name: "onBlur", type: "() => void" },
  {
    name: "mode / defaultMode",
    type: '"write" | "preview" | "split"',
    default: '"write"',
    description: "Source, formatted text, or both side by side. Controlled or uncontrolled.",
  },
  { name: "onModeChange", type: "(mode) => void" },
  {
    name: "modes",
    type: "readonly MarkdownEditorMode[]",
    default: "all three",
    description: "What the switch offers.",
  },
  { name: "showModeSwitch", type: "boolean", default: "true", description: "Hide the switch and its toolbar row." },
  { name: "toolbar", type: "ReactNode", description: "Your controls at the start of the toolbar row." },
  { name: "labels", type: "Partial<{ mode; write; preview; split }>", description: "Translate the switch." },
  { name: "placeholder", type: "string" },
  {
    name: "slashCommands",
    type: "readonly SlashCommand[]",
    default: "MARKDOWN_SLASH_COMMANDS",
    description: "The `/` menu; `[]` disables it.",
  },
  {
    name: "completionSources",
    type: "readonly CompletionSource[]",
    description: "Extra autocomplete sources; memoise them.",
  },
];
