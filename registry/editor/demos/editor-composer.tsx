import "@/registry/editor/ui/rich-text-editor/editor.css";

import * as React from "react";

import {
  EditorComposer,
  EditorComposerActions,
  EditorComposerContent,
  EditorComposerFooter,
  EditorComposerSubmit,
} from "@/registry/editor/ui/editor-composer";
import { EditorEmojiPicker } from "@/registry/editor/ui/editor-emoji";
import type { MentionUser } from "@/registry/editor/ui/editor-mention";
import { RichTextViewer } from "@/registry/editor/ui/rich-text-viewer";

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "@ada" },
  { id: "u2", name: "Grace Hopper", hint: "@grace" },
  { id: "u3", name: "Alan Turing", hint: "@alan" },
];

export default function EditorComposerDemo() {
  const [sent, setSent] = React.useState<string[]>(["<p>Can someone review the <strong>migration</strong> today?</p>"]);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-3">
      <ul className="flex flex-col gap-2">
        {sent.map((html, i) => (
          <li key={i} className="rounded-(--card-radius) border border-line bg-surface-raised px-3 py-2 text-sm">
            <RichTextViewer value={html} className="text-sm [&_.bibz-prose]:text-sm" />
          </li>
        ))}
      </ul>
      <EditorComposer
        users={TEAM}
        placeholder="Reply… Enter sends, Shift+Enter breaks the line"
        onSubmit={(html) => setSent((s) => [...s, String(html)])}
      />
    </div>
  );
}

export const variants = {
  "Custom layout, ⌘/Ctrl+Enter": () => (
    <EditorComposer
      users={TEAM}
      submitOnEnter={false}
      placeholder="Write a comment…"
      className="mx-auto w-full max-w-xl"
    >
      <EditorComposerContent className="min-h-20" />
      <EditorComposerFooter>
        <EditorComposerActions>
          <EditorEmojiPicker />
        </EditorComposerActions>
        <EditorComposerSubmit>Comment</EditorComposerSubmit>
      </EditorComposerFooter>
    </EditorComposer>
  ),
  Disabled: () => <EditorComposer disabled placeholder="Read-only thread" className="mx-auto w-full max-w-xl" />,
};

export const props = [
  {
    name: "onSubmit",
    type: "(value, editor) => void",
    description: "Called on Enter (or ⌘/Ctrl+Enter) and on the send button.",
  },
  { name: "users", type: "MentionUser[]", description: "People offered by `@`." },
  {
    name: "submitOnEnter",
    type: "boolean",
    default: "true",
    description: "Enter sends; when false only ⌘/Ctrl+Enter does.",
  },
  { name: "clearOnSubmit", type: "boolean", default: "true", description: "Empty the field after sending." },
  {
    name: "format",
    type: '"html" | "json" | "markdown"',
    default: '"html"',
    description: "The value handed to onSubmit.",
  },
  { name: "disabled", type: "boolean", default: "false", description: "Read-only field, send disabled." },
];
