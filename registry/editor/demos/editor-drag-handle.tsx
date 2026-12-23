import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorDragHandle } from "@/registry/editor/ui/editor-drag-handle";
import { SlashCommand } from "@/registry/editor/ui/editor-slash-command";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const BLOCKS = `<h2>Sourdough, day two</h2>
<p>Hover a block for its grip: drag it, or click it for what the block can become.</p>
<ul><li><p>Fold four times, thirty minutes apart</p></li><li><p>Shape it when it trembles</p></li></ul>
<blockquote><p>The dough tells you the time, not the clock.</p></blockquote>
<p>Bake at 250 °C, twenty minutes under a lid and twenty without.</p>`;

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
