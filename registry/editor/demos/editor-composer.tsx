import "@/registry/editor/ui/rich-text-editor/editor.css";

import * as React from "react";

import { PEOPLE } from "@/registry/base/demos/shared/photos";
import { Avatar, AvatarFallback, AvatarImage } from "@/registry/base/ui/avatar";
import {
  EditorComposer,
  EditorComposerActions,
  EditorComposerContent,
  EditorComposerFooter,
  EditorComposerSubmit,
} from "@/registry/editor/ui/editor-composer";
import { EditorEmojiPicker } from "@/registry/editor/ui/editor-emoji";
import { type MentionUser, mentionExtension } from "@/registry/editor/ui/editor-mention";
import { RichTextViewer } from "@/registry/editor/ui/rich-text-viewer";

/** What the messages may hold, besides text. */
const VIEWER = [mentionExtension()];

const TEAM: MentionUser[] = [
  { id: "u1", name: "Camille Ferrari", hint: "Design", avatar: PEOPLE.camille },
  { id: "u2", name: "Marcus Boyd", hint: "Infrastructure", avatar: PEOPLE.marcus },
  { id: "u3", name: "Ines Souza", hint: "Support", avatar: PEOPLE.ines },
];

interface Message {
  from: MentionUser;
  at: string;
  html: string;
}

const [CAMILLE, MARCUS, INES] = TEAM as [MentionUser, MentionUser, MentionUser];

const THREAD: Message[] = [
  {
    from: MARCUS,
    at: "10:42",
    html: "<p>The migration ran on staging in <strong>four minutes</strong>. No lock longer than a second.</p>",
  },
  {
    from: INES,
    at: "10:47",
    html: '<p><span data-type="mention" data-id="u1" data-label="Camille Ferrari"></span> can we warn customers a day before?</p>',
  },
];

export default function EditorComposerDemo() {
  const [sent, setSent] = React.useState(THREAD);
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
      <ul className="flex flex-col gap-5">
        {sent.map(({ from, at, html }, i) => (
          <li key={i} className="flex gap-3">
            <Avatar size="sm" className="mt-0.5">
              <AvatarImage src={from.avatar} alt="" />
              <AvatarFallback>{from.name[0]}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-2 text-sm">
                <span className="font-medium">{from.name}</span>
                <span className="text-xs text-muted-foreground tabular-nums">{at}</span>
              </p>
              <RichTextViewer value={html} extensions={VIEWER} className="[&_.bibz-prose]:text-sm" />
            </div>
          </li>
        ))}
      </ul>
      <EditorComposer
        users={TEAM}
        placeholder="Reply to Ines"
        onSubmit={(html) => setSent((s) => [...s, { from: CAMILLE, at: "now", html: String(html) }])}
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
