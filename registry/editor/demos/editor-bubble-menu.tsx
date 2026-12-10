import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorBubbleMenu, EditorBubbleMenuLink } from "@/registry/editor/ui/editor-bubble-menu";
import { EditorBlockTypeMenu, EditorToolbarActions, EditorToolbarSeparator } from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const CONTENT = `<h3>Select any words</h3>
<p>A bar appears over the selection with <strong>bold</strong>, <em>italic</em>, underline, strike, code, highlight and a link form. It stays out of code blocks.</p>`;

export default function EditorBubbleMenuDemo() {
  return (
    <RichTextEditor defaultValue={CONTENT} className="mx-auto max-w-2xl">
      <RichTextEditorContent className="min-h-40" />
      <EditorBubbleMenu />
    </RichTextEditor>
  );
}

export const variants = {
  "Custom content": () => (
    <RichTextEditor defaultValue={CONTENT} className="mx-auto max-w-2xl">
      <RichTextEditorContent className="min-h-40" />
      <EditorBubbleMenu placement="bottom">
        <EditorBlockTypeMenu className="w-28" />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={markActions.slice(0, 2)} />
        <EditorBubbleMenuLink />
      </EditorBubbleMenu>
    </RichTextEditor>
  ),
};

export const props = [
  {
    name: "shouldShow",
    type: "({ editor, from, to }) => boolean",
    description: "When to show; default: a non-empty text selection outside code.",
  },
  { name: "placement", type: "Placement", default: '"top"', description: "Side of the selection." },
  {
    name: "children",
    type: "ReactNode",
    description: "Any toolbar parts; default: the marks and EditorBubbleMenuLink.",
  },
];
