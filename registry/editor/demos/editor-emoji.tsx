import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorEmojiPicker, emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { EditorToolbar, EditorToolbarActions } from "@/registry/editor/ui/editor-toolbar";
import { markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import { RichTextEditor, RichTextEditorContent } from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

export default function EditorEmojiDemo() {
  return (
    <RichTextEditor
      placeholder="Type :rocket or :) — or use the picker"
      extensions={[emojiExtension()]}
      className="mx-auto max-w-2xl"
    >
      <EditorToolbar>
        <EditorToolbarActions actions={markActions.slice(0, 3)} />
        <EditorEmojiPicker />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-32" />
    </RichTextEditor>
  );
}

export const props = [
  {
    name: "emojis",
    type: "EmojiItem[]",
    default: "gitHubEmojis",
    description: "emojiExtension and EditorEmojiPicker: the set to search.",
  },
  {
    name: "enableEmoticons",
    type: "boolean",
    default: "true",
    description: "emojiExtension: turn `:)` into 😃 as you type.",
  },
  { name: "onSelect", type: "(emoji) => void", description: "EditorEmojiPicker: replaces inserting at the caret." },
  { name: "trigger", type: "ReactNode", description: "EditorEmojiPicker: the button that opens it." },
];
