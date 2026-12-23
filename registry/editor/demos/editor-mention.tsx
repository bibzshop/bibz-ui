import type { Editor } from "@tiptap/react";
import "@/registry/editor/ui/rich-text-editor/editor.css";

import { type MentionUser, mentionExtension } from "@/registry/editor/ui/editor-mention";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const TEAM: MentionUser[] = [
  { id: "u1", name: "Ada Lovelace", hint: "Engineering" },
  { id: "u2", name: "Grace Hopper", hint: "Compilers" },
  { id: "u3", name: "Alan Turing", hint: "Research" },
  { id: "u4", name: "Margaret Hamilton", hint: "Flight software" },
  { id: "u5", name: "Katherine Johnson", hint: "Trajectories" },
  { id: "u6", name: "Linus Torvalds", hint: "Kernel" },
];

/** Types the `@`, so the menu is there at first sight; it does not take the focus. */
const typeAt = ({ editor }: { editor: Editor }) =>
  editor
    .chain()
    .setTextSelection(editor.state.doc.content.size - 1)
    .insertContent(" @")
    .run();

export default function EditorMentionDemo() {
  return (
    <RichTextEditor
      placeholder="Type @ and a name"
      extensions={[mentionExtension({ users: TEAM })]}
      defaultValue={`<p>Thanks <span data-type="mention" data-id="u2" data-label="Grace Hopper"></span>, the compiler note is much clearer now. Could you walk </p>`}
      editorOptions={{ onCreate: typeAt }}
      className="mx-auto w-full max-w-2xl"
    >
      <RichTextEditorContent className="min-h-72" />
    </RichTextEditor>
  );
}

const search = async (query: string) => {
  await new Promise((r) => setTimeout(r, 250));
  return TEAM.filter((u) => u.name.toLowerCase().startsWith(query.toLowerCase()));
};

export const variants = {
  "Async search": () => (
    <RichTextEditor
      placeholder="@ searches after a short delay"
      extensions={[mentionExtension({ onSearch: search })]}
      className="mx-auto w-full max-w-2xl"
    >
      <RichTextEditorContent className="min-h-24" />
    </RichTextEditor>
  ),
};

export const props = [
  {
    name: "users",
    type: "MentionUser[]",
    description: "{ id, name, hint?, avatar? }, filtered locally by name and hint.",
  },
  {
    name: "onSearch",
    type: "(query) => MentionUser[] | Promise<MentionUser[]>",
    description: "Replaces the local filter (a server search).",
  },
  { name: "limit", type: "number", default: "8", description: "How many users the menu lists." },
  { name: "char", type: "string", default: '"@"', description: "The trigger character." },
];
