import "@/registry/editor/ui/rich-text-editor/editor.css";

import { EditorEmojiPicker, emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import { EditorMediaPopover, mediaExtensions } from "@/registry/editor/ui/editor-media";
import { tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import {
  EditorBlockTypeMenu,
  EditorToolbar,
  EditorToolbarAction,
  EditorToolbarActions,
  EditorToolbarButton,
  EditorToolbarGroup,
  EditorToolbarSeparator,
} from "@/registry/editor/ui/editor-toolbar";
import {
  alignActions,
  blockActions,
  dividerAction,
  historyActions,
  markActions,
} from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorContent,
  useRichTextEditor,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";
import { Eraser } from "@/registry/core/lib/icons";

export const layout = "padded";

const CONTENT =
  "<p>Select some text and use the bar above: marks, blocks, lists, alignment, links, tables, images and emoji.</p>";

export default function EditorToolbarDemo() {
  return (
    <RichTextEditor
      defaultValue={CONTENT}
      extensions={[...tableExtensions(), ...taskListExtensions(), ...mediaExtensions(), emojiExtension()]}
      className="mx-auto max-w-3xl"
    >
      <EditorToolbar>
        <EditorToolbarActions actions={historyActions} />
        <EditorToolbarSeparator />
        <EditorBlockTypeMenu />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={markActions} />
        <EditorLinkPopover />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={[...blockActions.slice(4, 6), ...taskListActions]} />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={alignActions} />
        <EditorToolbarSeparator />
        <EditorToolbarGroup>
          <EditorToolbarAction action={dividerAction} />
          <EditorToolbarAction action={tableActions[0]!} />
          <EditorMediaPopover />
          <EditorEmojiPicker />
        </EditorToolbarGroup>
      </EditorToolbar>
      <RichTextEditorContent className="min-h-40" />
    </RichTextEditor>
  );
}

function Minimal() {
  return (
    <RichTextEditor defaultValue="<p>A short toolbar with a custom button.</p>" className="mx-auto max-w-xl">
      <EditorToolbar>
        <EditorToolbarActions actions={markActions.slice(0, 3)} />
        <EditorToolbarSeparator />
        <ClearButton />
      </EditorToolbar>
      <RichTextEditorContent />
    </RichTextEditor>
  );
}

function ClearButton() {
  const editor = useRichTextEditor();
  return (
    <EditorToolbarButton
      tooltip="Clear formatting"
      onClick={() => editor?.chain().focus().unsetAllMarks().clearNodes().run()}
    >
      <Eraser />
    </EditorToolbarButton>
  );
}

function Sticky() {
  return (
    <div className="mx-auto h-72 max-w-2xl overflow-auto rounded-(--card-radius) border border-line">
      <RichTextEditor
        variant="ghost"
        defaultValue={`<h2>Scroll me</h2>${"<p>The toolbar stays at the top of its scroll container while you write a long document.</p>".repeat(12)}`}
      >
        <EditorToolbar sticky className="bg-background px-2">
          <EditorToolbarActions actions={historyActions} />
          <EditorToolbarSeparator />
          <EditorToolbarActions actions={markActions} />
        </EditorToolbar>
        <RichTextEditorContent className="px-4" />
      </RichTextEditor>
    </div>
  );
}

export const variants = { Minimal, Sticky };

export const props = [
  {
    name: "sticky",
    type: "boolean",
    default: "false",
    description: "EditorToolbar sticks to the top of its scroll container.",
  },
  {
    name: "actions",
    type: "EditorAction[]",
    description: "EditorToolbarActions: one button per action, hidden when unavailable.",
  },
  {
    name: "action",
    type: "EditorAction",
    description: "EditorToolbarAction: a toggle when the action has a state, else a button.",
  },
  { name: "tooltip", type: "ReactNode", description: "EditorToolbarButton: tooltip and accessible name." },
  { name: "shortcut", type: "string", description: "EditorToolbarButton: `Mod-B`, shown as ⌘B or Ctrl+B." },
];
