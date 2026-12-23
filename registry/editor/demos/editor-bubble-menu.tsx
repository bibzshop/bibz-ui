import type { Editor } from "@tiptap/react";
import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorBubbleMenu, EditorBubbleMenuLink } from "@/registry/editor/ui/editor-bubble-menu";
import { EditorBlockTypeMenu, EditorToolbarActions, EditorToolbarSeparator } from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

const CONTENT = `<h3>Select any words</h3>
<p>The bar has <strong>bold</strong>, <em>italic</em>, underline, strike, code, highlight and a link form.</p>
<p></p>
<p>It appears over the selection and stays out of code blocks.</p>`;

/** Opens on a selection, so the bar is there at first sight; it does not take the focus. */
const selectWords = ({ editor }: { editor: Editor }) => {
  editor.state.doc.descendants((node, pos) => {
    const at = node.isText ? (node.text ?? "").indexOf("over the selection") : -1;
    if (at >= 0) editor.commands.setTextSelection({ from: pos + at, to: pos + at + "over the selection".length });
  });
};

export default function EditorBubbleMenuDemo() {
  return (
    <RichTextEditor
      defaultValue={CONTENT}
      className="mx-auto w-full max-w-2xl"
      editorOptions={{ onCreate: selectWords }}
    >
      <RichTextEditorContent className="min-h-40" />
      <EditorBubbleMenu />
    </RichTextEditor>
  );
}

export const variants = {
  "Custom content": () => (
    <RichTextEditor defaultValue={CONTENT} className="mx-auto w-full max-w-2xl">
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
