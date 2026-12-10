import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorTableControls, EditorTableMenu, tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { EditorToolbar, EditorToolbarAction, EditorToolbarSeparator } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const PLAN = `<p>Click a cell: row and column controls float under the table. Drag a column border to resize.</p>
<table><tbody>
<tr><th><p>Milestone</p></th><th><p>Owner</p></th><th><p>Due</p></th></tr>
<tr><td><p>Design review</p></td><td><p>Ada</p></td><td><p>Mar 4</p></td></tr>
<tr><td><p>Beta</p></td><td><p>Grace</p></td><td><p>Mar 18</p></td></tr>
<tr><td><p>Launch</p></td><td><p>Alan</p></td><td><p>Apr 2</p></td></tr>
</tbody></table>`;

export default function EditorTableDemo() {
  return (
    <RichTextEditor defaultValue={PLAN} extensions={tableExtensions()} className="mx-auto max-w-3xl">
      <RichTextEditorContent className="min-h-56" />
      <EditorTableMenu />
    </RichTextEditor>
  );
}

export const variants = {
  "Controls in the toolbar": () => (
    <RichTextEditor
      defaultValue={PLAN}
      extensions={tableExtensions({ resizable: false })}
      className="mx-auto max-w-3xl"
    >
      <EditorToolbar>
        <EditorToolbarAction action={tableActions[0]!} />
        <EditorToolbarSeparator />
        <EditorTableControls />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-56" />
    </RichTextEditor>
  ),
};

export const props = [
  {
    name: "resizable",
    type: "boolean",
    default: "true",
    description: "tableExtensions: drag column borders to resize.",
  },
  { name: "tableActions", type: "EditorAction[]", description: "Insert a 3×3 table with a header row." },
  {
    name: "tableRowActions / tableColumnActions / tableCellActions",
    type: "EditorAction[]",
    description: "What EditorTableControls shows, to compose your own.",
  },
];
