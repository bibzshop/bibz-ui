import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorFloatingMenu } from "@/registry/editor/ui/editor-floating-menu";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import { blockActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

export default function EditorFloatingMenuDemo() {
  return (
    <RichTextEditor
      placeholder="Click an empty line: quick blocks appear below it"
      defaultValue="<p>Press Enter at the end of this line.</p><p></p>"
      extensions={taskListExtensions()}
      className="mx-auto max-w-2xl"
    >
      <RichTextEditorContent className="min-h-48" />
      <EditorFloatingMenu actions={[...blockActions.slice(1), ...taskListActions]} />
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
