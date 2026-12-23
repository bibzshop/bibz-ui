import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorTableControls, EditorTableMenu, tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { EditorToolbar, EditorToolbarAction, EditorToolbarSeparator } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const PLAN = `<h3>Autumn tour</h3>
<table><tbody>
<tr><th><p>City</p></th><th><p>Hall</p></th><th><p>Date</p></th><th><p>Seats left</p></th></tr>
<tr><td><p>Lisbon</p></td><td><p>Coliseu dos Recreios</p></td><td><p>4 October</p></td><td><p>212</p></td></tr>
<tr><td><p>Ghent</p></td><td><p>De Bijloke</p></td><td><p>9 October</p></td><td><p>48</p></td></tr>
<tr><td><p>Oslo</p></td><td><p>Sentrum Scene</p></td><td><p>15 October</p></td><td><p><strong>Sold out</strong></p></td></tr>
</tbody></table>
<p>A click in a cell brings its controls; a column is resized by its border.</p>`;

export default function EditorTableDemo() {
  return (
    <RichTextEditor defaultValue={PLAN} extensions={tableExtensions()} className="mx-auto w-full max-w-3xl">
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
      className="mx-auto w-full max-w-3xl"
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
