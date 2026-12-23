import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorDragHandle } from "@/registry/editor/ui/editor-drag-handle";
import { SlashCommand } from "@/registry/editor/ui/editor-slash-command";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const BLOCKS = `<h2>Reorder me</h2>
<p>Hover a block: drag the grip to move it, click the grip for its menu, press + to add a block below.</p>
<ul><li><p>First point</p></li><li><p>Second point</p></li></ul>
<blockquote><p>A quote to move around.</p></blockquote>
<p>The last paragraph.</p>`;

export default function EditorDragHandleDemo() {
  return (
    <RichTextEditor
      variant="ghost"
      defaultValue={BLOCKS}
      extensions={[SlashCommand]}
      className="mx-auto w-full max-w-2xl"
    >
      <RichTextEditorContent className="min-h-64 pl-14" />
      <EditorDragHandle />
    </RichTextEditor>
  );
}

export const props = [
  {
    name: "actions",
    type: "EditorAction[]",
    default: "blockActions",
    description: "The block menu's “Turn into” list.",
  },
  {
    name: "showAdd",
    type: "boolean",
    default: "true",
    description: "Show the + button (it types / when SlashCommand is installed).",
  },
];
