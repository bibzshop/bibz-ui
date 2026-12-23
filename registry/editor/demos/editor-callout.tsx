import "@/registry/editor/ui/rich-text-editor/editor.css";

import { Callout, calloutActions } from "@/registry/editor/ui/editor-callout";
import { EditorToolbar, EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const NOTES = `<p>Everything here is a block: the icon changes its kind, and the text inside is yours.</p>
<div data-callout="info"><p><strong>The API moves to v2 on 1 March.</strong> Both answer until then.</p></div>
<div data-callout="warning"><p>Tokens issued before June must be rotated.</p><ul><li><p>Create the new one first</p></li><li><p>Revoke the old one a day later</p></li></ul></div>
<div data-callout="danger"><p>Deleting a workspace deletes its backups too.</p></div>
<div data-callout="success"><p>Median build time went from 14 to 6 minutes.</p></div>
<div data-callout="tip"><p>Type <code>/callout</code> on an empty line.</p></div>
<div data-callout="note"><p>Measured on the main branch, over four weeks.</p></div>`;

export default function EditorCalloutDemo() {
  return (
    <RichTextEditor defaultValue={NOTES} extensions={[Callout]} className="mx-auto w-full max-w-2xl">
      <EditorToolbar>
        <EditorToolbarActions actions={calloutActions} />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-80" />
    </RichTextEditor>
  );
}

export const props = [
  {
    name: "kind",
    type: '"note" | "info" | "tip" | "success" | "warning" | "danger"',
    default: '"info"',
    description: "The callout's attribute (`data-callout`).",
  },
  {
    name: "setCallout / toggleCallout / unsetCallout",
    type: "(kind?) => boolean",
    description: "Commands added to the editor.",
  },
  { name: "calloutActions", type: "EditorAction[]", description: "Toggle a callout (toolbar, slash menu)." },
];
