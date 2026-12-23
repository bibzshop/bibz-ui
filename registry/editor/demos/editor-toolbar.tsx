import type { Editor } from "@tiptap/react";
import "@/registry/editor/ui/rich-text-editor/editor.css";

import { Eraser } from "@/registry/core/lib/icons";
import { emojiExtension } from "@/registry/editor/ui/editor-emoji";
import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import { mediaActions, mediaExtensions } from "@/registry/editor/ui/editor-media";
import { tableActions, tableExtensions } from "@/registry/editor/ui/editor-table";
import { taskListActions, taskListExtensions } from "@/registry/editor/ui/editor-task-list";
import {
  EditorBlockTypeMenu,
  EditorToolbar,
  EditorToolbarActions,
  EditorToolbarButton,
  EditorToolbarMenu,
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

const CONTENT =
  "<h2>Opening hours</h2><p>From the first of April the workshop opens at <strong>eight</strong> and closes when the last bike is done. Bring yours before noon and it rides home with you the same day.</p>";

/** Starts on a word in bold, so the bar shows what it knows. */
const onBold = ({ editor }: { editor: Editor }) => {
  editor.state.doc.descendants((node, pos) => {
    if (node.isText && node.text === "eight") editor.commands.setTextSelection(pos + 2);
  });
};

export default function EditorToolbarDemo() {
  return (
    <RichTextEditor
      defaultValue={CONTENT}
      extensions={[...tableExtensions(), ...taskListExtensions(), ...mediaExtensions(), emojiExtension()]}
      editorOptions={{ onCreate: onBold }}
      className="mx-auto w-full max-w-3xl"
    >
      <EditorToolbar>
        <EditorToolbarActions actions={historyActions} />
        <EditorToolbarSeparator />
        <EditorBlockTypeMenu className="w-30" />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={markActions} />
        <EditorLinkPopover />
        <EditorToolbarSeparator />
        <EditorToolbarActions actions={[...blockActions.slice(4, 6), ...taskListActions]} />
        <EditorToolbarSeparator />
        <EditorToolbarActions exclusive aria-label="Alignment" actions={alignActions.slice(0, 3)} />
        <EditorToolbarMenu actions={[...blockActions.slice(6), dividerAction, ...tableActions, ...mediaActions]} />
      </EditorToolbar>
      <RichTextEditorContent className="min-h-40" />
    </RichTextEditor>
  );
}

function Minimal() {
  return (
    <RichTextEditor
      defaultValue="<p>Three marks and a <strong>broom</strong>: enough for a comment.</p>"
      className="mx-auto w-full max-w-xl"
    >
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

const LONG = `<h2>The night train</h2>
<p>It leaves at 21:12 from platform four, and it is never late, because nobody dares to be.</p>
<p>The dining car closes at eleven. The steward knows who will come back at ten to, and keeps a plate warm for them.</p>
<h3>Somewhere after the border</h3>
<p>The lights go down by a third. A child asks what the river is called; three people give three names, all of them right.</p>
<p>At dawn the hills are blue, then green, then suddenly houses. The conductor knocks twice, softly, and says the name of the city as if it were yours.</p>
<p>Nobody runs on the platform. It would be rude, after such a night.</p>`;

function Sticky() {
  return (
    <div className="mx-auto h-72 w-full max-w-2xl overflow-auto rounded-(--card-radius) border border-line">
      <RichTextEditor variant="ghost" defaultValue={LONG}>
        <EditorToolbar sticky className="px-2">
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
  {
    name: "exclusive",
    type: "boolean",
    default: "false",
    description: "EditorToolbarActions: one of them is always on (alignment), in a tray whose mark travels.",
  },
  { name: "tooltip", type: "ReactNode", description: "EditorToolbarButton: tooltip and accessible name." },
  { name: "shortcut", type: "string", description: "EditorToolbarButton: `Mod-B`, shown as ⌘B or Ctrl+B." },
];
