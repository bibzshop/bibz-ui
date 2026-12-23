import type { Editor } from "@tiptap/react";
import "@/registry/editor/ui/rich-text-editor/editor.css";

import { Callout, calloutActions } from "@/registry/editor/ui/editor-callout";
import { SlashCommand } from "@/registry/editor/ui/editor-slash-command";
import { tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { dividerAction, insertActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

/** Types the `/`, so the menu is there at first sight; it does not take the focus. */
const typeSlash = ({ editor }: { editor: Editor }) => {
  const end = editor.state.doc.content.size - 1;
  editor.chain().setTextSelection(end).insertContent("/").run();
};

export default function EditorSlashCommandDemo() {
  return (
    <RichTextEditor
      placeholder="Type / for blocks"
      extensions={[
        ...taskListExtensions(),
        ...tableExtensions(),
        Callout,
        SlashCommand.configure({ items: [...insertActions, ...taskListActions, ...calloutActions, ...tableActions] }),
      ]}
      defaultValue="<p>Type <code>/</code> on a new line, then <code>head</code>, <code>todo</code> or <code>table</code>; arrows and Enter pick.</p><p></p>"
      className="mx-auto max-w-2xl"
      editorOptions={{ onCreate: typeSlash }}
    >
      <RichTextEditorContent className="min-h-112" />
    </RichTextEditor>
  );
}
export const variants = {
  "Start of line only": () => (
    <RichTextEditor
      placeholder="/ opens the menu only at the start of a line"
      extensions={[SlashCommand.configure({ startOfLine: true, items: [...insertActions.slice(0, 4), dividerAction] })]}
      className="mx-auto max-w-2xl"
    >
      <RichTextEditorContent className="min-h-32" />
    </RichTextEditor>
  ),
};

export const props = [
  {
    name: "items",
    type: "EditorAction[]",
    default: "insertActions",
    description: "What the menu offers; grouped by `group`, filtered by label, keywords and description.",
  },
  { name: "char", type: "string", default: '"/"', description: "The trigger character." },
  { name: "startOfLine", type: "boolean", default: "false", description: "Open only at the start of a line." },
];
