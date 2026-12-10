import "@/registry/editor/ui/rich-text-editor/editor.css";

import { Callout, calloutActions } from "@/registry/editor/ui/editor-callout";
import { EditorToolbar, EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const NOTES = `<div data-callout="info"><p><strong>Heads up.</strong> The API moves to v2 on March 1.</p></div>
<div data-callout="tip"><p>Click a callout's icon to change its kind.</p></div>
<div data-callout="warning"><p>Tokens created before 2024 must be rotated.</p></div>
<div data-callout="danger"><p>Deleting a workspace cannot be undone.</p></div>
<div data-callout="success"><p>All checks passed.</p></div>
<div data-callout="note"><p>A neutral aside, for context.</p></div>`;

export default function EditorCalloutDemo() {
  return (
    <RichTextEditor defaultValue={NOTES} extensions={[Callout]} className="mx-auto max-w-2xl">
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
