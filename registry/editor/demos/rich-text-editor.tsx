import "@/registry/editor/ui/rich-text-editor/editor.css";

import * as React from "react";

import { EditorLinkPopover } from "@/registry/editor/ui/editor-link";
import {
  EditorBlockTypeMenu,
  EditorToolbar,
  EditorToolbarActions,
  EditorToolbarSeparator,
} from "@/registry/editor/ui/editor-toolbar";
import { alignActions, historyActions, markActions } from "@/registry/editor/ui/rich-text-editor/actions";
import {
  RichTextEditor,
  RichTextEditorCharacterCount,
  RichTextEditorContent,
  RichTextEditorFooter,
  type RichTextValue,
} from "@/registry/editor/ui/rich-text-editor/rich-text-editor";

export const layout = "padded";

const RELEASE_NOTE = `<h2>Release 4.2</h2>
<p>This release brings <strong>offline drafts</strong>, a faster search and <a href="https://example.com/changelog">a new changelog</a>.</p>
<ul><li><p>Drafts sync when you are back online</p></li><li><p>Search is <mark>three times faster</mark></p></li></ul>
<h3>Upgrading</h3>
<ol><li><p>Update the app to 4.2 from Settings, About</p></li><li><p>Open a draft while offline to try it</p></li></ol>
<blockquote><p>Ship small, ship often.</p></blockquote>`;

function FullToolbar() {
  return (
    <EditorToolbar>
      <EditorToolbarActions actions={historyActions} />
      <EditorToolbarSeparator />
      <EditorBlockTypeMenu />
      <EditorToolbarSeparator />
      <EditorToolbarActions actions={markActions} />
      <EditorLinkPopover />
      <EditorToolbarSeparator />
      <EditorToolbarActions actions={alignActions} />
    </EditorToolbar>
  );
}

export default function RichTextEditorDemo() {
  return (
    <RichTextEditor defaultValue={RELEASE_NOTE} placeholder="Write the release note…" className="mx-auto max-w-3xl">
      <FullToolbar />
      <RichTextEditorContent className="min-h-56" />
      <RichTextEditorFooter>
        <span>Markdown shortcuts work: # , - , &gt; , ```</span>
        <RichTextEditorCharacterCount mode="both" />
      </RichTextEditorFooter>
    </RichTextEditor>
  );
}

function MarkdownControlled() {
  const [value, setValue] = React.useState<RichTextValue>("## Notes\n\n- **Bold** and *italic*\n- `inline code`\n");
  return (
    <div className="mx-auto grid max-w-3xl gap-3 md:grid-cols-2">
      <RichTextEditor format="markdown" value={value} onValueChange={setValue}>
        <EditorToolbar>
          <EditorToolbarActions actions={markActions.slice(0, 4)} />
        </EditorToolbar>
        <RichTextEditorContent />
      </RichTextEditor>
      <pre className="overflow-auto rounded-(--card-radius) border border-line bg-surface-sunken p-3 font-mono text-xs whitespace-pre-wrap text-muted-foreground">
        {String(value)}
      </pre>
    </div>
  );
}

export const variants = {
  "Markdown, controlled": MarkdownControlled,
  "Character limit": () => (
    <RichTextEditor limit={140} placeholder="What's new? (140 characters)" className="mx-auto max-w-xl">
      <RichTextEditorContent className="min-h-20" />
      <RichTextEditorFooter className="justify-end">
        <RichTextEditorCharacterCount />
      </RichTextEditorFooter>
    </RichTextEditor>
  ),
  Ghost: () => (
    <RichTextEditor
      variant="ghost"
      placeholder="Untitled — start writing"
      defaultValue="<h1>Meeting notes</h1><p>Agenda, decisions and next steps.</p>"
      className="mx-auto max-w-2xl"
    >
      <RichTextEditorContent />
    </RichTextEditor>
  ),
  "Read-only": () => (
    <RichTextEditor editable={false} defaultValue={RELEASE_NOTE} className="mx-auto max-w-2xl">
      <RichTextEditorContent />
    </RichTextEditor>
  ),
};

export const props = [
  { name: "value", type: "string | JSONContent", description: "Controlled value, in `format`." },
  { name: "defaultValue", type: "string | JSONContent", description: "Initial value when uncontrolled." },
  {
    name: "onValueChange",
    type: "(value, editor) => void",
    description: "Called on every change with the value in `format`.",
  },
  {
    name: "format",
    type: '"html" | "json" | "markdown"',
    default: '"html"',
    description: "How the value is read and written.",
  },
  {
    name: "extensions",
    type: "AnyExtension[]",
    description: "Added to the kit; one named like a kit extension (codeBlock, link…) replaces it. Read once.",
  },
  { name: "placeholder", type: "string | ({ node }) => string", description: "Shown on the empty line." },
  { name: "limit", type: "number", description: "Maximum number of characters." },
  { name: "editable", type: "boolean", default: "true", description: "False makes it read-only." },
  { name: "variant", type: '"outline" | "ghost"', default: '"outline"', description: "A framed field, or bare prose." },
  {
    name: "starterKit",
    type: "Partial<StarterKitOptions>",
    description: "Options or `false` per StarterKit extension.",
  },
  { name: "editorOptions", type: "UseEditorOptions", description: "Any other TipTap option, read once at mount." },
];
