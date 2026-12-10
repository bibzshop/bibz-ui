import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorLinkEditor, EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import { EditorToolbar, EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const CONTENT =
  '<p>Select a word and press the link button. Put the caret on <a href="https://example.com/docs">this link</a> to edit, open or remove it.</p>';

export default function EditorLinkDemo() {
  return (
    <RichTextEditor defaultValue={CONTENT} className="mx-auto max-w-2xl">
      <EditorToolbar>
        <EditorToolbarActions actions={markActions.slice(0, 3)} />
        <EditorLinkPopover />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-28" />
    </RichTextEditor>
  );
}

export const variants = {
  "Inline form": () => (
    <RichTextEditor defaultValue={CONTENT} className="mx-auto max-w-2xl">
      <div className="border-b border-line-subtle p-1.5">
        <EditorLinkEditor autoFocus={false} />
      </div>
      <RichTextEditorContent className="min-h-28" />
    </RichTextEditor>
  ),
};

export const props = [
  { name: "onDone", type: "() => void", description: "EditorLinkEditor: after apply, remove or Escape." },
  {
    name: "autoFocus",
    type: "boolean",
    default: "true",
    description: "EditorLinkEditor: focus the URL field on mount.",
  },
  { name: "trigger", type: "ReactNode", description: "EditorLinkPopover: the button that opens the form." },
];
