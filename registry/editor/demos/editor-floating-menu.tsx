import * as React from "react";
import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorFloatingMenu } from "@/registry/editor/ui/editor-floating-menu";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { blockActions } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorContent,
  useRichTextEditor,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

/** Puts the caret on the empty line, so the menu is there at first sight; it does not take the focus. */
function CaretOnEmptyLine() {
  const editor = useRichTextEditor();
  React.useEffect(() => {
    const id = setTimeout(() => {
      if (editor && !editor.isDestroyed) editor.commands.setTextSelection(editor.state.doc.content.size - 1);
    }, 50);
    return () => clearTimeout(id);
  }, [editor]);
  return null;
}

export default function EditorFloatingMenuDemo() {
  return (
    <RichTextEditor
      placeholder="Click an empty line: quick blocks appear below it"
      defaultValue="<h3>Packing for the coast</h3><p>Everything that fears salt stays home.</p><p></p>"
      extensions={taskListExtensions()}
      className="mx-auto w-full max-w-2xl"
    >
      <RichTextEditorContent className="min-h-48" />
      <EditorFloatingMenu
        actions={[...blockActions.slice(1), ...taskListActions]}
        shouldShow={({ state }) => state.selection.empty && state.selection.$from.parent.content.size === 0}
      />
      <CaretOnEmptyLine />
    </RichTextEditor>
  );
}
export const props = [
  {
    name: "actions",
    type: "EditorAction[]",
    description: "The buttons; default: headings, lists, quote and code block.",
  },
  { name: "placement", type: "Placement", default: '"bottom-start"', description: "Side of the empty line." },
  {
    name: "shouldShow",
    type: "(props) => boolean",
    description: "When to show; default: an empty top-level line with focus.",
  },
];
